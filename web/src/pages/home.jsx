import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cities, hotels, reviews, guides, cityBySlug } from '../../../shared/seed.js';
import { useApp } from '../context.jsx';
import { Photo, HotelCard, CityCard, SectionHead, imgUrl, Stars } from '../components.jsx';
import { api } from '../api.js';

const iso = (d) => d.toISOString().slice(0, 10);

export function SearchBar({ initial = {} }) {
  const { t, lang, num } = useApp();
  const navigate = useNavigate();
  const today = new Date();
  const [city, setCity] = useState(initial.city || '');
  const [checkin, setCheckin] = useState(initial.checkin || iso(new Date(today.getTime() + 7 * 864e5)));
  const [checkout, setCheckout] = useState(initial.checkout || iso(new Date(today.getTime() + 9 * 864e5)));
  const [guests, setGuests] = useState(initial.guests || 2);
  const [roomCount, setRoomCount] = useState(initial.rooms || 1);

  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    params.set('checkin', checkin);
    params.set('checkout', checkout);
    params.set('guests', guests);
    params.set('rooms', roomCount);
    navigate(`/hotels?${params.toString()}`);
  };

  return (
    <form className="search-bar" onSubmit={submit}>
      <div className="field">
        <label htmlFor="sb-city">{t('city')}</label>
        <select id="sb-city" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">{t('searchPlaceholder')}</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {lang === 'bn' ? c.nameBn : c.name}, {lang === 'bn' ? c.countryBn : c.country}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="sb-in">{t('checkin')}</label>
        <input id="sb-in" type="date" value={checkin} min={iso(today)} onChange={(e) => setCheckin(e.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="sb-out">{t('checkout')}</label>
        <input id="sb-out" type="date" value={checkout} min={checkin} onChange={(e) => setCheckout(e.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="sb-guests">{t('guests')}</label>
        <select id="sb-guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{num(n)}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="sb-rooms">{t('rooms')}</label>
        <select id="sb-rooms" value={roomCount} onChange={(e) => setRoomCount(e.target.value)}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{num(n)}</option>)}
        </select>
      </div>
      <div className="search-go">
        <button type="submit" className="btn btn-gold">🔍 {t('search')}</button>
      </div>
    </form>
  );
}

export function HomePage() {
  const { t, lang, num } = useApp();
  const deals = useMemo(() => hotels.filter((h) => h.discountPct >= 20).sort((a, b) => b.discountPct - a.discountPct).slice(0, 3), []);
  const top = useMemo(() => [...hotels].sort((a, b) => b.rating - a.rating).slice(0, 6), []);
  const popularCities = useMemo(() => cities.filter((c) => c.popular), []);
  const guestReviews = useMemo(() => reviews.filter((r) => r.rating >= 9.5).slice(0, 3), []);
  const [liveGuides, setLiveGuides] = useState(null);
  useEffect(() => {
    api('/api/guides').then((rows) => { if (Array.isArray(rows)) setLiveGuides(rows); })
      .catch(() => setLiveGuides(null));
  }, []);
  const guideTeaser = useMemo(
    () => (liveGuides ?? guides).slice(0, 3), [liveGuides]);

  return (
    <>
      <section className="hero">
        <Photo src={imgUrl('images/hero.webp')} alt="Luxury StayLantern hotel glowing at dusk with a lantern-lit pool" label="StayLantern" eager />
        <div className="hero-shade" />
        <div className="wrap hero-inner">
          <h1>{lang === 'bn' ? <>আজ রাতে <em>সুন্দর</em> কোথাও থাকুন</> : <>Stay somewhere <em>beautiful</em> tonight</>}</h1>
          <p className="hero-sub">{t('heroSub')}</p>
          <SearchBar />
          <div className="hero-stats">
            <span>{num(25)} {t('cities')}</span>
            <span>{num(62)} {t('hotels')}</span>
            <span>{num(248)} {t('rooms')}</span>
            <span>☕ {t('breakfastIncluded')}</span>
            <span>{t('advanceNote')}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="banner">
            <div>
              <h2>{t('offerBanner')}</h2>
              <p>{t('advanceNote')} · {t('cancelPolicy')}</p>
            </div>
            <Link to="/offers" className="btn btn-gold">{t('seeOffers')}</Link>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <SectionHead title={t('dealsTitle')} sub={t('dealsSub')} linkTo="/offers" />
          <div className="grid grid-3">
            {deals.map((h) => <HotelCard key={h.slug} hotel={h} city={cityBySlug(h.citySlug)} />)}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="wrap">
          <SectionHead title={t('citiesTitle')} sub={t('citiesSub')} linkTo="/cities" />
          <div className="grid grid-4">
            {popularCities.map((c) => <CityCard key={c.slug} city={c} hotelCount={c.hotelCount} />)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead title={t('topTitle')} sub={t('topSub')} linkTo="/hotels?sort=rating" />
          <div className="grid grid-3">
            {top.map((h) => <HotelCard key={h.slug} hotel={h} city={cityBySlug(h.citySlug)} />)}
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="wrap">
          <SectionHead title={t('reviewsTitle')} sub={t('topSub')} />
          <div className="grid grid-3">
            {guestReviews.map((r) => (
              <figure className="card quote-card" key={r.id}>
                <Stars n={5} />
                <blockquote>“{r.text}”</blockquote>
                <figcaption>
                  {r.guestName} · {r.guestCountry} · <span className="verified">✓ {t('verifiedStay')}</span>
                  <br />{num(r.rating.toFixed(1))} / {num(10)}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionHead title={t('guideTitle')} sub={t('guideSub')} linkTo="/cities" />
          <div className="grid grid-3">
            {guideTeaser.map((g) => (
              <article className="card guide-card" key={g.slug}>
                <h3>{lang === 'bn' ? g.titleBn : g.titleEn}</h3>
                <p>{lang === 'bn' ? g.taglineBn : g.taglineEn}</p>
                <p><strong>{t('bestTime')}:</strong> {lang === 'bn' ? g.bestTimeBn : g.bestTimeEn}</p>
                <Link className="btn btn-outline btn-sm" to={`/city/${g.slug}`}>{t('readGuide')}</Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
