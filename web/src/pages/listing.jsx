import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  cities, hotels, AMENITIES, cityBySlug, hotelsInCity, searchHotels, guides,
} from '../../../shared/seed.js';
import { useApp } from '../context.jsx';
import { Photo, HotelCard, CityCard, SectionHead, imgUrl } from '../components.jsx';
import { SearchBar } from './home.jsx';
import { api } from '../api.js';

const MAX_PRICE = Math.max(...hotels.map((h) => h.priceFrom));

export function HotelsPage() {
  const { t, lang, money, num } = useApp();
  const [params, setParams] = useSearchParams();
  const [city, setCity] = useState(params.get('city') || '');
  const [country, setCountry] = useState(params.get('country') || '');
  const [checkin, setCheckin] = useState(params.get('checkin') || '');
  const [checkout, setCheckout] = useState(params.get('checkout') || '');
  const [guests, setGuests] = useState(Number(params.get('guests') || 0));
  const [roomCount, setRoomCount] = useState(Number(params.get('rooms') || 0));
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
  const [stars, setStars] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [amenities, setAmenities] = useState([]);
  const [breakfast, setBreakfast] = useState(false);
  const [sort, setSort] = useState(params.get('sort') || 'popular');

  useEffect(() => {
    setCity(params.get('city') || '');
    setSort(params.get('sort') || 'popular');
    setCheckin(params.get('checkin') || '');
    setCheckout(params.get('checkout') || '');
    setGuests(Number(params.get('guests') || 0));
    setRoomCount(Number(params.get('rooms') || 0));
  }, [params]);

  const countries = useMemo(() => {
    const seen = new Map();
    cities.forEach((c) => { if (!seen.has(c.country)) seen.set(c.country, c.countryBn); });
    return [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, []);
  const results = useMemo(() => searchHotels({
    city: city || undefined,
    country: country || undefined,
    maxPrice,
    stars: stars.length ? stars : undefined,
    minRating: minRating || undefined,
    amenities: amenities.length ? amenities : undefined,
    breakfast,
    guests: guests || undefined,
    rooms: roomCount || undefined,
    sort,
  }), [city, country, maxPrice, stars, minRating, amenities, breakfast, guests, roomCount, sort]);

  const toggle = (list, setList, value) => setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  const clear = () => {
    setCity(''); setCountry(''); setCheckin(''); setCheckout(''); setGuests(0); setRoomCount(0);
    setMaxPrice(MAX_PRICE); setStars([]); setMinRating(0); setAmenities([]); setBreakfast(false);
    setParams({});
  };
  const nights = checkin && checkout ? Math.max(0, Math.round((new Date(checkout) - new Date(checkin)) / 864e5)) : 0;

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <h1>{t('hotels')}</h1>
          <p>{t('heroSub')}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap listing">
          <aside className="filters">
            <h3>{t('filters')}</h3>
            <div className="filter-group">
              <label htmlFor="f-city">{t('city')}</label>
              <select id="f-city" value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">{t('allCities')}</option>
                {cities.map((c) => <option key={c.slug} value={c.slug}>{lang === 'bn' ? c.nameBn : c.name}</option>)}
              </select>
              <label htmlFor="f-country">{t('country')}</label>
              <select id="f-country" value={country} onChange={(e) => setCountry(e.target.value)}>
                <option value="">{t('allCountries')}</option>
                {countries.map(([en, bn]) => <option key={en} value={en}>{lang === 'bn' ? bn : en}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label htmlFor="f-in">{t('checkin')}</label>
              <input id="f-in" type="date" value={checkin} onChange={(e) => setCheckin(e.target.value)} />
              <label htmlFor="f-out">{t('checkout')}</label>
              <input id="f-out" type="date" value={checkout} min={checkin} onChange={(e) => setCheckout(e.target.value)} />
              {nights > 0 ? <p style={{ margin: 0, fontWeight: 700, color: 'var(--gold-dark)' }}>{num(nights)} {t('nights')}</p> : null}
            </div>
            <div className="filter-group">
              <label htmlFor="f-guests">{t('guests')}</label>
              <select id="f-guests" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                <option value={0}>{t('anyOption')}</option>
                {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{num(n)}+</option>)}
              </select>
              <label htmlFor="f-rooms">{t('rooms')}</label>
              <select id="f-rooms" value={roomCount} onChange={(e) => setRoomCount(Number(e.target.value))}>
                <option value={0}>{t('anyOption')}</option>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{num(n)}+</option>)}
              </select>
            </div>
            <div className="filter-group">
              <span className="fg-title">{t('priceRange')}</span>
              <div className="range-row">
                <input id="f-price" type="range" aria-label={t('priceRange')} min={40} max={MAX_PRICE} step={5} value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))} />
                <strong>{money(maxPrice)}</strong>
              </div>
            </div>
            <div className="filter-group">
              <span className="fg-title">{t('starRating')}</span>
              {[5, 4].map((s) => (
                <label className="check-row" key={s}>
                  <input type="checkbox" checked={stars.includes(s)} onChange={() => toggle(stars, setStars, s)} />
                  {'★'.repeat(s)} {num(s)}
                </label>
              ))}
            </div>
            <div className="filter-group">
              <label htmlFor="f-rating">{t('guestRating')}</label>
              <select id="f-rating" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
                <option value={0}>{t('anyRating')}</option>
                <option value={8.5}>{num('8.5')} {t('andUp')}</option>
                <option value={9}>{num('9.0')} {t('andUp')}</option>
                <option value={9.5}>{num('9.5')} {t('andUp')}</option>
              </select>
              <label className="check-row">
                <input type="checkbox" checked={breakfast} onChange={(e) => setBreakfast(e.target.checked)} />
                ☕ {t('breakfastIncluded')}
              </label>
            </div>
            <div className="filter-group">
              <span className="fg-title">{t('amenities')}</span>
              {AMENITIES.map((a) => (
                <label className="check-row" key={a.id}>
                  <input type="checkbox" checked={amenities.includes(a.id)} onChange={() => toggle(amenities, setAmenities, a.id)} />
                  {a.icon} {lang === 'bn' ? a.bn : a.en}
                </label>
              ))}
            </div>
            <button className="btn btn-outline btn-block" onClick={clear}>{t('clearFilters')}</button>
          </aside>

          <div>
            <div className="results-head">
              <h2>{num(results.length)} {t('results')}</h2>
              <label htmlFor="f-sort">
                <span style={{ marginRight: 8, fontWeight: 700 }}>{t('sortBy')}</span>
                <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="popular">{t('sortPopular')}</option>
                  <option value="price-low">{t('sortPriceLow')}</option>
                  <option value="price-high">{t('sortPriceHigh')}</option>
                  <option value="rating">{t('sortRating')}</option>
                </select>
              </label>
            </div>
            {results.length === 0 ? (
              <div className="empty-state">
                <p>{t('noResults')}</p>
                <button className="btn btn-gold" onClick={clear}>{t('clearFilters')}</button>
              </div>
            ) : (
              <div className="grid grid-2">
                {results.map((h) => <HotelCard key={h.slug} hotel={h} city={cityBySlug(h.citySlug)} />)}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export function CitiesPage() {
  const { t } = useApp();
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <h1>{t('citiesTitle')}</h1>
          <p>{t('citiesSub')}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <div className="grid grid-4">
            {cities.map((c) => <CityCard key={c.slug} city={c} hotelCount={c.hotelCount} />)}
          </div>
        </div>
      </section>
    </>
  );
}

export function WeatherBox({ lat, lng }) {
  const { t, lang, num } = useApp();
  const [days, setDays] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,temperature_2m_min&forecast_days=4&timezone=auto`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('weather'))))
      .then((d) => { if (alive) setDays(d.daily); })
      .catch(() => { if (alive) setDays(null); });
    return () => { alive = false; };
  }, [lat, lng]);

  if (!days) {
    return (
      <div className="weather-row">
        {['—', '—', '—', '—'].map((v, i) => (
          <div className="weather-day" key={i}><strong>{v}°</strong><span>{t('weather')}</span></div>
        ))}
      </div>
    );
  }
  return (
    <div className="weather-row">
      {days.time.map((day, i) => (
        <div className="weather-day" key={day}>
          <strong>{num(Math.round(days.temperature_2m_max[i]))}°</strong>
          <span>{new Date(`${day}T12:00:00`).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          <span style={{ display: 'block' }}>{num(Math.round(days.temperature_2m_min[i]))}° min</span>
        </div>
      ))}
    </div>
  );
}

export function MapBox({ lat, lng, title }) {
  const d = 0.045;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d}%2C${lat - d}%2C${lng + d}%2C${lat + d}&layer=mapnik&marker=${lat}%2C${lng}`;
  return (
    <>
      <iframe className="map-frame" title={title} src={src} loading="lazy" />
      <p style={{ margin: '10px 0 0', fontSize: 14 }}>
        <a href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=13/${lat}/${lng}`} target="_blank" rel="noreferrer">
          📍 OpenStreetMap ↗
        </a>
      </p>
    </>
  );
}

export function CityPage() {
  const { slug } = useParams();
  const { t, lang, num } = useApp();
  const city = cityBySlug(slug);
  // Live published guide when the API is connected; seed guide as fallback.
  // An API 404 means the guide is drafted/unpublished, so it stays hidden.
  const [liveGuide, setLiveGuide] = useState(undefined);
  useEffect(() => {
    let cancelled = false;
    setLiveGuide(undefined);
    api(`/api/guides/${slug}`)
      .then((g) => { if (!cancelled) setLiveGuide(g); })
      .catch((err) => {
        if (!cancelled && err.message !== 'API_NOT_CONFIGURED' && err.message !== 'API_UNREACHABLE') {
          setLiveGuide(null);
        }
      });
    return () => { cancelled = true; };
  }, [slug]);
  if (!city) {
    return (
      <section className="section"><div className="wrap empty-state">
        <h1>{t('notFound')}</h1><p>{t('notFoundBody')}</p>
        <Link className="btn btn-gold" to="/cities">{t('cities')}</Link>
      </div></section>
    );
  }
  const guide = liveGuide === undefined ? guides.find((g) => g.slug === slug) : liveGuide;
  const cityHotels = hotelsInCity(slug);
  return (
    <>
      <section className="page-hero">
        <Photo src={imgUrl(city.image)} alt={`${city.name}, ${city.country} — city guide photo`} label={city.name} />
        <div className="hero-shade" />
        <div className="wrap page-hero-inner">
          <p className="crumbs"><Link to="/cities">{t('cities')}</Link> / {lang === 'bn' ? city.countryBn : city.country}</p>
          <h1>{lang === 'bn' ? city.nameBn : city.name}</h1>
          <p>{lang === 'bn' ? city.taglineBn : city.taglineEn}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <div style={{ marginBottom: 34 }}><SearchBar initial={{ city: slug }} /></div>
          <div className="detail-grid">
            <div>
              {guide ? (
                <div className="panel">
                  <h2>{lang === 'bn' ? guide.titleBn : guide.titleEn}</h2>
                  {(lang === 'bn' ? guide.bodyBn : guide.bodyEn).map((p, i) => <p key={i}>{p}</p>)}
                  <p><strong>{t('bestTime')}:</strong> {lang === 'bn'
                    ? (guide.bestTimeBn || city.bestTimeBn) : (guide.bestTimeEn || city.bestTimeEn)}</p>
                </div>
              ) : null}
              <SectionHead title={`${t('hotels')} — ${lang === 'bn' ? city.nameBn : city.name}`}
                sub={`${num(cityHotels.length)} ${t('hotelCount')} · ${t('breakfastIncluded')}`} />
              <div className="grid grid-2">
                {cityHotels.map((h) => <HotelCard key={h.slug} hotel={h} city={city} />)}
              </div>
            </div>
            <aside>
              <div className="panel">
                <h2>{t('weather')}</h2>
                <WeatherBox lat={city.lat} lng={city.lng} />
              </div>
              <div className="panel">
                <h2>{t('attractions')}</h2>
                <ul className="nearby-list">
                  {city.attractions.map((a) => (
                    <li key={a.nameEn}><span>{lang === 'bn' ? a.nameBn : a.nameEn}</span><strong>{num(a.distanceKm)} km</strong></li>
                  ))}
                </ul>
              </div>
              <div className="panel">
                <h2>{t('map')}</h2>
                <MapBox lat={city.lat} lng={city.lng} title={`${city.name} map`} />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
