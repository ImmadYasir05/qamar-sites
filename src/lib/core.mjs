// Shared plumbing: storage, responses, and request guards.
import { getStore } from '@netlify/blobs';
import { createHash, randomBytes } from 'node:crypto';

const ctx = () => { const c = globalThis.Netlify?.context?.deploy?.context; return c && c !== 'production' ? '-preview' : ''; };
// The site's own address, always https once it is online.
export const siteUrl = (req) => (process.env.URL || new URL(req.url).origin).replace(/\/$/, '').replace(/^http:\/\/(?!localhost)/, 'https://');
// Previews get their own data, so testing a change can never touch the client's real site.
export const db = () => getStore({ name: 'mh-data' + ctx(), consistency: 'strong' });
export const files = () => getStore({ name: 'mh-photos' + ctx(), consistency: 'strong' });

export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const token = (n = 32) => randomBytes(n).toString('base64url');

export class Fail extends Error { constructor(status, message) { super(message); this.status = status; } }

const SAFE = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' };
export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...SAFE, ...headers } });

export const handler = (fn) => async (req, context) => {
  try { return await fn(req, context); }
  catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
};

// Blocks other websites from sending requests with a visitor's login.
export function sameOrigin(req) {
  const origin = req.headers.get('origin');
  if (!origin || origin !== new URL(req.url).origin) throw new Fail(403, 'This request was blocked.');
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') throw new Fail(403, 'This request was blocked.');
}

export async function body(req, max = 300_000) {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) throw new Fail(415, 'Unexpected format.');
  const t = await req.text();
  if (t.length > max) throw new Fail(413, 'That is too much text to save at once.');
  let v; try { v = JSON.parse(t); } catch { throw new Fail(400, 'Unexpected format.'); }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Fail(400, 'Unexpected format.');
  return v;
}

export const str = (v, max, { lines = false } = {}) => {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  let s = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, ' ');
  if (!lines) s = s.replace(/\n+/g, ' ');
  return s.trim().slice(0, max);
};

export const ipOf = (req, context) => context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';

// Counts attempts in a time window. Returns true once the limit has been passed.
export async function tooMany(key, limit, minutes) {
  const s = db(), k = 'limit/' + sha(key), now = Date.now();
  const cur = await s.get(k, { type: 'json' });
  const live = cur && cur.until > now ? cur : { n: 0, until: now + minutes * 60000 };
  live.n++;
  await s.setJSON(k, live);
  return live.n > limit;
}
export const clearLimit = (key) => db().delete('limit/' + sha(key));

// Read, change, write back, and retry if someone else saved in between.
export async function update(key, fallback, change) {
  const s = db();
  for (let i = 0; i < 6; i++) {
    const cur = await s.getWithMetadata(key, { type: 'json' });
    const next = await change(cur ? cur.data : structuredClone(fallback));
    const r = await s.setJSON(key, next, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (r.modified) return next;
    await new Promise((ok) => setTimeout(ok, 40 * (i + 1)));
  }
  throw new Fail(409, 'Someone else is saving right now. Please try again.');
}
