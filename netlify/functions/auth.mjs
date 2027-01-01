import { timingSafeEqual } from 'node:crypto';
import { db, json, handler, sameOrigin, body, str, sha, ipOf, tooMany, clearLimit, update, Fail } from '../../src/lib/core.mjs';
import { SETUP_HASH } from '../../src/lib/setup.mjs';
import { normEmail, userKey, getUser, publicUser, makePassword, checkPassword, startSession, endSession, endCookie, currentUser, requireUser, readInvite, spend } from '../../src/lib/auth.mjs';

const WAIT = 'Too many tries. Wait 15 minutes, then try again.';
const mail = (v) => { const e = normEmail(v); if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(e)) throw new Fail(400, 'Please add a valid email.'); return e; };

const actions = {
  async me(req) { const u = await currentUser(req); return json({ user: u ? publicUser(u) : null }); },

  async login(req, context) {
    const b = await body(req, 2000), email = normEmail(b.email), ip = ipOf(req, context);
    const keys = [['ip:' + ip, 20], ['pair:' + ip + email, 6], ['acct:' + email, 40]];
    for (const [k, n] of keys) if (await tooMany('login:' + k, n, 15)) throw new Fail(429, WAIT);
    const u = await getUser(email);
    if (!await checkPassword(u, b.password)) throw new Fail(401, 'That email and password don\'t match.');
    await clearLimit('login:pair:' + ip + email);
    await update(userKey(email), null, (cur) => ({ ...cur, seen: Date.now() }));
    return json({ user: publicUser(u) }, 200, { 'Set-Cookie': await startSession(u) });
  },

  async logout(req) { await endSession(req); return json({ ok: true }, 200, { 'Set-Cookie': endCookie }); },

  // First account, or recovery. Each link works once. To recover access, set a new SETUP_KEY in Netlify and open /portal/#setup=THAT_KEY.
  async setup(req, context) {
    const b = await body(req, 2000), want = process.env.SETUP_KEY || '', got = String(b.key || '');
    if (await tooMany('setup:' + ipOf(req, context), 10, 15)) throw new Fail(429, WAIT);
    const same = (h) => timingSafeEqual(Buffer.from(h), Buffer.from(sha(got)));
    if (!same(SETUP_HASH) && !(want.length >= 24 && same(sha(want)))) throw new Fail(403, 'This setup link isn\'t valid.');
    if (await db().get('spent/' + sha('setup' + got))) throw new Fail(410, 'This setup link was already used.');
    const email = mail(b.email), name = str(b.name, 60);
    if (!name) throw new Fail(400, 'Please add your name.');
    const pw = await makePassword(b.password, email);
    await spend('setup' + got);
    const old = await getUser(email);
    const u = { email, name, manager: true, ...pw, epoch: (old?.epoch || 0) + 1, made: Date.now(), seen: Date.now() };
    await db().setJSON(userKey(email), u);
    return json({ user: publicUser(u) }, 200, { 'Set-Cookie': await startSession(u) });
  },

  async invite(req) { const v = await readInvite((await body(req, 2000)).token); return json({ email: v.email, name: v.name, reset: v.kind === 'reset' }); },

  async accept(req) {
    const b = await body(req, 2000), v = await readInvite(b.token), old = await getUser(v.email);
    if (v.kind === 'reset' && !old) throw new Fail(410, 'This account no longer exists.');
    const pw = await makePassword(b.password, v.email);
    await spend(b.token);
    const u = { email: v.email, name: old?.name || v.name, manager: old ? !!old.manager : !!v.manager, ...pw, epoch: (old?.epoch || 0) + 1, made: old?.made || Date.now(), seen: Date.now() };
    await db().setJSON(userKey(v.email), u);
    return json({ user: publicUser(u) }, 200, { 'Set-Cookie': await startSession(u) });
  },

  async password(req, context) {
    const me = await requireUser(req), b = await body(req, 2000);
    if (await tooMany('pw:' + me.email, 8, 15)) throw new Fail(429, WAIT);
    if (!await checkPassword(me, b.current)) throw new Fail(400, 'Your current password isn\'t right.');
    const u = { ...me, ...await makePassword(b.password, me.email), epoch: me.epoch + 1 };
    await db().setJSON(userKey(me.email), u);
    return json({ ok: true }, 200, { 'Set-Cookie': await startSession(u) });
  },

  async everywhere(req) {
    const me = await requireUser(req);
    await db().setJSON(userKey(me.email), { ...me, epoch: me.epoch + 1 });
    return json({ ok: true }, 200, { 'Set-Cookie': endCookie });
  }
};

export default handler(async (req, context) => {
  const name = new URL(req.url).pathname.split('/').pop();
  if (!Object.hasOwn(actions, name)) throw new Fail(404, 'Not found.');
  if (name === 'me') { if (req.method !== 'GET') throw new Fail(405, 'Not allowed.'); }
  else { if (req.method !== 'POST') throw new Fail(405, 'Not allowed.'); sameOrigin(req); }
  return actions[name](req, context);
});
export const config = { path: '/api/auth/:action', rateLimit: { windowSize: 60, windowLimit: 40, aggregateBy: ['ip', 'domain'] } };
