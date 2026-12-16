import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp, CONTACT } from '../context.jsx';
import { api, apiErrorText } from '../api.js';
import { BookingCard, L } from './booking.jsx';

export function MyBookingsPage() {
  const { t, lang } = useApp();
  const [bookings, setBookings] = useState(null);
  const [waitlist, setWaitlist] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('/api/my/bookings').then(setBookings).catch((err) => setError(apiErrorText(err, lang)));
    api('/api/my/waitlist').then(setWaitlist).catch(() => setWaitlist([]));
  }, [lang]);
  useEffect(load, [load]);

  const cancelWait = async (id) => {
    try { await api(`/api/waitlist/${id}/cancel`, { method: 'POST', body: {} }); load(); }
    catch (err) { setError(apiErrorText(err, lang)); }
  };

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">{t('myBookings')}</p>
          <h1>{t('myBookings')}</h1>
          <p>{t('cancelPolicy')}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          {error ? <div className="notice warn" style={{ marginBottom: 18 }}>{error}</div> : null}
          {bookings === null && !error ? <div className="panel">{t('checking')}</div> : null}
          {bookings?.length === 0 ? (
            <div className="empty-state">
              <h2>{t('myBookings')}</h2>
              <p>{t('noBookingsYet')}</p>
              <Link className="btn btn-gold" to="/hotels">{t('hotels')}</Link>{' '}
              <Link className="btn btn-outline" to="/lookup">{t('lookupBooking')}</Link>
            </div>
          ) : null}
          {(bookings || []).map((b) => (
            <BookingCard key={b.id} booking={b} onChanged={load} />
          ))}
          {waitlist.filter((w) => w.status === 'waiting').length ? (
            <>
              <h2 style={{ marginTop: 34 }}>{L(lang, 'My waitlist', 'আমার অপেক্ষা তালিকা')}</h2>
              {waitlist.filter((w) => w.status === 'waiting').map((w) => (
                <article className="panel booking-card" key={w.id}>
                  <p className="booking-meta">
                    <span><strong>{w.hotelName}</strong></span>
                    <span>{w.checkin} → {w.checkout}</span>
                    <span>{w.roomType}</span>
                    <span className="pay-pill pay-pending_verification">
                      {L(lang, 'Waiting — first come, first served', 'অপেক্ষায় — আগে এলে আগে পাবেন')}
                    </span>
                  </p>
                  <button type="button" className="btn btn-outline btn-sm btn-danger"
                    onClick={() => cancelWait(w.id)}>{t('remove')}</button>
                </article>
              ))}
            </>
          ) : null}
          <p className="form-note">
            {L(lang, 'Booked as a guest?', 'অতিথি হিসেবে বুক করেছেন?')}{' '}
            <Link to="/lookup">{t('lookupBooking')}</Link> · <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
          </p>
        </div>
      </section>
    </>
  );
}

export function LookupPage() {
  const { t, lang } = useApp();
  const [form, setForm] = useState({ bookingId: '', email: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setResult(null);
    try {
      setResult(await api('/api/bookings/lookup', { method: 'POST', body: form }));
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">{t('lookupBooking')}</p>
          <h1>{t('findMyBooking')}</h1>
          <p>{t('lookupSub')}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap auth-wrap" style={{ maxWidth: 760 }}>
          <div className="panel auth-panel">
            <form className="form" onSubmit={submit}>
              <div className="field">
                <label htmlFor="lk-id">{t('bookingId')}</label>
                <input id="lk-id" required placeholder="SL-20261220-ABC234" value={form.bookingId}
                  onChange={set('bookingId')} style={{ textTransform: 'uppercase' }} />
              </div>
              <div className="field">
                <label htmlFor="lk-email">{t('yourEmail')}</label>
                <input id="lk-email" type="email" required value={form.email} onChange={set('email')} />
              </div>
              {error ? <div className="notice warn">{error}</div> : null}
              <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
                {busy ? t('working') : t('findMyBooking')}
              </button>
            </form>
            <p className="form-note" style={{ marginTop: 14 }}>
              {L(lang, 'Lost your booking ID? Call us with your phone number.',
                'বুকিং আইডি হারিয়েছেন? ফোন নম্বরসহ আমাদের কল করুন।')}{' '}
              <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
            </p>
          </div>
          {result?.booking ? (
            <BookingCard booking={result.booking} email={form.email}
              onChanged={(b) => setResult({ ...result, booking: b })} />
          ) : null}
        </div>
      </section>
    </>
  );
}
