import express from 'express';
import {
  cities, hotels, rooms, reviews, offers, guides, AMENITIES, COUNTS, POLICY,
  cityBySlug, hotelBySlug, hotelsInCity, roomsForHotel, reviewsForHotel, searchHotels,
} from '../../shared/seed.js';
import { memoryStore } from './store.js';
import {
  EMAIL_RE, newId, hashPassword, verifyPassword, signToken, publicUser,
  requireAuth, requireAdmin, socialConfig, verifyGoogleToken, verifyFacebookToken,
} from './auth.js';
import { queueEmail } from './email.js';
import {
  parseStay, quoteStay, availabilityFor, createBookingRecord, publicBooking, bookingAccess, emailData, cancelBooking, requestId,
} from './booking.js';
import { authUser } from './auth.js';
import { requireStaff, ALL_STAFF, scoped, inScope } from './staff.js';
import crypto from 'node:crypto';
import { ensureGuides, publishedGuides, publishedGuide, normalizeGuide } from './guides.js';
import { publicCatalog, adminCatalog, searchCatalog, upsertOverride } from './catalog.js';
import {
  ensureOffers, publicOffers, normalizeOffer, loyaltyContext, OFFER_TYPES,
} from './offers.js';
import { sitemapXml, robotsTxt, DEFAULT_SITE_URL } from '../../shared/seo.js';
import {
  securityHeaders, corsMiddleware, rateLimiter, sanitizeInputs, honeypot,
  captchaConfig, verifyCaptcha, findDuplicateBooking, bookingVelocityExceeded,
  activityLogger, buildBackup,
} from './security.js';
import { compression, cacheHeaders } from './performance.js';

export const BDT_RATE = () => Number(process.env.BDT_RATE || 120);
const nowIso = () => new Date().toISOString();
const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
  if (!err.status || err.status >= 500) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong. Please try again.' });
});

export function createApp(store = memoryStore(), { dbReady = false, rateLimits } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(compression);
  app.use(cacheHeaders);
  app.use(corsMiddleware);
  app.use(rateLimiter(rateLimits));
  app.use(express.json({ limit: '100kb' }));
  app.use(sanitizeInputs);
  app.use(honeypot);
  app.use(activityLogger(store));
  app.locals.store = store;
  const staffOnly = requireStaff(store, ALL_STAFF);
  const adminManager = requireStaff(store, ['admin', 'manager']);
  const adminOnly = requireStaff(store, ['admin']);

  const parseFilters = (q) => ({
    city: q.city || undefined,
    country: q.country || undefined,
    query: q.q || undefined,
    minPrice: q.minPrice ? Number(q.minPrice) : undefined,
    maxPrice: q.maxPrice ? Number(q.maxPrice) : undefined,
    stars: q.stars ? String(q.stars).split(',').map(Number) : undefined,
    minRating: q.minRating ? Number(q.minRating) : undefined,
    amenities: q.amenities ? String(q.amenities).split(',').filter(Boolean) : undefined,
    breakfast: q.breakfast === '1' || q.breakfast === 'true',
    guests: q.guests ? Number(q.guests) : undefined,
    rooms: q.rooms ? Number(q.rooms) : undefined,
    sort: q.sort || 'popular',
  });

  // ---------- SEO: sitemap + robots (live catalog, hidden entries excluded) ----------
  const siteUrl = () => (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
  app.get('/sitemap.xml', wrap(async (req, res) => {
    const { xml } = sitemapXml(siteUrl(), await publicCatalog(store));
    res.setHeader('content-type', 'application/xml; charset=utf-8');
    res.setHeader('cache-control', 'public, max-age=3600');
    return res.send(xml);
  }));
  app.get('/robots.txt', (req, res) => {
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    res.setHeader('cache-control', 'public, max-age=3600');
    return res.send(robotsTxt(siteUrl()));
  });

  // ---------- Public catalog ----------
  app.get('/api/health', (req, res) => {
    res.json({
      ok: true, service: 'staylantern-api',
      database: dbReady ? 'mongodb' : 'seed', store: store.kind, counts: COUNTS,
      social: socialConfig(), smtp: Boolean(process.env.SMTP_HOST),
    });
  });
  app.get('/api/stats', (req, res) => res.json({ counts: COUNTS, policy: POLICY, bdtRate: BDT_RATE() }));
  app.get('/api/amenities', (req, res) => res.json(AMENITIES));
  // Public catalog reads through admin overrides: hidden cities/hotels/rooms
  // disappear and price/discount/room-count changes apply immediately.
  app.get('/api/catalog', wrap(async (req, res) => res.json(await publicCatalog(store))));
  app.get('/api/cities', wrap(async (req, res) => res.json((await publicCatalog(store)).cities)));
  app.get('/api/cities/:slug', wrap(async (req, res) => {
    const catalog = await publicCatalog(store);
    const city = catalog.cities.find((c) => c.slug === req.params.slug);
    if (!city) return res.status(404).json({ error: 'City not found' });
    return res.json({
      ...city,
      hotels: catalog.hotels.filter((h) => h.citySlug === city.slug),
      guide: await publishedGuide(store, city.slug),
    });
  }));
  app.get('/api/hotels', wrap(async (req, res) => (
    res.json(searchCatalog(await publicCatalog(store), parseFilters(req.query)))
  )));
  app.get('/api/search', wrap(async (req, res) => {
    const results = searchCatalog(await publicCatalog(store), parseFilters(req.query));
    return res.json({ total: results.length, checkin: req.query.checkin || null, checkout: req.query.checkout || null, hotels: results });
  }));
  app.get('/api/hotels/:id', wrap(async (req, res) => {
    const catalog = await publicCatalog(store);
    const hotel = catalog.hotels.find((h) => h.slug === req.params.id || h.id === req.params.id);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    const own = await store.find('reviews', (r) => r.hotelSlug === hotel.slug);
    return res.json({
      ...hotel,
      city: catalog.cities.find((c) => c.slug === hotel.citySlug),
      rooms: catalog.rooms.filter((r) => r.hotelSlug === hotel.slug),
      reviews: [...own, ...reviewsForHotel(hotel.slug)],
      similar: catalog.hotels.filter((h) => h.citySlug === hotel.citySlug && h.slug !== hotel.slug),
      policy: POLICY,
    });
  }));
  app.get('/api/rooms', wrap(async (req, res) => {
    const catalog = await publicCatalog(store);
    return res.json(req.query.hotel
      ? catalog.rooms.filter((r) => r.hotelSlug === req.query.hotel) : catalog.rooms);
  }));
  app.get('/api/reviews', wrap(async (req, res) => {
    const own = await store.find('reviews', (r) => !req.query.hotel || r.hotelSlug === req.query.hotel);
    const seed = req.query.hotel ? reviewsForHotel(req.query.hotel) : reviews;
    res.json([...own, ...seed]);
  }));
  app.get('/api/offers', wrap(async (req, res) => res.json(await publicOffers(store))));
  app.get('/api/guides', wrap(async (req, res) => res.json(await publishedGuides(store))));
  app.get('/api/guides/:slug', wrap(async (req, res) => {
    const guide = await publishedGuide(store, req.params.slug);
    if (!guide) return res.status(404).json({ error: 'Guide not found' });
    return res.json(guide);
  }));

  // ---------- Auth ----------
  app.get('/api/auth/config', (req, res) => res.json({
    ...socialConfig(),
    note: 'Google/Facebook sign-in activates when GOOGLE_CLIENT_ID / FACEBOOK_APP_ID are set on the server.',
  }));

  // A pending staff invite for this email is claimed automatically when the
  // account is created — role and assigned hotels apply from the first login.
  async function claimInvite(email) {
    const invite = await store.findOne('staffInvites',
      (i) => i.email === email && i.status === 'invited');
    if (!invite) return { role: 'guest', hotelSlugs: [] };
    await store.update('staffInvites', invite.id,
      { status: 'claimed', claimedAt: nowIso() });
    return { role: invite.role, hotelSlugs: invite.hotelSlugs || [] };
  }

  async function issueSession(res, user, status = 200) {
    return res.status(status).json({ token: signToken(user), user: publicUser(user) });
  }

  app.post('/api/auth/signup', wrap(async (req, res) => {
    await verifyCaptcha(req);
    const { name, email, phone, password, lang } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ error: 'Your name is required' });
    if (!EMAIL_RE.test(email || '')) return res.status(400).json({ error: 'Enter a valid email address' });
    if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    const cleanEmail = email.trim().toLowerCase();
    if (await store.findOne('users', (u) => u.email === cleanEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }
    const claimed = await claimInvite(cleanEmail);
    const user = await store.insert('users', {
      id: newId('user'), name: name.trim(), email: cleanEmail, phone: (phone || '').trim(),
      passwordHash: hashPassword(password), provider: 'email',
      lang: lang === 'bn' ? 'bn' : 'en', role: claimed.role,
      hotelSlugs: claimed.hotelSlugs, createdAt: nowIso(),
    });
    await queueEmail(store, { to: user.email, lang: user.lang, template: 'welcome', data: { name: user.name } });
    return issueSession(res, user, 201);
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const { email, password } = req.body || {};
    const user = await store.findOne('users', (u) => u.email === String(email || '').trim().toLowerCase());
    if (!user || !verifyPassword(password || '', user.passwordHash)) {
      return res.status(401).json({ error: 'Email or password is incorrect' });
    }
    return issueSession(res, user);
  }));

  async function socialLogin(req, res, provider, profile) {
    let user = await store.findOne('users', (u) => u.email === profile.email);
    if (!user) {
      const claimed = await claimInvite(profile.email);
      user = await store.insert('users', {
        id: newId('user'), name: profile.name, email: profile.email, phone: '',
        passwordHash: '', provider, providerId: profile.providerId,
        lang: req.body?.lang === 'bn' ? 'bn' : 'en', role: claimed.role,
        hotelSlugs: claimed.hotelSlugs, createdAt: nowIso(),
      });
      await queueEmail(store, { to: user.email, lang: user.lang, template: 'welcome', data: { name: user.name } });
    }
    return issueSession(res, user);
  }

  app.post('/api/auth/google', wrap(async (req, res) => {
    const profile = await verifyGoogleToken(req.body?.idToken || '');
    return socialLogin(req, res, 'google', profile);
  }));
  app.post('/api/auth/facebook', wrap(async (req, res) => {
    const profile = await verifyFacebookToken(req.body?.accessToken || '');
    return socialLogin(req, res, 'facebook', profile);
  }));

  app.get('/api/auth/me', requireAuth, wrap(async (req, res) => {
    const user = await store.findOne('users', (u) => u.id === req.auth.sub);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    return res.json({ user: publicUser(user) });
  }));

  app.patch('/api/auth/me', requireAuth, wrap(async (req, res) => {
    const { name, phone, lang } = req.body || {};
    const patch = {};
    if (name !== undefined) {
      if (!String(name).trim()) return res.status(400).json({ error: 'Your name is required' });
      patch.name = String(name).trim();
    }
    if (phone !== undefined) patch.phone = String(phone).trim();
    if (lang === 'en' || lang === 'bn') patch.lang = lang;
    const user = await store.update('users', req.auth.sub, patch);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    return res.json({ user: publicUser(user) });
  }));

  app.post('/api/auth/change-password', requireAuth, wrap(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    const user = await store.findOne('users', (u) => u.id === req.auth.sub);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    if (user.provider !== 'email') {
      return res.status(400).json({ error: 'This account signs in with Google/Facebook, so it has no password.' });
    }
    if (!verifyPassword(currentPassword || '', user.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    await store.update('users', user.id, { passwordHash: hashPassword(newPassword) });
    return res.json({ ok: true });
  }));


  // ---------- Booking engine ----------
  app.get('/api/availability', wrap(async (req, res) => {
    const catalog = await publicCatalog(store);
    const hotel = catalog.hotels.find((h) => h.slug === req.query.hotel);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    const stay = parseStay({
      hotelSlug: hotel.slug, roomType: req.query.roomType,
      checkin: req.query.checkin, checkout: req.query.checkout,
      guests: req.query.guests, roomsCount: req.query.roomsCount,
    }, catalog);
    const roomRows = [];
    for (const room of catalog.rooms.filter((r) => r.hotelSlug === hotel.slug)) {
      roomRows.push({
        roomType: room.type, roomId: room.id, priceUsd: room.priceUsd,
        availableRooms: await availabilityFor(store, room, stay.checkin, stay.checkout),
      });
    }
    return res.json({
      hotelSlug: hotel.slug, checkin: stay.checkin, checkout: stay.checkout,
      nights: stay.nights, rooms: roomRows,
    });
  }));

  app.post('/api/bookings/quote', wrap(async (req, res) => {
    const stay = parseStay(req.body || {}, await publicCatalog(store));
    const auth = authUser(req);
    const quote = quoteStay(stay, req.body?.couponCode, await ensureOffers(store),
      await loyaltyContext(store, auth ? { id: auth.sub, email: auth.email } : null));
    const availableRooms = await availabilityFor(store, stay.room, stay.checkin, stay.checkout);
    return res.json({ ...quote, availableRooms, soldOut: availableRooms < stay.roomsCount });
  }));

  app.post('/api/bookings', wrap(async (req, res) => {
    const { guestName, guestEmail, guestPhone } = req.body || {};
    if (!guestName?.trim()) return res.status(400).json({ error: 'Guest name is required' });
    if (!EMAIL_RE.test(guestEmail || '')) return res.status(400).json({ error: 'Enter a valid email address' });
    if (!guestPhone?.trim()) return res.status(400).json({ error: 'Phone number is required' });
    const duplicate = await findDuplicateBooking(store, {
      email: guestEmail, hotelSlug: req.body?.hotelSlug, roomType: req.body?.roomType,
      checkin: req.body?.checkin, checkout: req.body?.checkout,
    });
    if (duplicate) {
      return res.status(409).json({
        error: `You already have an active booking (${duplicate.id}) for this room and dates. `
          + 'Open My bookings or the booking lookup instead of booking twice.',
        bookingId: duplicate.id,
      });
    }
    if (await bookingVelocityExceeded(store, guestEmail)) {
      return res.status(429).json({
        error: 'Too many bookings from this email in the last hour. Please wait or contact support.',
      });
    }
    const auth = authUser(req);
    const booking = await createBookingRecord(store, req.body, auth ? { id: auth.sub, email: auth.email } : null);
    return res.status(201).json({
      booking: publicBooking(booking),
      note: 'Room held for 48 hours. Pay the 20% advance to confirm.',
    });
  }));

  app.post('/api/bookings/lookup', wrap(async (req, res) => {
    const id = String(req.body?.bookingId || '').trim().toUpperCase();
    const booking = await store.findOne('bookings', (b) => b.id === id);
    if (!booking || !bookingAccess(req, booking, req.body?.email)) {
      return res.status(404).json({ error: 'Booking not found. Check the booking ID and email.' });
    }
    const payments = await store.find('payments', (p) => p.bookingId === booking.id);
    return res.json({ booking: publicBooking(booking), payments });
  }));

  app.get('/api/bookings/:id', wrap(async (req, res) => {
    const booking = await store.findOne('bookings', (b) => b.id === req.params.id.toUpperCase());
    req.auth = authUser(req);
    if (!booking || !bookingAccess(req, booking)) {
      return res.status(404).json({ error: 'Booking not found. Check the booking ID and email.' });
    }
    const payments = await store.find('payments', (p) => p.bookingId === booking.id);
    return res.json({ booking: publicBooking(booking), payments });
  }));


  // ---------- Payment: card + bKash, manual verification ----------
  // Until gateway merchant keys exist, the guest pays by card link / bKash and
  // submits the transaction ID. Nothing is ever marked paid automatically —
  // an admin verifies each payment before the booking is confirmed.
  app.get('/api/payments/config', (req, res) => res.json({
    methods: ['card', 'bkash'],
    bkashNumber: process.env.BKASH_NUMBER || '',
    bkashConfigured: Boolean(process.env.BKASH_NUMBER),
    cardGatewayConfigured: Boolean(process.env.CARD_GATEWAY_KEY),
    bdtRate: BDT_RATE(),
    note: 'Payments are verified manually. Your booking confirms after verification.',
  }));

  app.post('/api/bookings/:id/payments', wrap(async (req, res) => {
    const booking = await store.findOne('bookings', (b) => b.id === req.params.id.toUpperCase());
    req.auth = authUser(req);
    if (!booking || !bookingAccess(req, booking)) {
      return res.status(404).json({ error: 'Booking not found. Check the booking ID and email.' });
    }
    if (booking.status === 'cancelled') return res.status(409).json({ error: 'This booking is cancelled' });
    if (booking.paymentStatus === 'verified') {
      return res.status(409).json({ error: 'Advance already verified for this booking' });
    }
    const { method, txnId, payerRef } = req.body || {};
    if (!['card', 'bkash'].includes(method)) return res.status(400).json({ error: 'Choose card or bKash' });
    if (!txnId?.trim() || txnId.trim().length < 4) {
      return res.status(400).json({ error: 'Enter the transaction ID from your payment' });
    }
    const cleanTxn = txnId.trim().toUpperCase();
    const duplicate = await store.findOne('payments',
      (p) => p.txnId === cleanTxn && p.status !== 'rejected');
    if (duplicate) {
      return res.status(409).json({ error: 'This transaction ID has already been submitted' });
    }
    const payment = await store.insert('payments', {
      id: newId('pay'), bookingId: booking.id, userId: booking.userId || '',
      guestEmail: booking.guestEmail, method,
      amountUsd: booking.advanceUsd,
      amountBdt: Math.round(booking.advanceUsd * BDT_RATE()),
      txnId: cleanTxn, payerRef: (payerRef || '').trim(),
      status: 'pending_verification', createdAt: nowIso(),
    });
    await store.update('bookings', booking.id, { paymentStatus: 'pending_verification' });
    await queueEmail(store, {
      to: booking.guestEmail, lang: booking.lang || 'en', template: 'payment_submitted',
      relatedId: booking.id, data: { ...emailData(booking), method, txnId: cleanTxn },
    });
    return res.status(201).json({
      payment,
      booking: publicBooking({ ...booking, paymentStatus: 'pending_verification' }),
      note: 'Payment submitted for verification. This is not confirmed paid yet — we email you once verified.',
    });
  }));

  app.get('/api/admin/payments', requireStaff(store, ['admin', 'manager', 'hotel-manager']), wrap(async (req, res) => {
    const status = req.query.status;
    const payments = (await store.find('payments', (p) => !status || p.status === status))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const enriched = [];
    for (const p of payments) {
      const booking = await store.findOne('bookings', (b) => b.id === p.bookingId);
      if (booking && !inScope(req.staff, booking.hotelSlug)) continue;
      enriched.push({ ...p, booking: booking ? publicBooking(booking) : null });
    }
    return res.json(enriched);
  }));

  app.post('/api/admin/payments/:id/verify', requireStaff(store, ['admin', 'manager', 'hotel-manager']), wrap(async (req, res) => {
    const payment = await store.findOne('payments', (p) => p.id === req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.status === 'verified') return res.status(409).json({ error: 'Payment already verified' });
    const booking = await store.findOne('bookings', (b) => b.id === payment.bookingId);
    if (booking && !inScope(req.staff, booking.hotelSlug)) {
      return res.status(403).json({ error: 'You can only verify payments for your own hotel.' });
    }
    if (!booking || booking.status === 'cancelled') {
      return res.status(409).json({ error: 'Booking is cancelled; refund the guest instead of verifying' });
    }
    const updated = await store.update('payments', payment.id, {
      status: 'verified', verifiedAt: nowIso(),
      verifiedBy: req.staff?.email || authUser(req)?.email || 'admin-token',
    });
    const confirmed = await store.update('bookings', booking.id, {
      status: 'confirmed', paymentStatus: 'verified',
    });
    await queueEmail(store, {
      to: booking.guestEmail, lang: booking.lang || 'en', template: 'payment_verified',
      relatedId: booking.id, data: emailData(confirmed),
    });
    return res.json({ payment: updated, booking: publicBooking(confirmed) });
  }));

  app.post('/api/admin/payments/:id/reject', requireStaff(store, ['admin', 'manager', 'hotel-manager']), wrap(async (req, res) => {
    const payment = await store.findOne('payments', (p) => p.id === req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.status === 'verified') return res.status(409).json({ error: 'Verified payments cannot be rejected' });
    const updated = await store.update('payments', payment.id, {
      status: 'rejected', rejectReason: (req.body?.reason || '').trim(),
    });
    const booking = await store.findOne('bookings', (b) => b.id === payment.bookingId);
    if (booking && !inScope(req.staff, booking.hotelSlug)) {
      return res.status(403).json({ error: 'You can only reject payments for your own hotel.' });
    }
    if (booking && booking.paymentStatus !== 'verified') {
      await store.update('bookings', booking.id, { paymentStatus: 'rejected' });
      await queueEmail(store, {
        to: booking.guestEmail, lang: booking.lang || 'en', template: 'payment_rejected',
        relatedId: booking.id,
        data: { ...emailData(booking), reason: updated.rejectReason },
      });
    }
    return res.json({ payment: updated, booking: booking ? publicBooking(booking) : null });
  }));


  // ---------- My bookings, cancellation, waitlist ----------
  app.get('/api/my/bookings', requireAuth, wrap(async (req, res) => {
    const mine = (await store.find('bookings',
      (b) => b.userId === req.auth.sub || b.guestEmail === req.auth.email))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json(mine.map(publicBooking));
  }));

  app.post('/api/bookings/:id/cancel', wrap(async (req, res) => {
    const booking = await store.findOne('bookings', (b) => b.id === req.params.id.toUpperCase());
    req.auth = authUser(req);
    if (!booking || !bookingAccess(req, booking)) {
      return res.status(404).json({ error: 'Booking not found. Check the booking ID and email.' });
    }
    if (booking.status === 'cancelled') return res.status(409).json({ error: 'Booking is already cancelled' });
    const { booking: cancelled, promoted } = await cancelBooking(store, booking);
    return res.json({
      booking: publicBooking(cancelled),
      promotedWaitlistBookings: promoted,
      note: cancelled.refundUsd > 0
        ? 'Refund of 80% of your advance is pending to the original payment method.'
        : 'Cancelled. No advance refund applies under the 7-day policy.',
    });
  }));

  app.post('/api/waitlist', wrap(async (req, res) => {
    const { guestName, guestEmail, guestPhone } = req.body || {};
    if (!guestName?.trim()) return res.status(400).json({ error: 'Guest name is required' });
    if (!EMAIL_RE.test(guestEmail || '')) return res.status(400).json({ error: 'Enter a valid email address' });
    const stay = parseStay(req.body || {}, await publicCatalog(store));
    const available = await availabilityFor(store, stay.room, stay.checkin, stay.checkout);
    if (available >= stay.roomsCount) {
      return res.status(409).json({ error: 'Rooms are available for these dates — you can book now.' });
    }
    const existing = await store.findOne('waitlist', (w) => w.status === 'waiting'
      && w.guestEmail === guestEmail.trim().toLowerCase()
      && w.hotelSlug === stay.hotel.slug && w.roomType === stay.room.type
      && w.checkin === stay.checkin && w.checkout === stay.checkout);
    if (existing) return res.status(200).json({ waitlist: existing, note: 'Already on the waitlist for these dates.' });
    const auth = authUser(req);
    const entry = await store.insert('waitlist', {
      id: newId('wait'), userId: auth?.sub || '',
      guestName: guestName.trim(), guestEmail: guestEmail.trim().toLowerCase(),
      guestPhone: (guestPhone || '').trim(),
      hotelSlug: stay.hotel.slug, roomType: stay.room.type,
      checkin: stay.checkin, checkout: stay.checkout,
      guests: stay.guests, roomsCount: stay.roomsCount,
      lang: req.body?.lang === 'bn' ? 'bn' : 'en',
      status: 'waiting', promotedBookingId: '', createdAt: nowIso(),
    });
    const position = (await store.find('waitlist', (w) => w.status === 'waiting'
      && w.hotelSlug === stay.hotel.slug && w.roomType === stay.room.type)).length;
    return res.status(201).json({
      waitlist: entry, position,
      note: 'On the waitlist. If a room opens, the earliest guest gets it first and we email you.',
    });
  }));

  app.get('/api/my/waitlist', requireAuth, wrap(async (req, res) => {
    const mine = (await store.find('waitlist',
      (w) => w.userId === req.auth.sub || w.guestEmail === req.auth.email))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json(mine.map((w) => ({
      ...w, hotelName: hotelBySlug(w.hotelSlug)?.name || w.hotelSlug,
    })));
  }));

  app.post('/api/waitlist/:id/cancel', requireAuth, wrap(async (req, res) => {
    const entry = await store.findOne('waitlist', (w) => w.id === req.params.id);
    if (!entry || (entry.userId !== req.auth.sub && entry.guestEmail !== req.auth.email)) {
      return res.status(404).json({ error: 'Waitlist entry not found' });
    }
    const updated = await store.update('waitlist', entry.id, { status: 'cancelled' });
    return res.json({ waitlist: updated });
  }));


  // ---------- Wishlist + verified reviews ----------
  app.get('/api/my/wishlist', requireAuth, wrap(async (req, res) => {
    const row = await store.findOne('wishlists', (w) => w.userId === req.auth.sub);
    return res.json({ hotelSlugs: row?.hotelSlugs || [] });
  }));

  app.put('/api/my/wishlist', requireAuth, wrap(async (req, res) => {
    const slugs = [...new Set((req.body?.hotelSlugs || [])
      .filter((slug) => hotelBySlug(slug)))].slice(0, 100);
    const row = await store.findOne('wishlists', (w) => w.userId === req.auth.sub);
    if (row) await store.update('wishlists', row.id, { hotelSlugs: slugs });
    else await store.insert('wishlists', { id: newId('wish'), userId: req.auth.sub, hotelSlugs: slugs });
    return res.json({ hotelSlugs: slugs });
  }));

  // Reviews publish only from a booking whose advance was verified (or whose
  // stay completed) — one review per booking, checked server-side.
  app.post('/api/reviews', wrap(async (req, res) => {
    const { bookingId, email, rating, text } = req.body || {};
    const booking = await store.findOne('bookings',
      (b) => b.id === String(bookingId || '').trim().toUpperCase());
    req.auth = authUser(req);
    if (!booking || !bookingAccess(req, booking, email)) {
      return res.status(404).json({ error: 'Booking not found. Check the booking ID and email.' });
    }
    const completed = booking.status === 'confirmed' && booking.checkout < nowIso().slice(0, 10);
    if (booking.paymentStatus !== 'verified' && !completed) {
      return res.status(403).json({
        error: 'Reviews are published only after your advance payment is verified.',
      });
    }
    if (booking.status === 'cancelled') {
      return res.status(403).json({ error: 'Cancelled bookings cannot be reviewed.' });
    }
    const score = Number(rating);
    if (!score || score < 1 || score > 10) return res.status(400).json({ error: 'Rating must be between 1 and 10' });
    if (!text?.trim() || text.trim().length < 10) {
      return res.status(400).json({ error: 'Please write at least a sentence about your stay' });
    }
    if (await store.findOne('reviews', (r) => r.bookingId === booking.id)) {
      return res.status(409).json({ error: 'You already reviewed this booking. Thank you!' });
    }
    const review = await store.insert('reviews', {
      id: newId('review'), bookingId: booking.id, userId: booking.userId || '',
      hotelSlug: booking.hotelSlug, guestName: booking.guestName,
      guestCountry: (req.body?.country || '').trim(),
      rating: Math.round(score * 10) / 10, text: text.trim(),
      verified: true, date: nowIso().slice(0, 10), createdAt: nowIso(),
    });
    return res.status(201).json({ review });
  }));


  // ---------- Email queue + reminders (admin) ----------
  app.get('/api/admin/emails', adminManager, wrap(async (req, res) => {
    const rows = (await store.find('emails',
      (e) => !req.query.status || e.status === req.query.status))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json({
      smtpConfigured: Boolean(process.env.SMTP_HOST),
      note: process.env.SMTP_HOST
        ? 'SMTP configured; queued mail awaits the sender job.'
        : 'SMTP not configured — emails are queued honestly, not sent.',
      emails: rows.slice(0, 200),
    });
  }));

  app.post('/api/admin/emails/run-reminders', adminManager, wrap(async (req, res) => {
    const { runReminderJob } = await import('./reminders.js');
    const queued = await runReminderJob(store);
    return res.json({ queued: queued.length, ids: queued.map((e) => e.id) });
  }));


  // ---------- Corporate/group + wedding/event requests ----------
  app.post('/api/requests', wrap(async (req, res) => {
    await verifyCaptcha(req);
    const b = req.body || {};
    if (!['corporate', 'wedding'].includes(b.kind)) {
      return res.status(400).json({ error: 'Request type must be corporate or wedding' });
    }
    if (!b.name?.trim()) return res.status(400).json({ error: 'Your name is required' });
    if (!EMAIL_RE.test(b.email || '')) return res.status(400).json({ error: 'Enter a valid email address' });
    if (!b.phone?.trim()) return res.status(400).json({ error: 'Phone number is required' });
    if (b.citySlug && !cityBySlug(b.citySlug)) return res.status(400).json({ error: 'Choose a valid city' });
    if (b.hotelSlug && !hotelBySlug(b.hotelSlug)) return res.status(400).json({ error: 'Choose a valid hotel' });
    const auth = authUser(req);
    const record = await store.insert('requests', {
      id: requestId(b.kind), kind: b.kind, userId: auth?.sub || '',
      name: b.name.trim(), email: b.email.trim().toLowerCase(), phone: b.phone.trim(),
      company: (b.company || '').trim(), eventType: (b.eventType || '').trim(),
      citySlug: b.citySlug || '', hotelSlug: b.hotelSlug || '',
      date: b.date || '', guests: Number(b.guests) || 0, roomsCount: Number(b.roomsCount) || 0,
      budgetUsd: Number(b.budgetUsd) || 0, details: (b.details || '').trim(),
      lang: b.lang === 'bn' ? 'bn' : 'en', status: 'new', createdAt: nowIso(),
    });
    await queueEmail(store, {
      to: record.email, lang: record.lang, template: record.kind, relatedId: record.id,
      data: { name: record.name, requestId: record.id },
    });
    await queueEmail(store, {
      to: process.env.SUPPORT_EMAIL || '34sh.shantaislam@gmail.com', lang: 'en',
      template: 'contact', relatedId: record.id,
      data: {
        name: record.name, email: record.email,
        subject: `${record.kind} request ${record.id}`,
        message: `${record.company || record.eventType} · ${record.citySlug} · ${record.date} · `
          + `${record.guests} guests · ${record.roomsCount} rooms · budget $${record.budgetUsd}
${record.details}`,
      },
    });
    return res.status(201).json({
      request: record,
      note: 'Request received. We reply by email with a tailored quote, usually within one working day.',
    });
  }));

  app.get('/api/admin/requests', requireStaff(store, ['admin', 'manager', 'support']), wrap(async (req, res) => {
    const rows = (await store.find('requests',
      (r) => !req.query.kind || r.kind === req.query.kind))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json(rows);
  }));

  app.patch('/api/admin/requests/:id', requireStaff(store, ['admin', 'manager', 'support']), wrap(async (req, res) => {
    const status = req.body?.status;
    if (!['new', 'quoted', 'confirmed', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = await store.update('requests', req.params.id, { status });
    if (!updated) return res.status(404).json({ error: 'Request not found' });
    return res.json({ request: updated });
  }));

  // ---------- Admin dashboard ----------
  const sum = (rows, key) => Math.round(rows.reduce((s, r) => s + (Number(r[key]) || 0), 0) * 100) / 100;

  app.get('/api/admin/me', staffOnly, (req, res) => res.json({ staff: req.staff }));

  app.get('/api/admin/dashboard', staffOnly, wrap(async (req, res) => {
    const staff = req.staff;
    const bookings = scoped(staff, await store.find('bookings'));
    const bookingIds = new Set(bookings.map((b) => b.id));
    const payments = (await store.find('payments')).filter((p) => bookingIds.has(p.bookingId));
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const byStatus = {};
    for (const b of bookings) byStatus[b.status] = (byStatus[b.status] || 0) + 1;
    const canSeeUsers = ['admin', 'manager'].includes(staff.role);
    const catalog = await publicCatalog(store);
    const liveHotels = staff.hotelSlugs
      ? catalog.hotels.filter((h) => staff.hotelSlugs.includes(h.slug)) : catalog.hotels;
    const liveSlugs = new Set(liveHotels.map((h) => h.slug));
    return res.json({
      staff,
      totals: {
        bookings: bookings.length,
        byStatus,
        confirmed: byStatus.confirmed || 0,
        pendingPayment: byStatus.pending_payment || 0,
        cancelled: byStatus.cancelled || 0,
        verifiedAdvanceUsd: sum(payments.filter((p) => p.status === 'verified'), 'amountUsd'),
        pendingAdvanceUsd: sum(payments.filter((p) => p.status === 'pending_verification'), 'amountUsd'),
        pendingPayments: payments.filter((p) => p.status === 'pending_verification').length,
        dueAtCheckinUsd: sum(active, 'dueAtCheckinUsd'),
        confirmedDueUsd: sum(bookings.filter((b) => b.status === 'confirmed'), 'dueAtCheckinUsd'),
        revenueUsd: sum(active, 'totalUsd'),
        refundsPendingUsd: sum(bookings.filter((b) => b.refundStatus === 'pending'), 'refundUsd'),
        users: canSeeUsers ? (await store.find('users')).length : null,
        liveHotels: liveHotels.length,
        liveRooms: catalog.rooms.filter((r) => liveSlugs.has(r.hotelSlug)).length,
        cities: catalog.cities.length,
        openRequests: staff.hotelSlugs ? null
          : (await store.find('requests', (r) => r.status === 'new')).length,
        waitingWaitlist: scoped(staff, await store.find('waitlist', (x) => x.status === 'waiting')).length,
        openChats: ['admin', 'manager', 'support'].includes(staff.role)
          ? (await store.find('chatThreads', (t) => t.status === 'open')).length : null,
        unreadChats: ['admin', 'manager', 'support'].includes(staff.role)
          ? (await store.find('chatThreads')).reduce((s, t) => s + (t.unreadStaff || 0), 0) : null,
      },
      recentBookings: bookings
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .slice(0, 10).map(publicBooking),
      bdtRate: BDT_RATE(),
    });
  }));

  app.get('/api/admin/bookings', staffOnly, wrap(async (req, res) => {
    const q = String(req.query.q || '').toLowerCase();
    let rows = scoped(req.staff, await store.find('bookings'));
    if (req.query.status) rows = rows.filter((b) => b.status === req.query.status);
    if (req.query.hotel) rows = rows.filter((b) => b.hotelSlug === req.query.hotel);
    if (q) {
      rows = rows.filter((b) => [b.id, b.guestName, b.guestEmail, b.hotelSlug]
        .some((v) => String(v || '').toLowerCase().includes(q)));
    }
    rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json(rows.slice(0, 500).map(publicBooking));
  }));

  // ---------- Hotel / room / city management ----------
  const catalogEditors = requireStaff(store, ['admin', 'manager', 'hotel-manager']);
  const numOrUndef = (v, min, max) => {
    if (v === undefined || v === null || v === '') return undefined;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max) {
      throw Object.assign(new Error(`Value must be between ${min} and ${max}`), { status: 400 });
    }
    return n;
  };

  app.get('/api/admin/catalog', catalogEditors, wrap(async (req, res) => {
    const catalog = await adminCatalog(store);
    if (!req.staff.hotelSlugs) return res.json(catalog);
    const mine = new Set(req.staff.hotelSlugs);
    return res.json({
      cities: catalog.cities,
      hotels: catalog.hotels.filter((h) => mine.has(h.slug)),
      rooms: catalog.rooms.filter((r) => mine.has(r.hotelSlug)),
    });
  }));

  app.patch('/api/admin/catalog/cities/:slug', requireStaff(store, ['admin', 'manager']),
    wrap(async (req, res) => {
      if (!cityBySlug(req.params.slug)) return res.status(404).json({ error: 'City not found' });
      const patch = {};
      if (req.body?.live !== undefined) patch.live = Boolean(req.body.live);
      if (req.body?.taglineEn !== undefined) patch.taglineEn = String(req.body.taglineEn).trim();
      if (req.body?.taglineBn !== undefined) patch.taglineBn = String(req.body.taglineBn).trim();
      await upsertOverride(store, `city:${req.params.slug}`, patch);
      const catalog = await adminCatalog(store);
      return res.json({ city: catalog.cities.find((c) => c.slug === req.params.slug) });
    }));

  app.patch('/api/admin/catalog/hotels/:slug', catalogEditors, wrap(async (req, res) => {
    const hotel = hotelBySlug(req.params.slug);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    if (!inScope(req.staff, hotel.slug)) {
      return res.status(403).json({ error: 'You can only manage your own hotel.' });
    }
    const patch = {};
    if (req.body?.live !== undefined) patch.live = Boolean(req.body.live);
    if (req.body?.discountPct !== undefined) {
      patch.discountPct = req.body.discountPct === null ? null : numOrUndef(req.body.discountPct, 0, 90);
    }
    await upsertOverride(store, `hotel:${hotel.slug}`, patch);
    const catalog = await adminCatalog(store);
    return res.json({ hotel: catalog.hotels.find((h) => h.slug === hotel.slug) });
  }));

  app.patch('/api/admin/catalog/rooms/:id', catalogEditors, wrap(async (req, res) => {
    const room = rooms.find((r) => r.id === req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    if (!inScope(req.staff, room.hotelSlug)) {
      return res.status(403).json({ error: 'You can only manage rooms of your own hotel.' });
    }
    const patch = {};
    if (req.body?.live !== undefined) patch.live = Boolean(req.body.live);
    if (req.body?.priceUsd !== undefined) {
      patch.priceUsd = req.body.priceUsd === null ? null : numOrUndef(req.body.priceUsd, 1, 100000);
    }
    if (req.body?.discountPct !== undefined) {
      patch.discountPct = req.body.discountPct === null ? null : numOrUndef(req.body.discountPct, 0, 90);
    }
    if (req.body?.availableRooms !== undefined) {
      patch.availableRooms = Math.round(numOrUndef(req.body.availableRooms, 0, 500));
    }
    await upsertOverride(store, `room:${room.id}`, patch);
    const catalog = await adminCatalog(store);
    return res.json({ room: catalog.rooms.find((r) => r.id === room.id) });
  }));

  // ---------- Staff roles & hotel managers ----------
  const cleanHotelSlugs = (value) => [...new Set((Array.isArray(value) ? value : [])
    .filter((slug) => hotelBySlug(slug)))].slice(0, 62);

  app.get('/api/admin/users', adminManager, wrap(async (req, res) => {
    const users = (await store.find('users'))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json(users.map(publicUser));
  }));

  app.get('/api/admin/staff', adminManager, wrap(async (req, res) => {
    const users = await store.find('users', (u) => u.role && u.role !== 'guest');
    const invites = (await store.find('staffInvites'))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json({ staff: users.map(publicUser), invites });
  }));

  app.post('/api/admin/staff/invite', adminOnly, wrap(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = req.body?.role;
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address' });
    if (!['admin', 'manager', 'support', 'hotel-manager'].includes(role)) {
      return res.status(400).json({ error: 'Choose a staff role' });
    }
    const hotelSlugs = role === 'hotel-manager' ? cleanHotelSlugs(req.body?.hotelSlugs) : [];
    if (role === 'hotel-manager' && hotelSlugs.length === 0) {
      return res.status(400).json({ error: 'Assign at least one hotel to a hotel manager' });
    }
    const existingUser = await store.findOne('users', (u) => u.email === email);
    if (existingUser) {
      const updated = await store.update('users', existingUser.id, { role, hotelSlugs });
      return res.json({
        applied: 'existing-account', user: publicUser(updated),
        note: 'This email already has an account, so the role applies immediately.',
      });
    }
    const pending = await store.findOne('staffInvites',
      (i) => i.email === email && i.status === 'invited');
    if (pending) {
      const updated = await store.update('staffInvites', pending.id, { role, hotelSlugs });
      return res.json({ applied: 'invite-updated', invite: updated });
    }
    const invite = await store.insert('staffInvites', {
      id: newId('invite'), email, role, hotelSlugs, status: 'invited',
      invitedBy: req.staff.email, createdAt: nowIso(),
    });
    await queueEmail(store, {
      to: email, lang: 'en', template: 'contact', relatedId: invite.id,
      data: {
        name: email, email, subject: 'Your StayLantern staff access',
        message: `You have been invited as ${role} on StayLantern. `
          + 'Sign up with this email address and your staff access activates automatically.',
      },
    });
    return res.status(201).json({
      applied: 'invited', invite,
      note: 'Invite saved. It activates automatically when this email signs up. '
        + 'Email delivery follows the SMTP setup — share the signup link directly too.',
    });
  }));

  app.patch('/api/admin/staff/:userId', adminOnly, wrap(async (req, res) => {
    const user = await store.findOne('users', (u) => u.id === req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const role = req.body?.role ?? user.role;
    if (!['guest', 'admin', 'manager', 'support', 'hotel-manager'].includes(role)) {
      return res.status(400).json({ error: 'Choose a valid role' });
    }
    if (req.staff.userId === user.id && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin access.' });
    }
    const hotelSlugs = role === 'hotel-manager'
      ? cleanHotelSlugs(req.body?.hotelSlugs ?? user.hotelSlugs) : [];
    if (role === 'hotel-manager' && hotelSlugs.length === 0) {
      return res.status(400).json({ error: 'Assign at least one hotel to a hotel manager' });
    }
    const updated = await store.update('users', user.id, { role, hotelSlugs });
    return res.json({ user: publicUser(updated) });
  }));

  app.patch('/api/admin/staff/invites/:id', adminOnly, wrap(async (req, res) => {
    if (req.body?.status !== 'revoked') return res.status(400).json({ error: 'Only revoking is supported' });
    const invite = await store.findOne('staffInvites', (i) => i.id === req.params.id);
    if (!invite) return res.status(404).json({ error: 'Invite not found' });
    if (invite.status === 'claimed') {
      return res.status(409).json({ error: 'Invite already claimed — change the user role instead.' });
    }
    const updated = await store.update('staffInvites', invite.id, { status: 'revoked' });
    return res.json({ invite: updated });
  }));

  // ---------- Offers engine (admin) ----------
  app.get('/api/admin/offers', adminManager, wrap(async (req, res) => {
    const rows = await ensureOffers(store);
    return res.json(rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))));
  }));

  const offerPatch = (body, existing = {}) => {
    const merged = normalizeOffer({ ...existing, ...body, id: existing.id });
    if (!/^[A-Z0-9_-]{3,32}$/.test(merged.code)) {
      throw Object.assign(new Error('Code must be 3–32 letters, numbers, - or _'), { status: 400 });
    }
    if (!OFFER_TYPES.includes(merged.type)) {
      throw Object.assign(new Error('Choose an offer type'), { status: 400 });
    }
    if (!(merged.pct > 0 && merged.pct <= 90)) {
      throw Object.assign(new Error('Discount must be between 1% and 90%'), { status: 400 });
    }
    if (!merged.titleEn.trim()) {
      throw Object.assign(new Error('English title is required'), { status: 400 });
    }
    if (merged.validFrom > merged.validTill) {
      throw Object.assign(new Error('Start date must be before the expiry date'), { status: 400 });
    }
    if (merged.citySlug && !cityBySlug(merged.citySlug)) {
      throw Object.assign(new Error('Choose a valid city'), { status: 400 });
    }
    if (merged.hotelSlug && !hotelBySlug(merged.hotelSlug)) {
      throw Object.assign(new Error('Choose a valid hotel'), { status: 400 });
    }
    return merged;
  };

  app.post('/api/admin/offers', adminManager, wrap(async (req, res) => {
    const rows = await ensureOffers(store);
    const offer = offerPatch(req.body || {});
    if (rows.some((o) => o.code === offer.code)) {
      return res.status(409).json({ error: `Code ${offer.code} already exists` });
    }
    const created = await store.insert('offers', { ...offer, usedCount: 0 });
    return res.status(201).json({ offer: created });
  }));

  app.patch('/api/admin/offers/:id', adminManager, wrap(async (req, res) => {
    const rows = await ensureOffers(store);
    const existing = rows.find((o) => o.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Offer not found' });
    const offer = offerPatch(req.body || {}, existing);
    if (rows.some((o) => o.id !== existing.id && o.code === offer.code)) {
      return res.status(409).json({ error: `Code ${offer.code} already exists` });
    }
    const updated = await store.update('offers', existing.id, { ...offer, usedCount: existing.usedCount });
    return res.json({ offer: updated });
  }));

  app.delete('/api/admin/offers/:id', adminManager, wrap(async (req, res) => {
    await ensureOffers(store);
    const removed = await store.remove('offers', req.params.id);
    if (!removed) return res.status(404).json({ error: 'Offer not found' });
    return res.json({ ok: true });
  }));

  // ---------- Live chat: guest widget + support inbox ----------
  // Guests get a per-thread token (only its hash is stored); logged-in users
  // own their threads by account. Polling keeps it simple and free-hosting
  // friendly — no websocket server needed.
  const chatStaff = requireStaff(store, ['admin', 'manager', 'support']);
  const hashToken = (t) => crypto.createHash('sha256').update(String(t || '')).digest('hex');
  const publicThread = (t) => (t ? {
    id: t.id, guestName: t.guestName, guestEmail: t.guestEmail, lang: t.lang,
    status: t.status, unreadStaff: t.unreadStaff || 0, unreadGuest: t.unreadGuest || 0,
    lastMessageAt: t.lastMessageAt, createdAt: t.createdAt,
  } : null);
  async function threadForGuest(req) {
    const thread = await store.findOne('chatThreads', (t) => t.id === req.params.id);
    if (!thread) return null;
    const auth = authUser(req);
    if (auth && thread.userId && thread.userId === auth.sub) return thread;
    const token = req.body?.guestToken || req.query?.guestToken || req.headers['x-chat-token'];
    if (token && hashToken(token) === thread.guestTokenHash) return thread;
    return null;
  }
  async function addChatMessage(thread, sender, senderName, body) {
    const message = await store.insert('chatMessages', {
      id: newId('msg'), threadId: thread.id, sender, senderName,
      body: body.trim().slice(0, 1000), createdAt: nowIso(),
    });
    await store.update('chatThreads', thread.id, {
      lastMessageAt: message.createdAt,
      status: 'open',
      unreadStaff: sender === 'guest' ? (thread.unreadStaff || 0) + 1 : thread.unreadStaff || 0,
      unreadGuest: sender === 'staff' ? (thread.unreadGuest || 0) + 1 : thread.unreadGuest || 0,
    });
    return message;
  }

  app.post('/api/chat/threads', wrap(async (req, res) => {
    const { name, email, message, lang } = req.body || {};
    if (email && !EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address' });
    if (!message?.trim()) return res.status(400).json({ error: 'Write a message to start the chat' });
    const auth = authUser(req);
    const guestToken = crypto.randomBytes(24).toString('hex');
    const thread = await store.insert('chatThreads', {
      id: newId('chat'),
      guestName: (name || auth?.name || 'Guest').trim(),
      guestEmail: (email || auth?.email || '').trim().toLowerCase(),
      userId: auth?.sub || '', lang: lang === 'bn' ? 'bn' : 'en',
      status: 'open', guestTokenHash: hashToken(guestToken),
      unreadStaff: 0, unreadGuest: 0, lastMessageAt: nowIso(), createdAt: nowIso(),
    });
    const first = await addChatMessage(thread, 'guest', thread.guestName, message);
    const fresh = await store.findOne('chatThreads', (t) => t.id === thread.id);
    return res.status(201).json({ thread: publicThread(fresh), guestToken, messages: [first] });
  }));

  app.get('/api/chat/threads/:id', wrap(async (req, res) => {
    const thread = await threadForGuest(req);
    if (!thread) return res.status(404).json({ error: 'Chat not found' });
    const messages = (await store.find('chatMessages', (m) => m.threadId === thread.id))
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    if (req.query.peek !== '1' && thread.unreadGuest) {
      await store.update('chatThreads', thread.id, { unreadGuest: 0 });
      thread.unreadGuest = 0;
    }
    return res.json({ thread: publicThread(thread), messages });
  }));

  app.post('/api/chat/threads/:id/messages', wrap(async (req, res) => {
    const thread = await threadForGuest(req);
    if (!thread) return res.status(404).json({ error: 'Chat not found' });
    if (!req.body?.body?.trim()) return res.status(400).json({ error: 'Write a message first' });
    const message = await addChatMessage(thread, 'guest', thread.guestName, req.body.body);
    const fresh = await store.findOne('chatThreads', (t) => t.id === thread.id);
    return res.status(201).json({ thread: publicThread(fresh), message });
  }));

  app.get('/api/admin/chat', chatStaff, wrap(async (req, res) => {
    let rows = await store.find('chatThreads');
    if (req.query.status) rows = rows.filter((t) => t.status === req.query.status);
    rows.sort((a, b) => String(b.lastMessageAt).localeCompare(String(a.lastMessageAt)));
    const threads = [];
    for (const t of rows.slice(0, 200)) {
      const messages = await store.find('chatMessages', (m) => m.threadId === t.id);
      const last = messages.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).at(-1);
      threads.push({ ...publicThread(t), lastMessage: last?.body || '', messageCount: messages.length });
    }
    return res.json({
      threads,
      unreadTotal: rows.reduce((s, t) => s + (t.unreadStaff || 0), 0),
      openCount: rows.filter((t) => t.status === 'open').length,
    });
  }));

  app.get('/api/admin/chat/:id', chatStaff, wrap(async (req, res) => {
    const thread = await store.findOne('chatThreads', (t) => t.id === req.params.id);
    if (!thread) return res.status(404).json({ error: 'Chat not found' });
    const messages = (await store.find('chatMessages', (m) => m.threadId === thread.id))
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    if (thread.unreadStaff) {
      await store.update('chatThreads', thread.id, { unreadStaff: 0 });
      thread.unreadStaff = 0;
    }
    return res.json({ thread: publicThread(thread), messages });
  }));

  app.post('/api/admin/chat/:id/messages', chatStaff, wrap(async (req, res) => {
    const thread = await store.findOne('chatThreads', (t) => t.id === req.params.id);
    if (!thread) return res.status(404).json({ error: 'Chat not found' });
    if (!req.body?.body?.trim()) return res.status(400).json({ error: 'Write a reply first' });
    const message = await addChatMessage(thread, 'staff',
      req.staff.name || 'StayLantern Support', req.body.body);
    await store.update('chatThreads', thread.id, { unreadStaff: 0 });
    const fresh = await store.findOne('chatThreads', (t) => t.id === thread.id);
    return res.status(201).json({ thread: publicThread(fresh), message });
  }));

  app.patch('/api/admin/chat/:id', chatStaff, wrap(async (req, res) => {
    if (!['open', 'closed'].includes(req.body?.status)) {
      return res.status(400).json({ error: 'Status must be open or closed' });
    }
    const updated = await store.update('chatThreads', req.params.id, { status: req.body.status });
    if (!updated) return res.status(404).json({ error: 'Chat not found' });
    return res.json({ thread: publicThread(updated) });
  }));

  // ---------- City-guide editor ----------
  app.get('/api/admin/guides', adminManager, wrap(async (req, res) => {
    const rows = await ensureGuides(store);
    return res.json(rows.sort((a, b) => a.slug.localeCompare(b.slug)));
  }));

  app.get('/api/admin/guides/:slug', adminManager, wrap(async (req, res) => {
    const guide = (await ensureGuides(store)).find((g) => g.slug === req.params.slug);
    if (!guide) return res.status(404).json({ error: 'Guide not found' });
    return res.json({ guide });
  }));

  app.patch('/api/admin/guides/:slug', adminManager, wrap(async (req, res) => {
    const existing = (await ensureGuides(store)).find((g) => g.slug === req.params.slug);
    if (!existing) return res.status(404).json({ error: 'Guide not found' });
    const body = req.body || {};
    const toParagraphs = (v) => (Array.isArray(v) ? v : String(v || '').split(/\n\s*\n/))
      .map((p) => String(p).trim()).filter(Boolean).slice(0, 30);
    const patch = { updatedAt: nowIso() };
    for (const key of ['titleEn', 'titleBn', 'taglineEn', 'taglineBn', 'bestTimeEn', 'bestTimeBn']) {
      if (body[key] !== undefined) patch[key] = String(body[key]).trim();
    }
    if (body.bodyEn !== undefined) patch.bodyEn = toParagraphs(body.bodyEn);
    if (body.bodyBn !== undefined) patch.bodyBn = toParagraphs(body.bodyBn);
    if (body.status !== undefined) {
      if (!['draft', 'published'].includes(body.status)) {
        return res.status(400).json({ error: 'Status must be draft or published' });
      }
      patch.status = body.status;
    }
    const merged = normalizeGuide({ ...existing, ...patch });
    if (merged.status === 'published'
      && (!merged.titleEn || !merged.titleBn || !merged.bodyEn.length || !merged.bodyBn.length)) {
      return res.status(400).json({
        error: 'A published guide needs EN and BN titles and body text. Save as draft first.',
      });
    }
    const updated = await store.update('guides', existing.id, patch);
    return res.json({ guide: normalizeGuide(updated) });
  }));

  // ---------- Analytics + CSV export ----------
  const analyticsStaff = requireStaff(store, ['admin', 'manager', 'hotel-manager']);

  app.get('/api/admin/analytics', analyticsStaff, wrap(async (req, res) => {
    const days = Math.max(7, Math.min(365, Number(req.query.days) || 30));
    const bookings = scoped(req.staff, await store.find('bookings'));
    const bookingIds = new Set(bookings.map((b) => b.id));
    const payments = (await store.find('payments')).filter((p) => bookingIds.has(p.bookingId));
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const series = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const date = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      const dayBookings = bookings.filter((b) => String(b.createdAt).slice(0, 10) === date);
      const dayVerified = payments.filter((p) => p.status === 'verified'
        && String(p.verifiedAt || '').slice(0, 10) === date);
      series.push({
        date,
        bookings: dayBookings.length,
        revenueUsd: sum(dayBookings.filter((b) => b.status !== 'cancelled'), 'totalUsd'),
        verifiedAdvanceUsd: sum(dayVerified, 'amountUsd'),
      });
    }
    const group = (rows, keyOf, labelOf) => {
      const map = new Map();
      for (const row of rows) {
        const key = keyOf(row);
        if (!map.has(key)) map.set(key, { key, label: labelOf(row), bookings: 0, revenueUsd: 0 });
        const entry = map.get(key);
        entry.bookings += 1;
        entry.revenueUsd = Math.round((entry.revenueUsd + (row.totalUsd || 0)) * 100) / 100;
      }
      return [...map.values()].sort((a, b) => b.revenueUsd - a.revenueUsd);
    };
    const byStatus = {};
    for (const b of bookings) byStatus[b.status] = (byStatus[b.status] || 0) + 1;
    const byPayment = {};
    for (const p of payments) {
      byPayment[p.method] = byPayment[p.method] || { count: 0, verifiedUsd: 0 };
      byPayment[p.method].count += 1;
      if (p.status === 'verified') byPayment[p.method].verifiedUsd += p.amountUsd || 0;
    }
    return res.json({
      days, series, byStatus, byPayment,
      byCity: group(active, (b) => hotelBySlug(b.hotelSlug)?.citySlug || '',
        (b) => cityBySlug(hotelBySlug(b.hotelSlug)?.citySlug)?.name || '').slice(0, 10),
      byHotel: group(active, (b) => b.hotelSlug,
        (b) => hotelBySlug(b.hotelSlug)?.name || b.hotelSlug).slice(0, 10),
      totals: {
        bookings: bookings.length,
        revenueUsd: sum(active, 'totalUsd'),
        verifiedAdvanceUsd: sum(payments.filter((p) => p.status === 'verified'), 'amountUsd'),
        dueAtCheckinUsd: sum(active, 'dueAtCheckinUsd'),
        refundsPendingUsd: sum(bookings.filter((b) => b.refundStatus === 'pending'), 'refundUsd'),
        roomNightsSold: active.reduce((s, b) => s + (b.nights || 0) * (b.roomsCount || 1), 0),
        avgBookingUsd: active.length ? Math.round((sum(active, 'totalUsd') / active.length) * 100) / 100 : 0,
        users: ['admin', 'manager'].includes(req.staff.role)
          ? (await store.find('users')).length : null,
      },
      gaConfigured: Boolean(process.env.GA_MEASUREMENT_ID),
      bdtRate: BDT_RATE(),
    });
  }));

  const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const sendCsv = (res, filename, header, rows) => {
    const body = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
    res.setHeader('content-type', 'text/csv; charset=utf-8');
    res.setHeader('content-disposition', `attachment; filename="${filename}"`);
    return res.send(`\uFEFF${body}\n`);
  };

  app.get('/api/admin/export/:kind', analyticsStaff, wrap(async (req, res) => {
    const kind = req.params.kind.replace(/\.csv$/, '');
    if (kind === 'users') {
      if (!['admin', 'manager'].includes(req.staff.role)) {
        return res.status(403).json({ error: 'Your role cannot export users.' });
      }
      const users = await store.find('users');
      return sendCsv(res, 'staylantern-users.csv',
        ['id', 'name', 'email', 'phone', 'role', 'provider', 'lang', 'joined'],
        users.map((u) => [u.id, u.name, u.email, u.phone, u.role || 'guest',
          u.provider || 'email', u.lang || 'en', u.createdAt || '']));
    }
    const bookings = scoped(req.staff, await store.find('bookings'))
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    if (kind === 'bookings') {
      return sendCsv(res, 'staylantern-bookings.csv',
        ['booking_id', 'created', 'guest_name', 'guest_email', 'guest_phone', 'hotel', 'city',
          'room_type', 'checkin', 'checkout', 'nights', 'guests', 'rooms', 'coupon',
          'subtotal_usd', 'discount_usd', 'total_usd', 'advance_usd', 'due_at_checkin_usd',
          'status', 'payment_status', 'refund_usd'],
        bookings.map((b) => {
          const hotel = hotelBySlug(b.hotelSlug);
          return [b.id, b.createdAt, b.guestName, b.guestEmail, b.guestPhone,
            hotel?.name || b.hotelSlug, cityBySlug(hotel?.citySlug)?.name || '',
            b.roomType, b.checkin, b.checkout, b.nights, b.guests, b.roomsCount,
            b.couponCode || '', b.subtotalUsd, b.discountUsd, b.totalUsd, b.advanceUsd,
            b.dueAtCheckinUsd, b.status, b.paymentStatus, b.refundUsd || 0];
        }));
    }
    if (kind === 'revenue') {
      const payments = await store.find('payments');
      const verifiedByBooking = new Map(payments.filter((p) => p.status === 'verified')
        .map((p) => [p.bookingId, p.amountUsd]));
      const byDay = new Map();
      for (const b of bookings.filter((x) => x.status !== 'cancelled')) {
        const date = String(b.createdAt).slice(0, 10);
        if (!byDay.has(date)) {
          byDay.set(date, { date, bookings: 0, totalUsd: 0, advanceUsd: 0, verifiedAdvanceUsd: 0, dueUsd: 0 });
        }
        const row = byDay.get(date);
        row.bookings += 1;
        row.totalUsd += b.totalUsd || 0;
        row.advanceUsd += b.advanceUsd || 0;
        row.verifiedAdvanceUsd += verifiedByBooking.get(b.id) || 0;
        row.dueUsd += b.dueAtCheckinUsd || 0;
      }
      const rows = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
      return sendCsv(res, 'staylantern-revenue.csv',
        ['date', 'bookings', 'booking_value_usd', 'advance_due_usd',
          'verified_advance_usd', 'due_at_checkin_usd'],
        rows.map((r) => [r.date, r.bookings, r.totalUsd.toFixed(2), r.advanceUsd.toFixed(2),
          r.verifiedAdvanceUsd.toFixed(2), r.dueUsd.toFixed(2)]));
    }
    return res.status(404).json({ error: 'Export must be bookings, users or revenue' });
  }));

  // __FEATURE_ROUTES__

  // ---------- Security config, activity log, backup ----------
  app.get('/api/security/config', (req, res) => res.json({
    ...captchaConfig(),
    honeypot: true,
    rateLimits: true,
    note: 'Captcha activates when its secret key is set; until then honeypot + rate limits guard the forms.',
  }));

  app.get('/api/admin/activity', adminManager, wrap(async (req, res) => {
    const limit = Math.max(1, Math.min(500, Number(req.query.limit) || 200));
    const rows = (await store.find('activityLog',
      (r) => !req.query.action || r.action === req.query.action))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return res.json({ total: rows.length, activity: rows.slice(0, limit) });
  }));

  app.get('/api/admin/backup', adminOnly, wrap(async (req, res) => {
    const backup = await buildBackup(store);
    res.setHeader('content-disposition',
      `attachment; filename="staylantern-backup-${backup.exportedAt.slice(0, 10)}.json"`);
    return res.json(backup);
  }));

  // ---------- Contact ----------
  app.post('/api/contact', wrap(async (req, res) => {
    await verifyCaptcha(req);
    const { name, email, subject, message, lang } = req.body || {};
    if (!name?.trim() || !message?.trim()) return res.status(400).json({ error: 'Name and message are required' });
    if (!EMAIL_RE.test(email || '')) return res.status(400).json({ error: 'Valid email is required' });
    await queueEmail(store, {
      to: process.env.SUPPORT_EMAIL || '34sh.shantaislam@gmail.com', lang: 'en', template: 'contact',
      data: { name: name.trim(), email: email.trim(), subject: (subject || '').trim(), message: message.trim() },
      relatedId: email.trim(),
    });
    return res.status(201).json({
      ok: true, status: 'queued',
      note: 'Message queued. We reply by email, usually within one working day.',
      lang: lang === 'bn' ? 'bn' : 'en',
    });
  }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  return app;
}
