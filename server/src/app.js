import express from 'express';
import cors from 'cors';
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

export const BDT_RATE = () => Number(process.env.BDT_RATE || 120);
const nowIso = () => new Date().toISOString();
const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong. Please try again.' });
});

export function createApp(store = memoryStore(), { dbReady = false } = {}) {
  const app = express();
  const origins = (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors(origins.length ? { origin: origins } : {}));
  app.use(express.json({ limit: '100kb' }));
  app.locals.store = store;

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
  app.get('/api/cities', (req, res) => res.json(cities));
  app.get('/api/cities/:slug', (req, res) => {
    const city = cityBySlug(req.params.slug);
    if (!city) return res.status(404).json({ error: 'City not found' });
    return res.json({ ...city, hotels: hotelsInCity(city.slug), guide: guides.find((g) => g.slug === city.slug) });
  });
  app.get('/api/hotels', (req, res) => res.json(searchHotels(parseFilters(req.query))));
  app.get('/api/search', (req, res) => {
    const results = searchHotels(parseFilters(req.query));
    res.json({ total: results.length, checkin: req.query.checkin || null, checkout: req.query.checkout || null, hotels: results });
  });
  app.get('/api/hotels/:id', wrap(async (req, res) => {
    const hotel = hotelBySlug(req.params.id) || hotels.find((h) => h.id === req.params.id);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    const own = await store.find('reviews', (r) => r.hotelSlug === hotel.slug);
    return res.json({
      ...hotel,
      city: cityBySlug(hotel.citySlug),
      rooms: roomsForHotel(hotel.slug),
      reviews: [...own, ...reviewsForHotel(hotel.slug)],
      similar: hotelsInCity(hotel.citySlug).filter((h) => h.slug !== hotel.slug),
      policy: POLICY,
    });
  }));
  app.get('/api/rooms', (req, res) => res.json(req.query.hotel ? roomsForHotel(req.query.hotel) : rooms));
  app.get('/api/reviews', wrap(async (req, res) => {
    const own = await store.find('reviews', (r) => !req.query.hotel || r.hotelSlug === req.query.hotel);
    const seed = req.query.hotel ? reviewsForHotel(req.query.hotel) : reviews;
    res.json([...own, ...seed]);
  }));
  app.get('/api/offers', (req, res) => res.json(offers));
  app.get('/api/guides', (req, res) => res.json(guides));
  app.get('/api/guides/:slug', (req, res) => {
    const guide = guides.find((g) => g.slug === req.params.slug);
    if (!guide) return res.status(404).json({ error: 'Guide not found' });
    return res.json(guide);
  });

  // ---------- Auth ----------
  app.get('/api/auth/config', (req, res) => res.json({
    ...socialConfig(),
    note: 'Google/Facebook sign-in activates when GOOGLE_CLIENT_ID / FACEBOOK_APP_ID are set on the server.',
  }));

  async function issueSession(res, user, status = 200) {
    return res.status(status).json({ token: signToken(user), user: publicUser(user) });
  }

  app.post('/api/auth/signup', wrap(async (req, res) => {
    const { name, email, phone, password, lang } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ error: 'Your name is required' });
    if (!EMAIL_RE.test(email || '')) return res.status(400).json({ error: 'Enter a valid email address' });
    if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    const cleanEmail = email.trim().toLowerCase();
    if (await store.findOne('users', (u) => u.email === cleanEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }
    const user = await store.insert('users', {
      id: newId('user'), name: name.trim(), email: cleanEmail, phone: (phone || '').trim(),
      passwordHash: hashPassword(password), provider: 'email',
      lang: lang === 'bn' ? 'bn' : 'en', role: 'guest', createdAt: nowIso(),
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
      user = await store.insert('users', {
        id: newId('user'), name: profile.name, email: profile.email, phone: '',
        passwordHash: '', provider, providerId: profile.providerId,
        lang: req.body?.lang === 'bn' ? 'bn' : 'en', role: 'guest', createdAt: nowIso(),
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

  // __FEATURE_ROUTES__

  // ---------- Contact ----------
  app.post('/api/contact', wrap(async (req, res) => {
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
