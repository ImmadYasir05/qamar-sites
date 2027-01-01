import { db, token } from './core.mjs';

export async function allRequests() {
  const s = db(), { blobs } = await s.list({ prefix: 'request/' });
  const keys = blobs.map((b) => b.key).sort().reverse().slice(0, 1000), out = [];
  for (let i = 0; i < keys.length; i += 40) out.push(...await Promise.all(keys.slice(i, i + 40).map((k) => s.get(k, { type: 'json' }))));
  return out.filter(Boolean);
}
// Newest first when sorted in reverse, and impossible to guess.
export const newId = () => Date.now().toString(36).padStart(9, '0') + '-' + token(9);
export const okId = (id) => typeof id === 'string' && /^[a-z0-9]{9}-[\w-]{12}$/.test(id);

// The alert says only that a request arrived. The customer's details stay inside the portal.
export async function alertByEmail(to, origin, test) {
  const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: origin, Referer: origin + '/' },
    body: JSON.stringify({ _subject: test ? 'Test: booking alerts are working' : 'New booking request on your website', _template: 'box', _captcha: 'false', Message: test ? 'This is a test from your M and H portal.' : 'Someone just asked about a date. Sign in to see the details and reply.', Portal: origin + '/portal/' })
  });
  const t = await r.json().catch(() => ({}));
  return { ok: r.ok && String(t.success) === 'true', message: String(t.message || '').slice(0, 200) };
}
