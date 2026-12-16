// Data store for account/booking records.
// With MONGODB_URI the records live in MongoDB (see models.js); without it an
// in-memory store keeps the API fully working for local development and tests.
// The public catalog (cities/hotels/rooms) always comes from shared/seed.js.
import {
  User, Booking, Payment, WaitlistEntry, Wishlist, UserReview, EmailQueue, SpecialRequest,
  CatalogOverride, StaffInvite, ManagedOffer, ChatThread, ChatMessage, ManagedGuide, ActivityLog,
} from './models.js';

export const COLLECTIONS = [
  'users', 'bookings', 'payments', 'waitlist', 'wishlists', 'reviews', 'emails', 'requests',
  'catalogOverrides', 'staffInvites', 'offers', 'chatThreads', 'chatMessages', 'guides', 'activityLog',
];

const MONGO_MODELS = {
  users: User, bookings: Booking, payments: Payment, waitlist: WaitlistEntry,
  wishlists: Wishlist, reviews: UserReview, emails: EmailQueue, requests: SpecialRequest,
  catalogOverrides: CatalogOverride, staffInvites: StaffInvite, offers: ManagedOffer,
  chatThreads: ChatThread, chatMessages: ChatMessage, guides: ManagedGuide,
  activityLog: ActivityLog,
};

const clean = (doc) => {
  if (!doc) return null;
  const { _id, __v, ...rest } = doc;
  return rest;
};

export function memoryStore() {
  const data = Object.fromEntries(COLLECTIONS.map((c) => [c, []]));
  return {
    kind: 'memory',
    data,
    async insert(coll, doc) { data[coll].push({ ...doc }); return { ...doc }; },
    async find(coll, pred = () => true) { return data[coll].filter(pred).map((d) => ({ ...d })); },
    async findOne(coll, pred) { const d = data[coll].find(pred); return d ? { ...d } : null; },
    async update(coll, id, patch) {
      const d = data[coll].find((x) => x.id === id);
      if (!d) return null;
      Object.assign(d, patch);
      return { ...d };
    },
    async remove(coll, id) {
      const i = data[coll].findIndex((x) => x.id === id);
      if (i >= 0) data[coll].splice(i, 1);
      return i >= 0;
    },
  };
}

export function mongoStore() {
  return {
    kind: 'mongodb',
    async insert(coll, doc) { return clean((await MONGO_MODELS[coll].create(doc)).toObject()); },
    async find(coll, filter = {}) {
      const query = typeof filter === 'function' ? {} : filter;
      const rows = (await MONGO_MODELS[coll].find(query).lean()).map(clean);
      return typeof filter === 'function' ? rows.filter(filter) : rows;
    },
    async findOne(coll, filter) {
      if (typeof filter === 'function') return (await this.find(coll, filter))[0] || null;
      return clean(await MONGO_MODELS[coll].findOne(filter).lean());
    },
    async update(coll, id, patch) {
      return clean(await MONGO_MODELS[coll].findOneAndUpdate(
        { id }, { $set: patch }, { new: true },
      ).lean());
    },
    async remove(coll, id) {
      const r = await MONGO_MODELS[coll].deleteOne({ id });
      return r.deletedCount > 0;
    },
  };
}
