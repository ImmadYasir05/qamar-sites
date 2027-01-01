// Attacks the running local server and checks that the right things are refused. Run dev/server.mjs first, on empty storage.
import { readFileSync } from 'node:fs';
const B = process.env.BASE || 'http://localhost:8888'; let pass = 0, fail = 0;
const ok = (c, n, x) => { c ? pass++ : (fail++, console.log('FAIL', n, x ?? '')); };
const call = async (p, d, { cookie, ip = '10.0.0.1', origin = B, method, type = 'application/json', raw } = {}) => {
  const h = { 'x-test-ip': ip }; if (cookie) h.cookie = cookie; if (origin) h.origin = origin; if (d !== undefined && !raw && type) h['content-type'] = type;
  const r = await fetch(B + p, { method: method || (d === undefined ? 'GET' : 'POST'), headers: h, body: d === undefined ? undefined : raw ? d : JSON.stringify(d), redirect: 'manual' });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t, h: r.headers, c: (r.headers.get('set-cookie') || '').split(';')[0] };
};
const page = async () => JSON.parse(/id="data">(.*?)<\/script>/s.exec((await call('/')).t)[1]);
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), PW = 'velvet lantern orchard', PW2 = 'marigold river staircase';
const KEY = 'local-setup-key-for-testing-only';

// accounts
ok((await call('/api/auth/setup', { key: 'x', name: 'A', email: 'a@b.co', password: PW })).s === 403, 'bad setup key');
ok((await call('/api/auth/setup', { key: KEY, name: 'A', email: 'a@b.co', password: 'short' })).s === 400, 'weak password');
const race = await Promise.all([1, 2, 3].map((i) => call('/api/auth/setup', { key: KEY, name: 'Agency', email: `dev${i}@agency.co`, password: PW })));
ok(race.filter((r) => r.s === 200).length === 1, 'setup link works once only', race.map((r) => r.s)); const me = race.find((r) => r.s === 200), meMail = me.j.user.email;
ok(/HttpOnly; Secure; SameSite=Strict/.test(me.h.get('set-cookie')), 'cookie flags');
ok((await call('/api/auth/setup', { key: KEY, name: 'B', email: 'b@b.co', password: PW })).s === 410, 'setup reuse');
const A = { cookie: me.c };
// every admin route refuses strangers and other websites
const src = readFileSync('netlify/functions/admin.mjs', 'utf8'), routes = [...src.matchAll(/^  '(GET|POST) ([\w-]+)'/gm)].map((m) => [m[1], m[2]]);
ok(routes.length > 15, 'found routes', routes.length);
for (const [m, r] of routes) { ok((await call('/api/admin/' + r, m === 'POST' ? {} : undefined, {})).s === 401, 'stranger ' + r); if (m === 'POST') { ok((await call('/api/admin/' + r, {}, { ...A, origin: 'https://evil.example' })).s === 403, 'other site ' + r); ok((await call('/api/admin/' + r, {}, { ...A, origin: null })).s === 403, 'no origin ' + r); } }
for (const r of ['constructor', '__proto__', 'toString']) ok((await call('/api/admin/' + r, {}, A)).s === 404, 'odd route ' + r);
ok((await call('/api/auth/constructor', {})).s === 404, 'odd auth route');
ok((await call('/api/admin/all', undefined, { cookie: me.c.slice(0, -2) + 'zz' })).s === 401, 'forged cookie');
// invites
const inv = await call('/api/admin/invite', { email: 'Owner@Shop.co', name: 'Owner' }, A), tok = inv.j.url.split('invite=')[1];
ok((await call('/api/auth/invite', { token: tok })).j.email === 'owner@shop.co', 'invite readable');
const acc = await Promise.all([1, 2].map(() => call('/api/auth/accept', { token: tok, password: PW2 }))); ok(acc.filter((r) => r.s === 200).length === 1, 'invite works once', acc.map((r) => r.s));
const O = { cookie: acc.find((r) => r.s === 200).c };
ok((await call('/api/admin/all', undefined, O)).j.user.manager === false, 'owner is not a manager');
for (const r of ['invite', 'remove-person']) ok((await call('/api/admin/' + r, { email: meMail }, O)).s === 403, 'owner cannot ' + r); ok((await call('/api/admin/people', undefined, O)).s === 403, 'owner cannot list people');
ok(!/hash|salt|epoch/.test((await call('/api/admin/people', undefined, A)).t + (await call('/api/admin/all', undefined, A)).t), 'no password data leaves the server');
// sign in limits
ok((await call('/api/auth/login', { email: 'OWNER@shop.co', password: PW2 }, { ip: '10.9.9.9' })).s === 200, 'login');
const tries = []; for (let i = 0; i < 8; i++) tries.push((await call('/api/auth/login', { email: 'owner@shop.co', password: 'nope' + i }, { ip: '10.0.0.7' })).s); ok(tries[0] === 401 && tries[7] === 429, 'guessing gets blocked', tries);
ok((await call('/api/auth/login', { email: 'owner@shop.co', password: PW2 }, { ip: '10.0.0.8' })).s === 200, 'real owner still gets in');
// requests
const good = { from: 'site', date: day(40), type: 'Nikkah', guests: '200', look: 'Signature', region: 'Virginia', name: 'Sana <img src=x onerror=alert(1)>', email: 'sana@example.com', phone: '', pref: 'Email', notes: 'Line one\nline two; "quoted", \\ done' };
const rq = await call('/api/request', good); ok(rq.s === 200 && /^MH-/.test(rq.j.ref), 'request saved', rq.t);
ok((await call('/api/request', good, { origin: 'https://evil.example' })).s === 403, 'request from other site');
ok((await call('/api/request', { ...good, date: '2020-01-01' }, { ip: '1' })).s === 400, 'past date'); ok((await call('/api/request', { ...good, date: '2027-02-31' }, { ip: '1' })).s === 400, 'impossible date'); ok((await call('/api/request', { ...good, email: 'x' }, { ip: '1' })).s === 400, 'bad email');
ok((await call('/api/request', { ...good, notes: 'x'.repeat(20000) }, { ip: '1' })).s === 413, 'huge request'); ok((await call('/api/request', { ...good, website: 'spam' }, { ip: '2' })).s === 200, 'bot is fooled');
let all = (await call('/api/admin/all', undefined, O)).j; ok(all.requests.length === 1 && all.requests[0].notes.includes('\nline two'), 'one request stored', all.requests.length); const id = all.requests[0].id;
const spam = []; for (let i = 0; i < 10; i++) spam.push((await call('/api/request', { ...good, name: 'S' + i }, { ip: '66' })).s); ok(spam.at(-1) === 429, 'request flood blocked', spam);
ok(!(await call('/')).t.includes('sana@example'), 'customer details never on the public page');
// booking closes the date
await call('/api/admin/request', { id, status: 'booked' }, O); ok((await page()).dates[good.date] === 'booked', 'booked date shows');
ok((await call('/api/request', good, { ip: '3' })).s === 409, 'cannot request a booked date'); const cardR = await call('/api/request', { ...good, from: 'card', email: '', phone: '703 555 0100', type: 'Nikkah and Mehndi' }, { ip: '3' }); ok(cardR.s === 200, 'card request accepted with phone', cardR.t);
await call('/api/admin/request', { id, date: day(41) }, O); let p = await page(); ok(!p.dates[good.date] && p.dates[day(41)] === 'booked', 'moving a booking moves the block'); await call('/api/admin/request', { id, status: 'declined' }, O); ok(!(await page()).dates[day(41)], 'undoing opens it');
await call('/api/admin/request', { id, status: 'booked' }, O);
ok((await call('/api/admin/day', { days: [day(50), day(51)], s: 'limited', note: 'secret note' }, O)).s === 200, 'set days'); p = await page(); ok(p.dates[day(50)] === 'limited' && !JSON.stringify(p).includes('secret note'), 'notes stay private');
ok((await call('/api/admin/day', { days: ['__proto__'], s: 'booked' }, O)).s === 400, 'odd day');
// calendar links only go to real calendar services
for (const u of ['http://calendar.google.com/x', 'https://localhost/x', 'https://169.254.169.254/latest', 'https://calendar.google.com.evil.co/x', 'https://calendar.google.com@evil.co/x', 'file:///etc/passwd', 'https://evil.co/#calendar.google.com', 'https://calendar.google.com:8443/a']) ok((await call('/api/admin/connect', { url: u }, O)).s === 400, 'blocked ' + u);
const f1 = (await call('/api/admin/feed', {}, O)).j.url, ics = await call(new URL(f1).pathname); ok(ics.s === 200 && ics.t.includes('SUMMARY:Booked: Nikkah') && ics.t.split('\r\n').every((l) => Buffer.byteLength(l) <= 75), 'feed works'); ok(ics.t.includes('line two\\; \\"') || ics.t.replace(/\r\n /g, '').includes('line two\\; "quoted"\\, \\\\ done'), 'feed escaping');
ok((await call('/calendar/wrong.ics')).s === 404, 'feed guess'); await call('/api/admin/feed', { renew: true }, O); ok((await call(new URL(f1).pathname)).s === 404, 'old feed link dies');
// photos
const jpg = readFileSync('public/photos/00.jpg'), up = (l, s, o = O, extra = {}) => { const f = new FormData(); f.set('large', new Blob([l]), 'a.jpg'); f.set('small', new Blob([s]), 'b.jpg'); f.set('ratio', '0.83'); f.set('category', 'Reception'); for (const k in extra) f.set(k, extra[k]); return call('/api/admin/upload', f, { ...o, raw: true }); };
ok((await up(jpg, jpg, {})).s === 401, 'stranger upload'); ok((await up('<script>alert(1)</script>', jpg)).s === 415, 'fake photo'); ok((await up('<svg onload=alert(1)>', '<svg>')).s === 415, 'svg'); ok((await up(Buffer.concat([jpg, Buffer.alloc(3.7e6)]), jpg)).s === 413, 'too big');
const u1 = await up(jpg, jpg, O, { title: '</script><script>alert(1)</script>' }); ok(u1.s === 200, 'upload', u1.t); const pid = u1.j.photo.id;
const im = await call(`/media/${pid}/s`); ok(im.s === 200 && im.h.get('content-type') === 'image/jpeg' && im.h.get('x-content-type-options') === 'nosniff', 'photo serves'); ok(!(await call('/')).t.includes('<script>alert(1)'), 'title cannot inject code'); ok((await page()).photos[0].s === `/media/${pid}/s`, 'photo is live first');
for (const x of ['/media/../../x', '/media/aaaaaaaaaaaaaaaa', '/media/..%2f..%2fx']) ok((await call(x)).s === 404, 'media ' + x);
await call('/api/admin/photo', { id: pid, hidden: true }, O); ok((await page()).photos[0].s !== `/media/${pid}/s`, 'hidden photo leaves'); await call('/api/admin/photo', { id: pid, hidden: false }, O); await call('/api/admin/slot', { slot: 'studio', id: pid }, O); ok((await page()).studio === `/media/${pid}`, 'slot'); await call('/api/admin/remove-photo', { id: pid }, O); p = await page(); ok(p.studio && p.studio !== `/media/${pid}` && (await call('/media/' + pid)).s === 404, 'deleted photo is gone');
const many = await Promise.all([1, 2, 3, 4].map(() => up(jpg, jpg))); ok(many.every((r) => r.s === 200) && (await page()).photos.length === 20, 'uploads at the same time are all kept', many.map((r) => r.s)); for (const r of many) await call('/api/admin/remove-photo', { id: r.j.photo.id }, O);
// text
for (const [name, value] of [['text', { lead: '' }], ['faqs', 'x'], ['services', []], ['photos', []], ['__proto__', {}], ['slots', {}]]) ok((await call('/api/admin/section', { name, value }, O)).s === 400, 'bad section ' + name);
ok((await call('/api/admin/section', { name: 'text', value: { lead: '%DATA% </script><b>x', about1: '%ABOUT2%', about2: '' } }, O)).s === 200, 'text'); const ht = (await call('/')).t; ok(!ht.includes('</script><b>') && (await page()).text.lead.includes('%DATA%'), 'text cannot break the page');
const c0 = (await call('/api/admin/all', undefined, O)).j.content; ok(c0.reviews.length === 0, 'no invented reviews');
// website editor: Save publishes everything together
const st = async (o = O) => { const f = new FormData(); f.set('stage', '1'); f.set('large', new Blob([jpg]), 'a.jpg'); f.set('small', new Blob([jpg]), 'b.jpg'); f.set('ratio', '1'); return call('/api/admin/upload', f, { ...o, raw: true }); };
const s1 = (await st()).j.id, s2 = (await st()).j.id; let w = (await call('/api/admin/all', undefined, O)).j; ok(!(await page()).photos.some((x) => x.l.includes(s1)), 'unsaved photo is not public'); ok(!w.content.photos.some((x) => x.id === s1), 'unsaved photo not listed');
const np0 = w.content.photos[0].id, set1 = { rev: w.rev, photos: [w.content.photos[1], { id: s1, t: 'New <b>', c: 'Nikkah' }, ...w.content.photos.slice(2), { id: s2, c: 'Nikkah', solo: true }], slots: { studio: s2 }, text: { lead: 'Hi', about1: 'A', about2: '' }, services: w.content.services };
ok((await call('/api/admin/publish', { ...set1, photos: [...set1.photos, { id: 'AAAAAAAAAAAAAAAA', c: 'Nikkah' }] }, O)).s === 410, 'made-up photo id refused'); ok((await call('/api/admin/publish', { ...set1, photos: [set1.photos[0], set1.photos[0]] }, O)).s === 400, 'duplicate photo refused');
const two = await Promise.all([call('/api/admin/publish', set1, O), call('/api/admin/publish', set1, O)]); ok(two.filter((x) => x.s === 200).length === 1, 'two saves at once: one wins', two.map((x) => x.s)); p = await page();
ok(p.photos[1].l === '/media/' + s1 && p.studio === '/media/' + s2 && !p.photos.some((x) => x.l.includes(s2)) && p.text.lead === 'Hi', 'all changes live together'); ok((await call('/api/admin/publish', set1, O)).s === 409, 'old page cannot overwrite newer changes');
w = (await call('/api/admin/all', undefined, O)).j; ok(!w.content.photos.some((x) => x.id === np0), 'removed photo gone'); await call('/api/admin/publish', { rev: w.rev, photos: w.content.photos, slots: { studio: s1 }, text: w.content.text, services: w.content.services }, O); ok((await call('/media/' + s2)).s === 404 && (await call('/media/' + s1)).s === 200, 'replaced main photo is cleaned up');
// sessions
const o2 = (await call('/api/auth/login', { email: 'owner@shop.co', password: PW2 }, { ip: '10.1.1.1' })).c; ok((await call('/api/auth/password', { current: 'wrong', password: PW }, O)).s === 400, 'needs current password');
const np = await call('/api/auth/password', { current: PW2, password: 'copper window thistle' }, O); ok(np.s === 200 && (await call('/api/admin/all', undefined, { cookie: o2 })).s === 401 && (await call('/api/admin/all', undefined, { cookie: np.c })).s === 200, 'password change signs out other devices');
await call('/api/auth/logout', {}, { cookie: np.c }); ok((await call('/api/admin/all', undefined, { cookie: np.c })).s === 401, 'sign out kills the session');
const o3 = (await call('/api/auth/login', { email: 'owner@shop.co', password: 'copper window thistle' }, { ip: '10.1.1.2' })).c; await call('/api/admin/remove-person', { email: 'owner@shop.co' }, A); ok((await call('/api/admin/all', undefined, { cookie: o3 })).s === 401, 'removed person is out at once'); ok((await call('/api/admin/remove-person', { email: meMail }, A)).s === 400, 'cannot remove yourself');
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
