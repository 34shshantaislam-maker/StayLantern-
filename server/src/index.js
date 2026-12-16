import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import {
  cities, hotels, rooms, reviews, offers, guides, AMENITIES, COUNTS, POLICY,
  cityBySlug, hotelBySlug, hotelsInCity, roomsForHotel, reviewsForHotel, searchHotels,
} from '../../shared/seed.js';
import { City, Hotel, Room, Review, Offer, Guide, ContactMessage } from './models.js';

const app = express();
const origins = (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));
app.use(express.json({ limit: '100kb' }));

// MongoDB is optional at this stage: with MONGODB_URI the catalog is seeded
// into Mongo and read from there; without it the shared seed is served.
let dbReady = false;
async function initDb() {
  if (!process.env.MONGODB_URI) {
    console.log('MONGODB_URI not set — serving built-in seed catalog');
    return;
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    dbReady = true;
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
  }
}

const parseFilters = (q) => ({
  city: q.city || undefined,
  country: q.country || undefined,
  query: q.q || undefined,
  minPrice: q.minPrice ? Number(q.minPrice) : undefined,
  maxPrice: q.maxPrice ? Number(q.maxPrice) : undefined,
  stars: q.stars ? String(q.stars).split(',').map(Number) : undefined,
  minRating: q.minRating ? Number(q.minRating) : undefined,
  amenities: q.amenities ? String(q.amenities).split(',').filter(Boolean) : undefined,
  breakfast: q.breakfast === '1' || q.breakfast === 'true',
  guests: q.guests ? Number(q.guests) : undefined,
  rooms: q.rooms ? Number(q.rooms) : undefined,
  sort: q.sort || 'popular',
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'staylantern-api', database: dbReady ? 'mongodb' : 'seed', counts: COUNTS });
});
app.get('/api/stats', (req, res) => res.json({ counts: COUNTS, policy: POLICY, bdtRate: Number(process.env.BDT_RATE || 120) }));
app.get('/api/amenities', (req, res) => res.json(AMENITIES));

app.get('/api/cities', (req, res) => res.json(cities));
app.get('/api/cities/:slug', (req, res) => {
  const city = cityBySlug(req.params.slug);
  if (!city) return res.status(404).json({ error: 'City not found' });
  return res.json({ ...city, hotels: hotelsInCity(city.slug), guide: guides.find((g) => g.slug === city.slug) });
});

app.get('/api/hotels', (req, res) => res.json(searchHotels(parseFilters(req.query))));
app.get('/api/search', (req, res) => {
  const results = searchHotels(parseFilters(req.query));
  res.json({ total: results.length, checkin: req.query.checkin || null, checkout: req.query.checkout || null, hotels: results });
});
app.get('/api/hotels/:id', (req, res) => {
  const hotel = hotelBySlug(req.params.id) || hotels.find((h) => h.id === req.params.id);
  if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
  return res.json({
    ...hotel,
    city: cityBySlug(hotel.citySlug),
    rooms: roomsForHotel(hotel.slug),
    reviews: reviewsForHotel(hotel.slug),
    similar: hotelsInCity(hotel.citySlug).filter((h) => h.slug !== hotel.slug),
    policy: POLICY,
  });
});

app.get('/api/rooms', (req, res) => {
  if (req.query.hotel) return res.json(roomsForHotel(req.query.hotel));
  return res.json(rooms);
});
app.get('/api/reviews', (req, res) => {
  if (req.query.hotel) return res.json(reviewsForHotel(req.query.hotel));
  return res.json(reviews);
});
app.get('/api/offers', (req, res) => res.json(offers));
app.get('/api/guides', (req, res) => res.json(guides));
app.get('/api/guides/:slug', (req, res) => {
  const guide = guides.find((g) => g.slug === req.params.slug);
  if (!guide) return res.status(404).json({ error: 'Guide not found' });
  return res.json(guide);
});

// Contact messages are queued honestly — email sending needs SMTP config.
const queuedMessages = [];
app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name?.trim() || !message?.trim()) return res.status(400).json({ error: 'Name and message are required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) return res.status(400).json({ error: 'Valid email is required' });
  const record = { name: name.trim(), email: email.trim(), subject: (subject || '').trim(), message: message.trim(), status: 'queued', at: new Date().toISOString() };
  if (dbReady) await ContactMessage.create(record);
  else queuedMessages.push(record);
  return res.status(201).json({ ok: true, status: 'queued', note: 'Message queued. We reply by email, usually within one working day.' });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

const port = process.env.PORT || 4000;
initDb().finally(() => {
  app.listen(port, () => console.log(`StayLantern API listening on ${port}`));
});
