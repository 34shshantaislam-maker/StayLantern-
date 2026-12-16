// Offers engine: coupon, seasonal, early-bird and loyalty offers with rules
// (active window, usage limit, minimum nights, maximum discount cap, scope).
// Seed offers are materialised into the store on first use so admin edits,
// deactivation and usage counts persist (MongoDB when configured).
import { offers as seedOffers, cityBySlug } from '../../shared/seed.js';
import { newId } from './auth.js';

export const OFFER_TYPES = ['coupon', 'seasonal', 'early-bird', 'loyalty'];
export const today = () => new Date().toISOString().slice(0, 10);

export const normalizeOffer = (o) => ({
  id: o.id || newId('offer'),
  code: String(o.code || '').trim().toUpperCase(),
  type: OFFER_TYPES.includes(o.type) ? o.type : 'coupon',
  pct: Number(o.pct) || 0,
  titleEn: o.titleEn || '', titleBn: o.titleBn || o.titleEn || '',
  descEn: o.descEn || '', descBn: o.descBn || o.descEn || '',
  minNights: Math.max(1, Number(o.minNights) || 1),
  validFrom: o.validFrom || '2026-01-01',
  validTill: o.validTill || '2027-12-31',
  maxDiscountUsd: Math.max(0, Number(o.maxDiscountUsd) || 0),
  usageLimit: Math.max(0, Math.round(Number(o.usageLimit) || 0)),
  usedCount: Math.max(0, Math.round(Number(o.usedCount) || 0)),
  active: o.active !== false,
  citySlug: o.citySlug || '', hotelSlug: o.hotelSlug || '', country: o.country || '',
  roomTypes: Array.isArray(o.roomTypes) ? o.roomTypes : [],
  earlyBirdDays: Math.max(0, Math.round(Number(o.earlyBirdDays) || 0)),
  loyaltyMinBookings: Math.max(0, Math.round(Number(o.loyaltyMinBookings) || 0)),
  weekendOnly: Boolean(o.weekendOnly),
  createdAt: o.createdAt || new Date().toISOString(),
});

export async function ensureOffers(store) {
  const rows = await store.find('offers');
  if (rows.length) return rows.map(normalizeOffer);
  const seeded = [];
  for (const offer of seedOffers) seeded.push(await store.insert('offers', normalizeOffer(offer)));
  return seeded;
}

export const isLiveOffer = (o, day = today()) => o.active
  && o.validFrom <= day && o.validTill >= day
  && (o.usageLimit === 0 || o.usedCount < o.usageLimit);

export async function publicOffers(store) {
  return (await ensureOffers(store)).filter((o) => isLiveOffer(o))
    .sort((a, b) => b.pct - a.pct);
}

const fail = (message) => Object.assign(new Error(message), { status: 400 });

// Returns the offer or throws with a guest-readable reason. `context` carries
// loyalty facts: { isLoggedIn, priorVerifiedBookings }.
export function validateOffer(offer, stay, context = {}) {
  const { hotel, room, nights, checkin } = stay;
  if (!offer.active) throw fail(`${offer.code} is not active right now`);
  if (offer.validFrom > today()) throw fail(`${offer.code} starts on ${offer.validFrom}`);
  if (offer.validTill < today()) throw fail(`${offer.code} has expired`);
  if (offer.usageLimit > 0 && offer.usedCount >= offer.usageLimit) {
    throw fail(`${offer.code} has reached its usage limit`);
  }
  if (nights < offer.minNights) throw fail(`${offer.code} needs at least ${offer.minNights} nights`);
  if (offer.hotelSlug && offer.hotelSlug !== hotel.slug) {
    throw fail(`${offer.code} is only for a specific hotel`);
  }
  if (offer.citySlug && offer.citySlug !== hotel.citySlug) {
    throw fail(`${offer.code} is only for hotels in that city`);
  }
  if (offer.country && cityBySlug(hotel.citySlug)?.country !== offer.country) {
    throw fail(`${offer.code} is for hotels in ${offer.country}`);
  }
  if (offer.roomTypes?.length && !offer.roomTypes.includes(room.type)) {
    throw fail(`${offer.code} is for ${offer.roomTypes.join(' and ')} rooms`);
  }
  if (offer.type === 'early-bird' || offer.earlyBirdDays > 0) {
    const days = Math.round((new Date(`${checkin}T00:00:00Z`) - Date.now()) / 864e5);
    const need = offer.earlyBirdDays || 30;
    if (days < need) throw fail(`${offer.code} needs booking ${need} or more days before check-in`);
  }
  if (offer.weekendOnly) {
    const dow = new Date(`${checkin}T00:00:00Z`).getUTCDay();
    if (![0, 5, 6].includes(dow)) throw fail(`${offer.code} is for Friday–Sunday check-in`);
  }
  if (offer.type === 'loyalty') {
    const need = offer.loyaltyMinBookings || 1;
    if (!context.isLoggedIn) throw fail(`${offer.code} is a loyalty offer — please log in first`);
    if ((context.priorVerifiedBookings || 0) < need) {
      throw fail(`${offer.code} unlocks after ${need} verified booking(s) with us`);
    }
  }
  return offer;
}

export function findOffer(offerList, code) {
  if (!code) return null;
  const offer = offerList.find((o) => o.code === String(code).trim().toUpperCase());
  if (!offer) throw fail('This coupon code is not valid');
  return offer;
}

export async function loyaltyContext(store, user) {
  if (!user?.id && !user?.sub) return { isLoggedIn: false, priorVerifiedBookings: 0 };
  const userId = user.id || user.sub;
  const rows = await store.find('bookings', (b) => b.paymentStatus === 'verified'
    && b.status !== 'cancelled'
    && (b.userId === userId || (user.email && b.guestEmail === user.email)));
  return { isLoggedIn: true, priorVerifiedBookings: rows.length };
}
