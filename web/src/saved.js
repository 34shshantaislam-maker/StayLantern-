// Wishlist + compare lists. Guests keep them in this browser; logged-in
// guests also sync the wishlist to their account so it follows them.
import { useEffect, useState } from 'react';
import { api, getToken } from './api.js';

const read = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
};
const write = (key, list) => {
  localStorage.setItem(key, JSON.stringify(list));
  window.dispatchEvent(new Event('sl-saved'));
};

export const getWishlist = () => read('sl-wishlist');
export const getCompare = () => read('sl-compare');

async function syncWishlist(slugs) {
  if (!getToken()) return;
  try { await api('/api/my/wishlist', { method: 'PUT', body: { hotelSlugs: slugs } }); }
  catch { /* local copy stays; next sync retries */ }
}

export function toggleWishlist(slug) {
  const list = getWishlist();
  const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
  write('sl-wishlist', next);
  syncWishlist(next);
  return next;
}

// Merge the account wishlist with this browser's list (union), then save back.
export async function mergeWishlistFromAccount() {
  if (!getToken()) return getWishlist();
  try {
    const data = await api('/api/my/wishlist');
    const merged = [...new Set([...(data.hotelSlugs || []), ...getWishlist()])];
    write('sl-wishlist', merged);
    await syncWishlist(merged);
    return merged;
  } catch { return getWishlist(); }
}

export const COMPARE_MAX = 3;
export function toggleCompare(slug) {
  const list = getCompare();
  if (list.includes(slug)) {
    const next = list.filter((s) => s !== slug);
    write('sl-compare', next);
    return { list: next, full: false };
  }
  if (list.length >= COMPARE_MAX) return { list, full: true };
  const next = [...list, slug];
  write('sl-compare', next);
  return { list: next, full: false };
}
export const clearCompare = () => write('sl-compare', []);

export function useSaved() {
  const [state, setState] = useState(() => ({ wishlist: getWishlist(), compare: getCompare() }));
  useEffect(() => {
    const update = () => setState({ wishlist: getWishlist(), compare: getCompare() });
    window.addEventListener('sl-saved', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('sl-saved', update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return state;
}
