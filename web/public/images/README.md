# StayLantern images

Photorealistic luxury travel/hotel photography in the gold + dark navy brand
style. 88 images total:

- `hero.webp` — homepage hero (1600x900)
- `cities/<city-slug>.webp` — 25 city photos (900x506)
- `hotels/hotel-<city-slug>-<n>.webp` — 62 hotel photos (900x506);
  the first 12 launch cities have 3 hotels each, the remaining 13 have 2.
  Each hotel in `shared/seed.js` points at its photo via its `image` field.

Full-size masters (2048x1152) are kept outside this repository with the
project art files. The optimized WebP files in this folder are what the
website serves; they are binary assets and travel with the deploy bundle
rather than text-only source snapshots. If a photo is missing at runtime,
the site shows a designed navy/gold lantern fallback instead of a broken
image.
