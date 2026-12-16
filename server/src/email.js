// Email queue. Without SMTP configured every message is stored with status
// "queued" and honestly reported as queued — never claimed as sent.
import { newId } from './auth.js';

export async function queueEmail(store, { to, lang = 'en', template, data = {}, relatedId = '' }) {
  const record = {
    id: newId('email'), to, lang: lang === 'bn' ? 'bn' : 'en', template,
    subject: '', body: '', relatedId, data,
    status: 'queued',
    note: process.env.SMTP_HOST
      ? 'SMTP configured; awaiting sender job.'
      : 'Queued — SMTP is not configured yet, so this email has not been sent.',
    createdAt: new Date().toISOString(),
  };
  await store.insert('emails', record);
  return record;
}
