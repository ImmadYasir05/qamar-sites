import { siteUrl } from '../../src/lib/core.mjs';
import page from '../../src/generated/page.mjs';
import { loadContent, publicContent, DEFAULTS } from '../../src/lib/content.mjs';
import { loadCal, availability, syncCalendars, nyDate } from '../../src/lib/calendar.mjs';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export default async (req, context) => {
  let content = publicContent(DEFAULTS), dates = null;
  try {
    const [c, cal] = await Promise.all([loadContent(), loadCal()]);
    content = publicContent(c.data); dates = availability(cal);
    if (cal.links.length && Date.now() - cal.syncedAt > 15 * 60000) context.waitUntil?.(syncCalendars().catch(console.error));
  } catch (e) { console.error(e); } // the website always loads, even if storage is down
  const data = JSON.stringify({ ...content, dates, today: nyDate() }).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
  const origin = siteUrl(req);
  // One pass, so nothing typed in the portal can ever be mistaken for a placeholder.
  const fill = { ORIGIN: esc(origin), LEAD: esc(content.text.lead), ABOUT1: esc(content.text.about1), ABOUT2: esc(content.text.about2), DATA: data };
  const html = page.replace(/%(ORIGIN|LEAD|ABOUT1|ABOUT2|DATA)%/g, (_, k) => fill[k]);
  return new Response(html, { headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin', 'Strict-Transport-Security': 'max-age=31536000', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
  } });
};
export const config = { path: '/' };
