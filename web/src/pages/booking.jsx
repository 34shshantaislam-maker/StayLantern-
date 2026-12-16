import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context.jsx';
import { api, apiErrorText } from '../api.js';
import { Photo, imgUrl } from '../components.jsx';

export const L = (lang, en, bn) => (lang === 'bn' ? bn : en);

export function statusLabel(t, booking) {
  return {
    pending_payment: t('statusPendingPayment'),
    confirmed: t('statusConfirmed'),
    cancelled: t('statusCancelled'),
    completed: t('statusCompleted'),
  }[booking.status] || booking.status;
}

export function paymentLabel(t, booking) {
  return {
    unpaid: t('payUnpaid'),
    pending_verification: t('payPendingVerification'),
    verified: t('payVerified'),
    rejected: t('payRejected'),
  }[booking.paymentStatus] || booking.paymentStatus;
}

export function PriceBreakdown({ quote }) {
  const { t, money, num } = useApp();
  if (!quote) return null;
  return (
    <table className="breakdown">
      <tbody>
        <tr>
          <td>{money(quote.pricePerNightUsd)} × {num(quote.nights)} {t('nights')} × {num(quote.roomsCount)} {t('rooms')}</td>
          <td>{money(quote.subtotalUsd)}</td>
        </tr>
        {quote.discountUsd > 0 ? (
          <tr><td>{t('discount')} ({quote.couponCode} −{num(quote.discountPct)}%)</td><td>−{money(quote.discountUsd)}</td></tr>
        ) : null}
        <tr><td>{t('taxIncluded')}</td><td>{money(quote.taxIncludedUsd)}</td></tr>
        <tr className="total"><td>{t('total')}</td><td>{money(quote.totalUsd)}</td></tr>
        <tr><td>{t('advanceDue')}</td><td>{money(quote.advanceUsd)}</td></tr>
        <tr><td>{t('dueAtCheckin')}</td><td>{money(quote.dueAtCheckinUsd)}</td></tr>
      </tbody>
    </table>
  );
}

export function BookingCard({ booking, email, onChanged, showReview = true }) {
  const { t, lang, money, num } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [review, setReview] = useState({ rating: 9, text: '' });
  const [showReviewForm, setShowReviewForm] = useState(false);
  const payEmail = email || booking.guestEmail;

  const cancel = async () => {
    const refund = booking.refundIfCancelledNowUsd || 0;
    const text = refund > 0
      ? L(lang, `Cancel this booking? ${money(refund)} will be refunded to your original payment method.`,
        `বুকিং বাতিল করবেন? ${money(refund)} মূল পেমেন্ট মাধ্যমে ফেরত যাবে।`)
      : L(lang, 'Cancel this booking? No advance refund applies for this cancellation.',
        'বুকিং বাতিল করবেন? এই বাতিলে অগ্রিম ফেরত প্রযোজ্য নয়।');
    if (!window.confirm(text)) return;
    setBusy(true); setError('');
    try {
      const data = await api(`/api/bookings/${booking.id}/cancel`, {
        method: 'POST', body: { email: payEmail },
      });
      setNotice(L(lang,
        `Booking cancelled.${data.booking.refundUsd > 0 ? ` Refund of ${money(data.booking.refundUsd)} is pending.` : ''}`,
        `বুকিং বাতিল হয়েছে।${data.booking.refundUsd > 0 ? ` ${money(data.booking.refundUsd)} ফেরত প্রক্রিয়াধীন।` : ''}`));
      onChanged?.(data.booking);
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  const submitReview = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api('/api/reviews', {
        method: 'POST',
        body: { bookingId: booking.id, email: payEmail, rating: Number(review.rating), text: review.text },
      });
      setNotice(t('reviewThanks'));
      setShowReviewForm(false);
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  return (
    <article className="panel booking-card">
      <div className="booking-head">
        {booking.hotelImage ? (
          <Link to={`/hotel/${booking.hotelSlug}`} className="booking-thumb">
            <Photo src={imgUrl(booking.hotelImage)} alt={`${booking.hotelName} hotel exterior`} label={booking.hotelName} />
          </Link>
        ) : null}
        <div className="booking-main">
          <div className="card-top">
            <h3 style={{ margin: 0 }}>
              <Link to={`/hotel/${booking.hotelSlug}`}>{booking.hotelName}</Link>
            </h3>
            <span className={`status-pill st-${booking.status}`}>{statusLabel(t, booking)}</span>
          </div>
          <p className="card-loc">
            {lang === 'bn' ? booking.cityNameBn : booking.cityName} ·{' '}
            {lang === 'bn' ? booking.roomNameBn : booking.roomNameEn}
          </p>
          <p className="booking-meta">
            <span>{t('bookingId')}: <strong>{booking.id}</strong></span>
            <span>{t('checkin')}: <strong>{booking.checkin}</strong></span>
            <span>{t('checkout')}: <strong>{booking.checkout}</strong></span>
            <span>{num(booking.nights)} {t('nights')} · {num(booking.guests)} {t('guests')} · {num(booking.roomsCount)} {t('rooms')}</span>
            <span>☕ {t('breakfastIncluded')}</span>
          </p>
          <p className="booking-meta">
            <span>{t('total')}: <strong>{money(booking.totalUsd)}</strong></span>
            <span>{t('advanceDue')}: <strong>{money(booking.advanceUsd)}</strong></span>
            <span>{t('dueAtCheckin')}: <strong>{money(booking.dueAtCheckinUsd)}</strong></span>
          </p>
          <p className="booking-meta">
            <span className={`pay-pill pay-${booking.paymentStatus}`}>{paymentLabel(t, booking)}</span>
            {booking.status === 'cancelled' && booking.refundUsd > 0
              ? <span>{t('refund')}: <strong>{money(booking.refundUsd)}</strong> ({booking.refundStatus})</span> : null}
            {booking.canCancel && booking.paymentStatus === 'verified'
              ? <span>{t('refundNow')}: <strong>{money(booking.refundIfCancelledNowUsd || 0)}</strong></span> : null}
          </p>
          {notice ? <div className="notice" style={{ marginTop: 10 }}>{notice}</div> : null}
          {error ? <div className="notice warn" style={{ marginTop: 10 }}>{error}</div> : null}
          <div className="booking-actions">
            {booking.status === 'pending_payment' ? (
              <Link className="btn btn-gold btn-sm"
                to={`/payment/${booking.id}?email=${encodeURIComponent(payEmail)}`}>
                {t('payAdvance')} · {money(booking.advanceUsd)}
              </Link>
            ) : null}
            {showReview && booking.canReview && booking.status !== 'cancelled' ? (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowReviewForm(!showReviewForm)}>
                {t('writeReview')}
              </button>
            ) : null}
            {booking.canCancel ? (
              <button type="button" className="btn btn-outline btn-sm btn-danger" disabled={busy} onClick={cancel}>
                {t('cancelBooking')}
              </button>
            ) : null}
          </div>
          {showReviewForm ? (
            <form className="form" style={{ marginTop: 16 }} onSubmit={submitReview}>
              <div className="field">
                <label htmlFor={`rv-rating-${booking.id}`}>{t('guestRating')} (1–10)</label>
                <select id={`rv-rating-${booking.id}`} value={review.rating}
                  onChange={(e) => setReview({ ...review, rating: e.target.value })}>
                  {[10, 9.5, 9, 8.5, 8, 7.5, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{num(n)}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`rv-text-${booking.id}`}>{t('message')}</label>
                <textarea id={`rv-text-${booking.id}`} required minLength={10} value={review.text}
                  onChange={(e) => setReview({ ...review, text: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>{t('submitReview')}</button>
            </form>
          ) : null}
        </div>
      </div>
    </article>
  );
}
