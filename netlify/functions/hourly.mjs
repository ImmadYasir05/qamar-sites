import { db, files } from '../../src/lib/core.mjs';
import { syncCalendars } from '../../src/lib/calendar.mjs';
// Every hour: re-read connected calendars and clear out expired logins and links.
export default async () => {
  await syncCalendars().catch(console.error);
  const s = db(), now = Date.now(), end = now + 15000;
  for (const b of (await s.list({ prefix: 'staged/' })).blobs) { // photos picked in the editor but never saved
    const v = await s.get(b.key, { type: 'json' }), id = b.key.slice(7);
    if (v && v.at < now - 864e5) { await Promise.all([files().delete(id + '/l'), files().delete(id + '/s')]); await s.delete(b.key); }
  }
  for (const prefix of ['session/', 'invite/', 'limit/']) for (const b of (await s.list({ prefix })).blobs) {
    if (Date.now() > end) return;
    const v = await s.get(b.key, { type: 'json' }); if (v && (v.exp || v.until) < now) await s.delete(b.key);
  }
};
export const config = { schedule: '23 * * * *' };
