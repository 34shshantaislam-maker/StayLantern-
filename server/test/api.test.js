import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.ADMIN_TOKEN = 'test-admin-token';
process.env.JWT_SECRET = 'test-secret';
delete process.env.GOOGLE_CLIENT_ID;
delete process.env.FACEBOOK_APP_ID;
delete process.env.SMTP_HOST;

const { createApp } = await import('../src/app.js');
const { memoryStore } = await import('../src/store.js');
const { renderEmail } = await import('../src/email.js');
const { hotels, roomsForHotel } = await import('../../shared/seed.js');

const store = memoryStore();
const server = createApp(store).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
after(() => server.close());

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
async function req(path, { method = 'GET', body, token, admin } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(admin ? { 'x-admin-token': admin } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const dhaka = hotels.find((h) => h.citySlug === 'dhaka');
const dubai = hotels.find((h) => h.citySlug === 'dubai');
let token; let userEmail = 'guest@example.com';

before(async () => {
  const r = await req('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Test Guest', email: userEmail, phone: '01568244774', password: 'password123' },
  });
  assert.equal(r.status, 201);
  token = r.data.token;
});

test('health reports catalog counts', async () => {
  const r = await req('/api/health');
  assert.equal(r.data.counts.cities, 25);
  assert.equal(r.data.counts.hotels, 62);
  assert.equal(r.data.counts.rooms, 248);
});

test('auth: profile, duplicate signup, wrong password, protected route', async () => {
  const me = await req('/api/auth/me', { token });
  assert.equal(me.data.user.email, userEmail);
  const patch = await req('/api/auth/me', { method: 'PATCH', token, body: { name: 'Test Guest Jr' } });
  assert.equal(patch.data.user.name, 'Test Guest Jr');
  const dup = await req('/api/auth/signup', {
    method: 'POST', body: { name: 'X', email: userEmail, password: 'password123' },
  });
  assert.equal(dup.status, 409);
  const wrong = await req('/api/auth/login', {
    method: 'POST', body: { email: userEmail, password: 'wrong-password' },
  });
  assert.equal(wrong.status, 401);
  const noAuth = await req('/api/my/bookings');
  assert.equal(noAuth.status, 401);
});

test('social login is honestly pending without app IDs', async () => {
  const cfg = await req('/api/auth/config');
  assert.equal(cfg.data.google, false);
  assert.equal(cfg.data.facebook, false);
  const g = await req('/api/auth/google', { method: 'POST', body: { idToken: 'x' } });
  assert.equal(g.status, 503);
});

test('quote math: nights, tax included, 20/80 split, coupon', async () => {
  const room = roomsForHotel(dhaka.slug)[0];
  const r = await req('/api/bookings/quote', {
    method: 'POST',
    body: {
      hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(30), checkout: day(33),
      guests: 2, roomsCount: 2, couponCode: 'FAMILY10',
    },
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.nights, 3);
  assert.equal(r.data.subtotalUsd, room.priceUsd * 3 * 2);
  assert.equal(r.data.discountUsd, Math.round(r.data.subtotalUsd * 0.1 * 100) / 100);
  assert.equal(r.data.totalUsd, r.data.subtotalUsd - r.data.discountUsd);
  assert.ok(r.data.taxIncludedUsd > 0);
  assert.equal(r.data.advanceUsd, Math.round(r.data.totalUsd * 0.2 * 100) / 100);
  assert.equal(Math.round((r.data.advanceUsd + r.data.dueAtCheckinUsd) * 100) / 100, r.data.totalUsd);
  assert.equal(r.data.soldOut, false);
});

test('coupon rules enforced server-side', async () => {
  const bad = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(30), checkout: day(32), couponCode: 'NOPE' },
  });
  assert.equal(bad.status, 400);
  const wrongCity = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dubai.slug, roomType: 'deluxe', checkin: day(30), checkout: day(32), couponCode: 'BANGLA25' },
  });
  assert.equal(wrongCity.status, 400);
  const tooShort = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(30), checkout: day(31), couponCode: 'FAMILY10' },
  });
  assert.equal(tooShort.status, 400);
});

test('booking validation: past dates and too many guests', async () => {
  const past = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(-1), checkout: day(2) },
  });
  assert.equal(past.status, 400);
  const crowded = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(30), checkout: day(32), guests: 9, roomsCount: 1 },
  });
  assert.equal(crowded.status, 400);
});

async function makeBooking({ hotel = dhaka, roomType = 'deluxe', inDays = 30, nights = 2, roomsCount = 1, email = userEmail, auth = token } = {}) {
  const r = await req('/api/bookings', {
    method: 'POST', token: auth,
    body: {
      hotelSlug: hotel.slug, roomType, checkin: day(inDays), checkout: day(inDays + nights),
      guests: 2, roomsCount, guestName: 'Test Guest', guestEmail: email, guestPhone: '01568244774',
    },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.booking;
}

test('guest booking + lookup by ID and email', async () => {
  const booking = await makeBooking({ email: 'walkin@example.com', auth: undefined });
  assert.match(booking.id, /^SL-\d{8}-[A-Z2-9]{6}$/);
  assert.equal(booking.status, 'pending_payment');
  assert.equal(booking.paymentStatus, 'unpaid');
  const wrong = await req('/api/bookings/lookup', {
    method: 'POST', body: { bookingId: booking.id, email: 'other@example.com' },
  });
  assert.equal(wrong.status, 404);
  const right = await req('/api/bookings/lookup', {
    method: 'POST', body: { bookingId: booking.id, email: 'walkin@example.com' },
  });
  assert.equal(right.data.booking.id, booking.id);
});

test('payment submits as pending, never auto-paid; duplicate txn rejected', async () => {
  const booking = await makeBooking();
  const pay = await req(`/api/bookings/${booking.id}/payments`, {
    method: 'POST', token,
    body: { email: userEmail, method: 'bkash', txnId: '9HX7K2LMNP', payerRef: '01568244774' },
  });
  assert.equal(pay.status, 201);
  assert.equal(pay.data.payment.status, 'pending_verification');
  assert.equal(pay.data.booking.status, 'pending_payment');
  assert.equal(pay.data.booking.paymentStatus, 'pending_verification');
  const dup = await req(`/api/bookings/${booking.id}/payments`, {
    method: 'POST', token, body: { email: userEmail, method: 'card', txnId: '9HX7K2LMNP' },
  });
  assert.equal(dup.status, 409);
  // Review blocked before verification
  const review = await req('/api/reviews', {
    method: 'POST', token,
    body: { bookingId: booking.id, email: userEmail, rating: 9, text: 'Lovely stay, great breakfast.' },
  });
  assert.equal(review.status, 403);
  return booking;
});

test('admin verify confirms booking; review then publishes once', async () => {
  const booking = await makeBooking({ inDays: 40 });
  const pay = await req(`/api/bookings/${booking.id}/payments`, {
    method: 'POST', token, body: { email: userEmail, method: 'card', txnId: 'CARD-TXN-1', payerRef: '4242' },
  });
  const noAdmin = await req(`/api/admin/payments/${pay.data.payment.id}/verify`, { method: 'POST', body: {} });
  assert.equal(noAdmin.status, 403);
  const verified = await req(`/api/admin/payments/${pay.data.payment.id}/verify`, {
    method: 'POST', admin: 'test-admin-token', body: {},
  });
  assert.equal(verified.data.booking.status, 'confirmed');
  assert.equal(verified.data.booking.paymentStatus, 'verified');
  const review = await req('/api/reviews', {
    method: 'POST', token,
    body: { bookingId: booking.id, email: userEmail, rating: 9.5, text: 'Beautiful room and honest price.' },
  });
  assert.equal(review.status, 201);
  assert.equal(review.data.review.verified, true);
  const again = await req('/api/reviews', {
    method: 'POST', token,
    body: { bookingId: booking.id, email: userEmail, rating: 9, text: 'Second review attempt here.' },
  });
  assert.equal(again.status, 409);
  const hotel = await req(`/api/hotels/${dhaka.slug}`);
  assert.ok(hotel.data.reviews.some((r) => r.text.includes('honest price')));
});

test('admin reject returns booking to payable state', async () => {
  const booking = await makeBooking({ inDays: 50 });
  const pay = await req(`/api/bookings/${booking.id}/payments`, {
    method: 'POST', token, body: { email: userEmail, method: 'bkash', txnId: 'BADTXN123' },
  });
  const rejected = await req(`/api/admin/payments/${pay.data.payment.id}/reject`, {
    method: 'POST', admin: 'test-admin-token', body: { reason: 'Amount mismatch' },
  });
  assert.equal(rejected.data.payment.status, 'rejected');
  const lookup = await req('/api/bookings/lookup', {
    method: 'POST', body: { bookingId: booking.id, email: userEmail },
  });
  assert.equal(lookup.data.booking.paymentStatus, 'rejected');
  assert.equal(lookup.data.booking.status, 'pending_payment');
});

test('cancel 7+ days ahead refunds 80% of verified advance and restores rooms', async () => {
  const before = await req(`/api/availability?hotel=${dhaka.slug}&roomType=suite&checkin=${day(60)}&checkout=${day(62)}`);
  const suiteBefore = before.data.rooms.find((r) => r.roomType === 'suite').availableRooms;
  const booking = await makeBooking({ roomType: 'suite', inDays: 60 });
  const pay = await req(`/api/bookings/${booking.id}/payments`, {
    method: 'POST', token, body: { email: userEmail, method: 'card', txnId: 'CARD-TXN-2' },
  });
  await req(`/api/admin/payments/${pay.data.payment.id}/verify`, {
    method: 'POST', admin: 'test-admin-token', body: {},
  });
  const cancelled = await req(`/api/bookings/${booking.id}/cancel`, {
    method: 'POST', token, body: { email: userEmail },
  });
  assert.equal(cancelled.data.booking.status, 'cancelled');
  assert.equal(cancelled.data.booking.refundUsd,
    Math.round(booking.advanceUsd * 0.8 * 100) / 100);
  assert.equal(cancelled.data.booking.refundStatus, 'pending');
  const afterAvail = await req(`/api/availability?hotel=${dhaka.slug}&roomType=suite&checkin=${day(60)}&checkout=${day(62)}`);
  assert.equal(afterAvail.data.rooms.find((r) => r.roomType === 'suite').availableRooms, suiteBefore);
});

test('cancel inside 7 days refunds nothing', async () => {
  const booking = await makeBooking({ inDays: 3 });
  const pay = await req(`/api/bookings/${booking.id}/payments`, {
    method: 'POST', token, body: { email: userEmail, method: 'bkash', txnId: 'LATECANCEL1' },
  });
  await req(`/api/admin/payments/${pay.data.payment.id}/verify`, {
    method: 'POST', admin: 'test-admin-token', body: {},
  });
  const cancelled = await req(`/api/bookings/${booking.id}/cancel`, {
    method: 'POST', token, body: { email: userEmail },
  });
  assert.equal(cancelled.data.booking.refundUsd, 0);
  assert.equal(cancelled.data.booking.refundStatus, 'none');
});

test('sold out, waitlist FIFO promotion on cancellation', async () => {
  const avail = await req(`/api/availability?hotel=${dubai.slug}&roomType=presidential&checkin=${day(70)}&checkout=${day(72)}`);
  const total = avail.data.rooms.find((r) => r.roomType === 'presidential').availableRooms;
  assert.ok(total >= 1);
  const blocker = await makeBooking({ hotel: dubai, roomType: 'presidential', inDays: 70, roomsCount: total });
  const soldOut = await req('/api/bookings', {
    method: 'POST',
    body: {
      hotelSlug: dubai.slug, roomType: 'presidential', checkin: day(70), checkout: day(72),
      guests: 2, roomsCount: 1, guestName: 'Late Guest', guestEmail: 'late@example.com', guestPhone: '01',
    },
  });
  assert.equal(soldOut.status, 409);
  const wait = await req('/api/waitlist', {
    method: 'POST', token,
    body: {
      hotelSlug: dubai.slug, roomType: 'presidential', checkin: day(70), checkout: day(72),
      guests: 2, roomsCount: 1, guestName: 'Test Guest', guestEmail: userEmail, guestPhone: '01568244774',
    },
  });
  assert.equal(wait.status, 201);
  assert.equal(wait.data.position, 1);
  const cancelled = await req(`/api/bookings/${blocker.id}/cancel`, {
    method: 'POST', token, body: { email: userEmail },
  });
  assert.equal(cancelled.data.promotedWaitlistBookings.length, 1);
  const mine = await req('/api/my/waitlist', { token });
  const entry = mine.data.find((w) => w.id === wait.data.waitlist.id);
  assert.equal(entry.status, 'promoted');
  assert.equal(entry.promotedBookingId, cancelled.data.promotedWaitlistBookings[0]);
});

test('wishlist syncs to account and filters unknown hotels', async () => {
  const put = await req('/api/my/wishlist', {
    method: 'PUT', token, body: { hotelSlugs: [dhaka.slug, dubai.slug, 'not-a-hotel', dhaka.slug] },
  });
  assert.deepEqual(put.data.hotelSlugs, [dhaka.slug, dubai.slug]);
  const get = await req('/api/my/wishlist', { token });
  assert.deepEqual(get.data.hotelSlugs, [dhaka.slug, dubai.slug]);
});

test('email templates render EN and BN; queue is honest without SMTP', async () => {
  const en = renderEmail('booking_created', 'en', {
    name: 'A', bookingId: 'SL-1', hotelName: 'H', checkin: day(5), checkout: day(7),
    nights: 2, totalUsd: 200, advanceUsd: 40, dueUsd: 160,
  });
  assert.match(en.subject, /SL-1/);
  const bn = renderEmail('payment_verified', 'bn', {
    name: 'A', bookingId: 'SL-1', hotelName: 'H', checkin: day(5), checkout: day(7), dueUsd: 160,
  });
  assert.match(bn.subject, /বুকিং নিশ্চিত/);
  const queue = await req('/api/admin/emails', { admin: 'test-admin-token' });
  assert.equal(queue.data.smtpConfigured, false);
  assert.ok(queue.data.emails.length > 0);
  assert.ok(queue.data.emails.every((e) => e.status === 'queued'));
  assert.ok(queue.data.emails.some((e) => e.template === 'payment_verified' && e.subject));
});

test('reminder job queues once per confirmed near check-in', async () => {
  const booking = await makeBooking({ inDays: 2, roomType: 'premium' });
  const pay = await req(`/api/bookings/${booking.id}/payments`, {
    method: 'POST', token, body: { email: userEmail, method: 'card', txnId: 'REMIND-TXN-1' },
  });
  await req(`/api/admin/payments/${pay.data.payment.id}/verify`, {
    method: 'POST', admin: 'test-admin-token', body: {},
  });
  const first = await req('/api/admin/emails/run-reminders', {
    method: 'POST', admin: 'test-admin-token', body: {},
  });
  assert.ok(first.data.queued >= 1);
  const second = await req('/api/admin/emails/run-reminders', {
    method: 'POST', admin: 'test-admin-token', body: {},
  });
  assert.equal(second.data.queued, 0);
});

test('corporate and wedding requests get reference IDs and queued email', async () => {
  const corp = await req('/api/requests', {
    method: 'POST',
    body: {
      kind: 'corporate', name: 'HR Manager', email: 'hr@company.example', phone: '01568244774',
      company: 'Acme Ltd', citySlug: 'dhaka', date: day(45), guests: 80, roomsCount: 40,
      budgetUsd: 12000, details: 'Annual retreat',
    },
  });
  assert.equal(corp.status, 201);
  assert.match(corp.data.request.id, /^SL-CORP-/);
  const wed = await req('/api/requests', {
    method: 'POST', token,
    body: {
      kind: 'wedding', name: 'Bride', email: 'bride@example.com', phone: '01568244774',
      eventType: 'Wedding', citySlug: 'coxs-bazar', date: day(90), guests: 300, roomsCount: 60,
      details: 'Beach ballroom',
    },
  });
  assert.match(wed.data.request.id, /^SL-WED-/);
  const list = await req('/api/admin/requests', { admin: 'test-admin-token' });
  assert.ok(list.data.length >= 2);
  const patch = await req(`/api/admin/requests/${corp.data.request.id}`, {
    method: 'PATCH', admin: 'test-admin-token', body: { status: 'quoted' },
  });
  assert.equal(patch.data.request.status, 'quoted');
  const queue = await req('/api/admin/emails', { admin: 'test-admin-token' });
  assert.ok(queue.data.emails.some((e) => e.template === 'corporate'));
  assert.ok(queue.data.emails.some((e) => e.template === 'wedding'));
});

test('my bookings lists account bookings; password change works', async () => {
  const mine = await req('/api/my/bookings', { token });
  assert.ok(mine.data.length >= 5);
  assert.ok(mine.data.every((b) => b.hotelName && b.id.startsWith('SL-')));
  const change = await req('/api/auth/change-password', {
    method: 'POST', token, body: { currentPassword: 'password123', newPassword: 'newpassword456' },
  });
  assert.equal(change.status, 200);
  const login = await req('/api/auth/login', {
    method: 'POST', body: { email: userEmail, password: 'newpassword456' },
  });
  assert.equal(login.status, 200);
});

test('admin dashboard totals and bookings list need staff access', async () => {
  const denied = await req('/api/admin/dashboard');
  assert.equal(denied.status, 403);
  const me = await req('/api/admin/me', { admin: 'test-admin-token' });
  assert.equal(me.data.staff.role, 'admin');
  const dash = await req('/api/admin/dashboard', { admin: 'test-admin-token' });
  assert.equal(dash.status, 200);
  assert.ok(dash.data.totals.bookings >= 5);
  assert.ok(dash.data.totals.verifiedAdvanceUsd > 0);
  assert.ok(dash.data.totals.dueAtCheckinUsd > 0);
  assert.equal(dash.data.totals.liveHotels, 62);
  assert.equal(dash.data.totals.liveRooms, 248);
  assert.ok(dash.data.totals.users >= 1);
  assert.ok(dash.data.recentBookings.length >= 1);
  const list = await req('/api/admin/bookings?status=confirmed', { admin: 'test-admin-token' });
  assert.ok(list.data.length >= 1);
  assert.ok(list.data.every((b) => b.rawStatus === 'confirmed'));
  const guestDenied = await req('/api/admin/bookings', { token });
  assert.equal(guestDenied.status, 403);
});

test('catalog management: price, discount, room count and live/hide reflect publicly', async () => {
  const admin = 'test-admin-token';
  const room = roomsForHotel(dhaka.slug)[0];
  const denied = await req(`/api/admin/catalog/rooms/${room.id}`, {
    method: 'PATCH', token, body: { priceUsd: 1 },
  });
  assert.equal(denied.status, 403);

  const priced = await req(`/api/admin/catalog/rooms/${room.id}`, {
    method: 'PATCH', admin, body: { priceUsd: 111, availableRooms: 3 },
  });
  assert.equal(priced.data.room.priceUsd, 111);
  const quote = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: room.type, checkin: day(40), checkout: day(42), guests: 2 },
  });
  assert.equal(quote.data.pricePerNightUsd, 111);
  const publicHotel = await req(`/api/hotels/${dhaka.slug}`);
  assert.equal(publicHotel.data.rooms.find((r) => r.id === room.id).priceUsd, 111);
  assert.equal(publicHotel.data.rooms.find((r) => r.id === room.id).availableRooms, 3);

  const discounted = await req(`/api/admin/catalog/hotels/${dhaka.slug}`, {
    method: 'PATCH', admin, body: { discountPct: 50 },
  });
  assert.equal(discounted.data.hotel.discountPct, 50);
  await req(`/api/admin/catalog/hotels/${dhaka.slug}`, {
    method: 'PATCH', admin, body: { discountPct: null },
  });
  await req(`/api/admin/catalog/rooms/${room.id}`, {
    method: 'PATCH', admin, body: { priceUsd: null, discountPct: null, availableRooms: room.availableRooms },
  });

  await req(`/api/admin/catalog/hotels/${dhaka.slug}`, { method: 'PATCH', admin, body: { live: false } });
  const hiddenList = await req('/api/hotels?city=dhaka');
  assert.ok(!hiddenList.data.some((h) => h.slug === dhaka.slug));
  assert.equal((await req(`/api/hotels/${dhaka.slug}`)).status, 404);
  const hiddenQuote = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(40), checkout: day(42) },
  });
  assert.equal(hiddenQuote.status, 404);
  const adminView = await req('/api/admin/catalog', { admin });
  assert.equal(adminView.data.hotels.find((h) => h.slug === dhaka.slug).ownLive, false);
  await req(`/api/admin/catalog/hotels/${dhaka.slug}`, { method: 'PATCH', admin, body: { live: true } });
  assert.equal((await req(`/api/hotels/${dhaka.slug}`)).status, 200);

  await req('/api/admin/catalog/cities/sylhet', { method: 'PATCH', admin, body: { live: false } });
  const citiesNow = await req('/api/cities');
  assert.ok(!citiesNow.data.some((c) => c.slug === 'sylhet'));
  assert.equal((await req('/api/cities/sylhet')).status, 404);
  await req('/api/admin/catalog/cities/sylhet', { method: 'PATCH', admin, body: { live: true } });
  assert.equal((await req('/api/cities/sylhet')).status, 200);
});

test('staff roles: invite claimed on signup, manager/support limits enforced', async () => {
  const admin = 'test-admin-token';
  const invite = await req('/api/admin/staff/invite', {
    method: 'POST', admin, body: { email: 'manager@example.com', role: 'manager' },
  });
  assert.equal(invite.status, 201);
  const signup = await req('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Mina Manager', email: 'manager@example.com', password: 'password123' },
  });
  assert.equal(signup.data.user.role, 'manager');
  const mgrToken = signup.data.token;
  assert.equal((await req('/api/admin/dashboard', { token: mgrToken })).status, 200);
  assert.equal((await req('/api/admin/payments', { token: mgrToken })).status, 200);
  assert.equal((await req('/api/admin/staff', { token: mgrToken })).status, 200);
  const mgrInvite = await req('/api/admin/staff/invite', {
    method: 'POST', token: mgrToken, body: { email: 'x@example.com', role: 'support' },
  });
  assert.equal(mgrInvite.status, 403);

  await req('/api/admin/staff/invite', {
    method: 'POST', admin, body: { email: 'support@example.com', role: 'support' },
  });
  const supportSignup = await req('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Sami Support', email: 'support@example.com', password: 'password123' },
  });
  const supToken = supportSignup.data.token;
  assert.equal(supportSignup.data.user.role, 'support');
  assert.equal((await req('/api/admin/dashboard', { token: supToken })).status, 200);
  assert.equal((await req('/api/admin/requests', { token: supToken })).status, 200);
  assert.equal((await req('/api/admin/catalog', { token: supToken })).status, 403);
  assert.equal((await req('/api/admin/payments', { token: supToken })).status, 403);
  assert.equal((await req('/api/admin/users', { token: supToken })).status, 403);

  const revoked = await req('/api/admin/staff/invite', {
    method: 'POST', admin, body: { email: 'gone@example.com', role: 'support' },
  });
  await req(`/api/admin/staff/invites/${revoked.data.invite.id}`, {
    method: 'PATCH', admin, body: { status: 'revoked' },
  });
  const goneSignup = await req('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Gone', email: 'gone@example.com', password: 'password123' },
  });
  assert.equal(goneSignup.data.user.role, 'guest');
});

test('hotel manager sees and edits only the assigned hotel', async () => {
  const admin = 'test-admin-token';
  const other = hotels.find((h) => h.citySlug === 'dubai');
  const invite = await req('/api/admin/staff/invite', {
    method: 'POST', admin,
    body: { email: 'hm@example.com', role: 'hotel-manager', hotelSlugs: [dhaka.slug] },
  });
  assert.equal(invite.status, 201);
  const noHotel = await req('/api/admin/staff/invite', {
    method: 'POST', admin, body: { email: 'hm2@example.com', role: 'hotel-manager', hotelSlugs: [] },
  });
  assert.equal(noHotel.status, 400);
  const signup = await req('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Hasan Hotel', email: 'hm@example.com', password: 'password123' },
  });
  assert.equal(signup.data.user.role, 'hotel-manager');
  assert.deepEqual(signup.data.user.hotelSlugs, [dhaka.slug]);
  const hm = signup.data.token;

  const dash = await req('/api/admin/dashboard', { token: hm });
  assert.equal(dash.data.totals.liveHotels, 1);
  assert.equal(dash.data.totals.users, null);
  const catalog = await req('/api/admin/catalog', { token: hm });
  assert.equal(catalog.data.hotels.length, 1);
  assert.equal(catalog.data.hotels[0].slug, dhaka.slug);
  const bookings = await req('/api/admin/bookings', { token: hm });
  assert.ok(bookings.data.every((b) => b.hotelSlug === dhaka.slug));
  const payments = await req('/api/admin/payments', { token: hm });
  assert.ok(payments.data.every((p) => !p.booking || p.booking.hotelSlug === dhaka.slug));

  const ownRoom = roomsForHotel(dhaka.slug)[1];
  const ownPatch = await req(`/api/admin/catalog/rooms/${ownRoom.id}`, {
    method: 'PATCH', token: hm, body: { availableRooms: ownRoom.availableRooms },
  });
  assert.equal(ownPatch.status, 200);
  const otherRoom = roomsForHotel(other.slug)[0];
  const otherPatch = await req(`/api/admin/catalog/rooms/${otherRoom.id}`, {
    method: 'PATCH', token: hm, body: { priceUsd: 1 },
  });
  assert.equal(otherPatch.status, 403);
  const otherHotel = await req(`/api/admin/catalog/hotels/${other.slug}`, {
    method: 'PATCH', token: hm, body: { live: false },
  });
  assert.equal(otherHotel.status, 403);
  assert.equal((await req('/api/admin/catalog/cities/dhaka', {
    method: 'PATCH', token: hm, body: { live: false },
  })).status, 403);

  // Inviting an existing account applies the role immediately.
  const applied = await req('/api/admin/staff/invite', {
    method: 'POST', admin, body: { email: 'gone@example.com', role: 'support' },
  });
  assert.equal(applied.data.applied, 'existing-account');
  assert.equal(applied.data.user.role, 'support');
});

test('offers engine: cap, usage limit, expiry, active switch and public list', async () => {
  const admin = 'test-admin-token';
  const created = await req('/api/admin/offers', {
    method: 'POST', admin,
    body: {
      code: 'TESTCAP', type: 'coupon', pct: 50, titleEn: 'Test cap offer', titleBn: 'পরীক্ষা অফার',
      minNights: 2, maxDiscountUsd: 20, usageLimit: 1, validTill: day(60),
    },
  });
  assert.equal(created.status, 201);
  const dup = await req('/api/admin/offers', {
    method: 'POST', admin,
    body: { code: 'TESTCAP', type: 'coupon', pct: 5, titleEn: 'Dup' },
  });
  assert.equal(dup.status, 409);
  const publicList = await req('/api/offers');
  assert.ok(publicList.data.some((o) => o.code === 'TESTCAP'));
  assert.ok(publicList.data.some((o) => o.code === 'LOYAL10' && o.type === 'loyalty'));

  const quote = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'suite', checkin: day(50), checkout: day(53), couponCode: 'TESTCAP' },
  });
  assert.equal(quote.status, 200);
  assert.equal(quote.data.discountUsd, 20); // 50% capped at $20
  const booked = await req('/api/bookings', {
    method: 'POST',
    body: {
      hotelSlug: dhaka.slug, roomType: 'suite', checkin: day(50), checkout: day(53),
      guestName: 'Cap Guest', guestEmail: 'cap@example.com', guestPhone: '01568244774',
      couponCode: 'TESTCAP',
    },
  });
  assert.equal(booked.status, 201);
  const exhausted = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'suite', checkin: day(50), checkout: day(53), couponCode: 'TESTCAP' },
  });
  assert.equal(exhausted.status, 400);
  assert.match(exhausted.data.error, /usage limit/);

  const expired = await req('/api/admin/offers', {
    method: 'POST', admin,
    body: { code: 'OLDCODE', type: 'seasonal', pct: 10, titleEn: 'Old', validFrom: '2020-01-01', validTill: '2020-12-31' },
  });
  assert.equal(expired.status, 201);
  assert.ok(!(await req('/api/offers')).data.some((o) => o.code === 'OLDCODE'));
  const expiredQuote = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(50), checkout: day(52), couponCode: 'OLDCODE' },
  });
  assert.equal(expiredQuote.status, 400);

  await req(`/api/admin/offers/${created.data.offer.id}`, {
    method: 'PATCH', admin, body: { active: false },
  });
  assert.ok(!(await req('/api/offers')).data.some((o) => o.code === 'TESTCAP'));
  const removed = await req(`/api/admin/offers/${expired.data.offer.id}`, { method: 'DELETE', admin });
  assert.equal(removed.status, 200);
});

test('offers engine: early-bird and loyalty rules', async () => {
  const tooSoon = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(10), checkout: day(12), couponCode: 'EARLY20' },
  });
  assert.equal(tooSoon.status, 400);
  const early = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(45), checkout: day(47), couponCode: 'EARLY20' },
  });
  assert.equal(early.status, 200);
  assert.equal(early.data.discountPct, 20);

  const guestLoyalty = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(45), checkout: day(47), couponCode: 'LOYAL10' },
  });
  assert.equal(guestLoyalty.status, 400);
  // The main test account has verified bookings, so loyalty unlocks for them.
  const login = await req('/api/auth/login', {
    method: 'POST', body: { email: userEmail, password: 'newpassword456' },
  });
  const loyalty = await req('/api/bookings/quote', {
    method: 'POST', token: login.data.token,
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(45), checkout: day(47), couponCode: 'LOYAL10' },
  });
  assert.equal(loyalty.status, 200);
  assert.equal(loyalty.data.offerType, 'loyalty');
});

test('live chat: guest thread, unread counts, support reply, close and reopen', async () => {
  const created = await req('/api/chat/threads', {
    method: 'POST',
    body: { name: 'Chat Guest', email: 'chat@example.com', message: 'Is breakfast included?', lang: 'en' },
  });
  assert.equal(created.status, 201);
  const threadId = created.data.thread.id;
  const guestToken = created.data.guestToken;
  assert.ok(guestToken.length >= 20);

  const wrong = await req(`/api/chat/threads/${threadId}?guestToken=wrong`);
  assert.equal(wrong.status, 404);
  const guestDenied = await req('/api/admin/chat', { token });
  assert.equal(guestDenied.status, 403);

  const inbox = await req('/api/admin/chat', { admin: 'test-admin-token' });
  const row = inbox.data.threads.find((t) => t.id === threadId);
  assert.ok(row);
  assert.equal(row.unreadStaff, 1);
  assert.ok(inbox.data.unreadTotal >= 1);

  const opened = await req(`/api/admin/chat/${threadId}`, { admin: 'test-admin-token' });
  assert.equal(opened.data.thread.unreadStaff, 0);
  assert.equal(opened.data.messages.length, 1);

  const reply = await req(`/api/admin/chat/${threadId}/messages`, {
    method: 'POST', admin: 'test-admin-token',
    body: { body: 'Yes — breakfast is included in every room.' },
  });
  assert.equal(reply.status, 201);
  const peek = await req(`/api/chat/threads/${threadId}?guestToken=${guestToken}&peek=1`);
  assert.equal(peek.data.thread.unreadGuest, 1);
  const read = await req(`/api/chat/threads/${threadId}?guestToken=${guestToken}`);
  assert.equal(read.data.thread.unreadGuest, 0);
  assert.equal(read.data.messages.length, 2);
  assert.equal(read.data.messages[1].sender, 'staff');

  const closed = await req(`/api/admin/chat/${threadId}`, {
    method: 'PATCH', admin: 'test-admin-token', body: { status: 'closed' },
  });
  assert.equal(closed.data.thread.status, 'closed');
  const reopened = await req(`/api/chat/threads/${threadId}/messages`, {
    method: 'POST', body: { body: 'One more question please', guestToken },
  });
  assert.equal(reopened.status, 201);
  assert.equal(reopened.data.thread.status, 'open');
  assert.equal(reopened.data.thread.unreadStaff, 1);

  // Support role can use the inbox; hotel manager cannot.
  const supportLogin = await req('/api/auth/login', {
    method: 'POST', body: { email: 'support@example.com', password: 'password123' },
  });
  assert.equal((await req('/api/admin/chat', { token: supportLogin.data.token })).status, 200);
  const hmLogin = await req('/api/auth/login', {
    method: 'POST', body: { email: 'hm@example.com', password: 'password123' },
  });
  assert.equal((await req('/api/admin/chat', { token: hmLogin.data.token })).status, 403);
});

test('city guides: draft hides publicly, publish shows EN/BN edits', async () => {
  const admin = 'test-admin-token';
  const all = await req('/api/admin/guides', { admin });
  assert.equal(all.data.length, 25);
  assert.ok(all.data.every((g) => g.status === 'published'));
  assert.equal((await req('/api/guides')).data.length, 25);
  assert.equal((await req('/api/guides/dhaka')).status, 200);
  assert.equal((await req('/api/admin/guides', { token })).status, 403);

  const drafted = await req('/api/admin/guides/dhaka', {
    method: 'PATCH', admin,
    body: {
      status: 'draft', titleEn: 'Dhaka guide — edited', titleBn: 'ঢাকা গাইড — সম্পাদিত',
      bodyEn: 'Edited English paragraph.', bodyBn: 'সম্পাদিত বাংলা অনুচ্ছেদ।',
    },
  });
  assert.equal(drafted.data.guide.status, 'draft');
  assert.equal((await req('/api/guides/dhaka')).status, 404);
  assert.equal((await req('/api/guides')).data.length, 24);
  const city = await req('/api/cities/dhaka');
  assert.equal(city.data.guide, null);

  const published = await req('/api/admin/guides/dhaka', {
    method: 'PATCH', admin, body: { status: 'published' },
  });
  assert.equal(published.data.guide.status, 'published');
  const live = await req('/api/guides/dhaka');
  assert.equal(live.status, 200);
  assert.equal(live.data.titleEn, 'Dhaka guide — edited');
  assert.equal(live.data.titleBn, 'ঢাকা গাইড — সম্পাদিত');
  assert.deepEqual(live.data.bodyEn, ['Edited English paragraph.']);
  assert.equal((await req('/api/cities/dhaka')).data.guide.titleEn, 'Dhaka guide — edited');
});

test('analytics totals, series and CSV exports', async () => {
  const admin = 'test-admin-token';
  const denied = await req('/api/admin/analytics', { token });
  assert.equal(denied.status, 403);
  const data = await req('/api/admin/analytics?days=30', { admin });
  assert.equal(data.status, 200);
  assert.equal(data.data.series.length, 30);
  assert.ok(data.data.totals.bookings >= 5);
  assert.ok(data.data.totals.revenueUsd > 0);
  assert.ok(data.data.totals.verifiedAdvanceUsd > 0);
  assert.ok(data.data.totals.roomNightsSold > 0);
  assert.ok(data.data.byCity.length >= 1);
  assert.equal(data.data.gaConfigured, false);

  for (const kind of ['bookings', 'users', 'revenue']) {
    const res = await fetch(`${base}/api/admin/export/${kind}.csv`, {
      headers: { 'x-admin-token': admin },
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/csv/);
    const text = await res.text();
    assert.ok(text.split('\n').length >= 2, `${kind} csv has rows`);
    if (kind === 'bookings') assert.match(text, /booking_id/);
    if (kind === 'users') assert.match(text, /guest@example\.com/);
    if (kind === 'revenue') assert.match(text, /verified_advance_usd/);
  }
  const supportLogin = await req('/api/auth/login', {
    method: 'POST', body: { email: 'support@example.com', password: 'password123' },
  });
  assert.equal((await req('/api/admin/analytics', { token: supportLogin.data.token })).status, 403);
  const hmLogin = await req('/api/auth/login', {
    method: 'POST', body: { email: 'hm@example.com', password: 'password123' },
  });
  const hmAnalytics = await req('/api/admin/analytics', { token: hmLogin.data.token });
  assert.equal(hmAnalytics.status, 200);
  assert.equal(hmAnalytics.data.totals.users, null);
  const hmUsers = await fetch(`${base}/api/admin/export/users.csv`, {
    headers: { authorization: `Bearer ${hmLogin.data.token}` },
  });
  assert.equal(hmUsers.status, 403);
});

test('cross-checks: room hide, seasonal scope, guide role guard, dashboard chat counts', async () => {
  const admin = 'test-admin-token';
  const room = roomsForHotel(dubai.slug)[3];
  await req(`/api/admin/catalog/rooms/${room.id}`, { method: 'PATCH', admin, body: { live: false } });
  const hotel = await req(`/api/hotels/${dubai.slug}`);
  assert.ok(!hotel.data.rooms.some((r) => r.id === room.id));
  await req(`/api/admin/catalog/rooms/${room.id}`, { method: 'PATCH', admin, body: { live: true } });

  const seasonal = await req('/api/admin/offers', {
    method: 'POST', admin,
    body: {
      code: 'DHAKAONLY', type: 'seasonal', pct: 12, titleEn: 'Dhaka season',
      citySlug: 'dhaka', validTill: day(90),
    },
  });
  assert.equal(seasonal.status, 201);
  const wrongCity = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dubai.slug, roomType: 'deluxe', checkin: day(20), checkout: day(22), couponCode: 'DHAKAONLY' },
  });
  assert.equal(wrongCity.status, 400);
  const rightCity = await req('/api/bookings/quote', {
    method: 'POST',
    body: { hotelSlug: dhaka.slug, roomType: 'deluxe', checkin: day(20), checkout: day(22), couponCode: 'DHAKAONLY' },
  });
  assert.equal(rightCity.status, 200);
  await req(`/api/admin/offers/${seasonal.data.offer.id}`, { method: 'DELETE', admin });

  const supportLogin = await req('/api/auth/login', {
    method: 'POST', body: { email: 'support@example.com', password: 'password123' },
  });
  assert.equal((await req('/api/admin/guides', { token: supportLogin.data.token })).status, 403);
  assert.equal((await req('/api/admin/offers', { token: supportLogin.data.token })).status, 403);
  const dash = await req('/api/admin/dashboard', { admin });
  assert.ok(dash.data.totals.openChats >= 1);
  assert.ok(dash.data.totals.unreadChats >= 1);
});

test('logged-in chat thread is owned by the account', async () => {
  const login = await req('/api/auth/login', {
    method: 'POST', body: { email: userEmail, password: 'newpassword456' },
  });
  const created = await req('/api/chat/threads', {
    method: 'POST', token: login.data.token,
    body: { message: 'Can I get late checkout?', lang: 'bn' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.thread.guestEmail, userEmail);
  assert.equal(created.data.thread.lang, 'bn');
  const mine = await req(`/api/chat/threads/${created.data.thread.id}`, { token: login.data.token });
  assert.equal(mine.status, 200);
  const stranger = await req(`/api/chat/threads/${created.data.thread.id}`);
  assert.equal(stranger.status, 404);
});
