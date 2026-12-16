// Booking engine: live availability per room + dates, price math with the
// 20% advance / 80% at check-in split, coupons, cancellation refunds and
// waitlist promotion. Nightly rates include breakfast, taxes and service.
import crypto from 'node:crypto';
import {
  hotelBySlug, cityBySlug, roomsForHotel, offers, POLICY,
} from '../../shared/seed.js';
import { queueEmail } from './email.js';
import { ensureOffers, findOffer, validateOffer, loyaltyContext } from './offers.js';

export const TAX_PCT = 10; // included in the nightly rate, shown in breakdown
const DAY = 864e5;
export const isoDay = (d) => d.toISOString().slice(0, 10);
export const parseDay = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || isoDay(d) !== s ? null : d;
};
export const nightsBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);
export const daysUntil = (dateStr, today = new Date()) => Math.round(
  (parseDay(dateStr) - Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())) / DAY,
);
const round2 = (n) => Math.round(n * 100) / 100;
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

export function bookingId(today = new Date()) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const rand = Array.from(crypto.randomBytes(6), (b) => chars[b % chars.length]).join('');
  return `SL-${isoDay(today).replace(/-/g, '')}-${rand}`;
}
export const requestId = (kind) => `SL-${kind === 'corporate' ? 'CORP' : 'WED'}-${bookingId().slice(12)}`;

export function parseStay(body = {}, catalog = null) {
  const hotel = catalog
    ? catalog.hotels.find((h) => h.slug === body.hotelSlug)
    : hotelBySlug(body.hotelSlug || '');
  if (!hotel) throw fail('Hotel not found', 404);
  const hotelRooms = catalog
    ? catalog.rooms.filter((r) => r.hotelSlug === hotel.slug)
    : roomsForHotel(hotel.slug);
  if (!hotelRooms.length) throw fail('Hotel not found', 404);
  const room = hotelRooms.find((r) => r.type === body.roomType) || hotelRooms[0];
  const checkin = body.checkin; const checkout = body.checkout;
  if (!parseDay(checkin) || !parseDay(checkout)) throw fail('Choose valid check-in and check-out dates');
  const nights = nightsBetween(checkin, checkout);
  if (nights < 1) throw fail('Check-out must be after check-in');
  if (nights > 90) throw fail('Stays longer than 90 nights need a corporate request');
  if (daysUntil(checkin) < 0) throw fail('Check-in date cannot be in the past');
  const guests = Math.max(1, Math.min(24, Number(body.guests) || 2));
  const roomsCount = Math.max(1, Math.min(10, Number(body.roomsCount) || 1));
  if (guests > room.maxGuests * roomsCount) {
    throw fail(`This room sleeps ${room.maxGuests} guests. Add another room or choose a larger room.`);
  }
  return { hotel, room, checkin, checkout, nights, guests, roomsCount };
}

export function validateCoupon(code, stay, offerList = null, context = {}) {
  if (!code) return null;
  const list = offerList || offers.map((o) => ({ usedCount: 0, active: true, ...o }));
  const offer = findOffer(list, code);
  return validateOffer(offer, stay, context);
}

export function quoteStay(stay, couponCode, offerList = null, context = {}) {
  const { hotel, room, nights, roomsCount, checkin } = stay;
  const offer = validateCoupon(couponCode, stay, offerList, context);
  const subtotalUsd = round2(room.priceUsd * nights * roomsCount);
  let discountUsd = offer ? round2(subtotalUsd * offer.pct / 100) : 0;
  if (offer?.maxDiscountUsd > 0) discountUsd = Math.min(discountUsd, offer.maxDiscountUsd);
  const totalUsd = round2(subtotalUsd - discountUsd);
  const taxIncludedUsd = round2(totalUsd * TAX_PCT / (100 + TAX_PCT));
  const advanceUsd = round2(totalUsd * POLICY.advancePct / 100);
  return {
    hotelSlug: hotel.slug, roomType: room.type, roomId: room.id,
    checkin, checkout: stay.checkout, nights, guests: stay.guests, roomsCount,
    pricePerNightUsd: room.priceUsd, subtotalUsd,
    couponCode: offer?.code || '', discountPct: offer?.pct || 0, discountUsd,
    offerType: offer?.type || '',
    totalUsd, taxPct: TAX_PCT, taxIncludedUsd,
    advanceUsd, dueAtCheckinUsd: round2(totalUsd - advanceUsd),
    breakfastIncluded: true,
  };
}

// Rooms already taken on each night by active bookings. Unpaid holds expire
// after 48 hours so rooms return to sale automatically.
export function holdActive(booking, now = Date.now()) {
  if (booking.status === 'confirmed') return true;
  if (booking.status !== 'pending_payment') return false;
  const until = booking.holdUntil
    ? new Date(booking.holdUntil).getTime()
    : new Date(booking.createdAt || now).getTime() + 48 * 3600 * 1000;
  return until > now;
}

export async function availabilityFor(store, room, checkin, checkout) {
  const bookings = await store.find('bookings', (b) => b.roomId === room.id && holdActive(b));
  let maxTaken = 0;
  for (let t = parseDay(checkin).getTime(); t < parseDay(checkout).getTime(); t += DAY) {
    const day = isoDay(new Date(t));
    const taken = bookings
      .filter((b) => b.checkin <= day && day < b.checkout)
      .reduce((sum, b) => sum + (b.roomsCount || 1), 0);
    maxTaken = Math.max(maxTaken, taken);
  }
  return Math.max(0, room.availableRooms - maxTaken);
}

export async function createBookingRecord(store, input, user = null) {
  const { publicCatalog } = await import('./catalog.js');
  const stay = parseStay(input, await publicCatalog(store));
  const offerList = await ensureOffers(store);
  const quote = quoteStay(stay, input.couponCode, offerList, await loyaltyContext(store, user));
  const available = await availabilityFor(store, stay.room, stay.checkin, stay.checkout);
  if (available < stay.roomsCount) {
    throw fail('Sold out for these dates. Join the waitlist and we will email you if a room opens.', 409);
  }
  const booking = await store.insert('bookings', {
    id: bookingId(),
    userId: user?.id || user?.sub || '',
    guestName: input.guestName.trim(),
    guestEmail: input.guestEmail.trim().toLowerCase(),
    guestPhone: (input.guestPhone || '').trim(),
    ...quote,
    status: 'pending_payment', paymentStatus: 'unpaid',
    lang: input.lang === 'bn' ? 'bn' : 'en',
    specialRequests: (input.specialRequests || '').trim(),
    waitlistId: input.waitlistId || '',
    holdUntil: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    refundUsd: 0, refundStatus: 'none',
    createdAt: new Date().toISOString(),
  });
  if (quote.couponCode) {
    const used = offerList.find((o) => o.code === quote.couponCode);
    if (used) await store.update('offers', used.id, { usedCount: (used.usedCount || 0) + 1 });
  }
  await queueEmail(store, {
    to: booking.guestEmail, lang: booking.lang, template: 'booking_created', relatedId: booking.id,
    data: emailData(booking),
  });
  return booking;
}

export const emailData = (b) => ({
  name: b.guestName, bookingId: b.id,
  hotelName: hotelBySlug(b.hotelSlug)?.name || b.hotelSlug,
  checkin: b.checkin, checkout: b.checkout, nights: b.nights,
  totalUsd: b.totalUsd, advanceUsd: b.advanceUsd, dueUsd: b.dueAtCheckinUsd,
  refundUsd: b.refundUsd || 0,
});

export const derivedStatus = (b) => (
  b.status === 'confirmed' && daysUntil(b.checkout) < 0 ? 'completed' : b.status
);

// Refund rule, server-side: cancel 7+ days before check-in refunds 80% of the
// verified advance; inside 7 days there is no refund.
export function refundFor(booking, today = new Date()) {
  if (booking.paymentStatus !== 'verified') return 0;
  return daysUntil(booking.checkin, today) >= POLICY.refundDays
    ? round2(booking.advanceUsd * POLICY.refundPctBefore7Days / 100)
    : 0;
}

export function publicBooking(b) {
  if (!b) return null;
  const hotel = hotelBySlug(b.hotelSlug);
  const city = hotel ? cityBySlug(hotel.citySlug) : null;
  const room = hotel ? roomsForHotel(hotel.slug).find((r) => r.type === b.roomType) : null;
  return {
    ...b,
    status: derivedStatus(b),
    rawStatus: b.status,
    hotelName: hotel?.name || b.hotelSlug,
    hotelImage: hotel?.image || '',
    cityName: city?.name || '', cityNameBn: city?.nameBn || '',
    roomNameEn: room?.nameEn || b.roomType, roomNameBn: room?.nameBn || b.roomType,
    refundIfCancelledNowUsd: b.status === 'cancelled' ? b.refundUsd : refundFor(b),
    canCancel: ['pending_payment', 'confirmed'].includes(b.status) && daysUntil(b.checkin) >= 0,
    canReview: b.paymentStatus === 'verified' || derivedStatus(b) === 'completed',
  };
}

export function bookingAccess(req, booking, email) {
  if (!booking) return false;
  if (req.auth && booking.userId && booking.userId === req.auth.sub) return true;
  const given = String(email || req.body?.email || req.query?.email || '').trim().toLowerCase();
  return Boolean(given) && given === booking.guestEmail;
}

export async function cancelBooking(store, booking) {
  if (booking.couponCode) {
    try {
      const offer = await store.findOne('offers', (o) => o.code === booking.couponCode);
      if (offer && offer.usedCount > 0) {
        await store.update('offers', offer.id, { usedCount: offer.usedCount - 1 });
      }
    } catch { /* offers collection not present in older stores */ }
  }
  const refundUsd = refundFor(booking);
  const updated = await store.update('bookings', booking.id, {
    status: 'cancelled', cancelledAt: new Date().toISOString(),
    refundUsd, refundStatus: refundUsd > 0 ? 'pending' : 'none',
  });
  await queueEmail(store, {
    to: booking.guestEmail, lang: booking.lang || 'en', template: 'cancellation',
    relatedId: booking.id, data: emailData(updated),
  });
  const promoted = await promoteWaitlist(store, booking.hotelSlug, booking.roomType);
  return { booking: updated, promoted };
}

// FIFO: the earliest waiting guest whose dates now fit gets a real booking
// held for 24 hours, and an email telling them to pay the advance.
export async function promoteWaitlist(store, hotelSlug, roomType) {
  const waiting = (await store.find('waitlist', (w) => w.status === 'waiting'
    && w.hotelSlug === hotelSlug && w.roomType === roomType))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const promoted = [];
  for (const entry of waiting) {
    if (daysUntil(entry.checkin) < 0) {
      await store.update('waitlist', entry.id, { status: 'expired' });
      continue;
    }
    try {
      const booking = await createBookingRecord(store, {
        hotelSlug, roomType, checkin: entry.checkin, checkout: entry.checkout,
        guests: entry.guests, roomsCount: entry.roomsCount,
        guestName: entry.guestName, guestEmail: entry.guestEmail,
        guestPhone: entry.guestPhone, lang: entry.lang, waitlistId: entry.id,
      }, entry.userId ? { id: entry.userId } : null);
      await store.update('bookings', booking.id, {
        holdUntil: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      });
      await store.update('waitlist', entry.id, { status: 'promoted', promotedBookingId: booking.id });
      await queueEmail(store, {
        to: entry.guestEmail, lang: entry.lang || 'en', template: 'waitlist_promoted',
        relatedId: booking.id, data: emailData(booking),
      });
      promoted.push(booking.id);
    } catch (err) {
      if (err.status !== 409) throw err; // still sold out for this entry; try next
    }
  }
  return promoted;
}
