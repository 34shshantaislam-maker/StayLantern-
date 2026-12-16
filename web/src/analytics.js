// Google Analytics, config-ready: set VITE_GA_ID (e.g. G-XXXXXXXXXX) in the
// web environment and page views are sent to GA. Without an ID nothing is
// loaded and nothing is tracked — the admin analytics page says so honestly.
export const GA_ID = (import.meta.env.VITE_GA_ID || '').trim();
let started = false;

export function initAnalytics() {
  if (!GA_ID || started || typeof window === 'undefined') return;
  started = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { send_page_view: false });
}

export function trackPageview(path) {
  if (!GA_ID || typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', 'page_view', { page_path: path, page_title: document.title });
}
