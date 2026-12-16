import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  hotelBySlug, cityBySlug, roomsForHotel, reviewsForHotel, hotelsInCity, amenityById, POLICY,
} from '../../../shared/seed.js';
import { useApp, CONTACT } from '../context.jsx';
import { Photo, HotelCard, Stars, RatingBadge, imgUrl } from '../components.jsx';
import { WeatherBox, MapBox } from './listing.jsx';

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

  const similar = useMemo(
    () => (hotel ? hotelsInCity(hotel.citySlug).filter((h) => h.slug !== hotel.slug) : []),
    [hotel],
  );
  if (!hotel) return <NotFound />;
  const city = cityBySlug(hotel.citySlug);
  const hotelRooms = roomsForHotel(slug);
  const hotelReviews = reviewsForHotel(slug);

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
              <Photo src={imgUrl(hotel.image)} alt={hotel.name} label={hotel.name} />
            </div>
            <div className="gallery-thumbs">
              {hotel.gallery.map((g, i) => (
                <Photo key={`${g}-${i}`} src={imgUrl(g)} alt={`${hotel.name} photo ${i + 1}`} label={hotel.name} />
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

export function BookPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { t, lang, money, num } = useApp();
  const hotel = hotelBySlug(slug);
  const today = new Date();
  const [roomType, setRoomType] = useState(params.get('room') || 'deluxe');
  const [checkin, setCheckin] = useState(params.get('checkin') || iso(new Date(today.getTime() + 7 * 864e5)));
  const [checkout, setCheckout] = useState(params.get('checkout') || iso(new Date(today.getTime() + 9 * 864e5)));
  const [guests, setGuests] = useState(Number(params.get('guests') || 2));
  const [roomCount, setRoomCount] = useState(1);

  if (!hotel) return <NotFound />;
  const city = cityBySlug(hotel.citySlug);
  const hotelRooms = roomsForHotel(slug);
  const room = hotelRooms.find((r) => r.type === roomType) || hotelRooms[0];
  const nights = Math.max(1, Math.round((new Date(checkout) - new Date(checkin)) / 864e5) || 1);
  const total = room.priceUsd * nights * roomCount;
  const advance = total * POLICY.advancePct / 100;
  const due = total - advance;

  return (
    <>
      <section className="page-hero">
        <Photo src={imgUrl(hotel.image)} alt={hotel.name} label={hotel.name} />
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
            <div className="panel">
              <h2>{lang === 'bn' ? room.nameBn : room.nameEn}</h2>
              <form className="form" onSubmit={(e) => e.preventDefault()}>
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
                      {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{num(n)}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="b-rooms">{t('rooms')}</label>
                    <select id="b-rooms" value={roomCount} onChange={(e) => setRoomCount(Number(e.target.value))}>
                      {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{num(n)}</option>)}
                    </select>
                  </div>
                </div>
              </form>
              <p className="card-tags" style={{ marginTop: 14 }}>
                <span>☕ {t('breakfastIncluded')}</span>
                <span>👥 {num(room.maxGuests)} {t('maxGuests')}</span>
                <span className="avail">{num(room.availableRooms)} {t('available')}</span>
              </p>
            </div>

            <div className="panel">
              <h2>{t('policies')}</h2>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                <li>{t('paymentPolicy')}</li>
                <li>{t('cancelPolicy')}</li>
                <li>{t('checkinTime')} · {t('checkoutTime')}</li>
              </ul>
            </div>
          </div>

          <aside>
            <div className="panel sticky-box">
              <h2>{t('priceBreakdown')}</h2>
              <table className="breakdown">
                <tbody>
                  <tr>
                    <td>{money(room.priceUsd)} × {num(nights)} {t('nights')} × {num(roomCount)} {t('rooms')}</td>
                    <td>{money(total)}</td>
                  </tr>
                  <tr className="total"><td>{t('total')}</td><td>{money(total)}</td></tr>
                  <tr><td>{t('advanceDue')}</td><td>{money(advance)}</td></tr>
                  <tr><td>{t('dueAtCheckin')}</td><td>{money(due)}</td></tr>
                </tbody>
              </table>
              <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>{t('taxesNote')}</p>
              <div className="notice warn" style={{ marginBottom: 16 }}>{t('bookingInfoBody')}</div>
              <a className="btn btn-gold btn-block" href={CONTACT.phoneHref}>
                📞 {t('callUs')}: {CONTACT.phone}
              </a>
              <a
                className="btn btn-navy btn-block"
                style={{ marginTop: 10 }}
                href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(`Reservation — ${hotel.name}`)}&body=${encodeURIComponent(`${hotel.name}, ${room.nameEn}, ${checkin} to ${checkout}, ${guests} guests, ${roomCount} room(s). Total ${money(total)}, advance ${money(advance)}.`)}`}
              >
                ✉️ {t('emailUs')}
              </a>
              <Link className="btn btn-outline btn-block" style={{ marginTop: 10 }} to="/contact">
                {t('contact')}
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
