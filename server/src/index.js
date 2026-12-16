import mongoose from 'mongoose';
import { createApp } from './app.js';
import { memoryStore, mongoStore } from './store.js';
import { cities, hotels, rooms, reviews, offers, guides } from '../../shared/seed.js';
import { City, Hotel, Room, Review, Offer, Guide } from './models.js';
import { runReminderJob } from './reminders.js';

// MongoDB is optional: with MONGODB_URI the catalog is seeded into Mongo and
// account/booking records persist there; without it the shared seed catalog
// is served and records live in memory (fine for local development).
let store = memoryStore();
let dbReady = false;
async function initDb() {
  if (!process.env.MONGODB_URI) {
    console.log('MONGODB_URI not set — serving built-in seed catalog, records in memory');
    return;
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    dbReady = true;
    store = mongoStore();
    if ((await City.countDocuments()) === 0) {
      await City.insertMany(cities);
      await Hotel.insertMany(hotels);
      await Room.insertMany(rooms);
      await Review.insertMany(reviews);
      await Offer.insertMany(offers);
      await Guide.insertMany(guides);
      console.log('Seed catalog loaded into MongoDB');
    }
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed, serving seed catalog:', err.message);
    dbReady = false;
    store = memoryStore();
  }
}

const port = process.env.PORT || 4000;
initDb().finally(() => {
  const app = createApp(store, { dbReady });
  app.listen(port, () => console.log(`StayLantern API listening on ${port}`));
  // Check-in reminders: run shortly after boot, then every 6 hours.
  const tick = () => runReminderJob(store).catch((e) => console.error('Reminder job:', e.message));
  setTimeout(tick, 15000);
  setInterval(tick, 6 * 3600 * 1000);
});
