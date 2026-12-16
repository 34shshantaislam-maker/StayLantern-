// Per-route SEO for the SPA: title, meta description, Open Graph, Twitter
// card, canonical, EN/BN hreflang alternates, robots and JSON-LD structured
// data. The data itself lives in shared/seo.js so the prerendered shells and
// the API sitemap carry exactly the same values.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { seoForRoute, absoluteUrl, langUrl, DEFAULT_SITE_URL } from '../../shared/seo.js';
import { cities, hotels, rooms } from '../../shared/seed.js';
import { useApp } from './context.jsx';

export const SITE_URL = (import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function upsertLink(rel, hreflang, href) {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applySeo(pathname, lang = 'en') {
  const seo = seoForRoute(pathname, {
    siteUrl: SITE_URL, lang, catalog: { cities, hotels, rooms },
  });
  const canonical = langUrl(SITE_URL, seo.path, lang);
  const image = absoluteUrl(SITE_URL, `/${seo.image}`);

  document.title = seo.title;
  document.documentElement.lang = lang;
  upsertMeta('meta[name="description"]', { name: 'description', content: seo.description });
  upsertMeta('meta[name="robots"]', { name: 'robots', content: seo.robots });
  upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'StayLantern' });
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: seo.type });
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: seo.title });
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: seo.description });
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical });
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image });
  upsertMeta('meta[property="og:locale"]', {
    property: 'og:locale', content: lang === 'bn' ? 'bn_BD' : 'en_US',
  });
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: seo.title });
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: seo.description });
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image });

  upsertLink('canonical', null, canonical);
  upsertLink('alternate', 'en', langUrl(SITE_URL, seo.path, 'en'));
  upsertLink('alternate', 'bn', langUrl(SITE_URL, seo.path, 'bn'));
  upsertLink('alternate', 'x-default', langUrl(SITE_URL, seo.path, 'en'));

  let script = document.getElementById('sl-jsonld');
  if (seo.jsonLd.length) {
    if (!script) {
      script = document.createElement('script');
      script.id = 'sl-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(
      seo.jsonLd.length === 1 ? seo.jsonLd[0] : seo.jsonLd,
    );
  } else if (script) {
    script.remove();
  }
  return seo;
}

// Runs on every route/language change; `version` re-runs it once the live
// catalog replaces the seed so hidden/renamed entries get correct meta.
export function useSeo(version = 0) {
  const { pathname } = useLocation();
  const { lang } = useApp();
  useEffect(() => { applySeo(pathname, lang); }, [pathname, lang, version]);
}
