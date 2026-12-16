import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  hotelBySlug, cityBySlug, roomsForHotel, reviewsForHotel, hotelsInCity, amenityById, POLICY,
} from '../../../shared/seed.js';
import { useApp, CONTACT } from '../context.jsx';
import { Photo, HotelCard, Stars, RatingBadge, imgUrl } from '../components.jsx';
import { WeatherBox, MapBox } from './listing.jsx';
import { api, apiErrorText } from '../api.js';
import { useAuth } from '../auth.jsx';
import { PriceBreakdown, L } from './booking.jsx';
import { useSaved, toggleWishlist, toggleCompare } from '../saved.js';

const iso = (d) => d.toISOString().slice(0, 10);

function NotFound() {
  const { t } = useApp();
  return (
    <section className="section"><div className="wrap empty-state">
      <h1>{t('notFound')}</h1><p>{t('notFoundBody')}</p>
      <Link className="btn btn-gold" to="/hotels">{t('hotels')}</Link>
    </div></section>
  );
}

export function HotelPage() {
  const { slug } = useParams();
  const { t, lang, money, num } = useApp();
  const hotel = hotelBySlug(slug);
  const today = new Date();
  const [checkin, setCheckin] = useState(iso(new Date(today.getTime() + 7 * 864e5)));
  const [checkout, setCheckout] = useState(iso(new Date(today.getTime() + 9 * 864e5)));
  const [guests, setGuests] = useState(2);
  const nights = Math.max(1, Math.round((new Date(checkout) - new Date(checkin)) / 864e5) || 1);

  const { wishlist, compare } = useSaved();
  const [apiReviews, setApiReviews] = useState([]);
  useEffect(() => {
    api(`/api/reviews?hotel=${slug}`).then((rows) => {
      const seedIds = new Set(reviewsForHotel(slug).map((r) => r.id));
      setApiReviews(rows.filter((r) => !seedIds.has(r.id)));
    }).catch(() => setApiReviews([]));
  }, [slug]);
  const similar = useMemo(
    () => (hotel ? hotelsInCity(hotel.citySlug).filter((h) => h.slug !== hotel.slug) : []),
    [hotel],
  );
  if (!hotel) return <NotFound />;
  const city = cityBySlug(hotel.citySlug);
  const hotelRooms = roomsForHotel(slug);
  const hotelReviews = [...apiReviews, ...reviewsForHotel(slug)];

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">
            <Link to="/hotels">{t('hotels')}</Link> /{' '}
            <Link to={`/city/${city.slug}`}>{lang === 'bn' ? city.nameBn : city.name}</Link> / {hotel.area}
          </p>
          <h1>{hotel.name}</h1>
          <p>
            <Stars n={hotel.star} /> · {hotel.area}, {lang === 'bn' ? city.nameBn : city.name},{' '}
            {lang === 'bn' ? city.countryBn : city.country} · ☕ {t('breakfastIncluded')}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap detail-grid">
          <div>
            <div className="gallery-main">
              <Photo src={imgUrl(hotel.image)} alt={`${hotel.name} hotel exterior in ${hotel.area}`} label={hotel.name} eager />
            </div>
            <div className="gallery-thumbs">
              {hotel.gallery.map((g, i) => (
                <Photo key={`${g}-${i}`} src={imgUrl(g)} alt={`${hotel.name} ${i === 0 ? 'exterior' : i === 1 ? 'city view' : 'interior'} photo ${i + 1}`} label={hotel.name} />
              ))}
            </div>

            <div className="panel" style={{ marginTop: 24 }}>
              <div className="card-top">
                <h2 style={{ margin: 0 }}>{hotel.name}</h2>
                <RatingBadge rating={hotel.rating} reviews={hotel.reviewCount} />
              </div>
              <p>{lang === 'bn' ? hotel.descriptionBn : hotel.descriptionEn}</p>
              <p className="card-tags">
                <span>☕ {t('breakfastIncluded')}</span>
                <span>{t('freeCancel')}</span>
                <span>{t('advanceNote')}</span>
              </p>
              <div className="booking-actions">
                <button type="button" className={`chip-btn ${wishlist.includes(hotel.slug) ? 'on' : ''}`}
                  onClick={() => toggleWishlist(hotel.slug)}>
                  {wishlist.includes(hotel.slug) ? `♥ ${t('removeWishlist')}` : `♡ ${t('addWishlist')}`}
                </button>
                <button type="button" className={`chip-btn ${compare.includes(hotel.slug) ? 'on' : ''}`}
                  onClick={() => toggleCompare(hotel.slug)}>
                  {compare.includes(hotel.slug) ? `✓ ${t('inCompare')}` : `⇄ ${t('addCompare')}`}
                </button>
                {compare.includes(hotel.slug)
                  ? <Link className="chip-btn" to="/compare">{t('viewCompare')}</Link> : null}
              </div>
            </div>

            <div className="panel">
              <h2>{t('roomTypes')}</h2>
              {hotelRooms.map((room) => (
                <article className="room-card" key={room.id}>
                  <div>
                    <h3>{lang === 'bn' ? room.nameBn : room.nameEn}</h3>
                    <div className="room-meta">
                      <span>📐 {num(room.sizeSqm)} {t('size')}</span>
                      <span>👥 {num(room.maxGuests)} {t('maxGuests')}</span>
                      <span>🛏️ {lang === 'bn' ? room.bedBn : room.bedEn}</span>
                      <span>☕ {t('breakfastIncluded')}</span>
                    </div>
                    <p className="card-tags" style={{ marginTop: 10 }}>
                      {(lang === 'bn' ? room.perksBn : room.perksEn).map((p) => <span key={p}>{p}</span>)}
                    </p>
                    <span className={`avail ${room.availableRooms <= 2 ? 'low' : ''}`}>
                      {room.availableRooms > 0 ? `${num(room.availableRooms)} ${t('available')}` : t('soldOut')}
                    </span>
                  </div>
                  <div className="room-price">
                    <div className="price">
                      {room.listPriceUsd > room.priceUsd ? <s>{money(room.listPriceUsd)}</s> : null}
                      <strong>{money(room.priceUsd)}</strong>
                      <small> / {t('night')}</small>
                    </div>
                    <small style={{ color: 'var(--muted)' }}>
                      {num(nights)} {t('nights')} · {money(room.priceUsd * nights)} {t('total')}
                    </small>
                    <Link className="btn btn-outline btn-sm" to={`/hotel/${hotel.slug}/room/${room.type}`}>
                      {lang === 'bn' ? 'রুম দেখুন' : 'View room'}
                    </Link>
                    <Link
                      className="btn btn-gold btn-sm"
                      to={`/book/${hotel.slug}?room=${room.type}&checkin=${checkin}&checkout=${checkout}&guests=${guests}`}
                    >
                      {t('reserve')}
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <div className="panel">
              <h2>{t('amenities')}</h2>
              <div className="amenity-grid">
                {hotel.amenities.map((id) => {
                  const a = amenityById(id);
                  return a ? <span key={id}><i>✓</i> {a.icon} {lang === 'bn' ? a.bn : a.en}</span> : null;
                })}
              </div>
            </div>

            <div className="panel">
              <h2>{t('guestReviews')}</h2>
              {hotelReviews.map((r) => (
                <article className="review-card" key={r.id}>
                  <div className="review-head">
                    <strong>{r.guestName} · {r.guestCountry}</strong>
                    <RatingBadge rating={r.rating} />
                  </div>
                  <p style={{ margin: '8px 0 4px' }}>“{r.text}”</p>
                  <small className="verified">✓ {t('verifiedStay')} · {r.date}</small>
                </article>
              ))}
            </div>

            {similar.length > 0 && (
              <>
                <h2 style={{ fontSize: 28 }}>{t('similarHotels')}</h2>
                <div className="grid grid-2">
                  {similar.map((h) => <HotelCard key={h.slug} hotel={h} city={city} />)}
                </div>
              </>
            )}
          </div>

          <aside>
            <div className="panel sticky-box">
              <div className="price" style={{ marginBottom: 6 }}>
                <small>{t('from')} </small>
                <strong>{money(hotel.priceFrom)}</strong>
                <small> / {t('night')}</small>
              </div>
              <p style={{ color: 'var(--muted)', fontSize: 14 }}>{t('advanceNote')}</p>
              <form className="form" onSubmit={(e) => e.preventDefault()}>
                <div className="field">
                  <label htmlFor="h-in">{t('checkin')}</label>
                  <input id="h-in" type="date" value={checkin} min={iso(today)} onChange={(e) => setCheckin(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="h-out">{t('checkout')}</label>
                  <input id="h-out" type="date" value={checkout} min={checkin} onChange={(e) => setCheckout(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="h-guests">{t('guests')}</label>
                  <select id="h-guests" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{num(n)}</option>)}
                  </select>
                </div>
              </form>
              <table className="breakdown" style={{ marginTop: 14 }}>
                <tbody>
                  <tr><td>{money(hotel.priceFrom)} × {num(nights)} {t('nights')}</td><td>{money(hotel.priceFrom * nights)}</td></tr>
                  <tr><td>{t('advanceDue')}</td><td>{money(hotel.priceFrom * nights * POLICY.advancePct / 100)}</td></tr>
                  <tr><td>{t('dueAtCheckin')}</td><td>{money(hotel.priceFrom * nights * POLICY.dueAtCheckinPct / 100)}</td></tr>
                </tbody>
              </table>
              <Link
                className="btn btn-gold btn-block"
                style={{ marginTop: 16 }}
                to={`/book/${hotel.slug}?room=deluxe&checkin=${checkin}&checkout=${checkout}&guests=${guests}`}
              >
                {t('bookNow')}
              </Link>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 10 }}>{t('taxesNote')}</p>
            </div>

            <div className="panel">
              <h2>{t('policies')}</h2>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                <li>{t('checkinTime')}</li>
                <li>{t('checkoutTime')}</li>
                <li>{t('paymentPolicy')}</li>
                <li>{t('cancelPolicy')}</li>
              </ul>
            </div>

            <div className="panel">
              <h2>{t('weather')}</h2>
              <WeatherBox lat={hotel.lat} lng={hotel.lng} />
            </div>

            <div className="panel">
              <h2>{t('nearby')}</h2>
              <ul className="nearby-list">
                {city.attractions.map((a) => (
                  <li key={a.nameEn}><span>{lang === 'bn' ? a.nameBn : a.nameEn}</span><strong>{num(a.distanceKm)} km</strong></li>
                ))}
              </ul>
            </div>

            <div className="panel">
              <h2>{t('map')}</h2>
              <MapBox lat={hotel.lat} lng={hotel.lng} title={`${hotel.name} map`} />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

// Room detail page: one indexable page per room type (248), reusing the
// hotel catalog data. Booking still happens through the normal book flow.
export function RoomPage() {
  const { slug, roomSlug } = useParams();
  const { t, lang, money, num } = useApp();
  const hotel = hotelBySlug(slug);
  if (!hotel) return <NotFound />;
  const city = cityBySlug(hotel.citySlug);
  const hotelRooms = roomsForHotel(slug);
  const room = hotelRooms.find((r) => r.type === roomSlug);
  if (!room) return <NotFound />;
  const L = (en, bn) => (lang === 'bn' ? bn : en);
  const today = new Date();
  const checkin = iso(new Date(today.getTime() + 7 * 864e5));
  const checkout = iso(new Date(today.getTime() + 9 * 864e5));
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">
            <Link to="/hotels">{t('hotels')}</Link> /{' '}
            <Link to={`/city/${city.slug}`}>{lang === 'bn' ? city.nameBn : city.name}</Link> /{' '}
            <Link to={`/hotel/${hotel.slug}`}>{hotel.name}</Link>
          </p>
          <h1>{lang === 'bn' ? room.nameBn : room.nameEn}</h1>
          <p>
            {hotel.name} · {hotel.area}, {lang === 'bn' ? city.nameBn : city.name},{' '}
            {lang === 'bn' ? city.countryBn : city.country} · ☕ {t('breakfastIncluded')}
          </p>
        </div>
      </section>
      <section className="section">
        <div className="wrap detail-grid">
          <div>
            <div className="gallery-main">
              <Photo src={imgUrl(hotel.image)}
                alt={`${room.nameEn} at ${hotel.name} in ${city.name}`} label={hotel.name} eager />
            </div>
            <div className="panel" style={{ marginTop: 24 }}>
              <h2>{L('About this room', 'এই রুম সম্পর্কে')}</h2>
              <p>{lang === 'bn' ? hotel.descriptionBn : hotel.descriptionEn}</p>
              <div className="room-meta">
                <span>📐 {num(room.sizeSqm)} {t('size')}</span>
                <span>👥 {num(room.maxGuests)} {t('maxGuests')}</span>
                <span>🛏️ {lang === 'bn' ? room.bedBn : room.bedEn}</span>
                <span>☕ {t('breakfastIncluded')}</span>
              </div>
              <p className="card-tags" style={{ marginTop: 12 }}>
                {(lang === 'bn' ? room.perksBn : room.perksEn).map((perk) => (
                  <span key={perk}>{perk}</span>
                ))}
              </p>
              <span className={`avail ${room.availableRooms <= 2 ? 'low' : ''}`}>
                {room.availableRooms > 0
                  ? `${num(room.availableRooms)} ${t('available')}` : t('soldOut')}
              </span>
            </div>
            <div className="panel">
              <h2>{t('amenities')}</h2>
              <div className="amenity-grid">
                {hotel.amenities.map((id) => {
                  const a = amenityById(id);
                  return a ? <span key={id}><i>✓</i> {a.icon} {lang === 'bn' ? a.bn : a.en}</span> : null;
                })}
              </div>
            </div>
            <div className="panel">
              <h2>{L('Other rooms at this hotel', 'এই হোটেলের অন্য রুম')}</h2>
              {hotelRooms.filter((r) => r.type !== room.type).map((r) => (
                <article className="room-card" key={r.id}>
                  <div>
                    <h3>
                      <Link to={`/hotel/${hotel.slug}/room/${r.type}`}>
                        {lang === 'bn' ? r.nameBn : r.nameEn}
                      </Link>
                    </h3>
                    <div className="room-meta">
                      <span>📐 {num(r.sizeSqm)} {t('size')}</span>
                      <span>👥 {num(r.maxGuests)} {t('maxGuests')}</span>
                      <span>☕ {t('breakfastIncluded')}</span>
                    </div>
                  </div>
                  <div className="room-price">
                    <div className="price">
                      <strong>{money(r.priceUsd)}</strong><small> / {t('night')}</small>
                    </div>
                    <Link className="btn btn-outline btn-sm"
                      to={`/hotel/${hotel.slug}/room/${r.type}`}>
                      {L('View room', 'রুম দেখুন')}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <aside>
            <div className="panel sticky-box">
              <div className="price" style={{ marginBottom: 6 }}>
                {room.listPriceUsd > room.priceUsd ? <s>{money(room.listPriceUsd)}</s> : null}
                <strong>{money(room.priceUsd)}</strong>
                <small> / {t('night')}</small>
              </div>
              <p style={{ color: 'var(--muted)', fontSize: 14 }}>{t('advanceNote')}</p>
              <table className="breakdown">
                <tbody>
                  <tr><td>{t('advanceDue')}</td><td>{money(room.priceUsd * POLICY.advancePct / 100)}</td></tr>
                  <tr><td>{t('dueAtCheckin')}</td><td>{money(room.priceUsd * POLICY.dueAtCheckinPct / 100)}</td></tr>
                </tbody>
              </table>
              <Link className="btn btn-gold btn-block" style={{ marginTop: 16 }}
                to={`/book/${hotel.slug}?room=${room.type}&checkin=${checkin}&checkout=${checkout}&guests=${Math.min(2, room.maxGuests)}`}>
                {t('reserve')}
              </Link>
              <Link className="btn btn-outline btn-block" style={{ marginTop: 10 }}
                to={`/hotel/${hotel.slug}`}>
                {t('viewHotel')}
              </Link>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 10 }}>{t('taxesNote')}</p>
            </div>
            <div className="panel">
              <h2>{t('policies')}</h2>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                <li>{t('checkinTime')}</li>
                <li>{t('checkoutTime')}</li>
                <li>{t('paymentPolicy')}</li>
                <li>{t('cancelPolicy')}</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

export function BookPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t, lang, money, num } = useApp();
  const { user } = useAuth();
  const hotel = hotelBySlug(slug);
  const today = new Date();
  const [roomType, setRoomType] = useState(params.get('room') || 'deluxe');
  const [checkin, setCheckin] = useState(params.get('checkin') || iso(new Date(today.getTime() + 7 * 864e5)));
  const [checkout, setCheckout] = useState(params.get('checkout') || iso(new Date(today.getTime() + 9 * 864e5)));
  const [guests, setGuests] = useState(Number(params.get('guests') || 2));
  const [roomCount, setRoomCount] = useState(1);
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [guest, setGuest] = useState({ name: '', email: '', phone: '', specialRequests: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [waitlistDone, setWaitlistDone] = useState(false);

  useEffect(() => {
    if (user) {
      setGuest((g) => ({
        ...g,
        name: g.name || user.name || '',
        email: g.email || user.email || '',
        phone: g.phone || user.phone || '',
      }));
    }
  }, [user]);

  const stayBody = useMemo(() => ({
    hotelSlug: slug, roomType, checkin, checkout, guests, roomsCount: roomCount,
  }), [slug, roomType, checkin, checkout, guests, roomCount]);

  useEffect(() => {
    let live = true;
    setQuote(null); setQuoteError('');
    api('/api/bookings/quote', { method: 'POST', body: { ...stayBody, couponCode: appliedCoupon } })
      .then((q) => { if (live) setQuote(q); })
      .catch((err) => { if (live) setQuoteError(apiErrorText(err, lang)); });
    return () => { live = false; };
  }, [stayBody, appliedCoupon, lang]);

  if (!hotel) return <NotFound />;
  const city = cityBySlug(hotel.citySlug);
  const hotelRooms = roomsForHotel(slug);
  const room = hotelRooms.find((r) => r.type === roomType) || hotelRooms[0];
  const nights = Math.max(1, Math.round((new Date(checkout) - new Date(checkin)) / 864e5) || 1);
  const fallbackQuote = {
    pricePerNightUsd: room.priceUsd, nights, roomsCount: roomCount,
    subtotalUsd: room.priceUsd * nights * roomCount, discountUsd: 0,
    taxIncludedUsd: Math.round(room.priceUsd * nights * roomCount * 10 / 110),
    totalUsd: room.priceUsd * nights * roomCount,
    advanceUsd: room.priceUsd * nights * roomCount * POLICY.advancePct / 100,
    dueAtCheckinUsd: room.priceUsd * nights * roomCount * POLICY.dueAtCheckinPct / 100,
  };
  const shown = quote || fallbackQuote;
  const soldOut = quote?.soldOut;
  const setG = (k) => (e) => setGuest({ ...guest, [k]: e.target.value });

  const guestPayload = () => ({
    ...stayBody, couponCode: appliedCoupon,
    guestName: guest.name, guestEmail: guest.email, guestPhone: guest.phone,
    specialRequests: guest.specialRequests, lang,
  });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const data = await api('/api/bookings', { method: 'POST', body: guestPayload() });
      navigate(`/payment/${data.booking.id}?email=${encodeURIComponent(guest.email)}`);
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  const joinWaitlist = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api('/api/waitlist', { method: 'POST', body: guestPayload() });
      setWaitlistDone(true);
    } catch (err) { setError(apiErrorText(err, lang)); } finally { setBusy(false); }
  };

  return (
    <>
      <section className="page-hero">
        <Photo src={imgUrl(hotel.image)} alt={`${hotel.name} hotel exterior in ${hotel.area}`} label={hotel.name} />
        <div className="hero-shade" />
        <div className="wrap page-hero-inner">
          <p className="crumbs">
            <Link to={`/hotel/${hotel.slug}`}>{hotel.name}</Link> / {t('reserve')}
          </p>
          <h1>{t('bookingInfoTitle')}</h1>
          <p>{hotel.name} · {hotel.area}, {lang === 'bn' ? city.nameBn : city.name} · <Stars n={hotel.star} /></p>
        </div>
      </section>

      <section className="section">
        <div className="wrap detail-grid">
          <div>
            <form onSubmit={soldOut ? joinWaitlist : submit}>
              <div className="panel">
                <h2>{lang === 'bn' ? room.nameBn : room.nameEn}</h2>
                <div className="form">
                  <div className="field">
                    <label htmlFor="b-room">{t('roomTypes')}</label>
                    <select id="b-room" value={roomType} onChange={(e) => setRoomType(e.target.value)}>
                      {hotelRooms.map((r) => (
                        <option key={r.type} value={r.type}>
                          {lang === 'bn' ? r.nameBn : r.nameEn} — {money(r.priceUsd)} / {t('night')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-2">
                    <div className="field">
                      <label htmlFor="b-in">{t('checkin')}</label>
                      <input id="b-in" type="date" value={checkin} min={iso(today)} onChange={(e) => setCheckin(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="b-out">{t('checkout')}</label>
                      <input id="b-out" type="date" value={checkout} min={checkin} onChange={(e) => setCheckout(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="b-guests">{t('guests')}</label>
                      <select id="b-guests" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                        {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{num(n)}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="b-rooms">{t('rooms')}</label>
                      <select id="b-rooms" value={roomCount} onChange={(e) => setRoomCount(Number(e.target.value))}>
                        {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{num(n)}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                <p className="card-tags" style={{ marginTop: 14 }}>
                  <span>☕ {t('breakfastIncluded')}</span>
                  <span>👥 {num(room.maxGuests)} {t('maxGuests')}</span>
                  {quote ? (
                    <span className={`avail ${quote.availableRooms <= 2 ? 'low' : ''}`}>
                      {quote.availableRooms > 0 ? `${num(quote.availableRooms)} ${t('available')}` : t('soldOut')}
                    </span>
                  ) : <span>{t('checking')}</span>}
                </p>
                {soldOut ? <div className="notice warn">{t('soldOutWaitlist')}</div> : null}
                {quoteError ? <div className="notice warn">{quoteError}</div> : null}
              </div>

              <div className="panel">
                <h2>{t('guestDetails')}</h2>
                {!user ? (
                  <p className="form-note">
                    {t('guestCheckout')} <Link to="/login"><strong>{t('login')}</strong></Link>
                  </p>
                ) : null}
                <div className="form">
                  <div className="field">
                    <label htmlFor="b-name">{t('yourName')} *</label>
                    <input id="b-name" required autoComplete="name" value={guest.name} onChange={setG('name')} />
                  </div>
                  <div className="grid grid-2">
                    <div className="field">
                      <label htmlFor="b-email">{t('yourEmail')} *</label>
                      <input id="b-email" type="email" required autoComplete="email" value={guest.email} onChange={setG('email')} />
                    </div>
                    <div className="field">
                      <label htmlFor="b-phone">{t('phone')} *</label>
                      <input id="b-phone" type="tel" required autoComplete="tel" placeholder={CONTACT.phone} value={guest.phone} onChange={setG('phone')} />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="b-special">{t('specialRequests')}</label>
                    <textarea id="b-special" style={{ minHeight: 70 }} value={guest.specialRequests} onChange={setG('specialRequests')} />
                  </div>
                </div>
              </div>

              <div className="panel">
                <h2>{t('policies')}</h2>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  <li>{t('paymentPolicy')}</li>
                  <li>{t('cancelPolicy')}</li>
                  <li>{t('checkinTime')} · {t('checkoutTime')}</li>
                </ul>
              </div>

              {error ? <div className="notice warn" style={{ marginBottom: 16 }}>{error}</div> : null}
              {waitlistDone ? <div className="notice" style={{ marginBottom: 16 }}>✓ {t('waitlistJoined')}</div> : null}
              {!waitlistDone ? (
                <button type="submit" className="btn btn-gold btn-block" disabled={busy || !quote}>
                  {busy ? t('working') : soldOut ? t('joinWaitlist') : `${t('confirmBooking')} · ${t('advanceDue')} ${money(shown.advanceUsd)}`}
                </button>
              ) : (
                <Link className="btn btn-navy btn-block" to="/hotels">{t('hotels')}</Link>
              )}
              <p className="form-note" style={{ marginTop: 12 }}>
                {L(lang, 'Need help?', 'সাহায্য লাগবে?')} <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
                {' · '}<Link to="/lookup">{t('lookupBooking')}</Link>
              </p>
            </form>
          </div>

          <aside>
            <div className="panel sticky-box">
              <h2>{t('priceBreakdown')}</h2>
              <PriceBreakdown quote={shown} />
              <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>{t('taxesNote')}</p>
              <div className="coupon-row">
                <div className="field coupon-field">
                  <label htmlFor="b-coupon">{t('coupon')}</label>
                  <input id="b-coupon" value={coupon} placeholder="EARLY20"
                    onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
                </div>
                <button type="button" className="btn btn-navy btn-sm"
                  onClick={() => setAppliedCoupon(coupon.trim())}>{t('applyCoupon')}</button>
              </div>
              {quote?.discountUsd > 0 ? (
                <p className="verified" style={{ marginTop: 10 }}>
                  ✓ {t('couponApplied')}: {quote.couponCode} (−{money(quote.discountUsd)})
                </p>
              ) : null}
              <div className="notice" style={{ marginTop: 16 }}>{t('holdNote')}</div>
              <p className="form-note" style={{ marginTop: 12 }}>
                <Link to="/offers">{t('seeOffers')}</Link>
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
