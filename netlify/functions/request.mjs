import { db, siteUrl, json, handler, sameOrigin, body, str, ipOf, tooMany, Fail } from '../../src/lib/core.mjs';
import { loadCal, availability, isDay, nyDate, addDays } from '../../src/lib/calendar.mjs';
import { newId, alertByEmail } from '../../src/lib/requests.mjs';

const TYPES = ['Nikkah', 'Reception', 'Mehndi / Dholki', 'Walima', 'Baraat', 'Engagement', 'Bridal Shower', 'Other event'];
const one = (v, opts, d = '') => opts.includes(v) ? v : d;

export default handler(async (req, context) => {
  if (req.method !== 'POST') throw new Fail(405, 'Not allowed.');
  sameOrigin(req);
  const b = await body(req, 12_000);
  if (b.website) return json({ ok: true, ref: 'MH' }); // hidden field that only bots fill in
  const card = b.from === 'card';
  const date = b.date ? String(b.date) : '';
  if (!card && !date) throw new Fail(400, 'Pick your event date in the calendar first.');
  if (date && (!isDay(date) || date < nyDate() || date > addDays(nyDate(), 1100))) throw new Fail(400, 'Please pick a date from today onward.');
  const name = str(b.name, 80), email = str(b.email, 120), phone = str(b.phone, 40);
  if (!name) throw new Fail(400, 'Please add your name.');
  if (email && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)) throw new Fail(400, 'Please add a valid email.');
  if (phone && !/^[+()\d\s.x-]{7,}$/i.test(phone)) throw new Fail(400, 'Please check the phone number.');
  if (!email && !(card && phone)) throw new Fail(400, 'Please add a way to reach you.');
  if (await tooMany('request:' + ipOf(req, context), 8, 60)) throw new Fail(429, 'You\'ve sent several requests already. Message us on Instagram and we\'ll help.');
  const cal = await loadCal(), taken = date && availability(cal)[date] === 'booked';
  if (taken && !card) throw new Fail(409, 'That date was just booked. Please choose another.');

  const r = {
    id: newId(), at: Date.now(), status: 'new', from: card ? 'Digital card' : 'Website', date, clash: !!taken,
    type: card ? str(b.type, 120) || 'Event' : one(b.type, TYPES, 'Other event'),
    guests: str(String(b.guests ?? ''), 20), look: one(b.look, ['Classic', 'Signature', 'Couture']), region: str(b.region, 40), venue: str(b.venue, 120),
    name, email, phone, pref: one(b.pref, ['Instagram DM', 'Phone call', 'Email']), instagram: str(b.instagram, 40).replace(/^@/, ''), notes: str(b.notes, 1500, { lines: true }), memo: ''
  };
  await db().setJSON('request/' + r.id, r, { onlyIfNew: true });
  const s = await db().get('settings', { type: 'json' });
  if (s?.alertEmail) {
    const job = alertByEmail(s.alertEmail, siteUrl(req)).then((x) => { if (!x.ok) console.error('Alert email not accepted:', x.message); }).catch(console.error);
    if (context?.waitUntil) context.waitUntil(job);
  }
  return json({ ok: true, ref: 'MH-' + r.id.slice(-5).replace(/[^a-z0-9]/gi, 'X').toUpperCase() });
});
export const config = { path: '/api/request', rateLimit: { windowSize: 60, windowLimit: 10, aggregateBy: ['ip', 'domain'] } };
