// Email templates (English + Bangla) and the outgoing queue. Without SMTP
// every message is stored as "queued" and honestly reported as queued —
// never claimed as sent. With SMTP_HOST set, records await a sender job.
import { newId } from './auth.js';

const m = (n) => `$${Number(n || 0).toFixed(2)}`;
const SIGN = {
  en: '\n\nStayLantern — Comfortable stay, honest price\nDhaka, Bangladesh · 01568244774 · 34sh.shantaislam@gmail.com',
  bn: '\n\nStayLantern — আরামদায়ক থাকা, সৎ দাম\nঢাকা, বাংলাদেশ · 01568244774 · 34sh.shantaislam@gmail.com',
};
const T = (enSub, enBody, bnSub, bnBody) => ({
  en: (d) => [enSub(d), enBody(d) + SIGN.en],
  bn: (d) => [bnSub(d), bnBody(d) + SIGN.bn],
});

export const TEMPLATES = {
  welcome: T(
    (d) => `Welcome to StayLantern, ${d.name}`,
    (d) => `Hello ${d.name},\n\nYour StayLantern account is ready. Book luxury 4–5 star hotels in 25 cities with breakfast included and only 20% advance.`,
    (d) => `StayLantern-এ স্বাগতম, ${d.name}`,
    (d) => `হ্যালো ${d.name},\n\nআপনার StayLantern অ্যাকাউন্ট তৈরি। ২৫ শহরে বিলাসবহুল ৪–৫ স্টার হোটেল বুক করুন, নাস্তা অন্তর্ভুক্ত, মাত্র ২০% অগ্রিমে।`,
  ),
  booking_created: T(
    (d) => `Booking ${d.bookingId} received — pay 20% advance to confirm`,
    (d) => `Hello ${d.name},\n\nWe are holding your room at ${d.hotelName} from ${d.checkin} to ${d.checkout} (${d.nights} nights).\nTotal ${m(d.totalUsd)} · Advance due now ${m(d.advanceUsd)} · Due on check-in day ${m(d.dueUsd)}.\nYour room is held for 48 hours. Pay by international card or bKash to confirm. Booking ID: ${d.bookingId}.`,
    (d) => `বুকিং ${d.bookingId} পেয়েছি — নিশ্চিত করতে ২০% অগ্রিম দিন`,
    (d) => `হ্যালো ${d.name},\n\n${d.hotelName}-এ ${d.checkin} থেকে ${d.checkout} (${d.nights} রাত) আপনার রুম ধরে রাখা হয়েছে।\nমোট ${m(d.totalUsd)} · এখন অগ্রিম ${m(d.advanceUsd)} · চেক-ইনের দিন বাকি ${m(d.dueUsd)}।\nরুম ৪৮ ঘণ্টা ধরে রাখা হবে। কার্ড বা বিকাশে অগ্রিম দিয়ে নিশ্চিত করুন। বুকিং আইডি: ${d.bookingId}।`,
  ),
  payment_submitted: T(
    (d) => `Payment received for verification — booking ${d.bookingId}`,
    (d) => `Hello ${d.name},\n\nWe received your ${d.method} transaction ${d.txnId} for booking ${d.bookingId} at ${d.hotelName}. We verify every payment manually and will email you once confirmed. Your booking is not marked paid yet.`,
    (d) => `যাচাইয়ের জন্য পেমেন্ট পেয়েছি — বুকিং ${d.bookingId}`,
    (d) => `হ্যালো ${d.name},\n\n${d.hotelName}-এর বুকিং ${d.bookingId}-এর জন্য আপনার ${d.method} লেনদেন ${d.txnId} পেয়েছি। প্রতিটি পেমেন্ট আমরা নিজে যাচাই করি, নিশ্চিত হলে ইমেইল করব। বুকিং এখনো পেইড হিসেবে চিহ্নিত নয়।`,
  ),
  payment_verified: T(
    (d) => `Booking confirmed — ${d.bookingId} at ${d.hotelName}`,
    (d) => `Hello ${d.name},\n\nYour 20% advance is verified and your booking is confirmed.\n${d.hotelName} · ${d.checkin} to ${d.checkout} · Breakfast included.\nRemaining ${m(d.dueUsd)} is due on check-in day, cash or online. Check-in from 2:00 PM. Booking ID: ${d.bookingId}.`,
    (d) => `বুকিং নিশ্চিত — ${d.hotelName}-এ ${d.bookingId}`,
    (d) => `হ্যালো ${d.name},\n\nআপনার ২০% অগ্রিম যাচাই হয়েছে এবং বুকিং নিশ্চিত।\n${d.hotelName} · ${d.checkin} থেকে ${d.checkout} · নাস্তা অন্তর্ভুক্ত।\nবাকি ${m(d.dueUsd)} চেক-ইনের দিন নগদ বা অনলাইনে দিতে হবে। চেক-ইন দুপুর ২টা থেকে। বুকিং আইডি: ${d.bookingId}।`,
  ),
  payment_rejected: T(
    (d) => `Payment could not be verified — booking ${d.bookingId}`,
    (d) => `Hello ${d.name},\n\nWe could not verify the payment for booking ${d.bookingId}.${d.reason ? ` Reason: ${d.reason}` : ''}\nPlease check the transaction ID and submit again, or call 01568244774. Your room hold may expire soon.`,
    (d) => `পেমেন্ট যাচাই করা যায়নি — বুকিং ${d.bookingId}`,
    (d) => `হ্যালো ${d.name},\n\nবুকিং ${d.bookingId}-এর পেমেন্ট যাচাই করা যায়নি।${d.reason ? ` কারণ: ${d.reason}` : ''}\nলেনদেন আইডি দেখে আবার জমা দিন, অথবা 01568244774 নম্বরে কল করুন। রুম ধরে রাখার সময় শেষ হয়ে যেতে পারে।`,
  ),
  cancellation: T(
    (d) => `Booking cancelled — ${d.bookingId}`,
    (d) => `Hello ${d.name},\n\nYour booking ${d.bookingId} at ${d.hotelName} (${d.checkin} to ${d.checkout}) is cancelled.\n${d.refundUsd > 0 ? `A refund of ${m(d.refundUsd)} (80% of your advance) is pending to your original payment method.` : 'No advance refund applies under the 7-day cancellation policy.'}`,
    (d) => `বুকিং বাতিল — ${d.bookingId}`,
    (d) => `হ্যালো ${d.name},\n\n${d.hotelName}-এ আপনার বুকিং ${d.bookingId} (${d.checkin} থেকে ${d.checkout}) বাতিল হয়েছে।\n${d.refundUsd > 0 ? `${m(d.refundUsd)} (অগ্রিমের ৮০%) ফেরত মূল পেমেন্ট মাধ্যমে প্রক্রিয়াধীন।` : '৭ দিনের বাতিল নীতিমালায় অগ্রিম ফেরত প্রযোজ্য নয়।'}`,
  ),
  waitlist_promoted: T(
    (d) => `A room opened for you — booking ${d.bookingId}`,
    (d) => `Hello ${d.name},\n\nGood news: a room at ${d.hotelName} for ${d.checkin} to ${d.checkout} is held for you for 24 hours (booking ${d.bookingId}).\nPay the 20% advance of ${m(d.advanceUsd)} by card or bKash before the hold expires.`,
    (d) => `আপনার জন্য রুম খালি হয়েছে — বুকিং ${d.bookingId}`,
    (d) => `হ্যালো ${d.name},\n\nসুখবর: ${d.hotelName}-এ ${d.checkin} থেকে ${d.checkout} একটি রুম ২৪ ঘণ্টার জন্য আপনার জন্য ধরে রাখা হয়েছে (বুকিং ${d.bookingId})।\nসময় শেষ হওয়ার আগে কার্ড বা বিকাশে ${m(d.advanceUsd)} অগ্রিম দিন।`,
  ),
  reminder: T(
    (d) => `Your stay is coming up — ${d.hotelName}, ${d.checkin}`,
    (d) => `Hello ${d.name},\n\nCheck-in at ${d.hotelName} is on ${d.checkin} from 2:00 PM. Booking ${d.bookingId}, breakfast included.\nRemaining ${m(d.dueUsd)} is due on check-in day, cash or online. Safe travels!`,
    (d) => `আপনার থাকা আসছে — ${d.hotelName}, ${d.checkin}`,
    (d) => `হ্যালো ${d.name},\n\n${d.hotelName}-এ চেক-ইন ${d.checkin} দুপুর ২টা থেকে। বুকিং ${d.bookingId}, নাস্তা অন্তর্ভুক্ত।\nবাকি ${m(d.dueUsd)} চেক-ইনের দিন নগদ বা অনলাইনে দিতে হবে। শুভ যাত্রা!`,
  ),
  corporate: T(
    (d) => `Corporate request received — ${d.requestId}`,
    (d) => `Hello ${d.name},\n\nThank you. Your corporate/group request ${d.requestId} is with our team. We reply by email with a tailored quote, usually within one working day.`,
    (d) => `কর্পোরেট অনুরোধ পেয়েছি — ${d.requestId}`,
    (d) => `হ্যালো ${d.name},\n\nধন্যবাদ। আপনার কর্পোরেট/গ্রুপ অনুরোধ ${d.requestId} আমাদের টিমের কাছে আছে। উপযোগী কোটেশনসহ ইমেইলে উত্তর দেব, সাধারণত এক কর্মদিবসের মধ্যে।`,
  ),
  wedding: T(
    (d) => `Wedding/event request received — ${d.requestId}`,
    (d) => `Hello ${d.name},\n\nThank you. Your wedding/event request ${d.requestId} is with our coordinator. We reply by email with venues and a tailored quote, usually within one working day.`,
    (d) => `বিয়ে/অনুষ্ঠানের অনুরোধ পেয়েছি — ${d.requestId}`,
    (d) => `হ্যালো ${d.name},\n\nধন্যবাদ। আপনার বিয়ে/অনুষ্ঠানের অনুরোধ ${d.requestId} আমাদের সমন্বয়কারীর কাছে আছে। ভেন্যু ও কোটেশনসহ ইমেইলে উত্তর দেব, সাধারণত এক কর্মদিবসের মধ্যে।`,
  ),
  contact: {
    en: (d) => [`Contact message: ${d.subject || 'StayLantern'}`, `From ${d.name} <${d.email}>\n\n${d.message}`],
    bn: (d) => [`যোগাযোগের মেসেজ: ${d.subject || 'StayLantern'}`, `${d.name} <${d.email}> থেকে\n\n${d.message}`],
  },
};

export function renderEmail(template, lang, data = {}) {
  const entry = TEMPLATES[template] || TEMPLATES.contact;
  const [subject, body] = (entry[lang === 'bn' ? 'bn' : 'en'] || entry.en)(data);
  return { subject, body };
}

export async function queueEmail(store, { to, lang = 'en', template, data = {}, relatedId = '' }) {
  const cleanLang = lang === 'bn' ? 'bn' : 'en';
  const { subject, body } = renderEmail(template, cleanLang, data);
  const record = {
    id: newId('email'), to, lang: cleanLang, template, subject, body, relatedId,
    status: 'queued',
    note: process.env.SMTP_HOST
      ? 'SMTP configured; awaiting sender job.'
      : 'Queued — SMTP is not configured yet, so this email has not been sent.',
    createdAt: new Date().toISOString(),
  };
  await store.insert('emails', record);
  return record;
}
