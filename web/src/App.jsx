import React, { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Header, Footer } from './components.jsx';
import { HomePage } from './pages/home.jsx';
import { HotelsPage, CitiesPage, CityPage } from './pages/listing.jsx';
import { HotelPage, RoomPage, BookPage } from './pages/hotel.jsx';
import { LoginPage, SignupPage, ProfilePage } from './pages/account.jsx';
import { PaymentPage, AdminPaymentsPage } from './pages/payment.jsx';
import { MyBookingsPage, LookupPage } from './pages/mybookings.jsx';
import { WishlistPage, ComparePage } from './pages/saved.jsx';
import { ProtectedRoute } from './auth.jsx';
import { api } from './api.js';
import { ChatWidget } from './chat.jsx';
import { initAnalytics, trackPageview } from './analytics.js';
import { useSeo } from './seo.js';
import { cities as seedCities, hotels as seedHotels, rooms as seedRooms } from '../../shared/seed.js';
import {
  AdminDashboardPage, AdminCatalogPage, AdminStaffPage, AdminOffersPage, AdminChatPage,
  AdminGuidesPage, AdminAnalyticsPage,
} from './pages/admin.jsx';
import {
  AboutPage, ContactPage, FaqPage, TermsPage, PrivacyPage, RefundPage,
  OffersPage, CorporatePage, WeddingPage, NotFoundPage,
} from './pages/static.jsx';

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
      <Header />
      <main>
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
      </main>
      <Footer />
      <ChatWidget />
    </>
  );
}
