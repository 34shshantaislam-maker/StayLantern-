# StayLantern — delivery packages

**Comfortable stay, honest price.** Luxury 4–5 star hotel booking: 25 cities,
62 hotels, 248 room types, breakfast included, 20% advance (card / bKash),
80% on check-in day, English + Bangla, USD + BDT.

## Which ZIP do I open?

| Package | Contents | Use |
|---|---|---|
| `staylantern-optimized.zip` | Full source + web-optimized photos (88) | Run / deploy the site. This is the one you need day to day. |
| `staylantern-master-part1.zip` | Same as optimized (source + optimized photos) | Master archive, part 1 of 2 |
| `staylantern-master-part2.zip` | Full-size photo masters (88) under `art-masters/` | Master archive, part 2 of 2 |
| `staylantern-pages-images.zip` | Optimized photos in an `images/` folder | Manual upload to the `gh-pages` branch (see below) |

Master parts merge into **one fresh folder**: extract part 1 and part 2 into
the **same** new empty folder. You get `staylantern/` (the app) plus
`art-masters/` (full-size originals) side by side. Nothing is overwritten —
the two parts contain different paths.

## Extract and run (optimized or master)

1. Make a new empty folder, e.g. `StayLantern`.
2. Extract the ZIP(s) into that folder.
   - Optimized: extract `staylantern-optimized.zip` only.
   - Master: extract `staylantern-master-part1.zip`, then
     `staylantern-master-part2.zip` into the **same** folder.
3. You now have `StayLantern/staylantern/` with `web/`, `server/`, `shared/`.
4. Start the API (needs Node.js 18+):

   ```bash
   cd StayLantern/staylantern/server
   npm install
   npm start          # http://localhost:4000
   ```

5. In a second terminal, start the website:

   ```bash
   cd StayLantern/staylantern/web
   npm install
   npm run dev        # http://localhost:5173
   ```

6. Open http://localhost:5173 — browse, filter, open a hotel, book, pay the
   20% advance by card or bKash (manual verification until gateway keys are
   added), and use `/admin` with the `ADMIN_TOKEN` you set in `server/.env`
   (copy `server/.env.example` to `server/.env` first).

Run the API tests any time:

```bash
cd StayLantern/staylantern/server && npm test
```

Production web build:

```bash
cd StayLantern/staylantern/web && npm run build   # output in web/dist
```

## Deploy (zero budget)

Full step-by-step guide: **`DEPLOY.md`** in the `staylantern/` folder
(MongoDB Atlas free → Render/Railway free API → GitHub Pages or Vercel web,
environment checklist, custom-domain DNS for `staylantern.com`).

GitHub Pages note: the repository `34shshantaislam-maker/StayLantern-` is
**private**, and free GitHub Pages does not serve private repositories, so
https://34shshantaislam-maker.github.io/StayLantern-/ stays offline until
you (a) make the repository public (or upgrade the GitHub plan), and
(b) in repo **Settings → Pages** choose *Deploy from a branch → `gh-pages` /
(root)*. The `gh-pages` branch already holds the built site (text files);
photos are binary and are in `staylantern-pages-images.zip` — extract it and
upload the `images/` folder to the `gh-pages` branch root (GitHub web upload
or a local clone) so photos show on the live site. Until the API is hosted,
the Pages site browses the built-in catalog; login / booking / payment /
chat / admin need the API deployed and `VITE_API_URL` set at build time
(see DEPLOY.md).

## Honest limits (config-ready, never faked)

- Card + bKash: manual-verification flow until merchant gateway keys exist.
  A payment is never marked paid automatically.
- Email: queued and logged until SMTP credentials are set; never claimed sent.
- Google / Facebook login: buttons show setup-pending until app IDs exist.
- Domain `staylantern.com`: target only; check availability at purchase time.

Contact: Dhaka, Bangladesh · Phone 01568244774 · 34sh.shantaislam@gmail.com
