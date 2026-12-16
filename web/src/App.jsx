import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Header, Footer } from './components.jsx';
import { ProtectedRoute } from './auth.jsx';
import { api } from './api.js';
import { initAnalytics, trackPageview } from './analytics.js';
import { useSeo } from './seo.js';
import { cities as seedCities, hotels as seedHotels, rooms as seedRooms } from '../../shared/seed.js';

// Route-level code splitting: each page group loads on first visit, so the
// first paint ships only the shell, catalog seed and the current page.
const lazyPage = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const HomePage = lazyPage(() => import('./pages/home.jsx'), 'HomePage');
const HotelsPage = lazyPage(() => import('./pages/listing.jsx'), 'HotelsPage');
const CitiesPage = lazyPage(() => import('./pages/listing.jsx'), 'CitiesPage');
const CityPage = lazyPage(() => import('./pages/listing.jsx'), 'CityPage');
const HotelPage = lazyPage(() => import('./pages/hotel.jsx'), 'HotelPage');
const RoomPage = lazyPage(() => import('./pages/hotel.jsx'), 'RoomPage');
const BookPage = lazyPage(() => import('./pages/hotel.jsx'), 'BookPage');
const LoginPage = lazyPage(() => import('./pages/account.jsx'), 'LoginPage');
const SignupPage = lazyPage(() => import('./pages/account.jsx'), 'SignupPage');
const ProfilePage = lazyPage(() => import('./pages/account.jsx'), 'ProfilePage');
const PaymentPage = lazyPage(() => import('./pages/payment.jsx'), 'PaymentPage');
const AdminPaymentsPage = lazyPage(() => import('./pages/payment.jsx'), 'AdminPaymentsPage');
const MyBookingsPage = lazyPage(() => import('./pages/mybookings.jsx'), 'MyBookingsPage');
const LookupPage = lazyPage(() => import('./pages/mybookings.jsx'), 'LookupPage');
const WishlistPage = lazyPage(() => import('./pages/saved.jsx'), 'WishlistPage');
const ComparePage = lazyPage(() => import('./pages/saved.jsx'), 'ComparePage');
const AdminDashboardPage = lazyPage(() => import('./pages/admin.jsx'), 'AdminDashboardPage');
const AdminCatalogPage = lazyPage(() => import('./pages/admin.jsx'), 'AdminCatalogPage');
const AdminStaffPage = lazyPage(() => import('./pages/admin.jsx'), 'AdminStaffPage');
const AdminOffersPage = lazyPage(() => import('./pages/admin.jsx'), 'AdminOffersPage');
const AdminChatPage = lazyPage(() => import('./pages/admin.jsx'), 'AdminChatPage');
const AdminGuidesPage = lazyPage(() => import('./pages/admin.jsx'), 'AdminGuidesPage');
const AdminAnalyticsPage = lazyPage(() => import('./pages/admin.jsx'), 'AdminAnalyticsPage');
const AboutPage = lazyPage(() => import('./pages/static.jsx'), 'AboutPage');
const ContactPage = lazyPage(() => import('./pages/static.jsx'), 'ContactPage');
const FaqPage = lazyPage(() => import('./pages/static.jsx'), 'FaqPage');
const TermsPage = lazyPage(() => import('./pages/static.jsx'), 'TermsPage');
const PrivacyPage = lazyPage(() => import('./pages/static.jsx'), 'PrivacyPage');
const RefundPage = lazyPage(() => import('./pages/static.jsx'), 'RefundPage');
const OffersPage = lazyPage(() => import('./pages/static.jsx'), 'OffersPage');
const CorporatePage = lazyPage(() => import('./pages/static.jsx'), 'CorporatePage');
const WeddingPage = lazyPage(() => import('./pages/static.jsx'), 'WeddingPage');
const NotFoundPage = lazyPage(() => import('./pages/static.jsx'), 'NotFoundPage');
const ChatWidget = lazyPage(() => import('./chat.jsx'), 'ChatWidget');

function PageFallback() {
  return (
    <section className="section" role="status" aria-live="polite">
      <div className="wrap empty-state"><p>Loading…</p></div>
    </section>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    initAnalytics();
    trackPageview(pathname);
  }, [pathname]);
  return null;
}

export default function App() {
  const [catalogVersion, setCatalogVersion] = useState(0);
  useSeo(catalogVersion);
  useEffect(() => {
    let cancelled = false;
    api('/api/catalog').then((catalog) => {
      if (cancelled || !catalog?.hotels) return;
      seedCities.splice(0, seedCities.length, ...catalog.cities);
      seedHotels.splice(0, seedHotels.length, ...catalog.hotels);
      seedRooms.splice(0, seedRooms.length, ...catalog.rooms);
      setCatalogVersion((v) => v + 1);
    }).catch(() => { /* no API connected: seed catalog stays, honestly */ });
    return () => { cancelled = true; };
  }, []);
  return (
    <>
      <ScrollTop />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header />
      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={<PageFallback />}>
        <Routes key={catalogVersion}>
          <Route path="/" element={<HomePage />} />
          <Route path="/hotels" element={<HotelsPage />} />
          <Route path="/cities" element={<CitiesPage />} />
          <Route path="/city/:slug" element={<CityPage />} />
          <Route path="/hotel/:slug" element={<HotelPage />} />
          <Route path="/hotel/:slug/room/:roomSlug" element={<RoomPage />} />
          <Route path="/book/:slug" element={<BookPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/payment/:bookingId" element={<PaymentPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/catalog" element={<AdminCatalogPage />} />
          <Route path="/admin/chat" element={<AdminChatPage />} />
          <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
          <Route path="/admin/guides" element={<AdminGuidesPage />} />
          <Route path="/admin/offers" element={<AdminOffersPage />} />
          <Route path="/admin/staff" element={<AdminStaffPage />} />
          <Route path="/admin/payments" element={<AdminPaymentsPage />} />
          <Route path="/my-bookings" element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
          <Route path="/lookup" element={<LookupPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/refund" element={<RefundPage />} />
          <Route path="/corporate" element={<CorporatePage />} />
          <Route path="/wedding" element={<WeddingPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <Suspense fallback={null}><ChatWidget /></Suspense>
    </>
  );
}
