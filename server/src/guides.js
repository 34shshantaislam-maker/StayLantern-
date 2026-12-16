// City guides: seed guides materialise into the store on first use so the
// admin editor can draft/publish EN/BN content that persists. Public reads
// only ever return published guides.
import { guides as seedGuides } from '../../shared/seed.js';

export const normalizeGuide = (g) => ({
  id: g.id || `guide-${g.slug}`,
  slug: g.slug, citySlug: g.citySlug || g.slug,
  titleEn: g.titleEn || '', titleBn: g.titleBn || '',
  taglineEn: g.taglineEn || '', taglineBn: g.taglineBn || '',
  bestTimeEn: g.bestTimeEn || '', bestTimeBn: g.bestTimeBn || '',
  attractions: g.attractions || [], image: g.image || '',
  bodyEn: Array.isArray(g.bodyEn) ? g.bodyEn : [g.bodyEn].filter(Boolean),
  bodyBn: Array.isArray(g.bodyBn) ? g.bodyBn : [g.bodyBn].filter(Boolean),
  status: g.status === 'draft' ? 'draft' : 'published',
  updatedAt: g.updatedAt || null,
});

export async function ensureGuides(store) {
  const rows = await store.find('guides');
  if (rows.length) return rows.map(normalizeGuide);
  const seeded = [];
  for (const guide of seedGuides) {
    seeded.push(await store.insert('guides', normalizeGuide(guide)));
  }
  return seeded;
}

export async function publishedGuides(store) {
  return (await ensureGuides(store)).filter((g) => g.status === 'published');
}
export async function publishedGuide(store, slug) {
  return (await publishedGuides(store)).find((g) => g.slug === slug) || null;
}
