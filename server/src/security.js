// Security hardening without new dependencies: helmet-style headers, a CORS
// allow-list, per-IP rate-limit buckets, input sanitization, honeypot +
// captcha (config-ready), fraud checks, an activity log and a JSON backup.
// Everything is honest about configuration: no captcha keys means the config
// endpoint says "pending", never a faked pass.
import crypto from 'node:crypto';
import { authUser, newId } from './auth.js';
import { COLLECTIONS } from './store.js';

const isProd = () => process.env.NODE_ENV === 'production';

// ---------- Headers ----------
export function securityHeaders(req, res, next) {
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "object-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https:",
  ].join('; '));
  if (isProd()) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.removeHeader('X-Powered-By');
  return next();
}

// ---------- CORS allow-list ----------
// CLIENT_ORIGIN (comma separated) plus the SITE_URL origin are allowed.
// In development localhost origins are allowed too. Unknown origins get no
// CORS headers (and a 403 on preflight) instead of the old allow-all.
export function allowedOrigins() {
  const list = (process.env.CLIENT_ORIGIN || '').split(',')
    .map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
  if (process.env.SITE_URL) {
    try { list.push(new URL(process.env.SITE_URL).origin); } catch { /* ignore */ }
  }
  return [...new Set(list)];
}

const isLocalhost = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

export function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;
  if (!origin) return next(); // same-origin / curl / server-to-server
  const allowed = allowedOrigins().includes(origin.replace(/\/+$/, ''))
    || (!isProd() && isLocalhost(origin));
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers',
      'content-type,authorization,x-admin-token,x-chat-token');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') {
    if (!allowed) return res.status(403).json({ error: 'Origin not allowed' });
    return res.status(204).end();
  }
  return next();
}

// ---------- Rate limits (per IP buckets, injectable for tests) ----------
export const DEFAULT_RATE_LIMITS = {
  auth: { max: 60, windowMs: 15 * 60 * 1000 },
  booking: { max: 60, windowMs: 15 * 60 * 1000 },
  chat: { max: 180, windowMs: 15 * 60 * 1000 },
  contact: { max: 30, windowMs: 15 * 60 * 1000 },
  general: { max: 1000, windowMs: 15 * 60 * 1000 },
};

function bucketFor(req) {
  const { method, path } = req;
  if (method !== 'GET' && path.startsWith('/api/auth/')) return 'auth';
  if (method !== 'GET' && (path.startsWith('/api/bookings')
    || path.startsWith('/api/waitlist') || path === '/api/reviews')) return 'booking';
  if (path.startsWith('/api/chat/')) return 'chat';
  if (method !== 'GET' && (path === '/api/contact' || path === '/api/requests')) return 'contact';
  return 'general';
}

export function rateLimiter(overrides = {}) {
  const limits = Object.fromEntries(Object.entries(DEFAULT_RATE_LIMITS)
    .map(([k, v]) => [k, { ...v, ...(overrides[k] || {}) }]));
  const hits = new Map(); // `${bucket}:${ip}` -> timestamps[]
  return (req, res, next) => {
    if (process.env.RATE_LIMIT_DISABLED === '1') return next();
    const bucket = bucketFor(req);
    const { max, windowMs } = limits[bucket];
    const now = Date.now();
    const key = `${bucket}:${req.ip || req.socket?.remoteAddress || 'unknown'}`;
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      hits.set(key, recent);
      return res.status(429).json({
        error: 'Too many requests. Please wait a little and try again.',
        retryAfterSeconds: retryAfter,
      });
    }
    recent.push(now);
    hits.set(key, recent);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - recent.length)));
    return next();
  };
}

// ---------- Sanitization ----------
// Strip angle brackets and control characters from every string input so
// stored content can never break out as markup. Tokens/passwords are left
// byte-for-byte intact (they are never rendered).
const SKIP_KEYS = new Set([
  'password', 'currentPassword', 'newPassword', 'idToken', 'accessToken',
  'guestToken', 'captchaToken', 'cf-turnstile-response', 'h-captcha-response',
]);
const cleanString = (s) => s.replace(/[<>]/g, '')
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');

function sanitizeValue(value, key) {
  if (typeof value === 'string') return SKIP_KEYS.has(key) ? value : cleanString(value);
  if (Array.isArray(value)) return value.map((v) => sanitizeValue(v, key));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = sanitizeValue(v, k);
    }
    return out;
  }
  return value;
}

export function sanitizeInputs(req, res, next) {
  if (req.body && typeof req.body === 'object') req.body = sanitizeValue(req.body);
  if (req.query && typeof req.query === 'object') {
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === 'string') req.query[k] = cleanString(v);
    }
  }
  return next();
}

// ---------- Honeypot ----------
// Forms carry a hidden "website" field humans never fill; bots do.
const HONEYPOT_PATHS = new Set(['/api/contact', '/api/requests', '/api/auth/signup']);
export function honeypot(req, res, next) {
  if (req.method === 'POST' && HONEYPOT_PATHS.has(req.path)
    && typeof req.body?.website === 'string' && req.body.website.trim()) {
    return res.status(400).json({ error: 'Spam check failed. Please try again.' });
  }
  return next();
}

// ---------- Captcha (Turnstile / hCaptcha, config-ready) ----------
export function captchaConfig() {
  if (process.env.TURNSTILE_SECRET) {
    return { captcha: 'turnstile', provider: 'turnstile', siteKey: process.env.TURNSTILE_SITE_KEY || '' };
  }
  if (process.env.HCAPTCHA_SECRET) {
    return { captcha: 'hcaptcha', provider: 'hcaptcha', siteKey: process.env.HCAPTCHA_SITE_KEY || '' };
  }
  return {
    captcha: 'pending', provider: null, siteKey: '',
    note: 'Set TURNSTILE_SECRET/TURNSTILE_SITE_KEY or HCAPTCHA_SECRET/HCAPTCHA_SITE_KEY to enable captcha. Honeypot and rate limits are active meanwhile.',
  };
}

// When a secret is configured the token MUST verify; when none is configured
// this is a no-op and the config endpoint honestly reports "pending".
export async function verifyCaptcha(req) {
  const turnstile = process.env.TURNSTILE_SECRET;
  const hcaptcha = process.env.HCAPTCHA_SECRET;
  if (!turnstile && !hcaptcha) return;
  const token = req.body?.captchaToken
    || req.body?.['cf-turnstile-response'] || req.body?.['h-captcha-response'] || '';
  if (!token) {
    throw Object.assign(new Error('Please complete the captcha check.'), { status: 400 });
  }
  const url = turnstile
    ? 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
    : 'https://hcaptcha.com/siteverify';
  const form = new URLSearchParams({
    secret: turnstile || hcaptcha, response: token,
    ...(req.ip ? { remoteip: req.ip } : {}),
  });
  let ok = false;
  try {
    const r = await fetch(url, { method: 'POST', body: form });
    ok = Boolean((await r.json().catch(() => ({}))).success);
  } catch { ok = false; }
  if (!ok) {
    throw Object.assign(new Error('Captcha check failed. Please try again.'), { status: 400 });
  }
}

// ---------- Fraud checks ----------
export async function findDuplicateBooking(store, {
  email, hotelSlug, roomType, checkin, checkout,
}) {
  if (!email || !hotelSlug || !roomType || !checkin || !checkout) return null;
  const clean = String(email).trim().toLowerCase();
  return store.findOne('bookings', (b) => b.status !== 'cancelled'
    && b.guestEmail === clean && b.hotelSlug === hotelSlug
    && b.roomType === roomType && b.checkin === checkin && b.checkout === checkout);
}

// Velocity: many fresh bookings from one email in an hour is abuse, not travel.
export async function bookingVelocityExceeded(store, email, { max = 20, windowMs = 3600e3 } = {}) {
  if (!email) return false;
  const clean = String(email).trim().toLowerCase();
  const since = Date.now() - windowMs;
  const recent = await store.find('bookings', (b) => b.guestEmail === clean
    && new Date(b.createdAt).getTime() >= since);
  return recent.length >= max;
}

// ---------- Activity log ----------
export async function logActivity(store, entry) {
  try {
    return await store.insert('activityLog', {
      id: newId('act'), createdAt: new Date().toISOString(), ...entry,
    });
  } catch { return null; } // logging must never break the request
}

function activityAction(req) {
  const { method, path } = req;
  if (path === '/api/auth/signup') return 'auth.signup';
  if (path === '/api/auth/login') return 'auth.login';
  if (path === '/api/auth/google' || path === '/api/auth/facebook') return 'auth.social-login';
  if (path === '/api/auth/change-password') return 'auth.change-password';
  if (method === 'POST' && path === '/api/bookings') return 'booking.create';
  if (/^\/api\/bookings\/[^/]+\/cancel$/.test(path)) return 'booking.cancel';
  if (/^\/api\/bookings\/[^/]+\/payments$/.test(path)) return 'payment.submit';
  if (path === '/api/admin/backup') return 'admin.backup';
  if (path === '/api/admin/activity') return 'admin.activity-view';
  if (path.startsWith('/api/admin/') && method !== 'GET') {
    return `admin.${method.toLowerCase()} ${path.replace(/^\/api\/admin\//, '')}`;
  }
  return null;
}

// Logs auth / booking / payment / admin actions with actor + outcome.
// Intercepts the response so the entry exists before the client continues.
export function activityLogger(store) {
  return (req, res, next) => {
    const action = activityAction(req);
    if (!action) return next();
    let logged = false;
    const write = async () => {
      if (logged) return;
      logged = true;
      const auth = authUser(req);
      const actor = req.staff?.email || auth?.email
        || req.body?.email || req.body?.guestEmail || 'guest';
      await logActivity(store, {
        actor: String(actor).slice(0, 120),
        role: req.staff?.role || (auth ? 'guest' : 'anonymous'),
        action,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        ip: req.ip || '',
      });
    };
    const origJson = res.json.bind(res);
    res.json = (body) => { write().finally(() => origJson(body)); return res; };
    const origSend = res.send.bind(res);
    res.send = (body) => { write().finally(() => origSend(body)); return res; };
    return next();
  };
}

// ---------- Backup ----------
// Full JSON export of every collection. Password hashes and chat guest-token
// hashes are stripped — a backup must never become a credential leak.
export async function buildBackup(store) {
  const collections = {};
  const counts = {};
  for (const coll of COLLECTIONS) {
    let rows = await store.find(coll);
    if (coll === 'users') rows = rows.map(({ passwordHash, ...rest }) => rest);
    if (coll === 'chatThreads') rows = rows.map(({ guestTokenHash, ...rest }) => rest);
    collections[coll] = rows;
    counts[coll] = rows.length;
  }
  return {
    service: 'staylantern-backup',
    exportedAt: new Date().toISOString(),
    store: store.kind,
    counts,
    collections,
  };
}

export const timingSafeEqualStr = (a, b) => {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};
