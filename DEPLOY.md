# StayLantern — zero-budget deploy guide

Order: **MongoDB Atlas (free) → API on Render or Railway (free) → web on
GitHub Pages or Vercel (free)**. Nothing here spends money; every step needs
Tamirul's own free accounts. Until the API is deployed, the static web app
still browses the full seed catalog (25 cities / 62 hotels / 248 rooms) —
login, booking, payment, chat and admin need the API.

> Photos: the AI hotel/city images are binary files and are **not** in the
> GitHub repo (text-only snapshot pushes). A Pages/Vercel build from the repo
> alone shows the designed lantern fallback instead of photos. To publish
> with photos, upload `web/public/images/` to the repo once (GitHub web
> upload or a local `git push` from a full checkout), or deploy the local
> `web/dist` bundle which already contains them.

## 1. MongoDB Atlas (free)

1. Create a free account at mongodb.com/atlas, create an **M0 free cluster**
   (region closest to Bangladesh, e.g. Mumbai/Singapore).
2. Database Access → add a user with a strong password.
3. Network Access → allow `0.0.0.0/0` (Render/Railway free tiers have no
   fixed IP; the database user password is the protection).
4. Connect → Drivers → copy the `mongodb+srv://…` URI. This is `MONGODB_URI`.
   The API seeds the catalog into MongoDB on first boot.

## 2. API on Render (free) — or Railway

### Render (uses `render.yaml` in this repo)

1. render.com → New → **Blueprint** → select the `StayLantern-` repo.
   Render reads `render.yaml` and creates `staylantern-api` (free plan,
   root `server/`, health check `/api/health`). `JWT_SECRET` and
   `ADMIN_TOKEN` are generated for you — copy them somewhere safe.
2. Fill the dashboard variables marked `sync: false` (at minimum
   `MONGODB_URI`, `ADMIN_EMAILS`, `CLIENT_ORIGIN` — see the table below).
3. Deploy, then open `https://staylantern-api.onrender.com/api/health`.
   It should report `"database":"mongodb"` and counts 25/62/248.
4. Free-tier honesty: the service sleeps after inactivity, so the first
   request after a quiet period can take ~30–60s. That is normal for free.

### Railway (uses `railway.json` + `nixpacks.toml`)

1. railway.app → New Project → Deploy from GitHub repo → `StayLantern-`.
2. Railway reads `railway.json` (build `cd server && npm ci`, start
   `cd server && npm start`, health check `/api/health`).
3. Variables tab → add the same variables as the table below, including a
   `JWT_SECRET` and `ADMIN_TOKEN` you generate yourself
   (`openssl rand -hex 32`).
4. Settings → Networking → Generate Domain. Note the public API URL.

## 3. Web on GitHub Pages (free)

The workflow file `.github/workflows/deploy-pages.yml` is in the local
source but **not** in the GitHub repo (snapshot pushes exclude `.github`).
Pick one:

**Option A — GitHub Actions (recommended).**
1. In the repo on github.com: Add file → create
   `.github/workflows/deploy-pages.yml` and paste the local file's contents.
2. Settings → Pages → Source: **GitHub Actions**.
3. Settings → Secrets and variables → Actions → Variables → add
   `VITE_API_URL` = your deployed API URL (no trailing slash).
4. Push to `main` (or run the workflow manually). The site appears at
   https://34shshantaislam-maker.github.io/StayLantern-/
   with 347 prerendered SEO shells, `sitemap.xml` and `robots.txt`.

**Option B — gh-pages branch (no workflow file needed).**
```bash
cd web
VITE_BASE=/StayLantern-/ \
VITE_SITE_URL=https://34shshantaislam-maker.github.io/StayLantern- \
VITE_API_URL=https://staylantern-api.onrender.com \
npm run build
cp dist/index.html dist/404.html
# publish dist/ to the gh-pages branch of the repo, e.g. with a temp clone:
git clone --branch gh-pages --single-branch <repo-url> /tmp/gh-pages 2>/dev/null \
  || git clone <repo-url> /tmp/gh-pages
cp -r dist/. /tmp/gh-pages/ && cd /tmp/gh-pages
git add -A && git commit -m "Deploy web build" && git push origin gh-pages
```
Then Settings → Pages → Source: **Deploy from a branch** → `gh-pages` / root.
This route also publishes the photos, because the local `dist` contains them.

## 4. Web on Vercel (free alternative)

1. vercel.com → Add New Project → import `StayLantern-`.
2. Root Directory: `web` (it reads `web/vercel.json`: Vite build, SPA
   rewrites, immutable asset caching, security headers).
3. Environment variables: `VITE_API_URL`, and `VITE_SITE_URL` set to the
   Vercel URL (e.g. `https://staylantern.vercel.app`). Leave `VITE_BASE`
   unset (`/`).
4. Deploy. Then set the API's `CLIENT_ORIGIN` to the Vercel origin too.

## 5. Environment checklist

### API (`server/.env.example`)

| Variable | Needed | Value |
|---|---|---|
| `MONGODB_URI` | Yes | Atlas connection string |
| `JWT_SECRET` | Yes (prod refuses to sign without it) | long random string |
| `ADMIN_TOKEN` | Yes | long random string (admin API access) |
| `ADMIN_EMAILS` | Yes | `34sh.shantaislam@gmail.com` |
| `CLIENT_ORIGIN` | Yes | exact web origin(s), comma separated, e.g. `https://34shshantaislam-maker.github.io` |
| `SITE_URL` | Yes | `https://34shshantaislam-maker.github.io/StayLantern-` |
| `TRUST_PROXY` | Yes on Render/Railway | `1` (real client IP for rate limits) |
| `NODE_ENV` | Yes | `production` |
| `BDT_RATE` | Optional | `120` |
| `GOOGLE_CLIENT_ID`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Later | social login stays honestly pending without them |
| `BKASH_NUMBER`, `CARD_GATEWAY_KEY` | Later | payment stays manual-verification without them |
| `SMTP_HOST/PORT/USER/PASS/FROM`, `SUPPORT_EMAIL` | Later | email queues honestly without SMTP |
| `TURNSTILE_SECRET/SITE_KEY` or `HCAPTCHA_SECRET/SITE_KEY` | Later | captcha pending; honeypot + rate limits active |
| `GA_MEASUREMENT_ID` | Later | analytics config flag |

### Web (`web/.env.example`, build-time)

| Variable | Needed | Value |
|---|---|---|
| `VITE_API_URL` | Yes for booking/login | deployed API URL, no trailing slash |
| `VITE_BASE` | Pages only | `/StayLantern-/` (unset on Vercel/custom domain) |
| `VITE_SITE_URL` | Yes | public site URL for canonical/OG/sitemap |
| `VITE_BDT_RATE` | Optional | `120` |
| `VITE_GA_ID`, `VITE_GOOGLE_CLIENT_ID`, `VITE_FACEBOOK_APP_ID` | Later | match server values |

After changing any `VITE_*` variable, rebuild/redeploy the web app — they
are baked in at build time. After changing API variables, restart the API.

## 6. Custom domain `staylantern.com` (later, paid)

1. **Verify first at a registrar** that `staylantern.com` is actually
   available and check trademark risk — a name search is not a guarantee.
2. GitHub Pages: repo Settings → Pages → Custom domain →
   `staylantern.com`, then at the registrar add:
   - Apex `A` records → `185.199.108.153`, `185.199.109.153`,
     `185.199.110.153`, `185.199.111.153`
     (confirm the current list in GitHub's Pages docs at setup time)
   - `www` `CNAME` → `34shshantaislam-maker.github.io`
   - Wait for DNS, then enable **Enforce HTTPS** in Pages settings.
3. Rebuild the web with `VITE_BASE=/` and
   `VITE_SITE_URL=https://staylantern.com`, and update the API's
   `CLIENT_ORIGIN=https://staylantern.com,https://www.staylantern.com` and
   `SITE_URL=https://staylantern.com`.
4. Vercel alternative: Project → Settings → Domains → add the domain and
   copy the DNS records Vercel shows into the registrar.

## 7. After deploy — verify

- `GET /api/health` on the API: counts 25/62/248, `database: mongodb`.
- Web home, `/hotels`, one `/city/dhaka`, one hotel and one room page load
  with photos; view-source shows the prerendered title/meta/JSON-LD.
- `https://<site>/sitemap.xml` lists 347 URLs; `/robots.txt` disallows
  account/admin paths.
- Sign up, book a room, submit a payment transaction ID, verify it in
  `/admin/payments`, check `/admin` totals and the activity log
  (`GET /api/admin/activity`), download a backup
  (`GET /api/admin/backup`, admin only).
- Submit the sitemap in Google Search Console once the domain is final.

## Honest limits

- Free API tiers sleep; first request can be slow. No uptime guarantee.
- Card/bKash are manual-verification until merchant keys exist — nothing is
  ever auto-marked paid.
- Email queues until SMTP is configured; social login and captcha are
  config-ready and report "pending" until their keys exist.
- The catalog seed is fictional launch content (hotel names invented);
  real hotel contracts/prices are a business step, not a code step.
