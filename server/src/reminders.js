// Check-in reminder job: queues a reminder email for confirmed bookings whose
// check-in is within the next 3 days. Each booking is reminded once.
import { queueEmail } from './email.js';
import { hotelBySlug } from '../../shared/seed.js';

export async function runReminderJob(store, today = new Date()) {
  const bookings = await store.find('bookings', (b) => b.status === 'confirmed');
  const queued = [];
  for (const b of bookings) {
    const days = Math.round((new Date(`${b.checkin}T00:00:00Z`) - Date.UTC(
      today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(),
    )) / 864e5);
    if (days < 0 || days > 3) continue;
    const already = await store.findOne('emails',
      (e) => e.template === 'reminder' && e.relatedId === b.id);
    if (already) continue;
    const hotel = hotelBySlug(b.hotelSlug);
    queued.push(await queueEmail(store, {
      to: b.guestEmail, lang: b.lang || 'en', template: 'reminder', relatedId: b.id,
      data: {
        name: b.guestName, bookingId: b.id, hotelName: hotel?.name || b.hotelSlug,
        checkin: b.checkin, checkout: b.checkout, dueUsd: b.dueAtCheckinUsd,
      },
    }));
  }
  return queued;
}
