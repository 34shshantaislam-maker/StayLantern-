// MongoDB models. Used when MONGODB_URI is configured; without it the API
// serves the shared seed catalog from memory (same shapes).
import mongoose from 'mongoose';

const citySchema = new mongoose.Schema({
  slug: { type: String, unique: true, index: true },
  name: String, nameBn: String, country: String, countryBn: String,
  lat: Number, lng: Number, baseUsd: Number,
  taglineEn: String, taglineBn: String, bestTimeEn: String, bestTimeBn: String,
  areas: [String],
  attractions: [{ nameEn: String, nameBn: String, distanceKm: Number }],
  image: String, hotelCount: Number, popular: Boolean,
}, { timestamps: true });

const hotelSchema = new mongoose.Schema({
  slug: { type: String, unique: true, index: true },
  name: String, citySlug: { type: String, index: true }, area: String,
  star: { type: Number, enum: [4, 5] }, rating: Number, reviewCount: Number,
  priceFrom: Number, listPriceFrom: Number, discountPct: Number,
  amenities: [String], breakfastIncluded: { type: Boolean, default: true },
  freeCancellation: { type: Boolean, default: true },
  image: String, gallery: [String], lat: Number, lng: Number,
  descriptionEn: String, descriptionBn: String, popularity: Number,
  checkin: String, checkout: String, live: { type: Boolean, default: true },
}, { timestamps: true });

const roomSchema = new mongoose.Schema({
  hotelSlug: { type: String, index: true },
  type: { type: String, enum: ['deluxe', 'premium', 'suite', 'presidential'] },
  nameEn: String, nameBn: String, priceUsd: Number, listPriceUsd: Number,
  sizeSqm: Number, maxGuests: Number, bedEn: String, bedBn: String,
  breakfastIncluded: { type: Boolean, default: true },
  availableRooms: Number, perksEn: [String], perksBn: [String],
}, { timestamps: true });

const reviewSchema = new mongoose.Schema({
  hotelSlug: { type: String, index: true },
  guestName: String, guestCountry: String, rating: Number, text: String,
  verified: { type: Boolean, default: false }, date: String,
}, { timestamps: true });

const offerSchema = new mongoose.Schema({
  code: { type: String, unique: true }, pct: Number,
  titleEn: String, titleBn: String, descEn: String, descBn: String,
  minNights: Number, validTill: String, active: { type: Boolean, default: true },
}, { timestamps: true });

const guideSchema = new mongoose.Schema({
  slug: { type: String, unique: true }, citySlug: String,
  titleEn: String, titleBn: String, taglineEn: String, taglineBn: String,
  bestTimeEn: String, bestTimeBn: String,
  attractions: [{ nameEn: String, nameBn: String, distanceKm: Number }],
  image: String, bodyEn: [String], bodyBn: [String],
  published: { type: Boolean, default: true },
}, { timestamps: true });

const contactMessageSchema = new mongoose.Schema({
  name: String, email: String, subject: String, message: String,
  status: { type: String, enum: ['queued', 'replied'], default: 'queued' },
}, { timestamps: true });

export const City = mongoose.models.City || mongoose.model('City', citySchema);
export const Hotel = mongoose.models.Hotel || mongoose.model('Hotel', hotelSchema);
export const Room = mongoose.models.Room || mongoose.model('Room', roomSchema);
export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);
export const Offer = mongoose.models.Offer || mongoose.model('Offer', offerSchema);
export const Guide = mongoose.models.Guide || mongoose.model('Guide', guideSchema);
export const ContactMessage = mongoose.models.ContactMessage
  || mongoose.model('ContactMessage', contactMessageSchema);
