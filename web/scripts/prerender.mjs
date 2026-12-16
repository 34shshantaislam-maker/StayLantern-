// Prerender SEO shells after `vite build`: one static HTML file per public
// route (home, static pages, 25 cities, 62 hotels, 248 rooms) with the
// correct title/meta/OG/Twitter/canonical/hreflang/JSON-LD and a <noscript>
// summary, so crawlers and link previews see real content on static hosting
// (GitHub Pages / Vercel) while the SPA boots from the same shell.
// Also writes dist/sitemap.xml and dist/robots.txt for static hosting.
// Run via `npm run build` (vite build && node scripts/prerender.mjs).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  seoForRoute, publicRoutes, sitemapXml, robotsTxt,
  absoluteUrl, langUrl, DEFAULT_SITE_URL,
} from '../../shared/seo.js';

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(webRoot, 'dist');
const siteUrl = (process.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('prerender: dist/index.html missing — run vite build first');
  process.exit(1);
}
const template = readFileSync(join(dist, 'index.html'), 'utf8');

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function headTags(seo) {
  const canonical = langUrl(siteUrl, seo.path, 'en');
  const image = absoluteUrl(siteUrl, `/${seo.image}`);
  const tags = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<meta name="robots" content="${seo.robots}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<link rel="alternate" hreflang="en" href="${esc(langUrl(siteUrl, seo.path, 'en'))}" />`,
    `<link rel="alternate" hreflang="bn" href="${esc(langUrl(siteUrl, seo.path, 'bn'))}" />`,
    `<link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />`,
    '<meta property="og:site_name" content="StayLantern" />',
    `<meta property="og:type" content="${seo.type}" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    '<meta property="og:locale" content="en_US" />',
    '<meta property="og:locale:alternate" content="bn_BD" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
  ];
  if (seo.jsonLd.length) {
    const data = seo.jsonLd.length === 1 ? seo.jsonLd[0] : seo.jsonLd;
    tags.push(`<script type="application/ld+json" id="sl-jsonld">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);
  }
  return tags.join('\n    ');
}

// Strip the template's own SEO tags; each shell gets its route's tags.
// Asset <script>/<link> refs (with the build base) are kept untouched.
function shellFor(seo) {
  let html = template
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace(/<meta name="robots"[^>]*>\s*/, '')
    .replace(/<link rel="canonical"[^>]*>\s*/, '')
    .replace(/<link rel="alternate"[^>]*>\s*/g, '')
    .replace(/<meta property="og:[^"]*"[^>]*>\s*/g, '')
    .replace(/<meta name="twitter:[^"]*"[^>]*>\s*/g, '');
  html = html.replace('</head>', `    ${headTags(seo)}\n  </head>`);
  const noscript = '<noscript><main>'
    + `<h1>${esc(seo.heading)}</h1><p>${esc(seo.body)}</p>`
    + `<p><a href="${esc(absoluteUrl(siteUrl, '/hotels'))}">Hotels</a> · `
    + `<a href="${esc(absoluteUrl(siteUrl, '/cities'))}">Cities</a> · `
    + `<a href="${esc(absoluteUrl(siteUrl, '/offers'))}">Offers</a> · `
    + `<a href="${esc(absoluteUrl(siteUrl, '/contact'))}">Contact</a></p>`
    + '<p>StayLantern — comfortable stay, honest price. Breakfast included, 20% advance.</p>'
    + '</main></noscript>';
  html = html.replace('<div id="root"></div>', `<div id="root">${noscript}</div>`);
  return html;
}

const routes = publicRoutes();
let written = 0;
for (const route of routes) {
  const seo = seoForRoute(route.path, { siteUrl });
  const outFile = route.path === '/'
    ? join(dist, 'index.html')
    : join(dist, route.path.slice(1), 'index.html');
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, shellFor(seo));
  written += 1;
}

const { xml, count } = sitemapXml(siteUrl);
writeFileSync(join(dist, 'sitemap.xml'), xml);
writeFileSync(join(dist, 'robots.txt'), robotsTxt(siteUrl));

console.log(`prerender: ${written} shells, sitemap ${count} URLs, site ${siteUrl}`);
