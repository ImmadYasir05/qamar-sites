import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db, sha, token, Fail } from './core.mjs';

const kdf = promisify(scrypt);
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const COOKIE = '__Host-mh_session';
const DAYS = 14;
export const INVITE_HOURS = 72;

export const normEmail = (e) => String(e || '').trim().toLowerCase().slice(0, 120);
export const userKey = (email) => 'user/' + sha(normEmail(email));
export const getUser = (email) => db().get(userKey(email), { type: 'json' });
export const publicUser = (u) => ({ email: u.email, name: u.name, manager: !!u.manager });

const hash = async (pw, salt) => (await kdf(pw.normalize('NFKC'), Buffer.from(salt, 'hex'), 64, COST)).toString('hex');
export async function makePassword(pw, email) {
  if (typeof pw !== 'string' || pw.length < 10) throw new Fail(400, 'Use at least 10 characters for the password.');
  if (pw.length > 200) throw new Fail(400, 'That password is too long.');
  const low = pw.toLowerCase(), local = normEmail(email).split('@')[0];
  if (new Set(low).size < 5 || /^(password|1234567|qwerty|eventsbymandh)/.test(low) || (local.length > 3 && low.includes(local)))
    throw new Fail(400, 'That password is too easy to guess. Try a few unrelated words.');
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: await hash(pw, salt) };
}
const DUMMY = { salt: '00'.repeat(16), hash: '00'.repeat(64) };
export async function checkPassword(user, pw) {
  // Always does the same work, so response time never reveals which emails have accounts.
  const ref = user?.hash ? user : DUMMY;
  const got = Buffer.from(await hash(String(pw || '').slice(0, 200), ref.salt), 'hex');
  return timingSafeEqual(got, Buffer.from(ref.hash, 'hex')) && !!user?.hash;
}

export async function startSession(user) {
  const t = token(), exp = Date.now() + DAYS * 864e5;
  await db().setJSON('session/' + sha(t), { email: user.email, epoch: user.epoch, exp });
  return `${COOKIE}=${t}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`;
}
export const endCookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
const readCookie = (req) => (req.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);

export async function currentUser(req) {
  const t = readCookie(req);
  if (!t || t.length > 100) return null;
  const s = await db().get('session/' + sha(t), { type: 'json' });
  if (!s || s.exp < Date.now()) return null;
  const u = await getUser(s.email);
  return u && u.epoch === s.epoch ? u : null;
}
export async function requireUser(req) {
  const u = await currentUser(req);
  if (!u) throw new Fail(401, 'Please sign in again.');
  return u;
}
export async function endSession(req) { const t = readCookie(req); if (t) await db().delete('session/' + sha(t)); }

export async function makeInvite(data) {
  const t = token();
  await db().setJSON('invite/' + sha(t), { ...data, exp: Date.now() + INVITE_HOURS * 36e5 });
  return t;
}
export async function readInvite(t) {
  const v = typeof t === 'string' && t.length < 100 ? await db().get('invite/' + sha(t), { type: 'json' }) : null;
  if (!v || v.exp < Date.now() || v.used) throw new Fail(410, 'This link has expired or was already used. Ask for a new one.');
  return v;
}
// Marks a link used before anything else happens, so two people can't both use it.
export async function spend(t) {
  const r = await db().set('spent/' + sha(t), '1', { onlyIfNew: true });
  if (!r.modified) throw new Fail(410, 'This link has expired or was already used. Ask for a new one.');
  await db().delete('invite/' + sha(t));
}
