import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  hotelBySlug, cityBySlug, roomsForHotel, amenityById,
} from '../../../shared/seed.js';
import { useApp } from '../context.jsx';
import { useAuth } from '../auth.jsx';
import { HotelCard, Photo, Stars, RatingBadge, imgUrl } from '../components.jsx';
import {
  useSaved, toggleWishlist, toggleCompare, clearCompare, mergeWishlistFromAccount,
} from '../saved.js';
import { L } from './booking.jsx';

export function WishlistPage() {
  const { t, lang } = useApp();
  const { user } = useAuth();
  const { wishlist } = useSaved();

  useEffect(() => { if (user) mergeWishlistFromAccount(); }, [user]);

  const hotels = wishlist.map(hotelBySlug).filter(Boolean);
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">{t('wishlist')}</p>
          <h1>{t('wishlist')}</h1>
          <p>
            {user
              ? L(lang, 'Saved to your account and this browser.', 'আপনার অ্যাকাউন্ট ও এই ব্রাউজারে সংরক্ষিত।')
              : L(lang, 'Saved in this browser. Log in to sync across devices.',
                'এই ব্রাউজারে সংরক্ষিত। সব ডিভাইসে পেতে লগ ইন করুন।')}
          </p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          {hotels.length === 0 ? (
            <div className="empty-state">
              <h2>{t('wishlist')}</h2>
              <p>{t('wishlistEmpty')}</p>
              <Link className="btn btn-gold" to="/hotels">{t('hotels')}</Link>
            </div>
          ) : (
            <div className="grid grid-3">
              {hotels.map((h) => (
                <div key={h.slug}>
                  <HotelCard hotel={h} city={cityBySlug(h.citySlug)} />
                  <button type="button" className="btn btn-outline btn-sm btn-block"
                    style={{ marginTop: 10 }} onClick={() => toggleWishlist(h.slug)}>
                    {t('removeWishlist')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function ComparePage() {
  const { t, lang, money, num } = useApp();
  const { compare } = useSaved();
  const [notice, setNotice] = useState('');
  const hotels = compare.map(hotelBySlug).filter(Boolean);

  const rows = [
    [L(lang, 'Price from', 'দাম শুরু'), (h) => `${money(h.priceFrom)} / ${t('night')}`],
    [t('starRating'), (h) => <Stars n={h.star} />],
    [t('guestRating'), (h) => <RatingBadge rating={h.rating} reviews={h.reviewCount} />],
    [t('city'), (h) => {
      const c = cityBySlug(h.citySlug);
      return `${lang === 'bn' ? c.nameBn : c.name}, ${lang === 'bn' ? c.countryBn : c.country} · ${h.area}`;
    }],
    [t('breakfastIncluded'), () => `✓ ${t('breakfastIncluded')}`],
    [L(lang, 'Advance', 'অগ্রিম'), () => t('advanceNote')],
    [t('amenities'), (h) => h.amenities.map((id) => {
      const a = amenityById(id);
      return a ? (lang === 'bn' ? a.bn : a.en) : id;
    }).join(' · ')],
    [t('roomTypes'), (h) => roomsForHotel(h.slug).map((r) => (
      `${lang === 'bn' ? r.nameBn : r.nameEn} ${money(r.priceUsd)}`
    )).join(' · ')],
    [L(lang, 'Largest room', 'সবচেয়ে বড় রুম'), (h) => {
      const big = roomsForHotel(h.slug).at(-1);
      return `${num(big.sizeSqm)} ${t('size')} · ${num(big.maxGuests)} ${t('maxGuests')}`;
    }],
  ];

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-inner">
          <p className="crumbs">{t('compare')}</p>
          <h1>{t('compareTitle')}</h1>
          <p>{L(lang, 'Up to 3 hotels, honest prices side by side.', 'সর্বোচ্চ ৩টি হোটেল, পাশাপাশি সৎ দাম।')}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          {notice ? <div className="notice warn" style={{ marginBottom: 16 }}>{notice}</div> : null}
          {hotels.length === 0 ? (
            <div className="empty-state">
              <h2>{t('compare')}</h2>
              <p>{t('compareEmpty')}</p>
              <Link className="btn btn-gold" to="/hotels">{t('hotels')}</Link>
            </div>
          ) : (
            <>
              <div className="compare-scroll">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th aria-label={t('compare')} />
                      {hotels.map((h) => (
                        <th key={h.slug}>
                          <Link to={`/hotel/${h.slug}`} className="compare-photo">
                            <Photo src={imgUrl(h.image)} alt={`${h.name} hotel exterior`} label={h.name} />
                          </Link>
                          <Link to={`/hotel/${h.slug}`}>{h.name}</Link>
                          <div className="booking-actions">
                            <Link className="btn btn-gold btn-sm" to={`/hotel/${h.slug}`}>{t('viewHotel')}</Link>
                            <button type="button" className="btn btn-outline btn-sm"
                              onClick={() => toggleCompare(h.slug)}>{t('remove')}</button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([label, render]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {hotels.map((h) => <td key={h.slug}>{render(h)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="booking-actions" style={{ marginTop: 18 }}>
                <Link className="btn btn-navy btn-sm" to="/hotels">{t('hotels')}</Link>
                <button type="button" className="btn btn-outline btn-sm"
                  onClick={() => { clearCompare(); setNotice(''); }}>{t('clearCompare')}</button>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
