import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Header, Footer } from './components.jsx';
import { HomePage } from './pages/home.jsx';
import { HotelsPage, CitiesPage, CityPage } from './pages/listing.jsx';
import { HotelPage, BookPage } from './pages/hotel.jsx';
import { useApp } from './context.jsx';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function NotFound() {
  const { t } = useApp();
  return (
    <section className="section"><div className="wrap empty-state">
      <h1>{t('notFound')}</h1><p>{t('notFoundBody')}</p>
      <Link className="btn btn-gold" to="/">{t('backHome')}</Link>
    </div></section>
  );
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/hotels" element={<HotelsPage />} />
          <Route path="/cities" element={<CitiesPage />} />
          <Route path="/city/:slug" element={<CityPage />} />
          <Route path="/hotel/:slug" element={<HotelPage />} />
          <Route path="/book/:slug" element={<BookPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
