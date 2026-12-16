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
  const role = admin.staff?.role;
  const tabs = [
    ['/admin', L(lang, 'Dashboard', 'ড্যাশবোর্ড'), null],
    ['/admin/catalog', L(lang, 'Hotels & rooms', 'হোটেল ও রুম'), ['admin', 'manager', 'hotel-manager']],
    ['/admin/payments', L(lang, 'Payments', 'পেমেন্ট'), ['admin', 'manager', 'hotel-manager']],
    ['/admin/staff', L(lang, 'Staff', 'স্টাফ'), ['admin', 'manager']],
  ].filter(([, , roles]) => !roles || !role || roles.includes(role));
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

export function AdminCatalogPage() {
  const { lang, money, num } = useApp();
  const admin = useAdmin();
  const [catalog, setCatalog] = useState(null);
  const [city, setCity] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [drafts, setDrafts] = useState({});

  const load = useCallback(async () => {
    try { setCatalog(await admin.call('/api/admin/catalog')); setError(''); }
    catch (err) { setError(apiErrorText(err, lang)); }
  }, [admin, lang]);
  useEffect(() => { if (admin.staff) load(); }, [admin.staff]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (path, body, label) => {
    setError(''); setNotice('');
    try {
      await admin.call(path, { method: 'PATCH', body });
      setNotice(L(lang, `${label} saved — the public site now shows the change.`,
        `${label} সংরক্ষিত — পাবলিক সাইটে এখন পরিবর্তন দেখাচ্ছে।`));
      await load();
    } catch (err) { setError(apiErrorText(err, lang)); }
  };
  const draft = (id, key, fallback) => drafts[`${id}:${key}`] ?? fallback;
  const setDraft = (id, key, value) => setDrafts({ ...drafts, [`${id}:${key}`]: value });

  const hotels = (catalog?.hotels || []).filter((h) => (!city || h.citySlug === city)
    && (!q || h.name.toLowerCase().includes(q.toLowerCase())));
  const cityName = (slug) => {
    const c = catalog?.cities.find((x) => x.slug === slug);
    return c ? (lang === 'bn' ? c.nameBn : c.name) : slug;
  };

  return (
    <AdminShell admin={admin}
      title={L(lang, 'Hotels, rooms & cities', 'হোটেল, রুম ও শহর')}
      sub={L(lang, 'Price, discount, room count and live/hide. Every change reflects on the public site and in booking prices at once.',
        'দাম, ছাড়, রুমের সংখ্যা ও লাইভ/লুকান। প্রতিটি পরিবর্তন সঙ্গে সঙ্গে পাবলিক সাইট ও বুকিং দামে দেখায়।')}>
      {error ? <div className="notice warn">{error}</div> : null}
      {notice ? <div className="notice" style={{ marginBottom: 16 }}>{notice}</div> : null}
      {!catalog ? <div className="panel">{L(lang, 'Loading catalog…', 'ক্যাটালগ লোড হচ্ছে…')}</div> : (
        <>
          <div className="panel">
            <h2>{L(lang, 'Cities', 'শহর')} ({num(catalog.cities.filter((c) => c.live).length)}/{num(catalog.cities.length)} {L(lang, 'live', 'লাইভ')})</h2>
            <div className="city-toggle-grid">
              {catalog.cities.map((c) => (
                <label key={c.slug} className={`city-toggle${c.live ? '' : ' off'}`}>
                  <input type="checkbox" checked={c.live}
                    onChange={(e) => save(`/api/admin/catalog/cities/${c.slug}`, { live: e.target.checked },
                      lang === 'bn' ? c.nameBn : c.name)} />
                  <span>{lang === 'bn' ? c.nameBn : c.name}</span>
                  <span className="muted-sm">{c.live ? L(lang, 'Live', 'লাইভ') : L(lang, 'Hidden', 'লুকানো')}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>{L(lang, 'Hotels & rooms', 'হোটেল ও রুম')}</h2>
            <div className="admin-filter">
              <input aria-label={L(lang, 'Search hotels', 'হোটেল খুঁজুন')} value={q}
                onChange={(e) => setQ(e.target.value)} placeholder={L(lang, 'Search hotel name', 'হোটেলের নাম খুঁজুন')} />
              <select aria-label={L(lang, 'City', 'শহর')} value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">{L(lang, 'All cities', 'সব শহর')}</option>
                {catalog.cities.map((c) => (
                  <option key={c.slug} value={c.slug}>{lang === 'bn' ? c.nameBn : c.name}</option>
                ))}
              </select>
            </div>
            <p className="form-note">{num(hotels.length)} {L(lang, 'hotels shown. Prices are per night in USD; guests see USD/BDT on the site.',
              'হোটেল দেখাচ্ছে। দাম প্রতি রাত USD-তে; অতিথিরা সাইটে USD/BDT দেখেন।')}</p>
            {hotels.map((h) => (
              <article key={h.slug} className={`catalog-hotel${h.live ? '' : ' is-hidden'}`}>
                <div className="catalog-hotel-head">
                  <div>
                    <strong>{h.name}</strong>
                    <span className="muted-sm"> · {cityName(h.citySlug)} · {num(h.star)}★ · {L(lang, 'from', 'শুরু')} {money(h.priceFrom)}</span>
                    {!h.live ? <span className="pay-pill pay-rejected">{L(lang, 'Hidden from public', 'পাবলিক থেকে লুকানো')}</span> : null}
                  </div>
                  <div className="catalog-hotel-actions">
                    <label className="inline-field">
                      {L(lang, 'Hotel discount %', 'হোটেল ছাড় %')}
                      <input type="number" min="0" max="90" value={draft(h.slug, 'discount', h.discountPct)}
                        onChange={(e) => setDraft(h.slug, 'discount', e.target.value)} />
                    </label>
                    <button type="button" className="btn btn-outline btn-sm"
                      onClick={() => save(`/api/admin/catalog/hotels/${h.slug}`,
                        { discountPct: Number(draft(h.slug, 'discount', h.discountPct)) }, h.name)}>
                      {L(lang, 'Save discount', 'ছাড় সংরক্ষণ')}
                    </button>
                    <label className="live-switch">
                      <input type="checkbox" checked={h.ownLive}
                        onChange={(e) => save(`/api/admin/catalog/hotels/${h.slug}`, { live: e.target.checked }, h.name)} />
                      {h.ownLive ? L(lang, 'Live', 'লাইভ') : L(lang, 'Hidden', 'লুকানো')}
                    </label>
                  </div>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table catalog-rooms">
                    <thead><tr>
                      <th>{L(lang, 'Room', 'রুম')}</th><th>{L(lang, 'Price USD/night', 'দাম USD/রাত')}</th>
                      <th>{L(lang, 'Discount %', 'ছাড় %')}</th><th>{L(lang, 'Rooms available', 'উপলব্ধ রুম')}</th>
                      <th>{L(lang, 'Live', 'লাইভ')}</th><th aria-label="Save" />
                    </tr></thead>
                    <tbody>
                      {catalog.rooms.filter((r) => r.hotelSlug === h.slug).map((r) => (
                        <tr key={r.id} className={r.live ? '' : 'is-hidden'}>
                          <td><strong>{lang === 'bn' ? r.nameBn : r.nameEn}</strong><br />
                            <span className="muted-sm">{L(lang, 'list', 'তালিকা')} {money(r.listPriceUsd)} · {num(r.maxGuests)} {L(lang, 'guests', 'অতিথি')}</span></td>
                          <td><input type="number" min="1" aria-label={`${r.nameEn} price`}
                            value={draft(r.id, 'price', r.priceUsd)}
                            onChange={(e) => setDraft(r.id, 'price', e.target.value)} /></td>
                          <td><input type="number" min="0" max="90" aria-label={`${r.nameEn} discount`}
                            value={draft(r.id, 'discount', r.discountPct)}
                            onChange={(e) => setDraft(r.id, 'discount', e.target.value)} /></td>
                          <td><input type="number" min="0" max="500" aria-label={`${r.nameEn} rooms`}
                            value={draft(r.id, 'count', r.availableRooms)}
                            onChange={(e) => setDraft(r.id, 'count', e.target.value)} /></td>
                          <td><input type="checkbox" checked={r.live} aria-label={`${r.nameEn} live`}
                            onChange={(e) => save(`/api/admin/catalog/rooms/${r.id}`, { live: e.target.checked }, r.nameEn)} /></td>
                          <td><button type="button" className="btn btn-gold btn-sm"
                            onClick={() => save(`/api/admin/catalog/rooms/${r.id}`, {
                              priceUsd: Number(draft(r.id, 'price', r.priceUsd)),
                              discountPct: Number(draft(r.id, 'discount', r.discountPct)),
                              availableRooms: Number(draft(r.id, 'count', r.availableRooms)),
                            }, r.nameEn)}>{L(lang, 'Save', 'সংরক্ষণ')}</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </AdminShell>
  );
}

const ROLE_LABELS = {
  admin: ['Admin — everything', 'অ্যাডমিন — সবকিছু'],
  manager: ['Manager — operations, no staff changes', 'ম্যানেজার — পরিচালনা, স্টাফ বদল নয়'],
  support: ['Support — chat and requests', 'সাপোর্ট — চ্যাট ও অনুরোধ'],
  'hotel-manager': ['Hotel manager — own hotel only', 'হোটেল ম্যানেজার — শুধু নিজের হোটেল'],
  guest: ['Guest — no staff access', 'অতিথি — স্টাফ প্রবেশ নেই'],
};
export const roleLabel = (lang, role) => L(lang, ...(ROLE_LABELS[role] || [role, role]));

function HotelPicker({ hotels, value, onChange, lang }) {
  const [q, setQ] = useState('');
  const shown = hotels.filter((h) => !q || h.name.toLowerCase().includes(q.toLowerCase())
    || h.citySlug.includes(q.toLowerCase()));
  return (
    <div className="hotel-picker">
      <input aria-label={L(lang, 'Search hotels to assign', 'নিযুক্ত করতে হোটেল খুঁজুন')} value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={L(lang, 'Search hotel or city to assign…', 'নিযুক্ত করতে হোটেল বা শহর খুঁজুন…')} />
      <div className="hotel-picker-list">
        {shown.map((h) => (
          <label key={h.slug}>
            <input type="checkbox" checked={value.includes(h.slug)}
              onChange={(e) => onChange(e.target.checked
                ? [...value, h.slug] : value.filter((s) => s !== h.slug))} />
            <span>{h.name}</span><span className="muted-sm">{h.citySlug}</span>
          </label>
        ))}
      </div>
      <p className="form-note">{value.length} {L(lang, 'hotel(s) assigned', 'হোটেল নিযুক্ত')}</p>
    </div>
  );
}

export function AdminStaffPage() {
  const { lang, num } = useApp();
  const admin = useAdmin();
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [invite, setInvite] = useState({ email: '', role: 'support', hotelSlugs: [] });
  const [edits, setEdits] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isAdmin = admin.staff?.role === 'admin';

  const load = useCallback(async () => {
    try {
      setData(await admin.call('/api/admin/staff'));
      setUsers(await admin.call('/api/admin/users'));
      const catalog = await admin.call('/api/admin/catalog').catch(() => ({ hotels: [] }));
      setHotels(catalog.hotels || []);
      setError('');
    } catch (err) { setError(apiErrorText(err, lang)); }
  }, [admin, lang]);
  useEffect(() => { if (admin.staff) load(); }, [admin.staff]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (fn, okText) => {
    setError(''); setNotice('');
    try { const r = await fn(); setNotice(r?.note || okText); await load(); }
    catch (err) { setError(apiErrorText(err, lang)); }
  };
  const editOf = (u) => edits[u.id] || { role: u.role, hotelSlugs: u.hotelSlugs || [] };

  return (
    <AdminShell admin={admin}
      title={L(lang, 'Staff & roles', 'স্টাফ ও ভূমিকা')}
      sub={L(lang, 'Admin, manager, support and hotel manager (own hotel only). Invite by email — access activates when that email signs up.',
        'অ্যাডমিন, ম্যানেজার, সাপোর্ট ও হোটেল ম্যানেজার (শুধু নিজের হোটেল)। ইমেইলে আমন্ত্রণ দিন — ওই ইমেইলে সাইন আপ করলেই প্রবেশ চালু।')}>
      {error ? <div className="notice warn">{error}</div> : null}
      {notice ? <div className="notice" style={{ marginBottom: 16 }}>{notice}</div> : null}
      {!isAdmin && admin.staff ? (
        <div className="notice warn" style={{ marginBottom: 16 }}>
          {L(lang, 'You can view staff. Only an admin can invite or change roles.',
            'আপনি স্টাফ দেখতে পারবেন। শুধু অ্যাডমিন আমন্ত্রণ বা ভূমিকা বদলাতে পারেন।')}
        </div>
      ) : null}

      {isAdmin ? (
        <div className="panel">
          <h2>{L(lang, 'Invite staff by email', 'ইমেইলে স্টাফ আমন্ত্রণ')}</h2>
          <form className="form" onSubmit={(e) => {
            e.preventDefault();
            act(() => admin.call('/api/admin/staff/invite', { method: 'POST', body: invite }),
              L(lang, 'Invite saved.', 'আমন্ত্রণ সংরক্ষিত।'));
          }}>
            <div className="admin-filter">
              <input type="email" required aria-label="Email" value={invite.email}
                onChange={(e) => setInvite({ ...invite, email: e.target.value })}
                placeholder={L(lang, 'staff@example.com', 'staff@example.com')} />
              <select aria-label={L(lang, 'Role', 'ভূমিকা')} value={invite.role}
                onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
                {['admin', 'manager', 'support', 'hotel-manager'].map((r) => (
                  <option key={r} value={r}>{roleLabel(lang, r)}</option>
                ))}
              </select>
            </div>
            {invite.role === 'hotel-manager' ? (
              <HotelPicker hotels={hotels} lang={lang} value={invite.hotelSlugs}
                onChange={(hotelSlugs) => setInvite({ ...invite, hotelSlugs })} />
            ) : null}
            <button type="submit" className="btn btn-gold btn-sm">
              {L(lang, 'Send invite', 'আমন্ত্রণ পাঠান')}
            </button>
            <p className="form-note">
              {L(lang, 'If the email already has an account the role applies at once. Otherwise it activates on signup with that email.',
                'ইমেইলে ইতিমধ্যে অ্যাকাউন্ট থাকলে ভূমিকা সঙ্গে সঙ্গে প্রযোজ্য। নাহলে ওই ইমেইলে সাইন আপ করলে চালু হবে।')}
            </p>
          </form>
        </div>
      ) : null}

      <div className="panel">
        <h2>{L(lang, 'Current staff', 'বর্তমান স্টাফ')} ({num(data?.staff?.length || 0)})</h2>
        {!data ? <p className="form-note">{L(lang, 'Loading…', 'লোড হচ্ছে…')}</p> : null}
        {data && data.staff.length === 0 ? (
          <p className="form-note">{L(lang, 'No staff accounts yet. Access is by admin token / admin email until you invite staff.',
            'এখনো স্টাফ অ্যাকাউন্ট নেই। আমন্ত্রণ না দেওয়া পর্যন্ত অ্যাডমিন টোকেন/ইমেইল দিয়েই প্রবেশ।')}</p>
        ) : null}
        {(data?.staff || []).map((u) => {
          const edit = editOf(u);
          return (
            <article key={u.id} className="staff-row">
              <div>
                <strong>{u.name}</strong> <span className="muted-sm">{u.email}</span><br />
                <span className="pay-pill pay-pending_verification">{roleLabel(lang, u.role)}</span>
                {u.hotelSlugs?.length ? (
                  <span className="muted-sm"> {u.hotelSlugs.map((s) => hotels.find((h) => h.slug === s)?.name || s).join(', ')}</span>
                ) : null}
              </div>
              {isAdmin ? (
                <div className="staff-edit">
                  <select aria-label={`${u.email} role`} value={edit.role}
                    onChange={(e) => setEdits({ ...edits, [u.id]: { ...edit, role: e.target.value } })}>
                    {['guest', 'admin', 'manager', 'support', 'hotel-manager'].map((r) => (
                      <option key={r} value={r}>{roleLabel(lang, r)}</option>
                    ))}
                  </select>
                  {edit.role === 'hotel-manager' ? (
                    <HotelPicker hotels={hotels} lang={lang} value={edit.hotelSlugs}
                      onChange={(hotelSlugs) => setEdits({ ...edits, [u.id]: { ...edit, hotelSlugs } })} />
                  ) : null}
                  <button type="button" className="btn btn-outline btn-sm"
                    onClick={() => act(() => admin.call(`/api/admin/staff/${u.id}`,
                      { method: 'PATCH', body: edit }), L(lang, 'Role saved.', 'ভূমিকা সংরক্ষিত।'))}>
                    {L(lang, 'Save role', 'ভূমিকা সংরক্ষণ')}
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="panel">
        <h2>{L(lang, 'Invites', 'আমন্ত্রণ')}</h2>
        {(data?.invites || []).length === 0
          ? <p className="form-note">{L(lang, 'No invites yet.', 'এখনো আমন্ত্রণ নেই।')}</p> : null}
        {(data?.invites || []).map((i) => (
          <p key={i.id} className="booking-meta">
            <span><strong>{i.email}</strong></span>
            <span>{roleLabel(lang, i.role)}</span>
            <span className={`pay-pill ${i.status === 'claimed' ? 'pay-verified' : i.status === 'revoked' ? 'pay-rejected' : 'pay-pending_verification'}`}>{i.status}</span>
            {isAdmin && i.status === 'invited' ? (
              <button type="button" className="btn btn-outline btn-sm btn-danger"
                onClick={() => act(() => admin.call(`/api/admin/staff/invites/${i.id}`,
                  { method: 'PATCH', body: { status: 'revoked' } }),
                L(lang, 'Invite revoked.', 'আমন্ত্রণ বাতিল।'))}>
                {L(lang, 'Revoke', 'বাতিল করুন')}
              </button>
            ) : null}
          </p>
        ))}
      </div>

      <div className="panel">
        <h2>{L(lang, 'All users', 'সব ব্যবহারকারী')} ({num(users.length)})</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>{L(lang, 'Name', 'নাম')}</th><th>Email</th>
              <th>{L(lang, 'Role', 'ভূমিকা')}</th><th>{L(lang, 'Joined', 'যোগ দিয়েছেন')}</th></tr></thead>
            <tbody>
              {users.slice(0, 100).map((u) => (
                <tr key={u.id}><td>{u.name}</td><td>{u.email}</td>
                  <td>{roleLabel(lang, u.role)}</td>
                  <td>{u.createdAt ? String(u.createdAt).slice(0, 10) : '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
