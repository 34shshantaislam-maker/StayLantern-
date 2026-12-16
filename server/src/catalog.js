// Live catalog: the shared seed (25 cities / 62 hotels / 248 rooms) with
// admin overrides on top — price, discount, room count and live/hide for
// cities, hotels and rooms. Public API and booking always read through here,
// so an admin change reflects publicly at once. Overrides live in the store
// (MongoDB when configured, memory otherwise); the seed itself never changes.
import { cities, hotels, rooms, cityBySlug } from '../../shared/seed.js';

export async function loadOverrides(store) {
  const rows = await store.find('catalogOverrides');
  return new Map(rows.map((r) => [r.id, r]));
}

const round5 = (n) => Math.max(1, Math.round(n / 5) * 5);

export function buildCatalog(overrides = new Map(), { includeHidden = false } = {}) {
  const cityRows = cities.map((c) => {
    const o = overrides.get(`city:${c.slug}`) || {};
    return { ...c, taglineEn: o.taglineEn ?? c.taglineEn, taglineBn: o.taglineBn ?? c.taglineBn,
      live: o.live !== false };
  });
  const liveCity = new Set(cityRows.filter((c) => c.live).map((c) => c.slug));

  const roomRows = rooms.map((r) => {
    const o = overrides.get(`room:${r.id}`) || {};
    const hotelOverride = overrides.get(`hotel:${r.hotelSlug}`) || {};
    let priceUsd = r.priceUsd;
    let discountPct = r.listPriceUsd > r.priceUsd
      ? Math.round((1 - r.priceUsd / r.listPriceUsd) * 100) : 0;
    if (hotelOverride.discountPct != null) {
      discountPct = hotelOverride.discountPct;
      priceUsd = round5(r.listPriceUsd * (1 - discountPct / 100));
    }
    if (o.discountPct != null) {
      discountPct = o.discountPct;
      priceUsd = round5(r.listPriceUsd * (1 - discountPct / 100));
    }
    if (o.priceUsd != null) {
      priceUsd = o.priceUsd;
      discountPct = o.discountPct ?? (r.listPriceUsd > priceUsd
        ? Math.round((1 - priceUsd / r.listPriceUsd) * 100) : 0);
    }
    return { ...r, priceUsd, discountPct,
      availableRooms: o.availableRooms ?? r.availableRooms, live: o.live !== false };
  });

  const hotelRows = hotels.map((h) => {
    const o = overrides.get(`hotel:${h.slug}`) || {};
    const own = roomRows.filter((r) => r.hotelSlug === h.slug && r.live);
    const cheapest = own.length ? own.reduce((a, b) => (a.priceUsd <= b.priceUsd ? a : b)) : null;
    return { ...h,
      live: o.live !== false && liveCity.has(h.citySlug),
      ownLive: o.live !== false,
      discountPct: o.discountPct ?? cheapest?.discountPct ?? h.discountPct,
      priceFrom: cheapest ? cheapest.priceUsd : h.priceFrom,
      listPriceFrom: cheapest ? cheapest.listPriceUsd : h.listPriceFrom,
    };
  });

  if (includeHidden) return { cities: cityRows, hotels: hotelRows, rooms: roomRows };
  const liveHotels = hotelRows.filter((h) => h.live);
  const liveSlugs = new Set(liveHotels.map((h) => h.slug));
  return {
    cities: cityRows.filter((c) => c.live).map((c) => ({
      ...c, hotelCount: liveHotels.filter((h) => h.citySlug === c.slug).length,
    })),
    hotels: liveHotels,
    rooms: roomRows.filter((r) => r.live && liveSlugs.has(r.hotelSlug)),
  };
}

export async function publicCatalog(store) {
  return buildCatalog(await loadOverrides(store));
}
export async function adminCatalog(store) {
  return buildCatalog(await loadOverrides(store), { includeHidden: true });
}

export function searchCatalog(catalog, f = {}) {
  let list = catalog.hotels.slice();
  const cityOf = (slug) => catalog.cities.find((c) => c.slug === slug) || cityBySlug(slug);
  if (f.city) list = list.filter((h) => h.citySlug === f.city);
  if (f.country) list = list.filter((h) => cityOf(h.citySlug)?.country === f.country);
  if (f.minPrice != null) list = list.filter((h) => h.priceFrom >= f.minPrice);
  if (f.maxPrice != null) list = list.filter((h) => h.priceFrom <= f.maxPrice);
  if (f.stars?.length) list = list.filter((h) => f.stars.includes(h.star));
  if (f.minRating) list = list.filter((h) => h.rating >= f.minRating);
  if (f.amenities?.length) list = list.filter((h) => f.amenities.every((a) => h.amenities.includes(a)));
  if (f.breakfast) list = list.filter((h) => h.breakfastIncluded);
  const roomsOf = (slug) => catalog.rooms.filter((r) => r.hotelSlug === slug);
  if (f.guests) {
    list = list.filter((h) => roomsOf(h.slug).some((r) => r.maxGuests >= f.guests && r.availableRooms >= (f.rooms || 1)));
  } else if (f.rooms) {
    list = list.filter((h) => roomsOf(h.slug).some((r) => r.availableRooms >= f.rooms));
  }
  if (f.query) {
    const q = String(f.query).toLowerCase();
    list = list.filter((h) => h.name.toLowerCase().includes(q)
      || cityOf(h.citySlug)?.name.toLowerCase().includes(q)
      || cityOf(h.citySlug)?.country.toLowerCase().includes(q));
  }
  const sort = f.sort || 'popular';
  if (sort === 'price-low') list.sort((a, b) => a.priceFrom - b.priceFrom);
  else if (sort === 'price-high') list.sort((a, b) => b.priceFrom - a.priceFrom);
  else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  else list.sort((a, b) => b.popularity - a.popularity);
  return list;
}

export async function upsertOverride(store, id, patch) {
  const existing = await store.findOne('catalogOverrides', (r) => r.id === id);
  const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
  if (existing) return store.update('catalogOverrides', id, { ...clean, updatedAt: new Date().toISOString() });
  return store.insert('catalogOverrides', { id, ...clean, updatedAt: new Date().toISOString() });
}
