// Staff access, enforced on the server for every admin endpoint.
// Ways in: the shared ADMIN_TOKEN header (full admin), a logged-in account
// whose email is in ADMIN_EMAILS (full admin), or a logged-in account whose
// stored role is admin / manager / support / hotel-manager. The role is read
// fresh from the store on each request, so role changes apply immediately
// without waiting for a new login token. Hotel managers are scoped to the
// hotels assigned to them (hotelSlugs); everyone else sees all hotels.
import { authUser } from './auth.js';

export const STAFF_ROLES = ['admin', 'manager', 'support', 'hotel-manager'];
export const ALL_STAFF = [...STAFF_ROLES];

export async function resolveStaff(store, req) {
  const token = process.env.ADMIN_TOKEN;
  if (token && req.headers['x-admin-token'] === token) {
    return { role: 'admin', email: 'admin-token', name: 'Admin', via: 'token', hotelSlugs: null };
  }
  const auth = authUser(req);
  if (!auth) return null;
  const emails = (process.env.ADMIN_EMAILS || '').split(',')
    .map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (emails.includes(String(auth.email).toLowerCase())) {
    return { role: 'admin', email: auth.email, name: auth.name || '', via: 'email', hotelSlugs: null, userId: auth.sub };
  }
  const user = await store.findOne('users', (u) => u.id === auth.sub);
  if (!user || !STAFF_ROLES.includes(user.role)) return null;
  return {
    role: user.role, email: user.email, name: user.name, via: 'role', userId: user.id,
    hotelSlugs: user.role === 'hotel-manager' ? (user.hotelSlugs || []) : null,
  };
}

// Middleware factory: requireStaff(store, ['admin','manager']) etc.
export function requireStaff(store, allowed = ALL_STAFF) {
  return async (req, res, next) => {
    try {
      const staff = await resolveStaff(store, req);
      if (!staff) {
        return res.status(403).json({
          error: 'Staff access required. Log in with a staff account or use the admin token.',
        });
      }
      if (!allowed.includes(staff.role)) {
        return res.status(403).json({ error: `Your role (${staff.role}) cannot do this.` });
      }
      req.staff = staff;
      return next();
    } catch (err) { return next(err); }
  };
}

// null = every hotel; otherwise only the assigned hotel slugs.
export const inScope = (staff, hotelSlug) => !staff?.hotelSlugs || staff.hotelSlugs.includes(hotelSlug);
export const scoped = (staff, rows, slugOf = (r) => r.hotelSlug) => rows.filter((r) => inScope(staff, slugOf(r)));
