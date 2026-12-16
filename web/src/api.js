// API client. In local development the API runs on :4000; in production set
// VITE_API_URL to the deployed API. Without an API the public catalog still
// works from the seed, and account/booking screens say so honestly.
const configured = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const API_BASE = configured
  || (['localhost', '127.0.0.1'].includes(window.location.hostname) ? 'http://localhost:4000' : '');

export const getToken = () => localStorage.getItem('sl-token') || '';
export const setToken = (t) => (t ? localStorage.setItem('sl-token', t) : localStorage.removeItem('sl-token'));

export async function api(path, { method = 'GET', body, adminToken } = {}) {
  if (!API_BASE) {
    throw new Error('API_NOT_CONFIGURED');
  }
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(getToken() ? { authorization: `Bearer ${getToken()}` } : {}),
        ...(adminToken ? { 'x-admin-token': adminToken } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('API_UNREACHABLE');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const apiErrorText = (err, lang) => {
  if (err.message === 'API_NOT_CONFIGURED' || err.message === 'API_UNREACHABLE') {
    return lang === 'bn'
      ? 'অনলাইন সেবা এখনো সংযুক্ত হয়নি। অনুগ্রহ করে 01568244774 নম্বরে কল করুন — আমরা সাহায্য করব।'
      : 'Online service is not connected yet. Please call 01568244774 and we will help you directly.';
  }
  return err.message;
};

export async function downloadCsv(path, filename, adminToken) {
  if (!API_BASE) throw new Error('API_NOT_CONFIGURED');
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(getToken() ? { authorization: `Bearer ${getToken()}` } : {}),
      ...(adminToken ? { 'x-admin-token': adminToken } : {}),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
