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
`/hotel/:slug` detail · `/book/:slug` real booking flow (live availability,
coupon, guest details) · `/payment/:bookingId` card/bKash advance ·
`/login` · `/signup` · `/profile` · `/my-bookings` · `/lookup` guest booking
lookup · `/wishlist` · `/compare` · `/offers` · `/about` · `/contact` ·
`/faq` · `/terms` · `/privacy` · `/refund` · `/corporate` · `/wedding` ·
`/admin/payments` payment verification (ADMIN_TOKEN)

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
admin: `GET /api/admin/payments`, `POST /api/admin/payments/:id/verify|reject`,
`GET /api/admin/emails`, `POST /api/admin/emails/run-reminders`,
`GET|PATCH /api/admin/requests` (ADMIN_TOKEN or ADMIN_EMAILS)

Email templates are English + Bangla and queue honestly until SMTP is set.
Check-in reminders queue automatically for confirmed bookings within 3 days.
Run API tests with `cd server && npm test`.

For GitHub Pages project hosting, build with `VITE_BASE=/StayLantern-/`.
