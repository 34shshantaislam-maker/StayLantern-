// Shared SEO data for the web app, the API sitemap/robots endpoints and the
// prerender script, so titles, descriptions and structured data can never
// drift between what a crawler sees and what the app renders.
// Pure data + string building only: no browser or Node APIs here.
import { cities, hotels, rooms, CONTACT } from './seed.js';

export const DEFAULT_SITE_URL = 'https://34shshantaislam-maker.github.io/StayLantern-';
export const SITE_NAME = 'StayLantern';
export const SITE_TAGLINE = 'Comfortable stay, honest price';
export const DEFAULT_DESCRIPTION =
  'Book luxury 4–5 star hotels in 25 cities worldwide. Breakfast included in every room, '
  + 'only 20% advance by card or bKash, honest prices in USD and BDT.';

export const cleanSiteUrl = (url) => String(url || DEFAULT_SITE_URL).replace(/\/+$/, '');
export const absoluteUrl = (siteUrl, path) => `${cleanSiteUrl(siteUrl)}${path === '/' ? '/' : path}`;
export const langUrl = (siteUrl, path, lang) => (
  lang === 'bn' ? `${absoluteUrl(siteUrl, path)}?lang=bn` : absoluteUrl(siteUrl, path)
);

// Public routes that belong in the sitemap and get a prerendered shell.
export const STATIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/hotels', priority: '0.9', changefreq: 'daily' },
  { path: '/cities', priority: '0.9', changefreq: 'weekly' },
  { path: '/offers', priority: '0.8', changefreq: 'weekly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/contact', priority: '0.6', changefreq: 'monthly' },
  { path: '/faq', priority: '0.7', changefreq: 'monthly' },
  { path: '/corporate', priority: '0.7', changefreq: 'monthly' },
  { path: '/wedding', priority: '0.7', changefreq: 'monthly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly' },
  { path: '/privacy', priority: '0.3', changefreq: 'yearly' },
  { path: '/refund', priority: '0.4', changefreq: 'yearly' },
];

// Account, checkout and admin screens: never indexed, never in the sitemap.
export const PRIVATE_PREFIXES = [
  '/login', '/signup', '/profile', '/my-bookings', '/wishlist', '/compare',
  '/book', '/payment', '/lookup', '/admin',
];
export const isPrivatePath = (path) => PRIVATE_PREFIXES.some(
  (p) => path === p || path.startsWith(`${p}/`),
);

export const roomPath = (hotelSlug, roomType) => `/hotel/${hotelSlug}/room/${roomType}`;

// Every public URL for a catalog (seed by default; the API passes the live
// catalog so admin-hidden cities/hotels/rooms drop out of the sitemap).
export function publicRoutes(catalog = { cities, hotels, rooms }) {
  const routes = [...STATIC_ROUTES];
  for (const city of catalog.cities) {
    routes.push({ path: `/city/${city.slug}`, priority: '0.8', changefreq: 'weekly' });
  }
  for (const hotel of catalog.hotels) {
    routes.push({ path: `/hotel/${hotel.slug}`, priority: '0.8', changefreq: 'weekly' });
  }
  const liveHotels = new Set(catalog.hotels.map((h) => h.slug));
  for (const room of catalog.rooms) {
    if (!liveHotels.has(room.hotelSlug)) continue;
    routes.push({ path: roomPath(room.hotelSlug, room.type), priority: '0.6', changefreq: 'weekly' });
  }
  return routes;
}

export const FAQS = [
  ['How does the 20% advance work?', '২০% অগ্রিম কীভাবে কাজ করে?',
    'You confirm your room with 20% of the total by international card or bKash. The remaining 80% is paid on check-in day, cash or online. The total you see already includes breakfast, taxes and service charge.',
    'আন্তর্জাতিক কার্ড বা বিকাশে মোটের ২০% দিয়ে রুম নিশ্চিত করেন। বাকি ৮০% চেক-ইনের দিন নগদ বা অনলাইনে। দেখা মোট দামে নাস্তা, ট্যাক্স ও সার্ভিস চার্জ অন্তর্ভুক্ত।'],
  ['What is the cancellation policy?', 'বাতিলের নীতিমালা কী?',
    'Cancel 7 or more days before check-in and 80% of your advance is refunded. Inside 7 days, the advance is not refunded.',
    'চেক-ইনের ৭ বা তার বেশি দিন আগে বাতিল করলে অগ্রিমের ৮০% ফেরত। ৭ দিনের ভেতরে অগ্রিম ফেরত হয় না।'],
  ['Is breakfast really included in every room?', 'সত্যিই কি প্রতিটি রুমে নাস্তা অন্তর্ভুক্ত?',
    'Yes — Deluxe, Premium, Suite and Presidential rooms all include breakfast for the registered guests, every morning of the stay.',
    'হ্যাঁ — ডিলাক্স, প্রিমিয়াম, সুইট ও প্রেসিডেনশিয়াল সব রুমেই নিবন্ধিত অতিথিদের জন্য প্রতিদিন সকালের নাস্তা অন্তর্ভুক্ত।'],
  ['Can I pay in BDT?', 'আমি কি BDT-তে দিতে পারি?',
    'Yes. Switch the currency to BDT at the top of the page. Prices convert at our published rate (1 USD = 120 BDT) and bKash advance is available for Bangladesh bookings.',
    'হ্যাঁ। পৃষ্ঠার ওপরে মুদ্রা BDT-তে বদলে নিন। আমাদের প্রকাশিত রেটে (১ USD = ১২০ BDT) দাম রূপান্তর হয় এবং বাংলাদেশের বুকিংয়ে বিকাশ অগ্রিম আছে।'],
  ['What time is check-in and check-out?', 'চেক-ইন ও চেক-আউট কখন?',
    'Check-in from 2:00 PM, check-out by 12:00 PM. Early check-in and late check-out depend on availability — ask us and we will try.',
    'চেক-ইন দুপুর ২টা থেকে, চেক-আউট দুপুর ১২টার মধ্যে। আগাম চেক-ইন ও দেরি চেক-আউট প্রাপ্যতার ওপর নির্ভর করে — জিজ্ঞেস করুন, আমরা চেষ্টা করব।'],
  ['Are the reviews real?', 'রিভিউগুলো কি আসল?',
    'Reviews are published only from verified bookings — guests who paid an advance and completed their stay.',
    'রিভিউ প্রকাশিত হয় শুধু যাচাইকৃত বুকিং থেকে — যারা অগ্রিম দিয়ে থাকা সম্পন্ন করেছেন।'],
  ['Do you handle corporate and wedding bookings?', 'কর্পোরেট ও বিয়ের বুকিং কি করেন?',
    'Yes. See our Corporate and Weddings pages, or send a request from the contact page and we will reply with a tailored quote.',
    'হ্যাঁ। আমাদের কর্পোরেট ও বিয়ের পৃষ্ঠা দেখুন, অথবা যোগাযোগ পৃষ্ঠা থেকে অনুরোধ পাঠান — আমরা উপযোগী কোটেশন নিয়ে উত্তর দেব।'],
  ['Which cities do you cover?', 'কোন কোন শহরে সেবা দেন?',
    '25 cities worldwide, including Dhaka, Cox’s Bazar, Chattogram and Sylhet in Bangladesh, plus Bangkok, Dubai, London, Paris, Tokyo, New York and more.',
    'বিশ্বজুড়ে ২৫ শহর, বাংলাদেশের ঢাকা, কক্সবাজার, চট্টগ্রাম ও সিলেটসহ ব্যাংকক, দুবাই, লন্ডন, প্যারিস, টোকিও, নিউইয়র্ক ও আরও অনেক।'],
];

// ---------- JSON-LD builders ----------
export const organizationJsonLd = (siteUrl) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  slogan: SITE_TAGLINE,
  url: absoluteUrl(siteUrl, '/'),
  email: CONTACT.email,
  telephone: CONTACT.phone,
  address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' },
  contactPoint: {
    '@type': 'ContactPoint', telephone: CONTACT.phone, email: CONTACT.email,
    contactType: 'customer support', availableLanguage: ['en', 'bn'],
  },
});

export const websiteJsonLd = (siteUrl) => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: absoluteUrl(siteUrl, '/'),
  inLanguage: ['en', 'bn'],
  potentialAction: {
    '@type': 'SearchAction',
    target: `${absoluteUrl(siteUrl, '/hotels')}?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
});

const breadcrumb = (siteUrl, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(siteUrl, path),
  })),
});

const itemList = (siteUrl, name, items) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  numberOfItems: items.length,
  itemListElement: items.map(([itemName, path], i) => ({
    '@type': 'ListItem', position: i + 1, name: itemName, url: absoluteUrl(siteUrl, path),
  })),
});

export function hotelJsonLd(siteUrl, hotel, city, hotelRooms = []) {
  const cheapest = hotelRooms.length
    ? hotelRooms.reduce((a, b) => (a.priceUsd <= b.priceUsd ? a : b)) : null;
  const price = cheapest ? cheapest.priceUsd : hotel.priceFrom;
  return {
    '@context': 'https://schema.org',
    '@type': ['Hotel', 'LodgingBusiness'],
    name: hotel.name,
    description: hotel.descriptionEn,
    url: absoluteUrl(siteUrl, `/hotel/${hotel.slug}`),
    image: absoluteUrl(siteUrl, `/${hotel.image}`),
    starRating: { '@type': 'Rating', ratingValue: hotel.star },
    address: {
      '@type': 'PostalAddress',
      streetAddress: hotel.area,
      addressLocality: city ? city.name : '',
      addressCountry: city ? city.country : '',
    },
    geo: { '@type': 'GeoCoordinates', latitude: hotel.lat, longitude: hotel.lng },
    checkinTime: hotel.checkin || '14:00',
    checkoutTime: hotel.checkout || '12:00',
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: hotel.rating,
      bestRating: 10,
      reviewCount: hotel.reviewCount,
    },
    makesOffer: {
      '@type': 'Offer',
      name: `${hotel.name} — room with breakfast included`,
      priceCurrency: 'USD',
      price,
      availability: 'https://schema.org/InStock',
      url: absoluteUrl(siteUrl, `/hotel/${hotel.slug}`),
    },
    amenityFeature: (hotel.amenities || []).map((id) => ({
      '@type': 'LocationFeatureSpecification', name: id, value: true,
    })),
  };
}

export function roomJsonLd(siteUrl, hotel, city, room) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HotelRoom',
    name: `${room.nameEn} at ${hotel.name}`,
    description: `${room.nameEn} (${room.sizeSqm} m², sleeps ${room.maxGuests}, ${room.bedEn}) `
      + `at ${hotel.name}, ${city ? city.name : ''}. Breakfast included.`,
    url: absoluteUrl(siteUrl, roomPath(hotel.slug, room.type)),
    occupancy: { '@type': 'QuantitativeValue', maxValue: room.maxGuests },
    bed: { '@type': 'BedDetails', typeOfBed: room.bedEn },
    floorSize: { '@type': 'QuantitativeValue', value: room.sizeSqm, unitCode: 'MTK' },
    containedInPlace: {
      '@type': 'Hotel', name: hotel.name, url: absoluteUrl(siteUrl, `/hotel/${hotel.slug}`),
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: room.priceUsd,
      availability: room.availableRooms > 0
        ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
      url: absoluteUrl(siteUrl, roomPath(hotel.slug, room.type)),
    },
  };
}

export const faqJsonLd = (lang = 'en') => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(([qEn, qBn, aEn, aBn]) => ({
    '@type': 'Question',
    name: lang === 'bn' ? qBn : qEn,
    acceptedAnswer: { '@type': 'Answer', text: lang === 'bn' ? aBn : aEn },
  })),
});

// ---------- Per-route SEO ----------
const STATIC_SEO = {
  '/': {
    title: 'StayLantern — Luxury hotels in 25 cities, breakfast included',
    titleBn: 'StayLantern — ২৫ শহরে বিলাসবহুল হোটেল, নাস্তা অন্তর্ভুক্ত',
    description: DEFAULT_DESCRIPTION,
    descriptionBn: 'বিশ্বের ২৫ শহরে বিলাসবহুল ৪–৫ স্টার হোটেল বুক করুন। প্রতিটি রুমে নাস্তা অন্তর্ভুক্ত, কার্ড বা বিকাশে মাত্র ২০% অগ্রিম, USD ও BDT-তে সৎ দাম।',
    image: 'images/hero.webp',
  },
  '/hotels': {
    title: 'Luxury hotels in 25 cities — StayLantern',
    titleBn: '২৫ শহরে বিলাসবহুল হোটেল — StayLantern',
    description: 'Browse 62 luxury 4–5 star hotels across 25 cities. Filter by price, stars, rating and amenities. Breakfast included, 20% advance, USD and BDT prices.',
    descriptionBn: '২৫ শহরে ৬২টি বিলাসবহুল ৪–৫ স্টার হোটেল দেখুন। দাম, স্টার, রেটিং ও সুবিধা দিয়ে ফিল্টার করুন। নাস্তা অন্তর্ভুক্ত, ২০% অগ্রিম, USD ও BDT দাম।',
    image: 'images/hero.webp',
  },
  '/cities': {
    title: '25 cities with luxury hotels — StayLantern city guides',
    titleBn: 'বিলাসবহুল হোটেলসহ ২৫ শহর — StayLantern শহর গাইড',
    description: 'City guides for 25 destinations from Dhaka and Cox’s Bazar to Dubai, London, Tokyo and New York — best time to visit, attractions and hand-picked luxury hotels.',
    descriptionBn: 'ঢাকা ও কক্সবাজার থেকে দুবাই, লন্ডন, টোকিও ও নিউইয়র্ক পর্যন্ত ২৫ গন্তব্যের শহর গাইড — যাওয়ার সেরা সময়, দর্শনীয় স্থান ও বাছাই করা বিলাসবহুল হোটেল।',
    image: 'images/hero.webp',
  },
  '/offers': {
    title: 'Hotel offers and coupons — StayLantern',
    titleBn: 'হোটেল অফার ও কুপন — StayLantern',
    description: 'Early-bird, seasonal, family, honeymoon and loyalty offers on luxury hotels. Breakfast included and only 20% advance to confirm.',
    descriptionBn: 'বিলাসবহুল হোটেলে আর্লি-বার্ড, মৌসুমি, পারিবারিক, হানিমুন ও লয়ালটি অফার। নাস্তা অন্তর্ভুক্ত, নিশ্চিত করতে মাত্র ২০% অগ্রিম।',
    image: 'images/hero.webp',
  },
  '/about': {
    title: 'About StayLantern — comfortable stay, honest price',
    titleBn: 'StayLantern সম্পর্কে — আরামদায়ক থাকা, সৎ দাম',
    description: 'StayLantern lists 62 hand-checked 4–5 star hotels in 25 cities, in English and Bangla, priced in USD and BDT with breakfast included and 20% advance.',
    descriptionBn: 'StayLantern ২৫ শহরে ৬২টি যাচাই করা ৪–৫ স্টার হোটেল তালিকাভুক্ত করে, ইংরেজি ও বাংলায়, USD ও BDT দামে, নাস্তা অন্তর্ভুক্ত ও ২০% অগ্রিমে।',
    image: 'images/hero.webp',
  },
  '/contact': {
    title: 'Contact StayLantern — Dhaka, Bangladesh',
    titleBn: 'StayLantern-এর সঙ্গে যোগাযোগ — ঢাকা, বাংলাদেশ',
    description: `Contact StayLantern in Dhaka, Bangladesh. Phone ${CONTACT.phone}, email ${CONTACT.email}. We reply by email, usually within one working day.`,
    descriptionBn: `ঢাকা, বাংলাদেশে StayLantern-এর সঙ্গে যোগাযোগ করুন। ফোন ${CONTACT.phone}, ইমেইল ${CONTACT.email}। আমরা ইমেইলে উত্তর দিই, সাধারণত এক কর্মদিবসের মধ্যে।`,
    image: 'images/hero.webp',
  },
  '/faq': {
    title: 'FAQ — 20% advance, cancellation, breakfast — StayLantern',
    titleBn: 'সাধারণ প্রশ্ন — ২০% অগ্রিম, বাতিল, নাস্তা — StayLantern',
    description: 'How the 20% advance works, the 7-day cancellation policy, breakfast in every room, BDT payment, check-in times and verified reviews at StayLantern.',
    descriptionBn: '২০% অগ্রিম কীভাবে কাজ করে, ৭ দিনের বাতিল নীতি, প্রতিটি রুমে নাস্তা, BDT পেমেন্ট, চেক-ইনের সময় ও StayLantern-এর যাচাইকৃত রিভিউ।',
    image: 'images/hero.webp',
  },
  '/corporate': {
    title: 'Corporate and group hotel bookings — StayLantern',
    titleBn: 'কর্পোরেট ও গ্রুপ হোটেল বুকিং — StayLantern',
    description: 'Corporate rates and group blocks at luxury hotels in 25 cities. Send a request and get a tailored quote by email.',
    descriptionBn: '২৫ শহরের বিলাসবহুল হোটেলে কর্পোরেট রেট ও গ্রুপ ব্লক। অনুরোধ পাঠান, ইমেইলে উপযোগী কোটেশন পান।',
    image: 'images/hero.webp',
  },
  '/wedding': {
    title: 'Wedding and event hotel bookings — StayLantern',
    titleBn: 'বিয়ে ও অনুষ্ঠানের হোটেল বুকিং — StayLantern',
    description: 'Wedding stays, honeymoon suites and event room blocks at luxury hotels. Send a request and get a tailored quote by email.',
    descriptionBn: 'বিলাসবহুল হোটেলে বিয়ের থাকা, হানিমুন সুইট ও অনুষ্ঠানের রুম ব্লক। অনুরোধ পাঠান, ইমেইলে উপযোগী কোটেশন পান।',
    image: 'images/hero.webp',
  },
  '/terms': {
    title: 'Terms of booking — StayLantern',
    titleBn: 'বুকিংয়ের শর্তাবলি — StayLantern',
    description: 'StayLantern booking terms: 20% advance by card or bKash, 80% on check-in day, breakfast, taxes and service charge included.',
    descriptionBn: 'StayLantern বুকিংয়ের শর্ত: কার্ড বা বিকাশে ২০% অগ্রিম, চেক-ইনের দিন ৮০%, নাস্তা, ট্যাক্স ও সার্ভিস চার্জ অন্তর্ভুক্ত।',
    image: 'images/hero.webp',
  },
  '/privacy': {
    title: 'Privacy policy — StayLantern',
    titleBn: 'গোপনীয়তা নীতি — StayLantern',
    description: 'How StayLantern handles your account, booking and payment information.',
    descriptionBn: 'StayLantern কীভাবে আপনার অ্যাকাউন্ট, বুকিং ও পেমেন্টের তথ্য পরিচালনা করে।',
    image: 'images/hero.webp',
  },
  '/refund': {
    title: 'Cancellation and refund policy — StayLantern',
    titleBn: 'বাতিল ও ফেরত নীতি — StayLantern',
    description: 'Cancel 7 or more days before check-in for an 80% refund of your advance. Inside 7 days the advance is not refunded.',
    descriptionBn: 'চেক-ইনের ৭ বা তার বেশি দিন আগে বাতিল করলে অগ্রিমের ৮০% ফেরত। ৭ দিনের ভেতরে অগ্রিম ফেরত হয় না।',
    image: 'images/hero.webp',
  },
};

const PRIVATE_TITLES = {
  '/login': 'Log in', '/signup': 'Create account', '/profile': 'My profile',
  '/my-bookings': 'My bookings', '/wishlist': 'My wishlist', '/compare': 'Compare hotels',
  '/book': 'Book your stay', '/payment': 'Pay your advance', '/lookup': 'Find my booking',
  '/admin': 'Admin',
};

// Resolve SEO for one route. catalog defaults to the seed; the web app passes
// the live catalog arrays and the API passes publicCatalog(store).
export function seoForRoute(pathname, { siteUrl = DEFAULT_SITE_URL, lang = 'en', catalog } = {}) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const cat = catalog || { cities, hotels, rooms };
  const bn = lang === 'bn';
  const base = {
    path, type: 'website', image: 'images/hero.webp',
    robots: 'index,follow', jsonLd: [], heading: SITE_NAME, body: DEFAULT_DESCRIPTION,
  };

  if (isPrivatePath(path)) {
    const prefix = PRIVATE_PREFIXES.find((p) => path === p || path.startsWith(`${p}/`));
    return {
      ...base, robots: 'noindex,nofollow',
      title: `${PRIVATE_TITLES[prefix] || 'Account'} — StayLantern`,
      description: DEFAULT_DESCRIPTION, heading: PRIVATE_TITLES[prefix] || 'Account',
    };
  }

  const cityMatch = path.match(/^\/city\/([^/]+)$/);
  if (cityMatch) {
    const city = cat.cities.find((c) => c.slug === cityMatch[1]);
    if (city) {
      const own = cat.hotels.filter((h) => h.citySlug === city.slug);
      const from = own.length ? Math.min(...own.map((h) => h.priceFrom)) : null;
      return {
        ...base, image: city.image,
        title: bn
          ? `${city.nameBn}-এ বিলাসবহুল হোটেল — StayLantern`
          : `Luxury hotels in ${city.name}, ${city.country} — StayLantern`,
        description: bn
          ? `${city.taglineBn}। ${city.nameBn}-এ ${own.length}টি বিলাসবহুল ৪–৫ স্টার হোটেল, নাস্তা অন্তর্ভুক্ত, মাত্র ২০% অগ্রিম।`
          : `${city.taglineEn}. ${own.length} luxury 4–5 star hotels in ${city.name}`
            + `${from ? ` from $${from}/night` : ''}, breakfast included, only 20% advance. Best time: ${city.bestTimeEn}.`,
        heading: bn ? `${city.nameBn}-এ হোটেল` : `Hotels in ${city.name}`,
        body: bn ? city.taglineBn : city.taglineEn,
        jsonLd: [
          breadcrumb(siteUrl, [['Home', '/'], ['Cities', '/cities'], [city.name, path]]),
          itemList(siteUrl, `Hotels in ${city.name}`,
            own.map((h) => [h.name, `/hotel/${h.slug}`])),
        ],
      };
    }
  }

  const roomMatch = path.match(/^\/hotel\/([^/]+)\/room\/([^/]+)$/);
  if (roomMatch) {
    const hotel = cat.hotels.find((h) => h.slug === roomMatch[1]);
    const room = hotel && cat.rooms.find(
      (r) => r.hotelSlug === hotel.slug && r.type === roomMatch[2],
    );
    if (hotel && room) {
      const city = cat.cities.find((c) => c.slug === hotel.citySlug);
      return {
        ...base, type: 'product', image: hotel.image,
        title: bn
          ? `${room.nameBn} — ${hotel.name}, ${city ? city.nameBn : ''} — StayLantern`
          : `${room.nameEn} at ${hotel.name}, ${city ? city.name : ''} — $${room.priceUsd}/night — StayLantern`,
        description: bn
          ? `${hotel.name}-এর ${room.nameBn}: ${room.sizeSqm} বর্গমিটার, ${room.maxGuests} অতিথি, ${room.bedBn}, নাস্তা অন্তর্ভুক্ত। প্রতি রাত $${room.priceUsd}, মাত্র ২০% অগ্রিম।`
          : `${room.nameEn} at ${hotel.name} in ${city ? city.name : ''}: ${room.sizeSqm} m², `
            + `sleeps ${room.maxGuests}, ${room.bedEn.toLowerCase()}, breakfast included. `
            + `$${room.priceUsd} per night, confirm with only 20% advance.`,
        heading: bn ? `${room.nameBn} — ${hotel.name}` : `${room.nameEn} at ${hotel.name}`,
        body: bn ? hotel.descriptionBn : hotel.descriptionEn,
        jsonLd: [
          roomJsonLd(siteUrl, hotel, city, room),
          breadcrumb(siteUrl, [
            ['Home', '/'], ['Hotels', '/hotels'],
            ...(city ? [[city.name, `/city/${city.slug}`]] : []),
            [hotel.name, `/hotel/${hotel.slug}`], [room.nameEn, path],
          ]),
        ],
      };
    }
  }

  const hotelMatch = path.match(/^\/hotel\/([^/]+)$/);
  if (hotelMatch) {
    const hotel = cat.hotels.find((h) => h.slug === hotelMatch[1]);
    if (hotel) {
      const city = cat.cities.find((c) => c.slug === hotel.citySlug);
      const ownRooms = cat.rooms.filter((r) => r.hotelSlug === hotel.slug);
      return {
        ...base, type: 'website', image: hotel.image,
        title: bn
          ? `${hotel.name} — ${city ? city.nameBn : ''} — StayLantern`
          : `${hotel.name} — ${hotel.star}-star hotel in ${city ? city.name : ''} from $${hotel.priceFrom}/night — StayLantern`,
        description: bn ? hotel.descriptionBn
          : `${hotel.descriptionEn} Rated ${hotel.rating}/10 by ${hotel.reviewCount} verified guests. From $${hotel.priceFrom} per night.`,
        heading: hotel.name,
        body: bn ? hotel.descriptionBn : hotel.descriptionEn,
        jsonLd: [
          hotelJsonLd(siteUrl, hotel, city, ownRooms),
          breadcrumb(siteUrl, [
            ['Home', '/'], ['Hotels', '/hotels'],
            ...(city ? [[city.name, `/city/${city.slug}`]] : []),
            [hotel.name, path],
          ]),
        ],
      };
    }
  }

  const staticSeo = STATIC_SEO[path];
  if (staticSeo) {
    const jsonLd = [];
    if (path === '/') jsonLd.push(organizationJsonLd(siteUrl), websiteJsonLd(siteUrl));
    if (path === '/faq') jsonLd.push(faqJsonLd(lang));
    if (path === '/hotels') {
      jsonLd.push(itemList(siteUrl, 'Luxury hotels on StayLantern',
        cat.hotels.map((h) => [h.name, `/hotel/${h.slug}`])));
    }
    if (path === '/cities') {
      jsonLd.push(itemList(siteUrl, 'Cities on StayLantern',
        cat.cities.map((c) => [c.name, `/city/${c.slug}`])));
    }
    return {
      ...base, image: staticSeo.image, jsonLd,
      title: bn ? staticSeo.titleBn : staticSeo.title,
      description: bn ? staticSeo.descriptionBn : staticSeo.description,
      heading: (bn ? staticSeo.titleBn : staticSeo.title).replace(/ — StayLantern$/, ''),
      body: bn ? staticSeo.descriptionBn : staticSeo.description,
    };
  }

  return {
    ...base, robots: 'noindex,follow',
    title: 'Page not found — StayLantern',
    description: DEFAULT_DESCRIPTION, heading: 'Page not found',
  };
}

// ---------- Sitemap + robots text (API endpoints and prerender share these) ----------
const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function sitemapXml(siteUrl = DEFAULT_SITE_URL, catalog) {
  const routes = publicRoutes(catalog);
  const urls = routes.map((r) => {
    const en = xmlEscape(langUrl(siteUrl, r.path, 'en'));
    const bn = xmlEscape(langUrl(siteUrl, r.path, 'bn'));
    return [
      '  <url>',
      `    <loc>${en}</loc>`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${en}"/>`,
      `    <xhtml:link rel="alternate" hreflang="bn" href="${bn}"/>`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${en}"/>`,
      `    <changefreq>${r.changefreq}</changefreq>`,
      `    <priority>${r.priority}</priority>`,
      '  </url>',
    ].join('\n');
  });
  return {
    count: routes.length,
    xml: `<?xml version="1.0" encoding="UTF-8"?>\n`
      + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
      + 'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
      + `${urls.join('\n')}\n</urlset>\n`,
  };
}

export function robotsTxt(siteUrl = DEFAULT_SITE_URL) {
  const disallow = PRIVATE_PREFIXES.map((p) => `Disallow: ${p}`).join('\n');
  return [
    'User-agent: *',
    'Allow: /',
    disallow,
    '',
    `Sitemap: ${absoluteUrl(siteUrl, '/sitemap.xml')}`,
    '',
  ].join('\n');
}
