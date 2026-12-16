# StayLantern

**Comfortable stay, honest price.** Luxury 4–5 star hotel booking across 25 cities worldwide — 62 hotels, 248 room types, breakfast included in every room.

- Pay **20% advance** online (international card or bKash), remaining **80% on check-in day** (cash or online).
- Cancellation: **80% refund of the advance** when cancelled 7+ days before check-in; inside 7 days, no refund.
- Prices in **USD with BDT switcher** (rate configurable, default 1 USD = 120 BDT).
- Interface in **English and Bangla**.

## Structure

- `web/` — React + Vite frontend
- `server/` — Node.js + Express API (MongoDB via Mongoose when `MONGODB_URI` is set; built-in seed catalog otherwise)
- `shared/` — seed catalog shared by web and server (25 cities, 62 hotels, 248 rooms, reviews, offers, city guides)

## Run locally

```bash
# API (http://localhost:4000)
cd server && npm install && npm start

# Web (http://localhost:5173)
cd web && npm install && npm run dev
```

The web app works standalone with the seed catalog; set `VITE_API_URL` to use a deployed API.

## Configuration

Copy `web/.env.example` and `server/.env.example` to `.env` and fill in values.
Payment gateways, email (SMTP) and social login need merchant/app credentials before
they can go live — until then those flows are clearly marked as pending, never faked.

## Contact

Dhaka, Bangladesh · Phone 01568244774 · 34sh.shantaislam@gmail.com

## Pages

`/` home · `/hotels` listing with filters · `/cities` · `/city/:slug` guide ·
`/hotel/:slug` detail · `/hotel/:slug/room/:roomSlug` room detail (248) · `/book/:slug` real booking flow (live availability,
coupon, guest details) · `/payment/:bookingId` card/bKash advance ·
`/login` · `/signup` · `/profile` · `/my-bookings` · `/lookup` guest booking
lookup · `/wishlist` · `/compare` · `/offers` · `/about` · `/contact` ·
`/faq` · `/terms` · `/privacy` · `/refund` · `/corporate` · `/wedding` ·
/admin` dashboard · `/admin/catalog` hotel/room/city management ·
`/admin/chat` support inbox · `/admin/offers` offers engine ·
`/admin/guides` city-guide editor · `/admin/analytics` charts + CSV ·
`/admin/staff` roles & hotel managers · `/admin/payments` payment verification
(staff account role, ADMIN_EMAILS, or ADMIN_TOKEN). A live-chat widget is on
every page for guests and logged-in users.

## API

`GET /api/health` · `/api/stats` · `/api/cities` · `/api/cities/:slug` ·
`/api/hotels` (filters: city, country, q, minPrice, maxPrice, stars,
minRating, amenities, breakfast, guests, rooms, sort) · `/api/hotels/:slug` ·
`/api/search` · `/api/rooms` · `/api/reviews` · `/api/offers` ·
`/api/guides` · `/api/guides/:slug` · `/api/amenities` ·
`POST /api/contact` (queued honestly until SMTP is configured) ·
`POST /api/auth/signup|login|google|facebook` · `GET|PATCH /api/auth/me` ·
`GET /api/availability` · `POST /api/bookings/quote` · `POST /api/bookings`
(guest or account, booking ID `SL-…`) · `POST /api/bookings/lookup` ·
`POST /api/bookings/:id/payments` (card/bKash transaction ID, manual
verification — never auto-paid) · `POST /api/bookings/:id/cancel`
(7+ days = 80% advance refund, inside 7 days none) · `GET /api/my/bookings` ·
`POST /api/waitlist` + FIFO promotion · `GET|PUT /api/my/wishlist` ·
`POST /api/reviews` (verified-payment bookings only) ·
`POST /api/requests` (corporate `SL-CORP-…` / wedding `SL-WED-…`) ·
`GET /api/catalog` (live public catalog with admin price/hide overrides) ·
live chat `POST /api/chat/threads`, `GET|POST /api/chat/threads/:id[/messages]`
(guest token or account) ·
admin (server-enforced roles admin/manager/support/hotel-manager; hotel
managers are scoped to assigned hotels; invite by email, claimed on signup):
`GET /api/admin/dashboard|bookings|me`, `GET|PATCH /api/admin/catalog[/cities|hotels|rooms/:id]`,
`GET|POST|PATCH|DELETE /api/admin/offers` (coupon/seasonal/early-bird/loyalty
rules: expiry, usage limit, min nights, max discount cap),
`GET|PATCH /api/admin/guides[/:slug]` (EN/BN draft/publish; public guides are
published-only), `GET /api/admin/chat[/:id]`, `POST /api/admin/chat/:id/messages`,
`GET /api/admin/analytics`, `GET /api/admin/export/bookings|users|revenue.csv`,
`GET /api/admin/staff|users`, `POST /api/admin/staff/invite`,
`PATCH /api/admin/staff/:userId`, payments verify/reject, emails, requests.
Google Analytics is config-ready: set `VITE_GA_ID` (web) / `GA_MEASUREMENT_ID`
(server); without an ID nothing is tracked.

Email templates are English + Bangla and queue honestly until SMTP is set.
Check-in reminders queue automatically for confirmed bookings within 3 days.
Run API tests with `cd server && npm test`.

SEO: per-route title/meta/OG/Twitter/canonical, EN/BN hreflang, JSON-LD
(Organization, WebSite, Hotel/LodgingBusiness + Offer, HotelRoom, FAQPage,
BreadcrumbList, ItemList), `GET /sitemap.xml` (347 URLs from the live
catalog) and `GET /robots.txt` on the API, plus 347 prerendered shells in
the web build (`npm run build` runs `web/scripts/prerender.mjs`).
Private routes (login/profile/my-bookings/wishlist/compare/book/payment/
admin) are `noindex`.

Security: helmet-style headers + CSP/HSTS, CORS allow-list (`CLIENT_ORIGIN`),
per-IP rate-limit buckets, input sanitization, honeypot + captcha
config-ready (`GET /api/security/config` reports `pending` until keys are
set), duplicate-booking/payment fraud checks, activity log
(`GET /api/admin/activity`, admin/manager) and JSON backup
(`GET /api/admin/backup`, admin only; `node server/scripts/backup.mjs`).

Deploy: see **DEPLOY.md** — Atlas → Render (`render.yaml`) or Railway
(`railway.json` + `nixpacks.toml`) → GitHub Pages (workflow in
`.github/workflows/deploy-pages.yml`, local source only) or Vercel
(`web/vercel.json`). For GitHub Pages project hosting, build with
`VITE_BASE=/StayLantern-/`.

## Performance

Route-level code splitting (`React.lazy` per page group), lazy images with
async decoding (hero/gallery images eager with `fetchpriority=high`), gzip
compression and cache headers on the API, ETag revalidation for catalog
reads. Bundle audit (production build, `VITE_BASE=/StayLantern-/`):

| Bundle | Before | After |
|---|---|---|
| Initial JS chunk | 391,241 B (single chunk) | 267,011 B |
| Home route JS (initial + home chunk) | 391,241 B | 272,870 B |
| Lazy page chunks | — | 11 chunks, 4.4–51.5 kB each (admin largest) |
| CSS | 31,437 B | 31,437 B |
| Total JS (all routes) | 391,241 B | 420,959 B across 12 chunks |

The initial chunk still carries the shared 25-city / 62-hotel / 248-room seed
catalog so the site browses correctly on static hosting with no API.
