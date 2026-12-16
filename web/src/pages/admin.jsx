import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { useAuth } from '../auth.jsx';
import { api, apiErrorText } from '../api.js';
import { L } from './booking.jsx';

// Shared admin shell: staff log in with their account (role checked on the
// server) or paste the ADMIN_TOKEN. The token is kept in sessionStorage only.
export function useAdmin() {
  const { lang } = useApp();
  const { user } = useAuth();
  const [token, setToken] = useState(() => sessionStorage.getItem('sl-admin-token') || '');
  const [staff, setStaff] = useState(null);
  const [error, setError] = useState('');
  const call = useCallback(async (path, opts = {}) => api(path, { ...opts, adminToken: token }), [token]);
  const check = useCallback(async (tok = token) => {
    try {
      const data = await api('/api/admin/me', { adminToken: tok });
      setStaff(data.staff); setError('');
      if (tok) sessionStorage.setItem('sl-admin-token', tok);
      return data.staff;
    } catch (err) { setStaff(null); setError(apiErrorText(err, lang)); return null; }
  }, [token, lang]);
  useEffect(() => { check(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { token, setToken, staff, error, setError, call, check, user };
}

export function AdminShell({ title, sub, children, admin }) {
  const { lang } = useApp();
  const tabs = [
    ['/admin', L(lang, 'Dashboard', 'ড্যাশবোর্ড')],
    ['/admin/payments', L(lang, 'Payments', 'পেমেন্ট')],
  ];
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">StayLantern Admin{admin.staff ? ` · ${admin.staff.role}` : ''}</p>
          <h1>{title}</h1>
          <p>{sub}</p>
        </div>
      </section>
      <section className="section admin-section">
        <div className="wrap">
          <nav className="admin-tabs" aria-label="Admin">
            {tabs.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/admin'}
                className={({ isActive }) => `admin-tab${isActive ? ' on' : ''}`}>{label}</NavLink>
            ))}
          </nav>
          {!admin.staff ? (
            <div className="panel">
              <h2>{L(lang, 'Staff sign-in', 'স্টাফ লগ ইন')}</h2>
              <p className="form-note">
                {admin.user
                  ? L(lang, `Signed in as ${admin.user.email}. If your account has a staff role you are in automatically; otherwise paste the admin token.`,
                    `${admin.user.email} হিসেবে লগ ইন আছেন। স্টাফ ভূমিকা থাকলে সরাসরি ঢুকতে পারবেন; নাহলে অ্যাডমিন টোকেন দিন।`)
                  : L(lang, 'Log in with a staff account, or paste the ADMIN_TOKEN from the server settings.',
                    'স্টাফ অ্যাকাউন্টে লগ ইন করুন, অথবা সার্ভারের ADMIN_TOKEN দিন।')}
              </p>
              <form className="admin-token-form" onSubmit={(e) => { e.preventDefault(); admin.check(admin.token); }}>
                <div className="field admin-token-field">
                  <label htmlFor="admin-token">ADMIN_TOKEN</label>
                  <input id="admin-token" type="password" value={admin.token} autoComplete="off"
                    onChange={(e) => admin.setToken(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-navy btn-sm">{L(lang, 'Open admin', 'অ্যাডমিন খুলুন')}</button>
                {!admin.user ? <Link className="btn btn-outline btn-sm" to="/login">{L(lang, 'Log in', 'লগ ইন')}</Link> : null}
              </form>
              {admin.error ? <div className="notice warn" style={{ marginTop: 14 }}>{admin.error}</div> : null}
            </div>
          ) : children}
        </div>
      </section>
    </>
  );
}

export function StatCard({ label, value, sub }) {
  return (
    <article className="stat-card">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {sub ? <span className="stat-sub">{sub}</span> : null}
    </article>
  );
}

export function AdminDashboardPage() {
  const { t, lang, money, num } = useApp();
  const admin = useAdmin();
  const [data, setData] = useState(null);
  const [bookings, setBookings] = useState(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await admin.call('/api/admin/dashboard'));
      setError('');
    } catch (err) { setError(apiErrorText(err, lang)); }
  }, [admin, lang]);
  const loadBookings = useCallback(async () => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (status) params.set('status', status);
    try { setBookings(await admin.call(`/api/admin/bookings?${params}`)); }
    catch (err) { setError(apiErrorText(err, lang)); }
  }, [admin, lang, q, status]);

  useEffect(() => { if (admin.staff) { load(); loadBookings(); } }, [admin.staff]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = data?.totals;
  return (
    <AdminShell admin={admin}
      title={L(lang, 'Admin dashboard', 'অ্যাডমিন ড্যাশবোর্ড')}
      sub={L(lang, 'Bookings, advances, money due at check-in and live hotels — real numbers from the booking system.',
        'বুকিং, অগ্রিম, চেক-ইনে বাকি টাকা ও লাইভ হোটেল — বুকিং সিস্টেমের আসল সংখ্যা।')}>
      {error ? <div className="notice warn">{error}</div> : null}
      {!totals ? <div className="panel">{t('checking')}</div> : (
        <>
          <div className="stat-grid">
            <StatCard label={L(lang, 'Bookings', 'বুকিং')} value={num(totals.bookings)}
              sub={`${num(totals.confirmed)} ${L(lang, 'confirmed', 'নিশ্চিত')} · ${num(totals.pendingPayment)} ${L(lang, 'awaiting advance', 'অগ্রিমের অপেক্ষায়')} · ${num(totals.cancelled)} ${L(lang, 'cancelled', 'বাতিল')}`} />
            <StatCard label={L(lang, 'Verified advance', 'যাচাইকৃত অগ্রিম')} value={money(totals.verifiedAdvanceUsd)}
              sub={L(lang, '20% advances verified by staff', 'স্টাফ যাচাই করা ২০% অগ্রিম')} />
            <StatCard label={L(lang, 'Pending advance', 'অপেক্ষমাণ অগ্রিম')} value={money(totals.pendingAdvanceUsd)}
              sub={`${num(totals.pendingPayments)} ${L(lang, 'payments to verify', 'পেমেন্ট যাচাই বাকি')}`} />
            <StatCard label={L(lang, 'Due at check-in', 'চেক-ইনে বাকি')} value={money(totals.dueAtCheckinUsd)}
              sub={`${money(totals.confirmedDueUsd)} ${L(lang, 'on confirmed bookings', 'নিশ্চিত বুকিংয়ে')}`} />
            <StatCard label={L(lang, 'Booking value', 'বুকিং মূল্য')} value={money(totals.revenueUsd)}
              sub={L(lang, 'Active bookings, before refunds', 'সক্রিয় বুকিং, ফেরতের আগে')} />
            {totals.users != null ? (
              <StatCard label={L(lang, 'Users', 'ব্যবহারকারী')} value={num(totals.users)}
                sub={L(lang, 'Registered accounts', 'নিবন্ধিত অ্যাকাউন্ট')} />
            ) : null}
            <StatCard label={L(lang, 'Live hotels / rooms', 'লাইভ হোটেল / রুম')}
              value={`${num(totals.liveHotels)} / ${num(totals.liveRooms)}`}
              sub={`${num(totals.cities)} ${L(lang, 'cities', 'শহর')}`} />
            <StatCard label={L(lang, 'Refunds pending', 'ফেরত অপেক্ষমাণ')} value={money(totals.refundsPendingUsd)}
              sub={totals.openRequests != null
                ? `${num(totals.openRequests)} ${L(lang, 'new corporate/wedding requests', 'নতুন কর্পোরেট/বিয়ে অনুরোধ')}`
                : `${num(totals.waitingWaitlist)} ${L(lang, 'on waitlist', 'অপেক্ষা তালিকায়')}`} />
          </div>

          <div className="panel">
            <h2>{L(lang, 'Recent bookings', 'সাম্প্রতিক বুকিং')}</h2>
            {data.recentBookings.length === 0
              ? <p className="form-note">{L(lang, 'No bookings yet. New bookings appear here the moment guests book.', 'এখনো বুকিং নেই। অতিথি বুক করলেই এখানে দেখাবে।')}</p>
              : <BookingRows rows={data.recentBookings} />}
          </div>

          <div className="panel">
            <h2>{L(lang, 'All bookings', 'সব বুকিং')}</h2>
            <form className="admin-filter" onSubmit={(e) => { e.preventDefault(); loadBookings(); }}>
              <input aria-label={L(lang, 'Search bookings', 'বুকিং খুঁজুন')} value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={L(lang, 'Booking ID, guest, email or hotel', 'বুকিং আইডি, অতিথি, ইমেইল বা হোটেল')} />
              <select aria-label={L(lang, 'Status', 'অবস্থা')} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">{L(lang, 'All statuses', 'সব অবস্থা')}</option>
                <option value="pending_payment">{t('statusPendingPayment')}</option>
                <option value="confirmed">{t('statusConfirmed')}</option>
                <option value="cancelled">{t('statusCancelled')}</option>
              </select>
              <button type="submit" className="btn btn-navy btn-sm">{t('search')}</button>
            </form>
            {bookings && bookings.length === 0
              ? <p className="form-note">{L(lang, 'No bookings match.', 'কোনো বুকিং মেলেনি।')}</p>
              : <BookingRows rows={bookings || []} />}
          </div>
        </>
      )}
    </AdminShell>
  );
}

export function BookingRows({ rows }) {
  const { lang, money } = useApp();
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead><tr>
          <th>{L(lang, 'Booking', 'বুকিং')}</th><th>{L(lang, 'Guest', 'অতিথি')}</th>
          <th>{L(lang, 'Stay', 'থাকা')}</th><th>{L(lang, 'Total / advance / due', 'মোট / অগ্রিম / বাকি')}</th>
          <th>{L(lang, 'Status', 'অবস্থা')}</th>
        </tr></thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td><strong>{b.hotelName}</strong><br /><span className="muted-sm">{b.id} · {lang === 'bn' ? b.roomNameBn : b.roomNameEn}</span></td>
              <td>{b.guestName}<br /><span className="muted-sm">{b.guestEmail}</span></td>
              <td>{b.checkin} → {b.checkout}<br /><span className="muted-sm">{b.nights} {L(lang, 'nights', 'রাত')} · {b.roomsCount} {L(lang, 'rooms', 'রুম')}</span></td>
              <td>{money(b.totalUsd)}<br /><span className="muted-sm">{money(b.advanceUsd)} / {money(b.dueAtCheckinUsd)}</span></td>
              <td><span className={`status-pill st-${b.rawStatus || b.status}`}>{b.status}</span><br />
                <span className={`pay-pill pay-${b.paymentStatus}`}>{b.paymentStatus}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
