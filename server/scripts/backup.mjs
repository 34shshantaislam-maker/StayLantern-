// Write a JSON backup of every collection to a file.
// Usage: node scripts/backup.mjs [output-path]
// With MONGODB_URI set it backs up MongoDB; without it, the in-memory store
// of this process is empty, so run it against the deployed API instead:
//   curl -H "x-admin-token: $ADMIN_TOKEN" https://<api>/api/admin/backup -o backup.json
import { writeFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { memoryStore, mongoStore } from '../src/store.js';
import { buildBackup } from '../src/security.js';

const out = process.argv[2] || `staylantern-backup-${new Date().toISOString().slice(0, 10)}.json`;
let store = memoryStore();
if (process.env.MONGODB_URI) {
  await mongoose.connect(process.env.MONGODB_URI);
  store = mongoStore();
} else {
  console.warn('MONGODB_URI not set: backing up an empty in-memory store. '
    + 'For real data use the /api/admin/backup endpoint on the deployed API.');
}
const backup = await buildBackup(store);
writeFileSync(out, JSON.stringify(backup, null, 2));
console.log(`backup written: ${out}`, backup.counts);
await mongoose.disconnect().catch(() => {});
