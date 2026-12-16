import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { offers, cities, hotels, rooms } from '../../../shared/seed.js';
import { useApp, CONTACT } from '../context.jsx';
import { Photo, SectionHead, imgUrl } from '../components.jsx';
import { api, apiErrorText } from '../api.js';

function PageHero({ title, sub, image }) {
  return (
    <section className="page-hero">
      {image ? <Photo src={imgUrl(image)} alt={title} label="StayLantern" /> : null}
      {image ? <div className="hero-shade" /> : null}
      <div className="wrap page-hero-inner">
        <h1>{title}</h1>
        {sub ? <p>{sub}</p> : null}
      </div>
    </section>
  );
}

const L = (lang, en, bn) => (lang === 'bn' ? bn : en);

export function AboutPage() {
  const { t, lang, num } = useApp();
  return (
    <>
      <PageHero title={t('about')} sub={t('promise')} image="images/hero.webp" />
      <section className="section">
        <div className="wrap">
          <div className="kv" style={{ marginBottom: 36 }}>
            <div className="panel"><strong>{num(cities.length)}</strong>{t('cities')}</div>
            <div className="panel"><strong>{num(hotels.length)}</strong>{t('hotels')}</div>
            <div className="panel"><strong>{num(rooms.length)}</strong>{t('rooms')}</div>
          </div>
          <div className="prose">
            <h2>{L(lang, 'A lantern for every journey', 'প্রতিটি যাত্রার জন্য একটি লণ্ঠন')}</h2>
            <p>{L(lang,
              'StayLantern began in Dhaka with a simple frustration: luxury hotels that hide the real price until the last screen. We built the opposite — comfortable stay, honest price. Every rate you see includes breakfast, taxes and service charge. You confirm with only 20% advance by international card or bKash, and pay the remaining 80% on check-in day, cash or online.',
              'StayLantern শুরু হয়েছিল ঢাকায় একটি সহজ হতাশা থেকে: বিলাসবহুল হোটেল যারা শেষ স্ক্রিন পর্যন্ত আসল দাম লুকিয়ে রাখে। আমরা বানিয়েছি তার উল্টোটা — আরামদায়ক থাকা, সৎ দাম। আপনি যে রেট দেখেন তার প্রতিটিতে নাস্তা, ট্যাক্স ও সার্ভিস চার্জ অন্তর্ভুক্ত। আন্তর্জাতিক কার্ড বা বিকাশে মাত্র ২০% অগ্রিমে নিশ্চিত করুন, বাকি ৮০% চেক-ইনের দিন নগদ বা অনলাইনে দিন।')}</p>
            <p>{L(lang,
              `Today we list ${hotels.length} hand-checked 4–5 star hotels across ${cities.length} cities — from Cox's Bazar and Sylhet to Dubai, London, Tokyo and New York — in English and Bangla, priced in USD and BDT.`,
              `আজ আমরা ${num(cities.length)} শহরে ${num(hotels.length)}টি যাচাই করা ৪–৫ স্টার হোটেল তালিকাভুক্ত করি — কক্সবাজার ও সিলেট থেকে দুবাই, লন্ডন, টোকিও ও নিউইয়র্ক পর্যন্ত — ইংরেজি ও বাংলায়, USD ও BDT দামে।`)}</p>
            <h2>{L(lang, 'Our promises', 'আমাদের প্রতিশ্রুতি')}</h2>
            <ul>
              <li>{L(lang, 'Honest price: no hidden charges after the price you see.', 'সৎ দাম: দেখা দামের পরে কোনো লুকানো চার্জ নয়।')}</li>
              <li>{t('breakfastIncluded')} — {L(lang, 'every room, every morning.', 'প্রতিটি রুম, প্রতিটি সকাল।')}</li>
              <li>{t('paymentPolicy')}</li>
              <li>{t('cancelPolicy')}</li>
              <li>{L(lang, 'Verified reviews only — from guests who actually stayed.', 'শুধু যাচাইকৃত রিভিউ — যারা সত্যিই থেকেছেন তাদের থেকে।')}</li>
            </ul>
            <p>
              <Link className="btn btn-gold" to="/hotels">{t('hotels')}</Link>{' '}
              <Link className="btn btn-outline" to="/contact">{t('contact')}</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

export function ContactForm({ defaultSubject = '' }) {
  const { t } = useApp();
  const [form, setForm] = useState({ name: '', email: '', subject: defaultSubject, message: '' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = t('required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = t('invalidEmail');
    if (!form.message.trim()) errs.message = t('required');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const api = import.meta.env.VITE_API_URL;
    if (api) {
      try {
        await fetch(`${api.replace(/\/$/, '')}/api/contact`, {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form),
        });
      } catch { /* queued locally below — message is never claimed as emailed */ }
    }
    const queue = JSON.parse(localStorage.getItem('sl-contact-queue') || '[]');
    queue.push({ ...form, at: new Date().toISOString(), status: 'queued' });
    localStorage.setItem('sl-contact-queue', JSON.stringify(queue));
    setSent(true);
  };

  if (sent) return <div className="notice">✓ {t('queuedNote')}</div>;
  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="c-name">{t('yourName')} *</label>
        <input id="c-name" value={form.name} onChange={set('name')} autoComplete="name" />
        {errors.name ? <div className="field-error">{errors.name}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="c-email">{t('yourEmail')} *</label>
        <input id="c-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
        {errors.email ? <div className="field-error">{errors.email}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="c-subject">{t('subject')}</label>
        <input id="c-subject" value={form.subject} onChange={set('subject')} />
      </div>
      <div className="field">
        <label htmlFor="c-message">{t('message')} *</label>
        <textarea id="c-message" value={form.message} onChange={set('message')} />
        {errors.message ? <div className="field-error">{errors.message}</div> : null}
      </div>
      <button type="submit" className="btn btn-gold">{t('send')}</button>
    </form>
  );
}

export function ContactPage() {
  const { t, lang } = useApp();
  return (
    <>
      <PageHero title={t('contact')} sub={t('promise')} />
      <section className="section">
        <div className="wrap detail-grid">
          <div className="panel">
            <h2>{t('send')}</h2>
            <ContactForm />
          </div>
          <aside>
            <div className="panel">
              <h2>StayLantern</h2>
              <p>📍 {lang === 'bn' ? CONTACT.addressBn : CONTACT.addressEn}</p>
              <p>📞 <a href={CONTACT.phoneHref}>{CONTACT.phone}</a></p>
              <p>✉️ <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
              <p>{L(lang, 'Support in English and Bangla, every day 8 AM – 11 PM (Dhaka time).',
                'ইংরেজি ও বাংলায় সাপোর্ট, প্রতিদিন সকাল ৮টা – রাত ১১টা (ঢাকার সময়)।')}</p>
            </div>
            <div className="panel">
              <h2>{t('faq')}</h2>
              <p>{L(lang, 'Payment, cancellation and breakfast questions are answered in our FAQ.',
                'পেমেন্ট, বাতিল ও নাস্তা নিয়ে প্রশ্নের উত্তর আমাদের FAQ-তে আছে।')}</p>
              <Link className="btn btn-outline btn-sm" to="/faq">{t('faq')}</Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

const FAQS = [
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
    '25 cities worldwide, including Dhaka, Cox\u2019s Bazar, Chattogram and Sylhet in Bangladesh, plus Bangkok, Dubai, London, Paris, Tokyo, New York and more.',
    'বিশ্বজুড়ে ২৫ শহর, বাংলাদেশের ঢাকা, কক্সবাজার, চট্টগ্রাম ও সিলেটসহ ব্যাংকক, দুবাই, লন্ডন, প্যারিস, টোকিও, নিউইয়র্ক ও আরও অনেক।'],
];

export function FaqPage() {
  const { t, lang } = useApp();
  return (
    <>
      <PageHero title={t('faq')} sub={t('promise')} />
      <section className="section">
        <div className="wrap prose">
          {FAQS.map(([qEn, qBn, aEn, aBn]) => (
            <details className="faq-item" key={qEn}>
              <summary>{L(lang, qEn, qBn)}</summary>
              <div className="faq-body">{L(lang, aEn, aBn)}</div>
            </details>
          ))}
          <p style={{ marginTop: 22 }}>
            <Link className="btn btn-gold" to="/contact">{t('contact')}</Link>
          </p>
        </div>
      </section>
    </>
  );
}

function LegalPage({ title, sections }) {
  const { t, lang } = useApp();
  return (
    <>
      <PageHero title={title} sub={`StayLantern · ${t('promise')}`} />
      <section className="section">
        <div className="wrap prose">
          {sections.map(([hEn, hBn, bodyEn, bodyBn]) => (
            <div key={hEn}>
              <h2>{L(lang, hEn, hBn)}</h2>
              {(lang === 'bn' ? bodyBn : bodyEn).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          ))}
          <p>{CONTACT.phone} · {CONTACT.email} · {lang === 'bn' ? CONTACT.addressBn : CONTACT.addressEn}</p>
        </div>
      </section>
    </>
  );
}

export function TermsPage() {
  const { t } = useApp();
  return (
    <LegalPage title={t('terms')} sections={[
      ['Booking and payment', 'বুকিং ও পেমেন্ট',
        ['A booking is confirmed when the 20% advance is received by international card or bKash. The remaining 80% is due on check-in day, payable cash or online. Prices include breakfast, taxes and service charge unless stated otherwise.'],
        ['আন্তর্জাতিক কার্ড বা বিকাশে ২০% অগ্রিম পৌঁছালে বুকিং নিশ্চিত হয়। বাকি ৮০% চেক-ইনের দিন নগদ বা অনলাইনে দিতে হয়। অন্যথা বলা না থাকলে দামে নাস্তা, ট্যাক্স ও সার্ভিস চার্জ অন্তর্ভুক্ত।']],
      ['Check-in and check-out', 'চেক-ইন ও চেক-আউট',
        ['Check-in is from 2:00 PM and check-out by 12:00 PM local hotel time. A valid photo ID or passport is required at check-in for every adult guest.'],
        ['হোটেলের স্থানীয় সময় দুপুর ২টা থেকে চেক-ইন, দুপুর ১২টার মধ্যে চেক-আউট। প্রতিটি প্রাপ্তবয়স্ক অতিথির জন্য বৈধ ছবিসহ পরিচয়পত্র বা পাসপোর্ট লাগবে।']],
      ['Cancellation', 'বাতিল',
        ['Cancel 7 or more days before check-in for an 80% refund of the advance. Cancellations inside 7 days, and no-shows, receive no refund of the advance.'],
        ['চেক-ইনের ৭ বা তার বেশি দিন আগে বাতিল করলে অগ্রিমের ৮০% ফেরত। ৭ দিনের ভেতরে বাতিল ও অনুপস্থিতিতে অগ্রিম ফেরত হয় না।']],
      ['Guest responsibilities', 'অতিথির দায়িত্ব',
        ['Guests are responsible for damage beyond normal wear. Hotels may refuse service to guests who disturb others or break local law.'],
        ['স্বাভাবিক ক্ষয়ের বাইরের ক্ষতির দায় অতিথির। অন্যদের বিরক্ত করা বা স্থানীয় আইন ভাঙা অতিথিকে হোটেল সেবা দিতে অস্বীকার করতে পারে।']],
    ]} />
  );
}

export function PrivacyPage() {
  const { t } = useApp();
  return (
    <LegalPage title={t('privacy')} sections={[
      ['What we collect', 'আমরা যা সংগ্রহ করি',
        ['Name, email, phone and booking details needed to confirm and service your stay. Payment card details are handled by the payment provider and never stored on our servers.'],
        ['আপনার থাকা নিশ্চিত ও সেবা দিতে প্রয়োজনীয় নাম, ইমেইল, ফোন ও বুকিং তথ্য। পেমেন্ট কার্ডের তথ্য পেমেন্ট প্রদানকারী পরিচালনা করে, আমাদের সার্ভারে কখনো রাখা হয় না।']],
      ['How we use it', 'কীভাবে ব্যবহার করি',
        ['To confirm bookings, send stay-related email, prevent fraud and improve the service. We never sell personal data.'],
        ['বুকিং নিশ্চিত করতে, থাকা-সংক্রান্ত ইমেইল পাঠাতে, জালিয়াতি ঠেকাতে ও সেবা উন্নত করতে। আমরা কখনো ব্যক্তিগত তথ্য বিক্রি করি না।']],
      ['Your rights', 'আপনার অধিকার',
        ['You may request a copy, correction or deletion of your personal data at any time by emailing us.'],
        ['ইমেইল করে যেকোনো সময় আপনার ব্যক্তিগত তথ্যের অনুলিপি, সংশোধন বা মুছে ফেলার অনুরোধ করতে পারেন।']],
    ]} />
  );
}

export function RefundPage() {
  const { t } = useApp();
  return (
    <LegalPage title={t('refund')} sections={[
      ['The rule, plainly', 'নিয়মটি সহজভাবে',
        ['Cancel 7 or more days before check-in: 80% of your 20% advance is refunded to the original payment method. Cancel inside 7 days or do not show up: no refund of the advance. The 80% due at check-in is never charged before you arrive.'],
        ['চেক-ইনের ৭ বা তার বেশি দিন আগে বাতিল: আপনার ২০% অগ্রিমের ৮০% মূল পেমেন্ট মাধ্যমে ফেরত। ৭ দিনের ভেতরে বাতিল বা অনুপস্থিতি: অগ্রিম ফেরত নয়। চেক-ইনে বাকি ৮০% আপনার পৌঁছানোর আগে কখনো নেওয়া হয় না।']],
      ['How refunds are paid', 'ফেরত কীভাবে দেওয়া হয়',
        ['Card refunds return to the same card (bank timelines apply). bKash refunds return to the same bKash number. We confirm every refund by email with a reference.'],
        ['কার্ডের ফেরত একই কার্ডে যায় (ব্যাংকের সময় প্রযোজ্য)। বিকাশের ফেরত একই বিকাশ নম্বরে যায়। প্রতিটি ফেরত আমরা রেফারেন্সসহ ইমেইলে নিশ্চিত করি।']],
      ['Date changes', 'তারিখ বদল',
        ['One free date change is allowed 7 or more days before check-in, subject to room availability and any rate difference.'],
        ['চেক-ইনের ৭ বা তার বেশি দিন আগে একবার ফ্রি তারিখ বদল করা যায়, রুম প্রাপ্যতা ও রেটের পার্থক্য সাপেক্ষে।']],
    ]} />
  );
}

const OFFER_TYPE_LABEL = {
  coupon: ['Coupon', 'কুপন'], seasonal: ['Seasonal', 'মৌসুমি'],
  'early-bird': ['Early bird', 'আর্লি বার্ড'], loyalty: ['Loyalty', 'লয়ালটি'],
};

export function OffersPage() {
  const { t, lang, num, money } = useApp();
  const [copied, setCopied] = useState('');
  // Live offers from the API when connected (admin-managed); seed otherwise.
  const [liveOffers, setLiveOffers] = useState(null);
  useEffect(() => {
    api('/api/offers').then((rows) => { if (Array.isArray(rows)) setLiveOffers(rows); })
      .catch(() => setLiveOffers(null));
  }, []);
  const shown = liveOffers ?? offers;
  const copy = async (code) => {
    try { await navigator.clipboard.writeText(code); } catch { /* clipboard unavailable */ }
    setCopied(code);
  };
  return (
    <>
      <PageHero title={t('offers')} sub={t('offerBanner')} image="images/cities/dubai.webp" />
      <section className="section">
        <div className="wrap">
          <SectionHead title={t('offers')} sub={t('advanceNote')} linkTo="/hotels" linkLabel={t('hotels')} />
          <div className="grid grid-4">
            {shown.map((o) => (
              <article className="card offer-card" key={o.id}>
                <span className="offer-pct">-{num(o.pct)}%</span>
                <span className="pay-pill pay-pending_verification">
                  {L(lang, ...(OFFER_TYPE_LABEL[o.type] || ['Coupon', 'কুপন']))}
                </span>
                <h3>{lang === 'bn' ? o.titleBn : o.titleEn}</h3>
                <p style={{ color: 'var(--muted)' }}>{lang === 'bn' ? o.descBn : o.descEn}</p>
                <p style={{ fontSize: 13.5, margin: 0 }}>
                  {num(o.minNights)}+ {t('nights')} · {L(lang, 'Valid till', 'মেয়াদ')} {o.validTill}
                  {o.maxDiscountUsd > 0 ? ` · ${L(lang, 'up to', 'সর্বোচ্চ')} ${money(o.maxDiscountUsd)}` : ''}
                  {o.earlyBirdDays > 0 ? ` · ${num(o.earlyBirdDays)}+ ${L(lang, 'days ahead', 'দিন আগে')}` : ''}
                  {o.type === 'loyalty' ? ` · ${L(lang, 'log in, past guests', 'লগ ইন করুন, পুরনো অতিথি')}` : ''}
                </p>
                <button type="button" className="coupon" onClick={() => copy(o.code)} title={L(lang, 'Copy code', 'কোড কপি করুন')}>
                  {copied === o.code ? `✓ ${o.code}` : o.code}
                </button>
                <Link className="btn btn-gold btn-sm" to="/hotels">{t('bookNow')}</Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}


function SpecialRequestForm({ kind }) {
  const { t, lang, money } = useApp();
  const isCorporate = kind === 'corporate';
  const [form, setForm] = useState({
    name: '', email: '', phone: '', company: '', eventType: '',
    citySlug: '', hotelSlug: '', date: '', guests: 50, roomsCount: 20,
    budgetUsd: '', details: '',
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const cityHotels = hotels.filter((h) => !form.citySlug || h.citySlug === form.citySlug);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const data = await api('/api/requests', {
        method: 'POST',
        body: {
          ...form, kind, lang,
          guests: Number(form.guests), roomsCount: Number(form.roomsCount),
          budgetUsd: Number(form.budgetUsd) || 0,
        },
      });
      setResult(data.request);
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  if (result) {
    return (
      <div className="notice">
        ✓ {L(lang, 'Request received. Your reference ID is', 'অনুরোধ পেয়েছি। আপনার রেফারেন্স আইডি')}{' '}
        <strong>{result.id}</strong>.{' '}
        {L(lang, 'We reply by email with a tailored quote, usually within one working day.',
          'উপযোগী কোটেশনসহ আমরা ইমেইলে উত্তর দেব, সাধারণত এক কর্মদিবসের মধ্যে।')}
      </div>
    );
  }
  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={`sr-name-${kind}`}>{t('yourName')} *</label>
        <input id={`sr-name-${kind}`} required autoComplete="name" value={form.name} onChange={set('name')} />
      </div>
      <div className="grid grid-2">
        <div className="field">
          <label htmlFor={`sr-email-${kind}`}>{t('yourEmail')} *</label>
          <input id={`sr-email-${kind}`} type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor={`sr-phone-${kind}`}>{t('phone')} *</label>
          <input id={`sr-phone-${kind}`} type="tel" required autoComplete="tel" placeholder={CONTACT.phone} value={form.phone} onChange={set('phone')} />
        </div>
      </div>
      {isCorporate ? (
        <div className="field">
          <label htmlFor="sr-company">{L(lang, 'Company / organisation', 'কোম্পানি / প্রতিষ্ঠান')}</label>
          <input id="sr-company" value={form.company} onChange={set('company')} />
        </div>
      ) : (
        <div className="field">
          <label htmlFor="sr-event">{L(lang, 'Event type', 'অনুষ্ঠানের ধরন')}</label>
          <select id="sr-event" value={form.eventType} onChange={set('eventType')}>
            <option value="">{L(lang, 'Choose…', 'বেছে নিন…')}</option>
            {['Wedding', 'Reception', 'Engagement', 'Birthday', 'Anniversary', 'Other'].map((x) => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
        </div>
      )}
      <div className="grid grid-2">
        <div className="field">
          <label htmlFor={`sr-city-${kind}`}>{t('city')}</label>
          <select id={`sr-city-${kind}`} value={form.citySlug}
            onChange={(e) => setForm({ ...form, citySlug: e.target.value, hotelSlug: '' })}>
            <option value="">{t('allCities')}</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>{lang === 'bn' ? c.nameBn : c.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`sr-hotel-${kind}`}>{L(lang, 'Preferred hotel (optional)', 'পছন্দের হোটেল (ঐচ্ছিক)')}</label>
          <select id={`sr-hotel-${kind}`} value={form.hotelSlug} onChange={set('hotelSlug')}>
            <option value="">{L(lang, 'No preference', 'কোনো পছন্দ নেই')}</option>
            {cityHotels.map((h) => <option key={h.slug} value={h.slug}>{h.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`sr-date-${kind}`}>{L(lang, 'Event / check-in date', 'অনুষ্ঠান / চেক-ইনের তারিখ')}</label>
          <input id={`sr-date-${kind}`} type="date" value={form.date} onChange={set('date')} />
        </div>
        <div className="field">
          <label htmlFor={`sr-budget-${kind}`}>{L(lang, 'Budget (USD, optional)', 'বাজেট (USD, ঐচ্ছিক)')}</label>
          <input id={`sr-budget-${kind}`} type="number" min="0" value={form.budgetUsd} onChange={set('budgetUsd')}
            placeholder={money(5000).replace(/[^0-9]/g, '')} />
        </div>
        <div className="field">
          <label htmlFor={`sr-guests-${kind}`}>{t('guests')}</label>
          <input id={`sr-guests-${kind}`} type="number" min="1" max="5000" value={form.guests} onChange={set('guests')} />
        </div>
        <div className="field">
          <label htmlFor={`sr-rooms-${kind}`}>{t('rooms')}</label>
          <input id={`sr-rooms-${kind}`} type="number" min="0" max="1000" value={form.roomsCount} onChange={set('roomsCount')} />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`sr-details-${kind}`}>{L(lang, 'Tell us what you need', 'আপনার প্রয়োজন লিখুন')}</label>
        <textarea id={`sr-details-${kind}`} value={form.details} onChange={set('details')}
          placeholder={isCorporate
            ? L(lang, 'Conference rooms, room block, monthly invoicing…', 'কনফারেন্স রুম, রুম ব্লক, মাসিক ইনভয়েস…')
            : L(lang, 'Ballroom, guest rooms, honeymoon suite…', 'বলরুম, অতিথি রুম, হানিমুন সুইট…')} />
      </div>
      {error ? <div className="notice warn">{error}</div> : null}
      <button type="submit" className="btn btn-gold" disabled={busy}>
        {busy ? t('working') : L(lang, 'Send request', 'অনুরোধ পাঠান')}
      </button>
    </form>
  );
}

function SpecialPage({ kind }) {
  const { t, lang } = useApp();
  const isCorporate = kind === 'corporate';
  const title = isCorporate ? t('corporate') : t('wedding');
  const points = isCorporate
    ? [
      ['Negotiated company rates across all 25 cities', 'সব ২৫ শহরে আলোচিত কোম্পানি রেট'],
      ['One monthly invoice, 20% advance per stay', 'একটি মাসিক ইনভয়েস, প্রতি থাকায় ২০% অগ্রিম'],
      ['Group blocks for conferences and retreats', 'কনফারেন্স ও রিট্রিটের জন্য গ্রুপ ব্লক'],
      ['Dedicated account support in English and Bangla', 'ইংরেজি ও বাংলায় নির্দিষ্ট অ্যাকাউন্ট সাপোর্ট'],
    ]
    : [
      ['Ballrooms and garden venues at luxury hotels', 'বিলাসবহুল হোটেলে বলরুম ও বাগান ভেন্যু'],
      ['Guest room blocks with breakfast included', 'নাস্তাসহ অতিথি রুম ব্লক'],
      ['Honeymoon suite upgrades for the couple', 'দম্পতির জন্য হানিমুন সুইট আপগ্রেড'],
      ['One coordinator from first visit to farewell', 'প্রথম দেখা থেকে বিদায় পর্যন্ত একজন সমন্বয়কারী'],
    ];
  return (
    <>
      <PageHero
        title={title}
        sub={isCorporate
          ? L(lang, 'Hotels for teams, conferences and company travel — honest rates, one invoice.', 'টিম, কনফারেন্স ও কোম্পানি ভ্রমণের হোটেল — সৎ রেট, একটি ইনভয়েস।')
          : L(lang, 'Celebrate where the lanterns glow — venues, rooms and honeymoon stays.', 'লণ্ঠনের আলোয় উদ্‌যাপন করুন — ভেন্যু, রুম ও হানিমুন থাকা।')}
        image={isCorporate ? 'images/cities/singapore.webp' : 'images/cities/bali.webp'}
      />
      <section className="section">
        <div className="wrap detail-grid">
          <div>
            <div className="panel">
              <h2>{title}</h2>
              <ul style={{ paddingLeft: 18 }}>
                {points.map(([en, bn]) => <li key={en} style={{ margin: '10px 0' }}>{L(lang, en, bn)}</li>)}
              </ul>
              <p>{t('paymentPolicy')} {t('cancelPolicy')}</p>
            </div>
          </div>
          <aside>
            <div className="panel">
              <h2>{L(lang, 'Send a request', 'অনুরোধ পাঠান')}</h2>
              <SpecialRequestForm kind={kind} />
              <p style={{ marginTop: 14, fontSize: 14, color: 'var(--muted)' }}>
                {t('callUs')}: <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

export const CorporatePage = () => <SpecialPage kind="corporate" />;
export const WeddingPage = () => <SpecialPage kind="wedding" />;

export function NotFoundPage() {
  const { t } = useApp();
  return (
    <section className="section">
      <div className="wrap empty-state">
        <h1 style={{ fontSize: 64, margin: 0 }}>404</h1>
        <h2>{t('notFound')}</h2>
        <p>{t('notFoundBody')}</p>
        <Link className="btn btn-gold" to="/">{t('backHome')}</Link>{' '}
        <Link className="btn btn-outline" to="/hotels">{t('hotels')}</Link>
      </div>
    </section>
  );
}
