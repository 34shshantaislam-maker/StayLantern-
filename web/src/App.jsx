import React from 'react';
import { Header, Footer, LanternLogo } from './components.jsx';
import { useApp } from './context.jsx';

export default function App() {
  const { t } = useApp();
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="hero-shade" />
          <div className="wrap hero-inner">
            <LanternLogo size={84} />
            <h1>Stay<em>Lantern</em></h1>
            <p className="hero-sub">{t('promise')} — {t('heroSub')}</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
