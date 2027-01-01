import { purgeCache } from '@netlify/functions';
import { db, siteUrl, files, json, handler, sameOrigin, body, str, token, Fail } from '../../src/lib/core.mjs';
import { requireUser, normEmail, userKey, getUser, publicUser, makeInvite, INVITE_HOURS } from '../../src/lib/auth.mjs';
import { loadContent, CLEAN, CATEGORIES, SLOTS, DEFAULTS } from '../../src/lib/content.mjs';
import { update } from '../../src/lib/core.mjs';
import { loadCal, saveCal, syncCalendars, readLink, calendarUrl, feedToken, isDay, nyDate, addDays } from '../../src/lib/calendar.mjs';
import { allRequests, okId, alertByEmail } from '../../src/lib/requests.mjs';

const originOf = siteUrl;
const manager = (me) => { if (!me.manager) throw new Fail(403, 'Only a site manager can do that.'); };
const content = (fn) => update('content', DEFAULTS, (c) => { const v = { ...structuredClone(DEFAULTS), ...c }; fn(v); return v; });
const calView = (c) => ({ days: c.days, busy: Object.keys(c.busy), word: c.word, syncedAt: c.syncedAt, links: c.links.map((l) => ({ id: l.id, label: l.label, host: new URL(l.url).hostname, count: (l.days || []).length, error: l.error || '' })) });

// Looks at the file itself, not its name, to confirm it really is a photo.
const kind = (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' ? 'image/webp' : null;

const routes = {
  'GET all': async (req, me) => {
    const [c, cal, reqs, settings] = await Promise.all([loadContent(), loadCal(), allRequests(), db().get('settings', { type: 'json' })]);
    return json({ user: publicUser(me), content: c.data, rev: c.rev, calendar: calView(cal), requests: reqs, settings: { alertEmail: settings?.alertEmail || '' }, categories: CATEGORIES, today: nyDate() });
  },

  'POST section': async (req) => {
    const b = await body(req);
    if (!Object.hasOwn(CLEAN, b.name)) throw new Fail(400, 'Unexpected format.');
    const v = CLEAN[b.name](b.value);
    const c = await content((d) => { d[b.name] = v; });
    return json({ value: c[b.name] });
  },

  'POST upload': async (req) => {
    if (!(req.headers.get('content-type') || '').startsWith('multipart/form-data')) throw new Fail(415, 'Unexpected format.');
    if (Number(req.headers.get('content-length') || 0) > 4_400_000) throw new Fail(413, 'That photo is too large.');
    const f = await req.formData(), big = f.get('large'), small = f.get('small');
    if (!(big instanceof Blob) || !(small instanceof Blob) || big.size > 3_600_000 || small.size > 700_000) throw new Fail(413, 'That photo is too large.');
    const [L, S] = await Promise.all([big, small].map(async (x) => Buffer.from(await x.arrayBuffer())));
    if (!kind(L) || !kind(S)) throw new Fail(415, 'That file isn\'t a photo we can use. Try a JPG or PNG.');
    const r = Math.min(3, Math.max(0.3, Number(f.get('ratio')) || 1)), id = token(12);
    const c = CATEGORIES.includes(f.get('category')) ? f.get('category') : 'Other';
    if ((await loadContent()).data.photos.length >= 300) throw new Fail(400, 'You have 300 photos, which is the most this site can hold. Delete a few first.');
    await Promise.all([files().set(id + '/l', L, { metadata: { type: kind(L) } }), files().set(id + '/s', S, { metadata: { type: kind(S) } })]);
    if (f.get('stage')) { await db().setJSON('staged/' + id, { r, at: Date.now() }); return json({ id, r }); } // waits for Save
    const p = { id, t: str(f.get('title'), 80), c, r, hidden: false };
    await content((d) => { d.photos.unshift(p); });
    return json({ photo: p });
  },

  // Save button on the website editor: everything goes live together, or nothing does.
  'POST publish': async (req) => {
    const b = await body(req), { data: d, rev } = await loadContent();
    if ((b.rev ?? null) !== rev) throw new Fail(409, 'Your website was changed somewhere else since you opened this page. Reload to get the latest version, then make your changes again.');
    if (!Array.isArray(b.photos) || b.photos.length > 300) throw new Fail(400, 'You can have up to 300 photos.');
    const had = new Map(d.photos.map((p) => [p.id, p])), seen = new Set(), fresh = [], photos = [];
    for (const p of b.photos) {
      const id = String(p?.id || ''), old = had.get(id);
      if (seen.has(id) || !CATEGORIES.includes(p?.c)) throw new Fail(400, 'Unexpected format.');
      seen.add(id);
      const st = old ? null : /^[\w-]{16}$/.test(id) && await db().get('staged/' + id, { type: 'json' });
      if (!old && !st) throw new Fail(410, 'A new photo expired before it was saved. Please add it again.');
      if (st) fresh.push(id);
      photos.push({ id, t: str(p.t, 80), c: p.c, r: old ? old.r : st.r, hidden: old ? !!old.hidden : false, ...(p.solo ? { solo: true } : {}) });
    }
    const slots = { ...d.slots };
    for (const k of Object.keys(SLOTS)) if (b.slots?.[k] && seen.has(b.slots[k])) slots[k] = b.slots[k];
    const used = new Set(Object.values(slots)), next = { ...d, slots, photos: photos.filter((p) => !p.solo || used.has(p.id)) };
    for (const k of ['text', 'services']) if (k in b) next[k] = CLEAN[k](b[k]);
    const w = await db().setJSON('content', next, rev ? { onlyIfMatch: rev } : { onlyIfNew: true });
    if (!w.modified) throw new Fail(409, 'Someone else saved at the same moment. Reload to get the latest version.');
    const keep = new Set(next.photos.map((p) => p.id)), gone = [...had.keys(), ...fresh].filter((id) => !keep.has(id) && !id.startsWith('seed-'));
    await Promise.allSettled([...fresh.map((id) => db().delete('staged/' + id)), ...gone.flatMap((id) => [files().delete(id + '/l'), files().delete(id + '/s')])]);
    if (gone.length) try { await purgeCache({ tags: gone.map((id) => 'photo-' + id) }); } catch (e) { console.error('Cache purge failed', e?.message); }
    return json({ ok: true });
  },

  'POST photo': async (req) => {
    const b = await body(req);
    let out;
    await content((d) => {
      const p = d.photos.find((x) => x.id === b.id); if (!p) throw new Fail(404, 'That photo is no longer here.');
      if ('t' in b) p.t = str(b.t, 80);
      if ('c' in b) { if (!CATEGORIES.includes(b.c)) throw new Fail(400, 'Unexpected format.'); p.c = b.c; }
      if ('hidden' in b) p.hidden = !!b.hidden;
      out = p;
    });
    return json({ photo: out });
  },

  'POST order': async (req) => {
    const b = await body(req);
    if (!Array.isArray(b.ids)) throw new Fail(400, 'Unexpected format.');
    const c = await content((d) => { const at = new Map(b.ids.map((id, i) => [id, i])); d.photos = d.photos.map((p, i) => [at.get(p.id) ?? -1, i, p]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]); });
    return json({ photos: c.photos });
  },

  'POST slot': async (req) => {
    const b = await body(req);
    if (!Object.hasOwn(SLOTS, b.slot)) throw new Fail(400, 'Unexpected format.');
    const c = await content((d) => { if (!d.photos.some((p) => p.id === b.id)) throw new Fail(404, 'That photo is no longer here.'); d.slots = { ...d.slots, [b.slot]: b.id }; });
    return json({ slots: c.slots });
  },

  'POST remove-photo': async (req) => {
    const b = await body(req), id = String(b.id || '');
    const c = await content((d) => { if (!d.photos.some((p) => p.id === id)) throw new Fail(404, 'That photo is no longer here.'); d.photos = d.photos.filter((p) => p.id !== id); });
    if (/^[\w-]{16}$/.test(id)) {
      await Promise.all([files().delete(id + '/l'), files().delete(id + '/s')]);
      try { await purgeCache({ tags: ['photo-' + id] }); } catch (e) { console.error('Cache purge failed', e?.message); }
    }
    return json({ photos: c.photos });
  },

  'POST day': async (req) => {
    const b = await body(req);
    if (!Array.isArray(b.days) || !b.days.length || b.days.length > 120 || !b.days.every((d) => isDay(d) && d >= nyDate() && d <= addDays(nyDate(), 1100))) throw new Fail(400, 'Please pick dates from today onward.');
    if (!['open', 'limited', 'booked', 'auto'].includes(b.s)) throw new Fail(400, 'Unexpected format.');
    return json(calView(await saveCal((c) => { for (const d of b.days) if (b.s === 'auto' || (b.s === 'open' && !c.busy[d])) delete c.days[d]; else c.days[d] = { s: b.s, note: str(b.note, 120) }; })));
  },

  'POST connect': async (req) => {
    const b = await body(req), url = calendarUrl(b.url).href, label = str(b.label, 40) || 'My calendar', cal = await loadCal();
    if (cal.links.length >= 5) throw new Fail(400, 'You can connect up to 5 calendars.');
    if (cal.links.some((l) => l.url === url)) throw new Fail(400, 'That calendar is already connected.');
    const days = await readLink(url, cal.word);
    await saveCal((c) => { c.links.push({ id: token(6), label, url, days, okAt: Date.now() }); for (const d of days) c.busy[d] = 1; c.syncedAt = Date.now(); });
    return json(calView(await loadCal()));
  },
  'POST disconnect': async (req) => {
    const b = await body(req);
    return json(calView(await saveCal((c) => { c.links = c.links.filter((l) => l.id !== b.id); c.busy = {}; for (const l of c.links) for (const d of l.days || []) c.busy[d] = 1; })));
  },
  'POST sync': async (req) => {
    const b = await body(req);
    if ('word' in b) await saveCal((c) => { c.word = str(b.word, 40); });
    return json(calView(await syncCalendars()));
  },
  'POST feed': async (req) => { const b = await body(req); return json({ url: `${originOf(req)}/calendar/${await feedToken(!!b.renew)}.ics` }); },

  'POST request': async (req) => {
    const b = await body(req);
    if (!okId(b.id)) throw new Fail(404, 'That request is no longer here.');
    const key = 'request/' + b.id; let out, before;
    await update(key, null, (r) => {
      if (!r) throw new Fail(404, 'That request is no longer here.');
      before = { status: r.status, date: r.date };
      if ('status' in b) { if (!['new', 'replied', 'booked', 'declined'].includes(b.status)) throw new Fail(400, 'Unexpected format.'); r.status = b.status; }
      if ('memo' in b) r.memo = str(b.memo, 2000, { lines: true });
      if ('date' in b) { if (b.date && !isDay(b.date)) throw new Fail(400, 'Please pick a real date.'); r.date = b.date || ''; }
      if (r.status === 'booked' && !r.date) throw new Fail(400, 'Add the event date first, then mark it booked.');
      return out = r;
    });
    // Booking a request closes its date on the website. Undoing it opens the date again.
    const was = before.status === 'booked' && before.date, now = out.status === 'booked' && out.date;
    let cal = null;
    if (was !== now) cal = await saveCal((c) => { if (was && c.days[was]?.req === out.id) delete c.days[was]; if (now) c.days[now] = { s: 'booked', note: `${out.type}, ${out.name}`.slice(0, 120), req: out.id }; });
    return json({ request: out, calendar: cal && calView(cal) });
  },
  'POST remove-request': async (req) => {
    const b = await body(req);
    if (!okId(b.id)) throw new Fail(404, 'That request is no longer here.');
    await db().delete('request/' + b.id);
    return json({ calendar: calView(await saveCal((c) => { for (const [d, v] of Object.entries(c.days)) if (v.req === b.id) delete c.days[d]; })) });
  },

  'POST alert': async (req) => {
    const b = await body(req), e = b.email ? normEmail(b.email) : '';
    if (e && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(e)) throw new Fail(400, 'Please add a valid email.');
    await db().setJSON('settings', { alertEmail: e });
    if (!e) return json({ alertEmail: '', sent: null });
    let sent = { ok: false, message: '' }; try { sent = await alertByEmail(e, originOf(req), true); } catch { /* reported below */ }
    return json({ alertEmail: e, sent });
  },

  'GET people': async (req, me) => {
    manager(me);
    const { blobs } = await db().list({ prefix: 'user/' });
    const us = (await Promise.all(blobs.map((b) => db().get(b.key, { type: 'json' })))).filter(Boolean);
    return json({ people: us.map((u) => ({ ...publicUser(u), seen: u.seen || 0 })) });
  },
  'POST invite': async (req, me) => {
    manager(me);
    const b = await body(req), email = normEmail(b.email), name = str(b.name, 60), old = await getUser(email);
    if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)) throw new Fail(400, 'Please add a valid email.');
    if (!old && !name) throw new Fail(400, 'Please add a name.');
    const t = await makeInvite({ email, name: old?.name || name, manager: !!b.manager, kind: old ? 'reset' : 'invite' });
    return json({ url: `${originOf(req)}/portal/#invite=${t}`, hours: INVITE_HOURS, reset: !!old });
  },
  'POST remove-person': async (req, me) => {
    manager(me);
    const b = await body(req), email = normEmail(b.email);
    if (email === me.email) throw new Fail(400, 'You can\'t remove yourself.');
    await db().delete(userKey(email));
    return json({ ok: true });
  }
};

export default handler(async (req) => {
  const key = req.method + ' ' + new URL(req.url).pathname.split('/').pop();
  const me = await requireUser(req); // nothing below runs for anyone who isn't signed in
  if (req.method !== 'GET') sameOrigin(req);
  if (!Object.hasOwn(routes, key)) throw new Fail(404, 'Not found.');
  return routes[key](req, me);
});
export const config = { path: '/api/admin/:action' };
