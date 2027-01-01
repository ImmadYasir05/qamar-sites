import { timingSafeEqual } from 'node:crypto';
import { sha, siteUrl } from '../../src/lib/core.mjs';
import { loadCal, buildFeed } from '../../src/lib/calendar.mjs';
import { allRequests } from '../../src/lib/requests.mjs';
export default async (req) => {
  const t = new URL(req.url).pathname.split('/').pop().replace(/\.ics$/, ''), cal = await loadCal();
  if (!cal.feed || !timingSafeEqual(Buffer.from(sha(t)), Buffer.from(sha(cal.feed)))) return new Response('Not found', { status: 404 });
  return new Response(buildFeed(await allRequests(), siteUrl(req)), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' } });
};
export const config = { path: '/calendar/:file', method: 'GET', rateLimit: { windowSize: 60, windowLimit: 30, aggregateBy: ['ip', 'domain'] } };
