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

// ---- Account, booking, payment and request records ----
const userSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  name: String, email: { type: String, unique: true, index: true }, phone: String,
  passwordHash: String, provider: { type: String, enum: ['email', 'google', 'facebook'], default: 'email' },
  providerId: String, lang: { type: String, enum: ['en', 'bn'], default: 'en' },
  role: { type: String, enum: ['guest', 'admin', 'manager', 'support', 'hotel-manager'], default: 'guest' },
  hotelSlugs: [String], // assigned hotels for hotel-manager
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  userId: { type: String, index: true }, guestName: String,
  guestEmail: { type: String, index: true }, guestPhone: String,
  hotelSlug: { type: String, index: true }, roomType: String, roomId: String,
  checkin: String, checkout: String, nights: Number, guests: Number, roomsCount: Number,
  pricePerNightUsd: Number, subtotalUsd: Number, couponCode: String, discountUsd: Number,
  totalUsd: Number, taxIncludedUsd: Number, advanceUsd: Number, dueAtCheckinUsd: Number,
  status: { type: String, enum: ['pending_payment', 'confirmed', 'cancelled', 'completed'], default: 'pending_payment', index: true },
  paymentStatus: { type: String, enum: ['unpaid', 'pending_verification', 'verified', 'rejected'], default: 'unpaid' },
  lang: String, specialRequests: String, waitlistId: String, holdUntil: String,
  cancelledAt: String, refundUsd: Number,
  refundStatus: { type: String, enum: ['none', 'pending', 'paid'], default: 'none' },
}, { timestamps: true });

const paymentSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  bookingId: { type: String, index: true }, userId: String, guestEmail: String,
  method: { type: String, enum: ['card', 'bkash'] },
  amountUsd: Number, amountBdt: Number, txnId: { type: String, index: true },
  payerRef: String,
  status: { type: String, enum: ['pending_verification', 'verified', 'rejected'], default: 'pending_verification', index: true },
  verifiedBy: String, verifiedAt: String, rejectReason: String,
}, { timestamps: true });

const waitlistSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  userId: String, guestName: String, guestEmail: { type: String, index: true }, guestPhone: String,
  hotelSlug: { type: String, index: true }, roomType: String,
  checkin: String, checkout: String, guests: Number, roomsCount: Number, lang: String,
  status: { type: String, enum: ['waiting', 'promoted', 'cancelled', 'expired'], default: 'waiting', index: true },
  promotedBookingId: String,
}, { timestamps: true });

const wishlistSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  userId: { type: String, unique: true, index: true }, hotelSlugs: [String],
}, { timestamps: true });

const userReviewSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  bookingId: { type: String, unique: true, index: true }, userId: String,
  hotelSlug: { type: String, index: true }, guestName: String, guestCountry: String,
  rating: Number, text: String, verified: { type: Boolean, default: true }, date: String,
}, { timestamps: true });

const emailQueueSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  to: { type: String, index: true }, lang: String, template: String,
  subject: String, body: String, relatedId: String,
  status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued', index: true },
  note: String, sentAt: String,
}, { timestamps: true });

const specialRequestSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  kind: { type: String, enum: ['corporate', 'wedding'], index: true },
  userId: String, name: String, email: { type: String, index: true }, phone: String,
  company: String, eventType: String, citySlug: String, hotelSlug: String,
  date: String, guests: Number, roomsCount: Number, budgetUsd: Number,
  details: String, lang: String,
  status: { type: String, enum: ['new', 'quoted', 'confirmed', 'closed'], default: 'new', index: true },
}, { timestamps: true });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
export const WaitlistEntry = mongoose.models.WaitlistEntry || mongoose.model('WaitlistEntry', waitlistSchema);
export const Wishlist = mongoose.models.Wishlist || mongoose.model('Wishlist', wishlistSchema);
export const UserReview = mongoose.models.UserReview || mongoose.model('UserReview', userReviewSchema);
export const EmailQueue = mongoose.models.EmailQueue || mongoose.model('EmailQueue', emailQueueSchema);
export const SpecialRequest = mongoose.models.SpecialRequest || mongoose.model('SpecialRequest', specialRequestSchema);

const catalogOverrideSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true }, // city:<slug> | hotel:<slug> | room:<roomId>
  live: Boolean, priceUsd: Number, discountPct: Number, availableRooms: Number,
  taglineEn: String, taglineBn: String, updatedAt: String,
}, { timestamps: true });
export const CatalogOverride = mongoose.models.CatalogOverride
  || mongoose.model('CatalogOverride', catalogOverrideSchema);

const staffInviteSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  email: { type: String, index: true },
  role: { type: String, enum: ['admin', 'manager', 'support', 'hotel-manager'] },
  hotelSlugs: [String],
  status: { type: String, enum: ['invited', 'claimed', 'revoked'], default: 'invited', index: true },
  invitedBy: String, claimedAt: String, createdAt: String,
}, { timestamps: true });
export const StaffInvite = mongoose.models.StaffInvite
  || mongoose.model('StaffInvite', staffInviteSchema);

const managedOfferSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  code: { type: String, unique: true, index: true },
  type: { type: String, enum: ['coupon', 'seasonal', 'early-bird', 'loyalty'], default: 'coupon' },
  pct: Number, titleEn: String, titleBn: String, descEn: String, descBn: String,
  minNights: Number, validFrom: String, validTill: String,
  maxDiscountUsd: Number, usageLimit: Number, usedCount: Number,
  active: { type: Boolean, default: true },
  citySlug: String, hotelSlug: String, country: String, roomTypes: [String],
  earlyBirdDays: Number, loyaltyMinBookings: Number, weekendOnly: Boolean,
  createdAt: String,
}, { timestamps: true });
export const ManagedOffer = mongoose.models.ManagedOffer
  || mongoose.model('ManagedOffer', managedOfferSchema);

const chatThreadSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  guestName: String, guestEmail: { type: String, index: true }, userId: String,
  lang: { type: String, enum: ['en', 'bn'], default: 'en' },
  status: { type: String, enum: ['open', 'closed'], default: 'open', index: true },
  guestTokenHash: String, unreadStaff: Number, unreadGuest: Number,
  lastMessageAt: String, createdAt: String,
}, { timestamps: true });
export const ChatThread = mongoose.models.ChatThread
  || mongoose.model('ChatThread', chatThreadSchema);

const chatMessageSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  threadId: { type: String, index: true },
  sender: { type: String, enum: ['guest', 'staff'] },
  senderName: String, body: String, createdAt: String,
}, { timestamps: true });
export const ChatMessage = mongoose.models.ChatMessage
  || mongoose.model('ChatMessage', chatMessageSchema);

const managedGuideSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  slug: { type: String, unique: true, index: true }, citySlug: String,
  titleEn: String, titleBn: String, taglineEn: String, taglineBn: String,
  bestTimeEn: String, bestTimeBn: String,
  attractions: [{ nameEn: String, nameBn: String, distanceKm: Number }],
  image: String, bodyEn: [String], bodyBn: [String],
  status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
  updatedAt: String,
}, { timestamps: true });
export const ManagedGuide = mongoose.models.ManagedGuide
  || mongoose.model('ManagedGuide', managedGuideSchema);

const activityLogSchema = new mongoose.Schema({
  id: { type: String, unique: true, index: true },
  actor: String, role: String, action: { type: String, index: true },
  method: String, path: String, status: Number, ip: String, createdAt: String,
}, { timestamps: true });
export const ActivityLog = mongoose.models.ActivityLog
  || mongoose.model('ActivityLog', activityLogSchema);
