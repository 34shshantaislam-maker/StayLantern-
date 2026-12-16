// Email + social authentication. Passwords are hashed with scrypt; sessions
// are HS256 JWTs signed with JWT_SECRET. Google/Facebook sign-in verifies the
// provider token on the server and only works when the app IDs are configured
// — without keys the API says so honestly instead of faking a login.
import crypto from 'node:crypto';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const newId = (prefix) => `${prefix}-${crypto.randomBytes(6).toString('hex')}`;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored?.startsWith('scrypt:')) return false;
  const [, salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

const secret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw Object.assign(
      new Error('JWT_SECRET must be set in production'), { status: 503 });
  }
  return 'staylantern-dev-only-secret';
};
const b64url = (buf) => Buffer.from(buf).toString('base64url');

export function signToken(user, ttlSeconds = 7 * 24 * 3600) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    sub: user.id, email: user.email, name: user.name, role: user.role || 'guest',
    iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  }));
  const sig = crypto.createHmac('sha256', secret()).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const expected = crypto.createHmac('sha256', secret()).update(`${parts[0]}.${parts[1]}`).digest();
  const given = Buffer.from(parts[2], 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (!payload.sub || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}

export const publicUser = (u) => (u ? {
  id: u.id, name: u.name, email: u.email, phone: u.phone || '',
  provider: u.provider || 'email', lang: u.lang || 'en', role: u.role || 'guest',
  hotelSlugs: u.hotelSlugs || [],
  createdAt: u.createdAt || null,
} : null);

export function authUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  return verifyToken(token);
}

export function requireAuth(req, res, next) {
  const user = authUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in to continue' });
  req.auth = user;
  return next();
}

// Admin access: a shared ADMIN_TOKEN header, or a logged-in user whose email
// is listed in ADMIN_EMAILS. Used for payment verification and inboxes.
export function isAdmin(req) {
  const token = process.env.ADMIN_TOKEN;
  if (token && req.headers['x-admin-token'] === token) return true;
  const user = authUser(req);
  const emails = (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return Boolean(user && emails.includes(String(user.email).toLowerCase()));
}

export function requireAdmin(req, res, next) {
  if (!isAdmin(req)) {
    return res.status(403).json({
      error: 'Admin access required. Set ADMIN_TOKEN or ADMIN_EMAILS on the server.',
    });
  }
  return next();
}

export const socialConfig = () => ({
  google: Boolean(process.env.GOOGLE_CLIENT_ID),
  facebook: Boolean(process.env.FACEBOOK_APP_ID),
});

// Verify a Google ID token with Google's tokeninfo endpoint and check the
// audience matches our client ID. Returns the profile or throws.
export async function verifyGoogleToken(idToken) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw Object.assign(new Error('Google sign-in is not configured yet'), { status: 503 });
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  if (!r.ok) throw Object.assign(new Error('Google token could not be verified'), { status: 401 });
  const info = await r.json();
  if (info.aud !== clientId || info.email_verified !== 'true') {
    throw Object.assign(new Error('Google token could not be verified'), { status: 401 });
  }
  return { providerId: info.sub, email: info.email.toLowerCase(), name: info.name || info.email };
}

// Verify a Facebook access token against the Graph API; when an app secret is
// configured, also confirm the token was issued for our app.
export async function verifyFacebookToken(accessToken) {
  const appId = process.env.FACEBOOK_APP_ID;
  if (!appId) throw Object.assign(new Error('Facebook sign-in is not configured yet'), { status: 503 });
  if (process.env.FACEBOOK_APP_SECRET) {
    const dbg = await fetch(
      `https://graph.facebook.com/debug_token?input_token=${encodeURIComponent(accessToken)}`
      + `&access_token=${appId}|${process.env.FACEBOOK_APP_SECRET}`,
    );
    const data = await dbg.json().catch(() => ({}));
    if (!data?.data?.is_valid || String(data.data.app_id) !== String(appId)) {
      throw Object.assign(new Error('Facebook token could not be verified'), { status: 401 });
    }
  }
  const r = await fetch(
    `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(accessToken)}`,
  );
  if (!r.ok) throw Object.assign(new Error('Facebook token could not be verified'), { status: 401 });
  const info = await r.json();
  if (!info.email) throw Object.assign(new Error('Facebook account has no email address'), { status: 400 });
  return { providerId: info.id, email: info.email.toLowerCase(), name: info.name || info.email };
}
