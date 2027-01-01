import { db, str, Fail } from './core.mjs';

export const CATEGORIES = ['Nikkah', 'Reception', 'Mehndi & Dholki', 'Centerpieces', 'Engagement', 'Other'];
export const SLOTS = { studio: 'seed-05', round: 'seed-03', c0: 'seed-13', c1: 'seed-10', c2: 'seed-12', c3: 'seed-08' };
const seed = [['Bright floral mehndi stage', 2, 12], ['White tent with floral aisle', 0, 13], ['Olive velvet arches & red roses', 1, 10], ['Red velvet canopy stage', 0, 0], ['Emerald gown display', 2, 9], ['Ivory swag drape with chandeliers', 1, 2], ['Garden lawn drape arch', 0, 15], ['Marigold & emerald mehndi stage', 2, 1], ['Red rose arch reception stage', 1, 6], ['Blush sequin backdrop', 0, 14], ['Floral arches stage', 1, 11], ['Emerald velvet arches', 2, 4], ['Sheer white floral sweetheart', 1, 8], ['Blush draped backdrop', 0, 3], ['Ivory arches with cascading florals', 1, 5], ['Garden floral arch with chandelier', 1, 7]];

export const DEFAULTS = {
  text: {
    lead: 'Décor for Nikkahs, receptions, mehndis and every celebration in between, with a focus on luxury weddings. Designed, styled and installed by our team.',
    about1: 'Events by M and H designs the room your guests walk into: the stage you sit on, the drapery behind you, the florals on every table. We style Nikkahs, receptions, mehndis and dholkis across Washington DC, Maryland, Virginia, Pennsylvania and New Jersey.',
    about2: 'Tell us your colors and your traditions. We bring the concept, the pieces and the crew, then take it all down when the night is over.'
  },
  services: [
    { name: 'Nikkah', kicker: 'The vows', copy: 'Soft florals, sheer drapery and an intimate stage built around the moment you say qubool hai.', feats: ['Nikkah stage & seating', 'Floral arches', 'Aisle & entrance décor', 'Mirror & welcome signage'] },
    { name: 'Reception', kicker: 'The grand entrance', copy: 'Statement stages, crystal chandeliers and tablescapes styled to fill a ballroom from the ceiling down.', feats: ['Statement stage', 'Chandeliers & ceiling draping', 'Sweetheart table', 'Uplighting'] },
    { name: 'Mehndi & Dholki', kicker: 'The music nights', copy: 'Color, cushions, marigolds and lanterns for long nights of henna, songs and dancing.', feats: ['Floor seating & gaddas', 'Marigold installs', 'Jhoola swing', 'Dholki props & backdrops'] },
    { name: 'Centerpieces', kicker: 'The details', copy: 'Tall crystal stands, low garden arrangements and candlelit tables that tie the whole room together.', feats: ['Tall & low arrangements', 'Chargers & linens', 'Candles & votives', 'Table numbers'] }
  ],
  looks: [
    { name: 'Classic', copy: 'Stage, backdrop and dressed guest tables. Clean and elegant.' },
    { name: 'Signature', copy: 'Upgraded stage, entrance décor, sweetheart table and centerpieces.' },
    { name: 'Couture', copy: 'Ceiling draping, flower walls, lounge areas and fresh florals throughout.' }
  ],
  faqs: [
    { q: 'Which areas do you serve?', a: 'We design and install events across Washington DC, Maryland, Virginia, Pennsylvania and New Jersey. For venues further out, send us a message.' },
    { q: 'How far ahead should I book?', a: 'Wedding season weekends fill first, so reach out as early as you can. Sending a request through the calendar above starts the conversation.' },
    { q: 'Do you handle setup and takedown?', a: 'Yes. Our team installs everything before your guests arrive and takes it all down at the end of the night.' },
    { q: 'Can you work with my venue and colors?', a: 'Absolutely. Share your venue, palette and any inspiration photos and we will build the design around them.' },
    { q: 'How do I get a quote?', a: 'Request a date through the booking form or DM us on Instagram. We will follow up with questions and a written quote.' }
  ],
  // Reviews start empty: only words from real clients belong here.
  reviews: [],
  photos: seed.map(([t, c, n]) => ({ id: 'seed-' + String(n).padStart(2, '0'), t, c: CATEGORIES[c], r: 0.83, hidden: false })),
  slots: { ...SLOTS }
};

export async function loadContent() {
  const cur = await db().getWithMetadata('content', { type: 'json' });
  return cur ? { data: { ...structuredClone(DEFAULTS), ...cur.data }, rev: cur.etag } : { data: structuredClone(DEFAULTS), rev: null };
}

const list = (v, max, what) => { if (!Array.isArray(v)) throw new Fail(400, 'Unexpected format.'); if (v.length > max) throw new Fail(400, `You can have up to ${max} ${what}.`); return v; };
const need = (v, msg) => { if (!v) throw new Fail(400, msg); return v; };

// Each section is rebuilt field by field, so nothing unexpected can ever be stored.
export const CLEAN = {
  text: (v) => ({ lead: need(str(v?.lead, 400), 'The welcome text is empty.'), about1: need(str(v?.about1, 900), 'The first paragraph is empty.'), about2: str(v?.about2, 900) }),
  services: (v) => list(v, 4, 'celebrations').map((s, i) => ({ name: DEFAULTS.services[i].name, kicker: str(s?.kicker, 60), copy: need(str(s?.copy, 500), 'A celebration is missing its description.'), feats: list(s?.feats ?? [], 8, 'items').map((f) => str(f, 60)).filter(Boolean) })),
  looks: (v) => { if (list(v, 3, 'looks').length !== 3) throw new Fail(400, 'Unexpected format.'); return v.map((s, i) => ({ name: DEFAULTS.looks[i].name, copy: need(str(s?.copy, 240), 'A look is missing its description.') })); },
  faqs: (v) => list(v, 20, 'questions').map((f) => ({ q: need(str(f?.q, 160), 'A question is empty.'), a: need(str(f?.a, 900), 'An answer is empty.') })),
  reviews: (v) => list(v, 30, 'reviews').map((r) => ({ q: need(str(r?.q, 500), 'A review is empty.'), who: need(str(r?.who, 80), 'A review needs a name.'), what: str(r?.what, 80) }))
};
CLEAN.services = ((f) => (v) => { const o = f(v); if (o.length !== 4) throw new Fail(400, 'Unexpected format.'); return o; })(CLEAN.services);

export const photoUrl = (id, small) => id.startsWith('seed-') ? `/photos/${id.slice(5)}.jpg` : `/media/${id}${small ? '/s' : ''}`;

export function publicContent(c) {
  const shown = c.photos.filter((p) => !p.hidden);
  // A photo picked for just one spot on the page stays out of the portfolio.
  const byId = new Map(shown.map((p) => [p.id, p]));
  const pick = (k, cat) => { const p = byId.get(c.slots[k]) || shown.find((x) => x.c === cat) || shown[0]; return p ? photoUrl(p.id) : null; };
  return {
    text: c.text, looks: c.looks, faqs: c.faqs, reviews: c.reviews,
    services: c.services.map((s, i) => ({ ...s, img: pick('c' + i, s.name) })),
    studio: pick('studio', 'Reception'), round: pick('round', 'Nikkah'),
    photos: shown.filter((p) => !p.solo).map((p) => ({ t: p.t, c: p.c, r: p.r, s: photoUrl(p.id, true), l: photoUrl(p.id) }))
  };
}
