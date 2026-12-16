import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const BDT_RATE = Number(import.meta.env.VITE_BDT_RATE || 120);
export const CONTACT = {
  phone: '01568244774',
  phoneHref: 'tel:+8801568244774',
  email: '34sh.shantaislam@gmail.com',
  addressEn: 'Dhaka, Bangladesh',
  addressBn: 'ঢাকা, বাংলাদেশ',
};

const dict = {
  en: {
    promise: 'Comfortable stay, honest price',
    home: 'Home', hotels: 'Hotels', cities: 'Cities', offers: 'Offers', about: 'About',
    contact: 'Contact', faq: 'FAQ', corporate: 'Corporate', wedding: 'Weddings',
    search: 'Search', city: 'City', checkin: 'Check-in', checkout: 'Check-out',
    guests: 'Guests', rooms: 'Rooms', night: 'night', nights: 'nights',
    perNight: 'per night', breakfastIncluded: 'Breakfast included',
    viewHotel: 'View hotel', viewAll: 'View all', from: 'From',
    dealsTitle: 'Today\u2019s best deals', dealsSub: 'Limited-time savings on luxury stays',
    citiesTitle: 'Popular cities', citiesSub: '25 cities, hand-picked luxury hotels in every one',
    topTitle: 'Top-rated hotels', topSub: 'Loved by verified guests',
    reviewsTitle: 'What guests say', guideTitle: 'City guides',
    guideSub: 'Know before you go — best time, attractions and local tips',
    readGuide: 'Read guide', hotelsIn: 'hotels', hotelCount: 'hotels',
    filters: 'Filters', country: 'Country', priceRange: 'Price per night',
    starRating: 'Star rating', guestRating: 'Guest rating', amenities: 'Amenities',
    sortBy: 'Sort by', sortPopular: 'Most popular', sortPriceLow: 'Price: low to high',
    sortPriceHigh: 'Price: high to low', sortRating: 'Guest rating',
    allCities: 'All cities', allCountries: 'All countries', clearFilters: 'Clear filters',
    results: 'hotels found', noResults: 'No hotels match these filters. Try widening your search.',
    anyRating: 'Any rating', anyOption: 'Any', andUp: '& up',
    roomTypes: 'Room types', bookNow: 'Book now', reserve: 'Reserve',
    advanceNote: 'Pay 20% advance now, 80% on check-in day',
    policies: 'Policies', checkinTime: 'Check-in from 2:00 PM', checkoutTime: 'Check-out by 12:00 PM',
    cancelPolicy: 'Cancel 7+ days before check-in for an 80% refund of your advance. Inside 7 days, no refund.',
    paymentPolicy: '20% advance by international card or bKash. Remaining 80% cash or online on check-in day.',
    guestReviews: 'Guest reviews', similarHotels: 'Similar hotels',
    nearby: 'Nearby places', weather: 'Weather', map: 'Map',
    bestTime: 'Best time to visit', attractions: 'Top attractions',
    available: 'rooms left', soldOut: 'Sold out for these dates',
    priceBreakdown: 'Price breakdown', advanceDue: 'Advance due now (20%)',
    dueAtCheckin: 'Due on check-in day (80%)', total: 'Total',
    taxesNote: 'Taxes and service charge included in the nightly rate.',
    bookingInfoTitle: 'Reserve your stay',
    bookingInfoBody: 'Online payment is being connected. To confirm this room today, call or message us — we hold your room and guide you through the 20% advance by card or bKash.',
    callUs: 'Call us', emailUs: 'Email us',
    send: 'Send message', yourName: 'Your name', yourEmail: 'Your email',
    subject: 'Subject', message: 'Message',
    queuedNote: 'Message received and queued. We reply by email, usually within one working day.',
    required: 'This field is required', invalidEmail: 'Enter a valid email address',
    footerAbout: 'Luxury 4–5 star hotels in 25 cities. Comfortable stay, honest price — 20% advance, breakfast always included.',
    quickLinks: 'Quick links', support: 'Support', terms: 'Terms', privacy: 'Privacy',
    refund: 'Refund policy', rights: 'All rights reserved.',
    notFound: 'Page not found', notFoundBody: 'The page you are looking for does not exist or has moved.',
    backHome: 'Back to home',
    freeCancel: 'Free cancellation terms apply',
    verifiedStay: 'Verified stay',
    offerBanner: 'Season offers are live — save up to 25% on advance bookings',
    seeOffers: 'See offers',
    maxGuests: 'guests', size: 'm²', bed: 'bed',
    language: 'Language', currency: 'Currency',
    searchPlaceholder: 'Where are you going?',
    heroTitle: 'Stay somewhere beautiful tonight',
    login: 'Log in', signup: 'Sign up', logout: 'Log out', profile: 'My profile',
    myBookings: 'My bookings', wishlist: 'Wishlist', compare: 'Compare',
    lookupBooking: 'Find booking', password: 'Password', phone: 'Phone',
    createAccount: 'Create account', welcomeBack: 'Welcome back',
    loginSub: 'Log in to manage bookings, wishlist and reviews.',
    signupSub: 'One account for bookings, wishlist and verified reviews.',
    noAccount: 'New to StayLantern?', haveAccount: 'Already have an account?',
    orContinue: 'or continue with', socialPending: 'Google and Facebook sign-in will activate once our app IDs are connected. Email sign-in works now.',
    continueGoogle: 'Continue with Google', continueFacebook: 'Continue with Facebook',
    passwordHint: 'At least 8 characters', saveChanges: 'Save changes', saved: 'Saved ✓',
    changePassword: 'Change password', currentPassword: 'Current password', newPassword: 'New password',
    accountEmail: 'Account email', memberSince: 'Member since', signInMethod: 'Sign-in method',
    working: 'Please wait…', guestCheckout: 'You can also book as a guest — no account needed.',
    guestDetails: 'Guest details', coupon: 'Coupon code', applyCoupon: 'Apply',
    couponApplied: 'Coupon applied', discount: 'Discount', subtotal: 'Subtotal',
    taxIncluded: 'Taxes & service (included)', holdNote: 'Your room is held for 48 hours. Pay the 20% advance to confirm.',
    confirmBooking: 'Confirm booking', checking: 'Checking availability…',
    soldOutWaitlist: 'Sold out for these dates. Join the waitlist below and we will email you if a room opens.',
    joinWaitlist: 'Join waitlist', waitlistJoined: 'You are on the waitlist. We will email you if a room opens.',
    specialRequests: 'Special requests (optional)', bookingId: 'Booking ID',
    payAdvance: 'Pay 20% advance', paymentStatus: 'Payment status',
    statusPendingPayment: 'Awaiting advance', statusConfirmed: 'Confirmed',
    statusCancelled: 'Cancelled', statusCompleted: 'Completed stay',
    payPendingVerification: 'Payment under verification', payVerified: 'Advance verified',
    payUnpaid: 'Advance not paid yet', payRejected: 'Payment rejected — please pay again',
    txnId: 'Transaction ID', submitPayment: 'Submit payment',
    cardMethod: 'International card', bkashMethod: 'bKash',
    cancelBooking: 'Cancel booking', refundNow: 'Refund if you cancel now',
    noRefundInside7: 'Inside 7 days of check-in, the advance is not refunded.',
    findMyBooking: 'Find my booking', lookupSub: 'Enter your booking ID and the email used for the booking.',
    noBookingsYet: 'No bookings yet. Your confirmed and upcoming stays will appear here.',
    writeReview: 'Write a verified review', submitReview: 'Publish review',
    reviewThanks: 'Thank you — your verified review is published.',
    addWishlist: 'Save to wishlist', removeWishlist: 'Remove from wishlist',
    addCompare: 'Compare', inCompare: 'In compare list', compareTitle: 'Compare hotels side by side',
    compareEmpty: 'Pick up to 3 hotels with the Compare button and see them side by side here.',
    wishlistEmpty: 'Your wishlist is empty. Tap the heart on any hotel to save it here.',
    clearCompare: 'Clear compare list', remove: 'Remove', viewCompare: 'View comparison',
    heroSub: '62 luxury hotels in 25 cities. Breakfast included, 20% advance, honest prices in USD and BDT.',
  },
  bn: {
    promise: 'আরামদায়ক থাকা, সৎ দাম',
    home: 'হোম', hotels: 'হোটেল', cities: 'শহর', offers: 'অফার', about: 'আমাদের সম্পর্কে',
    contact: 'যোগাযোগ', faq: 'সাধারণ প্রশ্ন', corporate: 'কর্পোরেট', wedding: 'বিয়ে ও অনুষ্ঠান',
    search: 'খুঁজুন', city: 'শহর', checkin: 'চেক-ইন', checkout: 'চেক-আউট',
    guests: 'অতিথি', rooms: 'রুম', night: 'রাত', nights: 'রাত',
    perNight: 'প্রতি রাত', breakfastIncluded: 'সকালের নাস্তা অন্তর্ভুক্ত',
    viewHotel: 'হোটেল দেখুন', viewAll: 'সব দেখুন', from: 'শুরু',
    dealsTitle: 'আজকের সেরা অফার', dealsSub: 'বিলাসবহুল থাকায় সীমিত সময়ের সাশ্রয়',
    citiesTitle: 'জনপ্রিয় শহর', citiesSub: '২৫টি শহর, প্রতিটিতে বাছাই করা বিলাসবহুল হোটেল',
    topTitle: 'সেরা রেটিংয়ের হোটেল', topSub: 'যাচাইকৃত অতিথিদের পছন্দ',
    reviewsTitle: 'অতিথিরা যা বলেন', guideTitle: 'শহর গাইড',
    guideSub: 'যাওয়ার আগে জানুন — সেরা সময়, দর্শনীয় স্থান ও স্থানীয় টিপস',
    readGuide: 'গাইড পড়ুন', hotelsIn: 'হোটেল', hotelCount: 'হোটেল',
    filters: 'ফিল্টার', country: 'দেশ', priceRange: 'প্রতি রাতের দাম',
    starRating: 'স্টার রেটিং', guestRating: 'অতিথি রেটিং', amenities: 'সুবিধা',
    sortBy: 'সাজান', sortPopular: 'সবচেয়ে জনপ্রিয়', sortPriceLow: 'দাম: কম থেকে বেশি',
    sortPriceHigh: 'দাম: বেশি থেকে কম', sortRating: 'অতিথি রেটিং',
    allCities: 'সব শহর', allCountries: 'সব দেশ', clearFilters: 'ফিল্টার মুছুন',
    results: 'হোটেল পাওয়া গেছে', noResults: 'এই ফিল্টারে কোনো হোটেল মেলেনি। অনুসন্ধান বাড়িয়ে দেখুন।',
    anyRating: 'যেকোনো রেটিং', anyOption: 'যেকোনো', andUp: 'বা বেশি',
    roomTypes: 'রুমের ধরন', bookNow: 'বুক করুন', reserve: 'রিজার্ভ করুন',
    advanceNote: 'এখন ২০% অগ্রিম, বাকি ৮০% চেক-ইনের দিন',
    policies: 'নীতিমালা', checkinTime: 'চেক-ইন দুপুর ২টা থেকে', checkoutTime: 'চেক-আউট দুপুর ১২টার মধ্যে',
    cancelPolicy: 'চেক-ইনের ৭+ দিন আগে বাতিল করলে অগ্রিমের ৮০% ফেরত। ৭ দিনের ভেতরে ফেরত নেই।',
    paymentPolicy: 'আন্তর্জাতিক কার্ড বা বিকাশে ২০% অগ্রিম। বাকি ৮০% চেক-ইনের দিন নগদ বা অনলাইনে।',
    guestReviews: 'অতিথিদের রিভিউ', similarHotels: 'একই ধরনের হোটেল',
    nearby: 'আশেপাশের জায়গা', weather: 'আবহাওয়া', map: 'মানচিত্র',
    bestTime: 'যাওয়ার সেরা সময়', attractions: 'প্রধান দর্শনীয় স্থান',
    available: 'রুম বাকি', soldOut: 'এই তারিখে সব রুম বুকড',
    priceBreakdown: 'দামের বিবরণ', advanceDue: 'এখন অগ্রিম (২০%)',
    dueAtCheckin: 'চেক-ইনের দিন বাকি (৮০%)', total: 'মোট',
    taxesNote: 'রাতের দামে ট্যাক্স ও সার্ভিস চার্জ অন্তর্ভুক্ত।',
    bookingInfoTitle: 'আপনার থাকা রিজার্ভ করুন',
    bookingInfoBody: 'অনলাইন পেমেন্ট সংযোগ করা হচ্ছে। আজই রুম নিশ্চিত করতে কল বা মেসেজ করুন — আমরা রুম ধরে রেখে কার্ড বা বিকাশে ২০% অগ্রিমের ধাপগুলো বুঝিয়ে দেব।',
    callUs: 'কল করুন', emailUs: 'ইমেইল করুন',
    send: 'মেসেজ পাঠান', yourName: 'আপনার নাম', yourEmail: 'আপনার ইমেইল',
    subject: 'বিষয়', message: 'মেসেজ',
    queuedNote: 'মেসেজ পেয়েছি এবং সারিতে রাখা হয়েছে। আমরা ইমেইলে উত্তর দিই, সাধারণত এক কর্মদিবসের মধ্যে।',
    required: 'এই ঘরটি পূরণ করা জরুরি', invalidEmail: 'সঠিক ইমেইল ঠিকানা দিন',
    footerAbout: '২৫ শহরে বিলাসবহুল ৪–৫ স্টার হোটেল। আরামদায়ক থাকা, সৎ দাম — ২০% অগ্রিম, নাস্তা সবসময় অন্তর্ভুক্ত।',
    quickLinks: 'দ্রুত লিংক', support: 'সাপোর্ট', terms: 'শর্তাবলি', privacy: 'গোপনীয়তা',
    refund: 'ফেরত নীতিমালা', rights: 'সর্বস্বত্ব সংরক্ষিত।',
    notFound: 'পৃষ্ঠা পাওয়া যায়নি', notFoundBody: 'আপনি যে পৃষ্ঠাটি খুঁজছেন তা নেই বা সরানো হয়েছে।',
    backHome: 'হোমে ফিরুন',
    freeCancel: 'বাতিলের শর্ত প্রযোজ্য',
    verifiedStay: 'যাচাইকৃত থাকা',
    offerBanner: 'মৌসুমি অফার চলছে — অগ্রিম বুকিংয়ে ২৫% পর্যন্ত সাশ্রয়',
    seeOffers: 'অফার দেখুন',
    maxGuests: 'অতিথি', size: 'বর্গমিটার', bed: 'বিছানা',
    language: 'ভাষা', currency: 'মুদ্রা',
    searchPlaceholder: 'কোথায় যাচ্ছেন?',
    heroTitle: 'আজ রাতে সুন্দর কোথাও থাকুন',
    login: 'লগ ইন', signup: 'সাইন আপ', logout: 'লগ আউট', profile: 'আমার প্রোফাইল',
    myBookings: 'আমার বুকিং', wishlist: 'পছন্দের তালিকা', compare: 'তুলনা',
    lookupBooking: 'বুকিং খুঁজুন', password: 'পাসওয়ার্ড', phone: 'ফোন',
    createAccount: 'অ্যাকাউন্ট তৈরি করুন', welcomeBack: 'আবার স্বাগতম',
    loginSub: 'বুকিং, পছন্দের তালিকা ও রিভিউ পরিচালনায় লগ ইন করুন।',
    signupSub: 'বুকিং, পছন্দের তালিকা ও যাচাইকৃত রিভিউয়ের জন্য একটি অ্যাকাউন্ট।',
    noAccount: 'StayLantern-এ নতুন?', haveAccount: 'ইতিমধ্যে অ্যাকাউন্ট আছে?',
    orContinue: 'অথবা চালিয়ে যান', socialPending: 'আমাদের অ্যাপ আইডি সংযুক্ত হলেই Google ও Facebook লগ ইন চালু হবে। ইমেইল লগ ইন এখনই কাজ করে।',
    continueGoogle: 'Google দিয়ে চালিয়ে যান', continueFacebook: 'Facebook দিয়ে চালিয়ে যান',
    passwordHint: 'কমপক্ষে ৮ অক্ষর', saveChanges: 'পরিবর্তন সংরক্ষণ', saved: 'সংরক্ষিত ✓',
    changePassword: 'পাসওয়ার্ড বদলান', currentPassword: 'বর্তমান পাসওয়ার্ড', newPassword: 'নতুন পাসওয়ার্ড',
    accountEmail: 'অ্যাকাউন্ট ইমেইল', memberSince: 'সদস্য হয়েছেন', signInMethod: 'লগ ইন পদ্ধতি',
    working: 'অনুগ্রহ করে অপেক্ষা করুন…', guestCheckout: 'অতিথি হিসেবেও বুক করতে পারেন — অ্যাকাউন্ট লাগবে না।',
    guestDetails: 'অতিথির তথ্য', coupon: 'কুপন কোড', applyCoupon: 'প্রয়োগ করুন',
    couponApplied: 'কুপন প্রয়োগ হয়েছে', discount: 'ছাড়', subtotal: 'উপমোট',
    taxIncluded: 'ট্যাক্স ও সার্ভিস (অন্তর্ভুক্ত)', holdNote: 'আপনার রুম ৪৮ ঘণ্টা ধরে রাখা হবে। নিশ্চিত করতে ২০% অগ্রিম দিন।',
    confirmBooking: 'বুকিং নিশ্চিত করুন', checking: 'প্রাপ্যতা দেখা হচ্ছে…',
    soldOutWaitlist: 'এই তারিখে সব রুম বুকড। নিচে অপেক্ষা তালিকায় যোগ দিন, রুম খালি হলে ইমেইল করব।',
    joinWaitlist: 'অপেক্ষা তালিকায় যোগ দিন', waitlistJoined: 'আপনি অপেক্ষা তালিকায় আছেন। রুম খালি হলে ইমেইল করব।',
    specialRequests: 'বিশেষ অনুরোধ (ঐচ্ছিক)', bookingId: 'বুকিং আইডি',
    payAdvance: '২০% অগ্রিম দিন', paymentStatus: 'পেমেন্টের অবস্থা',
    statusPendingPayment: 'অগ্রিমের অপেক্ষায়', statusConfirmed: 'নিশ্চিত',
    statusCancelled: 'বাতিল', statusCompleted: 'থাকা সম্পন্ন',
    payPendingVerification: 'পেমেন্ট যাচাই চলছে', payVerified: 'অগ্রিম যাচাই হয়েছে',
    payUnpaid: 'অগ্রিম এখনো দেওয়া হয়নি', payRejected: 'পেমেন্ট প্রত্যাখ্যাত — আবার দিন',
    txnId: 'লেনদেন আইডি', submitPayment: 'পেমেন্ট জমা দিন',
    cardMethod: 'আন্তর্জাতিক কার্ড', bkashMethod: 'বিকাশ',
    cancelBooking: 'বুকিং বাতিল করুন', refundNow: 'এখন বাতিল করলে ফেরত',
    noRefundInside7: 'চেক-ইনের ৭ দিনের ভেতরে অগ্রিম ফেরত হয় না।',
    findMyBooking: 'আমার বুকিং খুঁজুন', lookupSub: 'আপনার বুকিং আইডি ও বুকিংয়ে ব্যবহৃত ইমেইল দিন।',
    noBookingsYet: 'এখনো কোনো বুকিং নেই। নিশ্চিত ও আসন্ন থাকা এখানে দেখাবে।',
    writeReview: 'যাচাইকৃত রিভিউ লিখুন', submitReview: 'রিভিউ প্রকাশ করুন',
    reviewThanks: 'ধন্যবাদ — আপনার যাচাইকৃত রিভিউ প্রকাশিত হয়েছে।',
    addWishlist: 'পছন্দের তালিকায় রাখুন', removeWishlist: 'পছন্দের তালিকা থেকে সরান',
    addCompare: 'তুলনা', inCompare: 'তুলনার তালিকায় আছে', compareTitle: 'পাশাপাশি হোটেল তুলনা করুন',
    compareEmpty: 'Compare বোতাম দিয়ে সর্বোচ্চ ৩টি হোটেল বেছে এখানে পাশাপাশি দেখুন।',
    wishlistEmpty: 'আপনার পছন্দের তালিকা খালি। যেকোনো হোটেলে হার্ট চাপ দিয়ে এখানে রাখুন।',
    clearCompare: 'তুলনার তালিকা মুছুন', remove: 'সরান', viewCompare: 'তুলনা দেখুন',
    heroSub: '২৫ শহরে ৬২টি বিলাসবহুল হোটেল। নাস্তা অন্তর্ভুক্ত, ২০% অগ্রিম, USD ও BDT-তে সৎ দাম।',
  },
};

const AppCtx = createContext(null);

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const q = new URLSearchParams(window.location.search).get('lang');
    return q === 'bn' || q === 'en' ? q : localStorage.getItem('sl-lang') || 'en';
  });
  const [currency, setCurrency] = useState(() => {
    const q = new URLSearchParams(window.location.search).get('currency');
    return q === 'BDT' || q === 'USD' ? q : localStorage.getItem('sl-currency') || 'USD';
  });
  useEffect(() => {
    localStorage.setItem('sl-lang', lang);
    document.documentElement.lang = lang;
    document.title = lang === 'bn'
      ? 'StayLantern — আরামদায়ক থাকা, সৎ দাম'
      : 'StayLantern — Comfortable stay, honest price';
  }, [lang]);
  useEffect(() => { localStorage.setItem('sl-currency', currency); }, [currency]);

  const value = useMemo(() => {
    const t = (key) => dict[lang][key] || dict.en[key] || key;
    const num = (n) => (lang === 'bn' ? String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]) : String(n));
    const money = (usd) => {
      if (currency === 'BDT') {
        const bdt = Math.round((usd * BDT_RATE) / 10) * 10;
        return `৳${num(bdt.toLocaleString('en-IN'))}`;
      }
      return `$${num(Math.round(usd).toLocaleString('en-US'))}`;
    };
    return { lang, setLang, currency, setCurrency, t, money, num };
  }, [lang, currency]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
