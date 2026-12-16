// SEO + security + performance coverage: sitemap/robots, security headers,
// CORS allow-list, rate limits, honeypot, captcha config, duplicate-booking
// fraud check, activity log, backup, gzip and cache headers.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { gunzipSync } from 'node:zlib';

process.env.ADMIN_TOKEN = 'test-admin-token';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.CLIENT_ORIGIN = 'https://allowed.example';
delete process.env.TURNSTILE_SECRET;
delete process.env.HCAPTCHA_SECRET;
delete process.env.RATE_LIMIT_DISABLED;

const { createApp } = await import('../src/app.js');
const { memoryStore } = await import('../src/store.js');
const { hotels } = await import('../../shared/seed.js');

const store = memoryStore();
const server = createApp(store).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
after(() => server.close());

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const dhaka = hotels.find((h) => h.citySlug === 'dhaka');

async function req(path, { method = 'GET', body, token, admin, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(admin ? { 'x-admin-token': admin } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { /* xml/text endpoints */ }
  return { status: res.status, data, text, headers: res.headers };
}

test('sitemap lists home, static, 25 cities, 62 hotels, 248 rooms with hreflang', async () => {
  const r = await req('/sitemap.xml');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /application\/xml/);
  assert.equal((r.text.match(/<url>/g) || []).length, 347);
  assert.match(r.text, /<loc>https:\/\/34shshantaislam-maker\.github\.io\/StayLantern-\/<\/loc>/);
  assert.ok(r.text.includes('/city/dhaka'));
  assert.ok(r.text.includes(`/hotel/${dhaka.slug}`));
  assert.ok(r.text.includes(`/hotel/${dhaka.slug}/room/deluxe`));
  assert.ok(r.text.includes('hreflang="bn"'));
  assert.ok(r.text.includes('?lang=bn'));
  assert.ok(!r.text.includes('/admin'));
  assert.ok(!r.text.includes('/my-bookings'));
});

test('robots.txt disallows private paths and points at the sitemap', async () => {
  const r = await req('/robots.txt');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/plain/);
  for (const p of ['/login', '/profile', '/my-bookings', '/book', '/payment', '/admin']) {
    assert.ok(r.text.includes(`Disallow: ${p}`), p);
  }
  assert.match(r.text, /Sitemap: https:\/\/34shshantaislam-maker\.github\.io\/StayLantern-\/sitemap\.xml/);
});

test('security headers present, x-powered-by gone, HSTS in production', async () => {
  const r = await req('/api/health');
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(r.headers.get('permissions-policy'), /camera=\(\)/);
  assert.equal(r.headers.get('x-powered-by'), null);
  assert.equal(r.headers.get('cache-control'), 'no-store');

  process.env.NODE_ENV = 'production';
  try {
    const prod = await req('/api/health');
    assert.match(prod.headers.get('strict-transport-security'), /max-age=31536000/);
  } finally {
    delete process.env.NODE_ENV;
  }
});

test('CORS allows listed origin, denies unknown origin and its preflight', async () => {
  const ok = await req('/api/health', { headers: { origin: 'https://allowed.example' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://allowed.example');

  const evil = await req('/api/health', { headers: { origin: 'https://evil.example' } });
  assert.equal(evil.headers.get('access-control-allow-origin'), null);

  const preflightEvil = await fetch(`${base}/api/bookings`, {
    method: 'OPTIONS',
    headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' },
  });
  assert.equal(preflightEvil.status, 403);

  const preflightOk = await fetch(`${base}/api/bookings`, {
    method: 'OPTIONS',
    headers: { origin: 'https://allowed.example', 'access-control-request-method': 'POST' },
  });
  assert.equal(preflightOk.status, 204);
  assert.equal(preflightOk.headers.get('access-control-allow-origin'), 'https://allowed.example');
});

test('rate limit returns 429 JSON after the injected auth bucket is exhausted', async () => {
  const limited = createApp(memoryStore(), { rateLimits: { auth: { max: 2 } } }).listen(0);
  const limitedBase = `http://127.0.0.1:${limited.address().port}`;
  try {
    const attempt = () => fetch(`${limitedBase}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'wrong-password' }),
    });
    assert.equal((await attempt()).status, 401);
    assert.equal((await attempt()).status, 401);
    const third = await attempt();
    assert.equal(third.status, 429);
    const data = await third.json();
    assert.match(data.error, /Too many requests/);
    assert.ok(Number(third.headers.get('retry-after')) >= 1);
  } finally {
    limited.close();
  }
});

test('honeypot rejects filled website field on contact and signup', async () => {
  const contact = await req('/api/contact', {
    method: 'POST',
    body: {
      name: 'Bot', email: 'bot@example.com', message: 'spam',
      website: 'https://spam.example',
    },
  });
  assert.equal(contact.status, 400);

  const signup = await req('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Bot', email: 'bot2@example.com', password: 'password123',
      website: 'filled-by-bot',
    },
  });
  assert.equal(signup.status, 400);

  const human = await req('/api/contact', {
    method: 'POST',
    body: { name: 'Human', email: 'human@example.com', message: 'Hello', website: '' },
  });
  assert.equal(human.status, 201);
});

test('captcha config is honestly pending without keys', async () => {
  const r = await req('/api/security/config');
  assert.equal(r.status, 200);
  assert.equal(r.data.captcha, 'pending');
  assert.equal(r.data.honeypot, true);
});

test('inputs are sanitized: markup stripped from stored contact message', async () => {
  const r = await req('/api/contact', {
    method: 'POST',
    body: {
      name: '<b>Evil</b>', email: 'evil@example.com',
      subject: '<script>alert(1)</script>', message: 'Hi <img src=x onerror=alert(1)> there',
    },
  });
  assert.equal(r.status, 201);
  const queued = store.data.emails.at(-1);
  assert.ok(!JSON.stringify(queued).includes('<script>'));
  assert.ok(!JSON.stringify(queued).includes('<img'));
});

test('duplicate active booking for same email, room and dates is 409', async () => {
  const body = {
    hotelSlug: dhaka.slug, roomType: 'deluxe',
    checkin: day(40), checkout: day(42), guests: 2, roomsCount: 1,
    guestName: 'Dup Guest', guestEmail: 'dup@example.com', guestPhone: '01568244774',
  };
  const first = await req('/api/bookings', { method: 'POST', body });
  assert.equal(first.status, 201, JSON.stringify(first.data));
  const second = await req('/api/bookings', { method: 'POST', body });
  assert.equal(second.status, 409);
  assert.equal(second.data.bookingId, first.data.booking.id);
  // Different dates are a different stay and still bookable.
  const other = await req('/api/bookings', {
    method: 'POST', body: { ...body, checkin: day(50), checkout: day(52) },
  });
  assert.equal(other.status, 201);
});

test('activity log and backup are admin-only and record actions', async () => {
  const signup = await req('/api/auth/signup', {
    method: 'POST',
    body: { name: 'Log Guest', email: 'log@example.com', password: 'password123' },
  });
  assert.equal(signup.status, 201);

  const noAuthActivity = await req('/api/admin/activity');
  assert.equal(noAuthActivity.status, 403);
  const noAuthBackup = await req('/api/admin/backup');
  assert.equal(noAuthBackup.status, 403);

  const activity = await req('/api/admin/activity', { admin: 'test-admin-token' });
  assert.equal(activity.status, 200);
  const actions = activity.data.activity.map((a) => a.action);
  assert.ok(actions.includes('auth.signup'));
  assert.ok(actions.includes('booking.create'));

  const backup = await req('/api/admin/backup', { admin: 'test-admin-token' });
  assert.equal(backup.status, 200);
  assert.equal(backup.data.service, 'staylantern-backup');
  assert.ok(backup.data.counts.bookings >= 2);
  assert.ok(backup.data.collections.users.length >= 1);
  // Password hashes never leave in a backup.
  assert.ok(!JSON.stringify(backup.data).includes('passwordHash'));
  assert.match(backup.headers.get('content-disposition'), /staylantern-backup-.*\.json/);
});

test('catalog is cacheable with ETag revalidation; private API is no-store', async () => {
  const first = await req('/api/catalog');
  assert.equal(first.status, 200);
  assert.match(first.headers.get('cache-control'), /public, max-age=60/);
  const etag = first.headers.get('etag');
  assert.ok(etag);
  const revalidated = await fetch(`${base}/api/catalog`, {
    headers: { 'if-none-match': etag },
  });
  assert.equal(revalidated.status, 304);

  const mine = await req('/api/my/bookings');
  assert.equal(mine.headers.get('cache-control'), 'no-store');
});

test('large JSON responses are gzipped when the client accepts it', async () => {
  const { status, headers, body } = await new Promise((resolve, reject) => {
    const request = http.get(`${base}/api/catalog`, {
      headers: { 'accept-encoding': 'gzip' },
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks),
      }));
    });
    request.on('error', reject);
  });
  assert.equal(status, 200);
  assert.equal(headers['content-encoding'], 'gzip');
  const catalog = JSON.parse(gunzipSync(body).toString('utf8'));
  assert.equal(catalog.cities.length, 25);
  assert.equal(catalog.hotels.length, 62);
  assert.equal(catalog.rooms.length, 248);
});
