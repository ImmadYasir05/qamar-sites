import ICAL from 'ical.js';
import { db, token, update, Fail } from './core.mjs';

const TZ = 'America/New_York';
export const BLANK = { days: {}, links: [], word: '', busy: {}, syncedAt: 0, feed: null };
export const loadCal = async () => ({ ...structuredClone(BLANK), ...(await db().get('calendar', { type: 'json' }) || {}) });
export const saveCal = (fn) => update('calendar', BLANK, (c) => { const v = { ...structuredClone(BLANK), ...c }; return fn(v) || v; });

const nyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
export const nyDate = (d = new Date()) => nyFmt.format(d);
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(new Date(s + 'T12:00:00Z')) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s;

// What visitors see: only the day and whether it is taken. Never why.
export function availability(cal) {
  const today = nyDate(), out = {};
  for (const d of Object.keys(cal.busy)) if (d >= today) out[d] = 'booked';
  for (const [d, v] of Object.entries(cal.days)) if (d >= today) { if (v.s === 'open') delete out[d]; else out[d] = v.s; }
  return out;
}

// Only real calendar services can be connected. Stops the server being pointed anywhere else.
const HOSTS = [/^calendar\.google\.com$/, /^([a-z0-9-]+\.)?icloud\.com$/, /^outlook\.(live|office|office365)\.com$/];
export function calendarUrl(v) {
  let u; try { u = new URL(String(v || '').trim().replace(/^webcals?:/i, 'https:')); } catch { throw new Fail(400, 'That doesn\'t look like a calendar link. Copy the whole link and try again.'); }
  if (u.protocol !== 'https:' || u.port || u.username || u.password || !HOSTS.some((h) => h.test(u.hostname))) throw new Fail(400, 'Use a link from Google Calendar, iCloud or Outlook.');
  return u;
}
async function fetchIcs(url) {
  let u = calendarUrl(url);
  for (let hop = 0; hop < 4; hop++) {
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { Accept: 'text/calendar' } });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = calendarUrl(new URL(r.headers.get('location'), u).href); continue; }
    if (!r.ok) throw new Fail(400, 'That calendar didn\'t answer. Check that the link is the secret iCal link.');
    let size = 0; const parts = [];
    for await (const c of r.body) { size += c.length; if (size > 5e6) throw new Fail(400, 'That calendar is too large to read.'); parts.push(c); }
    const t = Buffer.concat(parts).toString('utf8');
    if (!t.includes('BEGIN:VCALENDAR')) throw new Fail(400, 'That link isn\'t a calendar. Use the one ending in .ics.');
    return t;
  }
  throw new Fail(400, 'That calendar link keeps redirecting.');
}

const dayOf = (t) => {
  if (t.isDate) return t.toString().slice(0, 10);
  return t.zone === ICAL.Timezone.utcTimezone ? nyDate(t.toJSDate()) : t.toString().slice(0, 10);
};
export function busyDays(ics, word = '', from = nyDate(), to = addDays(from, 760)) {
  const comp = new ICAL.Component(ICAL.parse(ics)), out = {}, started = Date.now();
  for (const z of comp.getAllSubcomponents('vtimezone')) try { ICAL.TimezoneService.register(z); } catch { /* unknown zone: read as written */ }
  const events = comp.getAllSubcomponents('vevent').map((v) => new ICAL.Event(v));
  const moved = new Map();
  for (const e of events) if (e.isRecurrenceException()) { if (!moved.has(e.uid)) moved.set(e.uid, []); moved.get(e.uid).push(e); }
  const match = (e) => !word || String(e.summary || '').toLowerCase().includes(word.toLowerCase());
  const free = (e) => String(e.component.getFirstPropertyValue('transp') || '').toUpperCase() === 'TRANSPARENT' || String(e.component.getFirstPropertyValue('status') || '').toUpperCase() === 'CANCELLED';
  const mark = (e, start, end) => {
    if (!match(e) || free(e) || !start) return;
    const first = dayOf(start); let last = end ? dayOf(end) : first;
    // An all-day event ends the morning after. A party that runs past midnight still belongs to its first day.
    if (last > first && (start.isDate || (end.hour ?? 0) < 6)) last = addDays(last, -1);
    for (let d = first, n = 0; d <= last && n < 400; d = addDays(d, 1), n++) if (d >= from && d <= to) out[d] = 1;
  };
  for (const e of events) {
    if (e.isRecurrenceException()) { if (!events.some((m) => m.uid === e.uid && !m.isRecurrenceException())) mark(e, e.startDate, e.endDate); continue; }
    if (!e.isRecurring()) { mark(e, e.startDate, e.endDate); continue; }
    for (const x of moved.get(e.uid) || []) e.relateException(x);
    const it = e.iterator(); let t, n = 0;
    while ((t = it.next()) && n++ < 20000 && Date.now() - started < 6000) {
      if (dayOf(t) > to) break;
      if (dayOf(t) < addDays(from, -40)) continue;
      const o = e.getOccurrenceDetails(t); mark(o.item, o.startDate, o.endDate);
    }
  }
  return out;
}

export async function syncCalendars() {
  const cal = await loadCal();
  if (!cal.links.length) return cal;
  const got = await Promise.all(cal.links.map(async (l) => {
    try { return { id: l.id, days: busyDays(await fetchIcs(l.url), cal.word) }; }
    catch (e) { return { id: l.id, error: e instanceof Fail ? e.message : 'Couldn\'t read this calendar just now.' }; }
  }));
  return saveCal((c) => {
    const busy = {};
    for (const l of c.links) {
      const g = got.find((x) => x.id === l.id);
      // If a calendar can't be reached, keep its last known dates instead of opening them up.
      if (g?.days) { l.days = Object.keys(g.days); l.error = ''; l.okAt = Date.now(); } else if (g) l.error = g.error;
      for (const d of l.days || []) busy[d] = 1;
    }
    c.busy = busy; c.syncedAt = Date.now();
  });
}
export async function readLink(url, word) { const u = calendarUrl(url); return Object.keys(busyDays(await fetchIcs(u.href), word)); }

export async function feedToken(renew) {
  const c = await saveCal((v) => { if (!v.feed || renew) v.feed = token(); });
  return c.feed;
}

const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const fold = (l) => { const out = []; let b = Buffer.from(l); while (b.length > 73) { let n = 73; while ((b[n] & 0xc0) === 0x80) n--; out.push(b.subarray(0, n).toString()); b = Buffer.concat([Buffer.from(' '), b.subarray(n)]); } out.push(b.toString()); return out.join('\r\n'); };
export function buildFeed(requests, origin) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Events by M and H//Bookings//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:M and H bookings', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  for (const r of requests) {
    if (!r.date || r.status === 'declined') continue;
    const c = (s) => s.replaceAll('-', ''), booked = r.status === 'booked';
    L.push('BEGIN:VEVENT', `UID:${r.id}@mandhevents`, `DTSTAMP:${new Date(r.at).toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${c(r.date)}`, `DTEND;VALUE=DATE:${c(addDays(r.date, 1))}`,
      `SUMMARY:${esc(`${booked ? 'Booked' : 'Request'}: ${r.type}, ${r.name}`)}`, `STATUS:${booked ? 'CONFIRMED' : 'TENTATIVE'}`, `TRANSP:${booked ? 'OPAQUE' : 'TRANSPARENT'}`,
      `LOCATION:${esc([r.venue, r.region].filter(Boolean).join(', '))}`, `DESCRIPTION:${esc([`Guests: ${r.guests}`, r.look && `Look: ${r.look}`, r.phone && `Phone: ${r.phone}`, r.email && `Email: ${r.email}`, r.notes, `${origin}/portal/`].filter(Boolean).join('\n'))}`, 'END:VEVENT');
  }
  L.push('END:VCALENDAR', '');
  return L.map(fold).join('\r\n');
}
