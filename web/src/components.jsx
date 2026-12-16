import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useApp, CONTACT } from './context.jsx';
import { useAuth } from './auth.jsx';
import { useSaved, toggleWishlist, toggleCompare } from './saved.js';

export function LanternLogo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="StayLantern lantern logo">
      <defs>
        <linearGradient id="sl-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3d27a" />
          <stop offset="55%" stopColor="#c9a227" />
          <stop offset="100%" stopColor="#9a7a14" />
        </linearGradient>
        <radialGradient id="sl-glow" cx="50%" cy="52%" r="45%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="60%" stopColor="#ffd964" />
          <stop offset="100%" stopColor="#e8a81c" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="7" r="3.2" fill="none" stroke="url(#sl-gold)" strokeWidth="2.4" />
      <path d="M32 10 L32 15" stroke="url(#sl-gold)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M20 19 Q32 13 44 19 L41 23 Q32 18.5 23 23 Z" fill="url(#sl-gold)" />
      <path d="M23 23 Q17 32 20.5 43 Q23 49 27 50 L37 50 Q41 49 43.5 43 Q47 32 41 23 Q32 18.5 23 23 Z" fill="url(#sl-glow)" />
      <path d="M26 21.5 Q22.5 32 25 49 M32 20.5 L32 50 M38 21.5 Q41.5 32 39 49" fill="none" stroke="#8a6a10" strokeWidth="1.6" opacity="0.75" />
      <path d="M20.8 31 Q32 35 43.2 31 M21.5 40 Q32 44 42.5 40" fill="none" stroke="#8a6a10" strokeWidth="1.4" opacity="0.6" />
      <ellipse cx="32" cy="36" rx="4.6" ry="7" fill="#fff8dd" opacity="0.9" />
      <path d="M24 50 L40 50 L38 54 L26 54 Z" fill="url(#sl-gold)" />
      <path d="M32 54 L32 58 M28.5 58 Q32 60.5 35.5 58" stroke="url(#sl-gold)" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Header() {
  const { t, lang, setLang, currency, setCurrency } = useApp();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  const links = [
    ['/', t('home')], ['/hotels', t('hotels')], ['/cities', t('cities')],
    ['/offers', t('offers')], ['/corporate', t('corporate')], ['/wedding', t('wedding')],
  ];
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link to="/" className="brand" aria-label="StayLantern home" onClick={() => setOpen(false)}>
          <LanternLogo size={42} />
          <span className="brand-text">
            <strong>Stay<em>Lantern</em></strong>
            <small>{t('promise')}</small>
          </span>
        </Link>
        <button type="button" className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
        <nav id="main-nav" aria-label="Main" className={`main-nav ${open ? 'open' : ''}`}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
          ))}
          <NavLink to="/wishlist" onClick={() => setOpen(false)} aria-label={t('wishlist')}
            className={({ isActive }) => (isActive ? 'active' : '')}>♥ {t('wishlist')}</NavLink>
          <NavLink to="/compare" onClick={() => setOpen(false)}
            className={({ isActive }) => (isActive ? 'active' : '')}>{t('compare')}</NavLink>
          {user ? (
            <>
              <NavLink to="/my-bookings" onClick={() => setOpen(false)}
                className={({ isActive }) => (isActive ? 'active' : '')}>{t('myBookings')}</NavLink>
              <NavLink to="/profile" onClick={() => setOpen(false)}
                className={({ isActive }) => (isActive ? 'active' : '')}>{user.name.split(' ')[0]}</NavLink>
              {user.role && user.role !== 'guest' ? (
                <NavLink to="/admin" onClick={() => setOpen(false)}
                  className={({ isActive }) => (isActive ? 'active' : '')}>Admin</NavLink>
              ) : null}
            </>
          ) : (
            <NavLink to="/login" onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : '')}>{t('login')}</NavLink>
          )}
          <div className="switchers">
            <div className="seg" role="group" aria-label={t('language')}>
              <button type="button" aria-pressed={lang === 'en'} className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
              <button type="button" aria-pressed={lang === 'bn'} className={lang === 'bn' ? 'on' : ''} onClick={() => setLang('bn')}>বাংলা</button>
            </div>
            <div className="seg" role="group" aria-label={t('currency')}>
              <button type="button" aria-pressed={currency === 'USD'} className={currency === 'USD' ? 'on' : ''} onClick={() => setCurrency('USD')}>USD</button>
              <button type="button" aria-pressed={currency === 'BDT'} className={currency === 'BDT' ? 'on' : ''} onClick={() => setCurrency('BDT')}>BDT ৳</button>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  const { t, lang } = useApp();
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Link to="/" className="brand footer-brand">
            <LanternLogo size={44} />
            <span className="brand-text"><strong>Stay<em>Lantern</em></strong><small>{t('promise')}</small></span>
          </Link>
          <p className="footer-about">{t('footerAbout')}</p>
          <p className="footer-contact">
            {lang === 'bn' ? CONTACT.addressBn : CONTACT.addressEn}<br />
            <a href={CONTACT.phoneHref}>{CONTACT.phone}</a><br />
            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </p>
        </div>
        <div>
          <h2>{t('quickLinks')}</h2>
          <ul>
            <li><Link to="/hotels">{t('hotels')}</Link></li>
            <li><Link to="/cities">{t('cities')}</Link></li>
            <li><Link to="/offers">{t('offers')}</Link></li>
            <li><Link to="/corporate">{t('corporate')}</Link></li>
            <li><Link to="/wedding">{t('wedding')}</Link></li>
          </ul>
        </div>
        <div>
          <h2>{t('support')}</h2>
          <ul>
            <li><Link to="/about">{t('about')}</Link></li>
            <li><Link to="/contact">{t('contact')}</Link></li>
            <li><Link to="/faq">{t('faq')}</Link></li>
            <li><Link to="/terms">{t('terms')}</Link></li>
            <li><Link to="/privacy">{t('privacy')}</Link></li>
            <li><Link to="/refund">{t('refund')}</Link></li>
            <li><Link to="/lookup">{t('lookupBooking')}</Link></li>
            <li><Link to="/my-bookings">{t('myBookings')}</Link></li>
            <li><Link to="/admin">Admin</Link></li>
          </ul>
        </div>
        <div>
          <h2>StayLantern</h2>
          <ul className="footer-facts">
            <li>25 {t('cities').toLowerCase()} · 62 {t('hotels').toLowerCase()}</li>
            <li>248 {t('rooms').toLowerCase()}</li>
            <li>{t('breakfastIncluded')}</li>
            <li>{t('advanceNote')}</li>
          </ul>
          <div className="socials">
            {['Facebook', 'Instagram', 'X', 'YouTube', 'LinkedIn'].map((s) => (
              <a key={s} href="/contact" aria-label={s} title={s}>{s[0]}</a>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>© {new Date().getFullYear()} StayLantern. {t('rights')}</span>
        <span>{t('promise')}</span>
      </div>
    </footer>
  );
}

/** Photo with a designed gradient + lantern fallback while images load / if missing. */
export function Photo({ src, alt, className = '', label = '', eager = false }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={`photo ${className}`}>
      <div className="photo-fallback" aria-hidden="true">
        <LanternLogo size={54} />
        {label ? <span>{label}</span> : null}
      </div>
      {!failed && (
        <img src={src} alt={alt || label} width={1200} height={800}
          loading={eager ? 'eager' : 'lazy'} decoding="async"
          {...(eager ? { fetchpriority: 'high' } : {})}
          className={loaded ? 'loaded' : ''}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)} />
      )}
    </div>
  );
}

export function Stars({ n }) {
  return <span className="stars" role="img" aria-label={`${n} star hotel`}>{'★'.repeat(n)}<span className="stars-dim">{'★'.repeat(5 - n)}</span></span>;
}

export function RatingBadge({ rating, reviews }) {
  const { num } = useApp();
  return (
    <span className="rating-badge" role="img"
      aria-label={reviews != null ? `Rated ${rating.toFixed(1)} out of 10 from ${reviews} reviews` : `Rated ${rating.toFixed(1)} out of 10`}>
      <strong>{num(rating.toFixed(1))}</strong>
      {reviews != null ? <small>({num(reviews)})</small> : null}
    </span>
  );
}

export const imgUrl = (path) => `${import.meta.env.BASE_URL}${path}`;

export function HotelCard({ hotel, city }) {
  const { t, money, lang, num } = useApp();
  const { wishlist, compare } = useSaved();
  const saved = wishlist.includes(hotel.slug);
  const comparing = compare.includes(hotel.slug);
  const [compareFull, setCompareFull] = useState(false);
  const name = lang === 'bn' && hotel.nameBn ? hotel.nameBn : hotel.name;
  return (
    <article className="card hotel-card">
      <Link to={`/hotel/${hotel.slug}`} className="card-photo">
        <Photo src={imgUrl(hotel.image)} alt={`${hotel.name} hotel exterior`} label={hotel.name} />
        {hotel.discountPct ? <span className="deal-badge">-{num(hotel.discountPct)}%</span> : null}
      </Link>
      <button type="button" className={`heart-btn ${saved ? 'on' : ''}`}
        aria-label={saved ? t('removeWishlist') : t('addWishlist')}
        title={saved ? t('removeWishlist') : t('addWishlist')}
        onClick={() => toggleWishlist(hotel.slug)}>{saved ? '♥' : '♡'}</button>
      <div className="card-body">
        <div className="card-top">
          <Stars n={hotel.star} />
          <RatingBadge rating={hotel.rating} reviews={hotel.reviewCount} />
        </div>
        <h3><Link to={`/hotel/${hotel.slug}`}>{name}</Link></h3>
        <p className="card-loc">{city ? (lang === 'bn' ? city.nameBn : city.name) : ''}{city ? `, ${lang === 'bn' ? city.countryBn : city.country}` : ''} · {hotel.area}</p>
        <p className="card-tags">
          <span>☕ {t('breakfastIncluded')}</span>
          <span>{t('freeCancel')}</span>
        </p>
        <div className="card-foot">
          <div className="price">
            {hotel.discountPct ? <s>{money(hotel.priceFrom / (1 - hotel.discountPct / 100))}</s> : null}
            <strong>{money(hotel.priceFrom)}</strong>
            <small> / {t('night')}</small>
          </div>
          <Link className="btn btn-gold btn-sm" to={`/hotel/${hotel.slug}`}>{t('viewHotel')}</Link>
        </div>
        <div className="card-actions">
          <button type="button" className={`chip-btn ${comparing ? 'on' : ''}`}
            onClick={() => setCompareFull(toggleCompare(hotel.slug).full)}>
            {comparing ? `✓ ${t('inCompare')}` : `⇄ ${t('addCompare')}`}
          </button>
          {comparing ? <Link className="chip-btn" to="/compare">{t('viewCompare')}</Link> : null}
          {compareFull && !comparing ? (
            <span className="form-note">{lang === 'bn' ? 'সর্বোচ্চ ৩টি হোটেল তুলনা করা যায়' : 'Compare holds up to 3 hotels'}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function CityCard({ city, hotelCount }) {
  const { t, lang, num } = useApp();
  return (
    <Link to={`/city/${city.slug}`} className="card city-card">
      <Photo src={imgUrl(`images/cities/${city.slug}.webp`)} alt={`${city.name}, ${city.country} skyline`} label={city.name} />
      <div className="city-card-body">
        <h3>{lang === 'bn' ? city.nameBn : city.name}</h3>
        <p>{lang === 'bn' ? city.countryBn : city.country} · {num(hotelCount)} {t('hotelCount')}</p>
      </div>
    </Link>
  );
}

export function SectionHead({ title, sub, linkTo, linkLabel }) {
  const { t } = useApp();
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {sub ? <p>{sub}</p> : null}
      </div>
      {linkTo ? <Link className="btn btn-outline btn-sm" to={linkTo}>{linkLabel || t('viewAll')}</Link> : null}
    </div>
  );
}

// Hidden spam trap: real guests never see or fill this; bots that auto-fill
// every field reveal themselves and the API rejects the submission.
export function HoneypotField({ value, onChange }) {
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden',
    }}>
      <label htmlFor="sl-website">Website</label>
      <input id="sl-website" name="website" type="text" tabIndex={-1}
        autoComplete="off" value={value} onChange={onChange} />
    </div>
  );
}
