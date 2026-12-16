import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useApp, CONTACT } from '../context.jsx';
import { api, apiErrorText } from '../api.js';
import { BookingCard, L } from './booking.jsx';

export function PaymentPage() {
  const { bookingId } = useParams();
  const [params] = useSearchParams();
  const { t, lang, money, currency, num } = useApp();
  const email = params.get('email') || '';
  const [data, setData] = useState(null);
  const [config, setConfig] = useState(null);
  const [method, setMethod] = useState(currency === 'BDT' ? 'bkash' : 'card');
  const [txnId, setTxnId] = useState('');
  const [payerRef, setPayerRef] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api(`/api/bookings/${bookingId}?email=${encodeURIComponent(email)}`)
      .then(setData)
      .catch((err) => setError(apiErrorText(err, lang)));
  }, [bookingId, email, lang]);

  useEffect(() => {
    load();
    api('/api/payments/config').then(setConfig).catch(() => setConfig(null));
  }, [load]);

  const booking = data?.booking;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const res = await api(`/api/bookings/${bookingId}/payments`, {
        method: 'POST', body: { email, method, txnId, payerRef },
      });
      setNotice(L(lang,
        'Payment submitted for verification. Your booking confirms once we verify it — we will email you. It is not marked paid yet.',
        'পেমেন্ট যাচাইয়ের জন্য জমা হয়েছে। যাচাই হলেই বুকিং নিশ্চিত হবে — আমরা ইমেইল করব। এখনো পেইড হিসেবে চিহ্নিত নয়।'));
      setData({ booking: res.booking, payments: [...(data.payments || []), res.payment] });
      setTxnId('');
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">{t('payAdvance')}</p>
          <h1>{booking ? `${money(booking.advanceUsd)} — ${t('advanceDue')}` : t('payAdvance')}</h1>
          <p>
            {L(lang,
              'Pay 20% now by international card or bKash. The remaining 80% is due on check-in day, cash or online.',
              'আন্তর্জাতিক কার্ড বা বিকাশে এখন ২০% দিন। বাকি ৮০% চেক-ইনের দিন নগদ বা অনলাইনে।')}
          </p>
        </div>
      </section>
      <section className="section">
        <div className="wrap detail-grid">
          <div>
            {booking ? <BookingCard booking={booking} email={email} showReview={false} onChanged={load} /> : null}
            {!booking && !error ? <div className="panel">{t('checking')}</div> : null}
            {data?.payments?.length ? (
              <div className="panel">
                <h2>{t('paymentStatus')}</h2>
                {data.payments.map((p) => (
                  <p key={p.id} className="booking-meta">
                    <span>{p.method === 'bkash' ? t('bkashMethod') : t('cardMethod')}</span>
                    <span>{t('txnId')}: <strong>{p.txnId}</strong></span>
                    <span>{money(p.amountUsd)}</span>
                    <span className={`pay-pill pay-${p.status}`}>
                      {p.status === 'verified' ? t('payVerified')
                        : p.status === 'rejected' ? t('payRejected') : t('payPendingVerification')}
                    </span>
                    {p.rejectReason ? <span>{p.rejectReason}</span> : null}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
          <aside>
            <div className="panel sticky-box">
              <h2>{t('payAdvance')}</h2>
              {booking?.paymentStatus === 'verified' ? (
                <div className="notice">✓ {t('payVerified')} — {t('statusConfirmed')}</div>
              ) : booking?.status === 'cancelled' ? (
                <div className="notice warn">{t('statusCancelled')}</div>
              ) : (
                <form className="form" onSubmit={submit}>
                  <div className="method-tabs" role="tablist" aria-label={t('payAdvance')}>
                    <button type="button" role="tab" aria-selected={method === 'card'}
                      className={method === 'card' ? 'on' : ''} onClick={() => setMethod('card')}>
                      💳 {t('cardMethod')}
                    </button>
                    <button type="button" role="tab" aria-selected={method === 'bkash'}
                      className={method === 'bkash' ? 'on' : ''} onClick={() => setMethod('bkash')}>
                      📱 {t('bkashMethod')}
                    </button>
                  </div>
                  {method === 'bkash' ? (
                    <div className="notice warn">
                      {config?.bkashConfigured
                        ? L(lang, `Send ${booking ? money(booking.advanceUsd) : ''} to bKash ${config.bkashNumber} (Payment), use booking ID ${bookingId} as reference, then enter the transaction ID below.`,
                          `বিকাশ ${config.bkashNumber} নম্বরে ${booking ? money(booking.advanceUsd) : ''} পেমেন্ট করুন, রেফারেন্সে বুকিং আইডি ${bookingId} দিন, তারপর নিচে লেনদেন আইডি লিখুন।`)
                        : L(lang, `bKash merchant number is being connected. Call ${CONTACT.phone} and we will guide your bKash advance, then enter the transaction ID below.`,
                          `বিকাশ মার্চেন্ট নম্বর সংযোগ করা হচ্ছে। ${CONTACT.phone} নম্বরে কল করুন, আমরা বিকাশ অগ্রিমে সাহায্য করব, তারপর নিচে লেনদেন আইডি লিখুন।`)}
                    </div>
                  ) : (
                    <div className="notice warn">
                      {config?.cardGatewayConfigured
                        ? L(lang, 'Pay by international card through our secure gateway link sent to your email, then enter the transaction reference below. Never share your full card number with us.',
                          'আপনার ইমেইলে পাঠানো নিরাপদ গেটওয়ে লিংকে আন্তর্জাতিক কার্ডে পেমেন্ট করুন, তারপর নিচে লেনদেন রেফারেন্স লিখুন। কখনো পুরো কার্ড নম্বর আমাদের দেবেন না।')
                        : L(lang, `Card gateway is being connected. Call ${CONTACT.phone} for a secure card payment link, then enter the transaction reference below. Never share your full card number.`,
                          `কার্ড গেটওয়ে সংযোগ করা হচ্ছে। নিরাপদ কার্ড পেমেন্ট লিংকের জন্য ${CONTACT.phone} নম্বরে কল করুন, তারপর নিচে লেনদেন রেফারেন্স লিখুন। কখনো পুরো কার্ড নম্বর দেবেন না।`)}
                    </div>
                  )}
                  {booking ? (
                    <table className="breakdown">
                      <tbody>
                        <tr><td>{t('total')}</td><td>{money(booking.totalUsd)}</td></tr>
                        <tr className="total"><td>{t('advanceDue')}</td><td>{money(booking.advanceUsd)}</td></tr>
                        <tr><td>{t('dueAtCheckin')}</td><td>{money(booking.dueAtCheckinUsd)}</td></tr>
                        {config ? (
                          <tr><td>1 USD = {num(config.bdtRate)} BDT</td>
                            <td>৳{num(Math.round(booking.advanceUsd * config.bdtRate).toLocaleString('en-IN'))}</td></tr>
                        ) : null}
                      </tbody>
                    </table>
                  ) : null}
                  <div className="field">
                    <label htmlFor="pay-txn">{t('txnId')} *</label>
                    <input id="pay-txn" required value={txnId} onChange={(e) => setTxnId(e.target.value)}
                      placeholder={method === 'bkash' ? 'e.g. 9HX7K2LMNP' : 'e.g. TXN-123456'} />
                  </div>
                  <div className="field">
                    <label htmlFor="pay-ref">
                      {method === 'bkash'
                        ? L(lang, 'Your bKash number', 'আপনার বিকাশ নম্বর')
                        : L(lang, 'Card last 4 digits (optional)', 'কার্ডের শেষ ৪ সংখ্যা (ঐচ্ছিক)')}
                    </label>
                    <input id="pay-ref" value={payerRef} onChange={(e) => setPayerRef(e.target.value)} />
                  </div>
                  {notice ? <div className="notice">{notice}</div> : null}
                  {error ? <div className="notice warn">{error}</div> : null}
                  <button type="submit" className="btn btn-gold btn-block" disabled={busy || !booking}>
                    {busy ? t('working') : t('submitPayment')}
                  </button>
                  <p className="form-note">
                    {L(lang,
                      'We verify every payment manually before confirming. Nothing is charged twice.',
                      'নিশ্চিত করার আগে প্রতিটি পেমেন্ট আমরা নিজে যাচাই করি। দুবার চার্জ হয় না।')}
                    {' '}<a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
                  </p>
                </form>
              )}
              <div className="stack-btns">
                <Link className="btn btn-outline btn-block" to="/lookup">{t('lookupBooking')}</Link>
                <Link className="btn btn-outline btn-block" to="/my-bookings">{t('myBookings')}</Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

export function AdminPaymentsPage() {
  const { t, lang, money } = useApp();
  const [token, setToken] = useState(() => sessionStorage.getItem('sl-admin-token') || '');
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async (tok) => {
    setError('');
    try {
      const rows = await api('/api/admin/payments', { adminToken: tok });
      setPayments(rows);
      sessionStorage.setItem('sl-admin-token', tok);
    } catch (err) { setError(apiErrorText(err, lang)); setPayments(null); }
  }, [lang]);

  useEffect(() => { load(token); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (id, action) => {
    setBusyId(id); setError('');
    try {
      await api(`/api/admin/payments/${id}/${action}`, {
        method: 'POST', adminToken: token,
        body: action === 'reject' ? { reason: 'Transaction could not be matched. Please check and pay again.' } : {},
      });
      await load(token);
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusyId(''); }
  };

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">StayLantern Admin</p>
          <h1>{L(lang, 'Payment verification', 'পেমেন্ট যাচাই')}</h1>
          <p>{L(lang, 'Verify card and bKash advances. A booking confirms only after verification.',
            'কার্ড ও বিকাশ অগ্রিম যাচাই করুন। যাচাইয়ের পরেই বুকিং নিশ্চিত হয়।')}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <div className="panel">
            <form className="form" onSubmit={(e) => { e.preventDefault(); load(token); }}>
              <div className="field">
                <label htmlFor="admin-token">ADMIN_TOKEN {L(lang, '(or log in as staff)', '(অথবা স্টাফ হিসেবে লগ ইন করুন)')}</label>
                <input id="admin-token" type="password" value={token}
                  onChange={(e) => setToken(e.target.value)} autoComplete="off" />
              </div>
              <button type="submit" className="btn btn-navy btn-sm">
                {L(lang, 'Load payments', 'পেমেন্ট দেখুন')}
              </button>
            </form>
            {error ? <div className="notice warn" style={{ marginTop: 14 }}>{error}</div> : null}
          </div>
          {payments && payments.length === 0 ? (
            <div className="empty-state">{L(lang, 'No payments submitted yet.', 'এখনো কোনো পেমেন্ট জমা হয়নি।')}</div>
          ) : null}
          {(payments || []).map((p) => (
            <article className="panel booking-card" key={p.id}>
              <p className="booking-meta">
                <span><strong>{p.booking?.hotelName || p.bookingId}</strong></span>
                <span>{t('bookingId')}: {p.bookingId}</span>
                <span>{p.guestEmail}</span>
                <span>{p.method === 'bkash' ? t('bkashMethod') : t('cardMethod')}</span>
                <span>{t('txnId')}: <strong>{p.txnId}</strong></span>
                {p.payerRef ? <span>{p.payerRef}</span> : null}
                <span>{money(p.amountUsd)} · ৳{p.amountBdt?.toLocaleString('en-IN')}</span>
                <span className={`pay-pill pay-${p.status}`}>{p.status}</span>
              </p>
              {p.status === 'pending_verification' ? (
                <div className="booking-actions">
                  <button type="button" className="btn btn-gold btn-sm" disabled={busyId === p.id}
                    onClick={() => act(p.id, 'verify')}>{L(lang, 'Verify & confirm', 'যাচাই ও নিশ্চিত করুন')}</button>
                  <button type="button" className="btn btn-outline btn-sm btn-danger" disabled={busyId === p.id}
                    onClick={() => act(p.id, 'reject')}>{L(lang, 'Reject', 'প্রত্যাখ্যান করুন')}</button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
