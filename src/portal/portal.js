'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
let S = null, view = 'requests', month = 0, picked = new Set(), filter = 'all', pfilter = 'All', dirty = false;

// All text goes in as text, never as code.
function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name);
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = v; else if (k === 'cls') { if (v) e.classList.add(...v.split(' ')); }
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return e;
}
const btn = (label, onclick, cls = '', more = {}) => h('button.btn', { type: 'button', cls, onclick, ...more }, label);
let tt; const toast = (m) => { const t = $('#toast'), d = $('dialog[open]'); (d || document.body).append(t); t.textContent = m; requestAnimationFrame(() => t.classList.add('on')); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); };

async function api(path, data, raw) {
  let r;
  try {
    r = await fetch('/api/' + path, data === undefined ? { headers: { Accept: 'application/json' } } : raw ? { method: 'POST', body: data } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  } catch { throw new Error('No connection. Check your internet and try again.'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && S) { S = null; dirty = false; document.querySelectorAll('dialog').forEach((d) => d.remove()); gate('Your login ended. Please sign in again.'); }
  if (!r.ok) throw new Error(j.error || (r.status === 429 ? 'Too many tries. Wait a minute, then try again.' : 'Something went wrong. Please try again.'));
  return j;
}
// Runs an action from a button: blocks double taps and shows what went wrong.
const act = (fn, out) => async (ev) => {
  ev?.preventDefault?.();
  const b = ev?.submitter || ev?.currentTarget; if (b?.disabled) return; if (b) b.disabled = true;
  if (out) out.textContent = '';
  try { await fn(ev); } catch (e) { if (out?.isConnected) out.textContent = e.message; else toast(e.message); }
  if (b) b.disabled = false;
};
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Press and hold the text to copy it'); } }
const copyBox = (v, label) => h('div.copy', {}, h('input', { value: v, readonly: true, 'aria-label': label, onfocus: (e) => e.target.select() }), btn('Copy', () => copyText(v), 'alt'));

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const parts = (d) => d.split('-').map(Number);
const long = (d) => { if (!d) return 'Still choosing'; const [y, m, x] = parts(d); return `${WD[new Date(y, m - 1, x).getDay()]}, ${MON[m - 1]} ${x}, ${y}`; };
const ago = (t) => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };

// ---------- sheets ----------
function sheet(title, fill) {
  const d = h('dialog', { 'aria-label': title }), inner = h('div.in.stack'), close = () => { document.body.append($('#toast')); d.close(); d.remove(); };
  d.append(h('div.x', {}, h('h2', {}, title), btn('Close', () => close(), 'alt')), inner);
  d.addEventListener('cancel', (e) => { e.preventDefault(); if (!d.dataset.busy) close(); });
  d.addEventListener('click', (e) => { if (e.target === d && !d.dataset.busy) close(); });
  document.body.append(d); fill(inner, close, d); d.showModal(); return close;
}
const ask = (title, text, yes) => new Promise((ok) => {
  const d = h('dialog', { 'aria-label': title }), end = (v) => { d.close(); d.remove(); ok(v); };
  d.append(h('div.in.stack', {}, h('h2', {}, title), h('p', {}, text), h('div.row', {}, btn(yes, () => end(true), 'bad'), btn('Cancel', () => end(false), 'alt', { autofocus: true }))));
  d.addEventListener('cancel', (e) => { e.preventDefault(); end(false); }); document.body.append(d); d.showModal();
});
const pwField = (id, label, auto, help) => { const i = h('input', { id, type: 'password', autocomplete: auto, maxlength: 200, required: true }), b = h('button', { type: 'button', 'aria-label': 'Show password', onclick: () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; } }, 'Show'); return h('div.f', {}, h('label', { for: id }, label), h('div.pw', {}, i, b), help && h('p.help', {}, help)); };
const field = (id, label, props = {}, help) => { const { area, ...p } = props; return h('div.f', {}, h('label', { for: id }, label), h(area ? 'textarea' : 'input', { id, ...p }), help && h('p.help', {}, help)); };

// ---------- signing in ----------
const brand = () => h('div.brand', {}, 'Events by ', h('em', {}, 'M'), ' and ', h('em', {}, 'H'));
function card(...kids) { app.replaceChildren(h('div.gate', {}, h('div.card', {}, brand(), ...kids))); }
function gate(note) {
  const err = h('p.err', { role: 'alert' }, note || '');
  const email = field('email', 'Email', { type: 'email', autocomplete: 'username', maxlength: 120, required: true, autocapitalize: 'none' });
  const form = h('form', { onsubmit: act(async () => { await api('auth/login', { email: $('#email').value, password: $('#pw').value }); await open(); }, err) },
    email, pwField('pw', 'Password', 'current-password'), err, btn('Sign in', null, 'wide', { type: 'submit' }));
  card(h('h1', { style: 'margin-top:18px' }, 'Welcome back'), form, h('p.small.mut', { style: 'margin-top:20px' }, 'Forgot your password? Ask your web designer for a new link.'));
}
const PWHELP = 'At least 10 characters. A few unrelated words work well.';
async function fromLink() {
  const m = /^#(setup|invite)=(.+)$/.exec(location.hash); if (!m) return false;
  const secret = decodeURIComponent(m[2]); history.replaceState(null, '', location.pathname); // keep the link out of browser history
  const err = h('p.err', { role: 'alert' });
  if (m[1] === 'setup') {
    card(h('h1', { style: 'margin-top:18px' }, 'Set up the portal'), h('p.mut', { style: 'margin-top:8px' }, 'This creates the first account. You can invite your client next.'),
      h('form', { onsubmit: act(async () => { await api('auth/setup', { key: secret, name: $('#nm').value, email: $('#email').value, password: $('#pw').value }); await open(); }, err) },
        field('nm', 'Your name', { autocomplete: 'name', maxlength: 60, required: true }), field('email', 'Email', { type: 'email', autocomplete: 'username', maxlength: 120, required: true }), pwField('pw', 'Choose a password', 'new-password', PWHELP), err, btn('Create account', null, 'wide', { type: 'submit' })));
    return true;
  }
  try {
    const v = await api('auth/invite', { token: secret });
    card(h('h1', { style: 'margin-top:18px' }, v.reset ? 'Choose a new password' : `Welcome, ${v.name.split(' ')[0]}`), h('p.mut', { style: 'margin-top:8px' }, v.reset ? 'You\'ll use it with the email below.' : 'Choose a password to open your website portal.'),
      h('form', { onsubmit: act(async () => { await api('auth/accept', { token: secret, password: $('#pw').value }); location.replace('/?edit'); }, err) },
        field('email', 'Email', { type: 'email', value: v.email, readonly: true, autocomplete: 'username' }), pwField('pw', 'Password', 'new-password', PWHELP), err, btn('Save and open my website', null, 'wide', { type: 'submit' })));
  } catch (e) { gate(e.message); }
  return true;
}
const wantsEdit = new URLSearchParams(location.search).has('edit');
async function open() { if (wantsEdit) return location.replace('/?edit'); S = await api('admin/all'); history.replaceState(null, '', '/portal/'); draw(); }

// ---------- frame ----------
const ICON = { requests: 'M4 6h16v12H4zM4 7l8 6 8-6', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', photos: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01', text: 'M5 6h14M5 10h14M5 14h9M5 18h6', account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500' };
const svg = (k) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); s.append(p); return s; };
const TABS = [['requests', 'Requests'], ['calendar', 'Calendar'], ['photos', 'Photos'], ['text', 'Text'], ['account', 'Account']];
async function go(v) { if (dirty && !await ask('Leave without saving?', 'The changes you typed will be lost.', 'Leave')) return; dirty = false; picked.clear(); view = v; draw(); window.scrollTo(0, 0); $('h1')?.focus({ preventScroll: true }); }
function draw() {
  const fresh = S.requests.filter((r) => r.status === 'new').length;
  app.replaceChildren(h('div.shell', {}, h('div.side', {}, brand(), h('nav', { 'aria-label': 'Portal' }, TABS.map(([k, l]) => h('button', { type: 'button', 'aria-current': view === k && 'page', onclick: () => go(k) }, svg(k), l, k === 'requests' && fresh > 0 && h('span.badge', { 'aria-label': fresh + ' new' }, String(fresh))))), h('a.site', { href: '/?edit' }, 'Edit on your website')), h('main', {}, VIEWS[view]())));
}
const head = (t, p, more) => h('div.head.between', {}, h('div', {}, h('h1', { tabindex: -1, style: 'outline:none' }, t), p && h('p', {}, p)), more);
const VIEWS = {};

// ---------- requests ----------
const ST = { new: 'New', replied: 'Replied', booked: 'Booked', declined: 'Declined' };
VIEWS.requests = () => {
  const all = S.requests, list = all.filter((r) => filter === 'all' || r.status === filter);
  return [head('Requests', all.length ? 'Everyone who asked about a date.' : null, btn('Refresh', act(async () => { S = await api('admin/all'); draw(); toast('Up to date'); }), 'alt')),
    all.length > 0 && h('div.scroll', {}, [['all', 'All'], ...Object.entries(ST)].map(([k, l]) => h('button.chip', { type: 'button', 'aria-pressed': String(filter === k), onclick: () => { filter = k; draw(); } }, `${l} ${k === 'all' ? all.length : all.filter((r) => r.status === k).length}`))),
    !all.length ? h('div.card.empty', {}, h('h2', {}, 'No requests yet'), h('p', {}, 'When someone asks about a date on your website or digital card, it shows up here.'))
      : !list.length ? h('div.card.empty', { style: 'margin-top:20px' }, h('p', {}, `Nothing marked ${ST[filter].toLowerCase()}.`))
      : h('div.reqs', {}, list.map((r) => { const p = r.date && parts(r.date); return h('button.req', { type: 'button', onclick: () => openReq(r.id) },
        h('div.dt', {}, p ? [MON[p[1] - 1].slice(0, 3), h('b', {}, String(p[2])), String(p[0])] : 'No date yet'),
        h('div', {}, h('div.nm', {}, r.name), h('div.sub', {}, [r.type, r.guests && `${r.guests} guests`, r.region].filter(Boolean).join(' · ')), h('div.sub', {}, ago(r.at))),
        h('div', {}, h('span.tag', { cls: r.status }, ST[r.status]))); }))];
};
function openReq(id) {
  const get = () => S.requests.find((r) => r.id === id);
  sheet(get().name, (box, close) => {
    const save = async (patch) => { const j = await api('admin/request', { id, ...patch }); S.requests = S.requests.map((r) => r.id === id ? j.request : r); if (j.calendar) S.calendar = j.calendar; draw(); };
    const paint = () => {
      const r = get(), tel = r.phone.replace(/[^\d+]/g, ''), memo = h('textarea', { id: 'memo', value: r.memo, maxlength: 2000 }), err = h('p.err', { role: 'alert' });
      const busy = r.date && r.status !== 'booked' && (S.calendar.days[r.date]?.s === 'booked' || (S.calendar.busy.includes(r.date) && !S.calendar.days[r.date]));
      const date = h('input', { id: 'rdate', type: 'date', value: r.date, onchange: act(async () => { await save({ date: date.value }); paint(); toast('Date saved'); }, err) });
      box.replaceChildren(...[
        busy && h('p.card', { style: 'padding:14px 18px' }, h('span.tag.warn', {}, 'Date taken'), ' You\'re already booked on this date.'),
        h('dl', {}, [['Event', r.type], ['Date', long(r.date)], ['Guests', r.guests], ['Look', r.look], ['Location', [r.venue, r.region].filter(Boolean).join(', ')], ['Email', r.email], ['Phone', r.phone], ['Instagram', r.instagram && '@' + r.instagram], ['Prefers', r.pref], ['Notes', r.notes], ['Came from', `${r.from}, ${new Date(r.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`]].filter((x) => x[1]).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
        h('div.row', {}, r.email && h('a.btn.alt', { href: `mailto:${encodeURIComponent(r.email).replace('%40', '@')}?subject=${encodeURIComponent('Your event with M and H')}` }, 'Email'), tel && h('a.btn.alt', { href: 'tel:' + tel }, 'Call'), tel && h('a.btn.alt', { href: 'sms:' + tel }, 'Text'), r.instagram && h('a.btn.alt', { href: 'https://ig.me/m/' + encodeURIComponent(r.instagram), target: '_blank', rel: 'noopener' }, 'Instagram')),
        h('div', {}, h('div.lab', {}, 'Status'), h('div.row', {}, Object.entries(ST).map(([k, l]) => h('button.chip', { type: 'button', 'aria-pressed': String(r.status === k), onclick: act(async () => { await save({ status: k }); paint(); toast(k === 'booked' ? 'Booked. That date is now closed on your website.' : 'Saved'); }, err) }, l))), h('p.help', {}, 'Marking it booked closes the date on your website.'), err),
        h('div', {}, h('label', { for: 'rdate' }, 'Event date'), date),
        h('div', {}, h('label', { for: 'memo' }, 'Private notes'), memo, h('div', { style: 'margin-top:10px' }, btn('Save notes', act(async () => { await save({ memo: memo.value }); toast('Saved'); }, err), 'alt'))),
        h('div', { style: 'border-top:1px solid var(--line);padding-top:16px' }, btn('Delete request', act(async () => { if (!await ask('Delete this request?', 'The customer\'s details will be gone for good.', 'Delete')) return; const j = await api('admin/remove-request', { id }); S.requests = S.requests.filter((x) => x.id !== id); S.calendar = j.calendar; close(); draw(); toast('Deleted'); }, err), 'bad'))].filter(Boolean));
    };
    paint();
  });
}

// ---------- calendar ----------
const dayState = (k) => S.calendar.days[k]?.s || (S.calendar.busy.includes(k) ? 'booked' : 'open');
VIEWS.calendar = () => {
  const [ty, tm] = parts(S.today), base = new Date(ty, tm - 1 + month, 1), y = base.getFullYear(), m = base.getMonth(), n = new Date(y, m + 1, 0).getDate();
  const asks = new Set(S.requests.filter((r) => ['new', 'replied'].includes(r.status) && r.date).map((r) => r.date));
  const cells = [...Array(base.getDay())].map(() => h('span'));
  for (let d = 1; d <= n; d++) { const k = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, st = dayState(k); cells.push(h('button.d', { type: 'button', disabled: k < S.today, cls: [st !== 'open' && st, picked.has(k) && 'sel', asks.has(k) && 'ask'].filter(Boolean).join(' '), 'aria-pressed': String(picked.has(k)), 'aria-label': `${long(k)}, ${st}${asks.has(k) ? ', has a request' : ''}`, onclick: () => { picked.has(k) ? picked.delete(k) : picked.add(k); draw(); document.querySelector(`[aria-label^="${long(k)}"]`)?.focus({ preventScroll: true }); } }, String(d))); }
  const one = picked.size === 1 && [...picked][0], info = one && S.calendar.days[one], synced = one && S.calendar.busy.includes(one);
  const note = h('input', { id: 'dnote', maxlength: 120, value: info?.note || '', placeholder: 'For example: Sana\'s reception' });
  const set = (s, msg) => act(async () => { S.calendar = await api('admin/day', { days: [...picked], s, note: note.value }); picked.clear(); draw(); toast(msg); });
  return [head('Calendar', 'Visitors only see whether a date is free, limited or booked.'),
    h('div.card.cal', {}, h('div.calh', {}, h('button.sq', { type: 'button', 'aria-label': 'Previous month', disabled: month <= 0, onclick: () => { month--; draw(); } }, '←'), h('h2', { 'aria-live': 'polite' }, `${MON[m]} ${y}`), h('button.sq', { type: 'button', 'aria-label': 'Next month', disabled: month >= 30, onclick: () => { month++; draw(); } }, '→')),
      h('div.g7', { style: 'margin-bottom:6px' }, WD.map((w) => h('span', {}, w[0]))), h('div.g7', {}, cells),
      h('div.key', {}, h('span', {}, h('i'), 'Free'), h('span', {}, h('i.l'), 'Limited'), h('span', {}, h('i.b'), 'Booked'), h('span', {}, h('i.a'), 'Has a request')),
      h('div', { style: 'border-top:1px solid var(--line);margin-top:18px;padding-top:18px' }, !picked.size ? h('p.mut', {}, 'Tap one or more dates to change them.') : [
        h('h3', {}, one ? long(one) : `${picked.size} dates chosen`), synced && h('p.help', {}, 'Your connected calendar has something on this day.'),
        h('div.f', {}, h('label', { for: 'dnote' }, 'Private note (optional)'), note),
        h('div.row', { style: 'margin-top:14px' }, btn('Booked', set('booked', 'Marked booked')), btn('Limited', set('limited', 'Marked limited'), 'alt'), btn('Free', set('open', 'Marked free'), 'alt'), synced && info && btn('Follow my calendar', set('auto', 'Following your calendar'), 'alt'))])),
    h('div.card.cal', { style: 'margin-top:18px' }, h('h2', {}, 'Connect your real calendar'), h('p.mut', { style: 'margin-top:6px' }, 'Anything you add to your own calendar closes that date on your website by itself.'), links()),
    h('div.card.cal', { style: 'margin-top:18px' }, h('h2', {}, 'See bookings on your phone'), h('p.mut', { style: 'margin-top:6px' }, 'Adds your website requests and bookings to the calendar app you already use.'), feed())];
};
function links() {
  const c = S.calendar, err = h('p.err', { role: 'alert' }), word = h('input', { id: 'word', value: c.word, maxlength: 40, placeholder: 'For example: Booked' });
  return [c.links.length > 0 && h('div', { style: 'margin-top:14px' }, c.links.map((l) => h('div.item', {}, h('div', {}, h('b', { style: 'font-weight:500' }, l.label), h('div.small', { cls: l.error ? '' : 'mut', style: l.error && 'color:var(--red)' }, l.error ? l.error + ' Your last known dates are still blocked.' : `${l.count} busy ${l.count === 1 ? 'day' : 'days'} found`)), btn('Remove', act(async () => { if (!await ask('Disconnect this calendar?', 'Dates it was blocking will open up on your website.', 'Disconnect')) return; S.calendar = await api('admin/disconnect', { id: l.id }); draw(); }), 'bad'))),
      h('div.between', { style: 'margin-top:8px' }, h('span.small.mut', {}, `Checked ${ago(c.syncedAt)}. Updates about every 15 minutes to an hour.`), btn('Check now', act(async () => { S.calendar = await api('admin/sync', {}); draw(); toast('Calendar checked'); }, err), 'alt')),
      h('details', {}, h('summary', {}, 'Only block some events'), h('p.help', {}, 'If this calendar also has personal things on it, type a word. Only events with that word in the title will close a date.'), h('div.copy', { style: 'margin-top:10px' }, word, btn('Save', act(async () => { S.calendar = await api('admin/sync', { word: word.value }); draw(); toast('Saved'); }, err), 'alt')))),
    h('div', { style: 'margin-top:16px' }, btn(c.links.length ? 'Connect another calendar' : 'Connect a calendar', () => connect(), c.links.length ? 'alt' : '')), err];
}
function connect() {
  sheet('Connect a calendar', (box, close) => {
    const err = h('p.err', { role: 'alert' });
    box.append(h('details', { open: true, style: 'border:0;margin:0' }, h('summary', {}, 'Google Calendar'), h('ol', {}, ['On a computer, open calendar.google.com.', 'Click the gear, then Settings.', 'On the left, click the calendar you use for events.', 'Scroll to "Secret address in iCal format" and copy it.', 'Paste it below.'].map((x) => h('li', {}, x)))),
      h('details', {}, h('summary', {}, 'iPhone (iCloud) calendar'), h('ol', {}, ['Open the Calendar app and tap Calendars.', 'Tap the i next to the calendar you use for events.', 'Turn on Public Calendar, then tap Share Link and copy it.', 'Paste it below.'].map((x) => h('li', {}, x))), h('p.help', {}, 'Anyone with an iCloud public link can read that calendar, so use one that only holds events.')),
      h('form', { onsubmit: act(async () => { S.calendar = await api('admin/connect', { url: $('#curl').value, label: $('#clab').value }); close(); draw(); toast('Connected'); }, err) },
        field('curl', 'Calendar link', { required: true, autocomplete: 'off', autocapitalize: 'none', placeholder: 'https://calendar.google.com/calendar/ical/…' }, 'We store this privately and never show it again.'), field('clab', 'Name it', { maxlength: 40, placeholder: 'For example: Bookings' }), err, btn('Connect', null, 'wide', { type: 'submit' })));
  });
}
function feed() {
  const box = h('div', { style: 'margin-top:16px' }), show = (u) => box.replaceChildren(h('a.btn', { href: u.replace(/^https?:/, 'webcal:') }, 'Add to iPhone or Mac'), h('div.f', {}, h('label', {}, 'Link for Google Calendar'), copyBox(u, 'Private calendar link'), h('p.help', {}, 'In Google Calendar on a computer: Other calendars, +, From URL, then paste. Google can take several hours to show new bookings.')), h('p.help', {}, 'This link shows customer details, so keep it private.'), h('button.link', { type: 'button', onclick: act(async () => { if (await ask('Make a new link?', 'The old link stops working everywhere you added it.', 'Make new link')) { show((await api('admin/feed', { renew: true })).url); toast('New link ready'); } }) }, 'Make a new link'));
  box.append(btn('Get my calendar link', act(async () => show((await api('admin/feed', {})).url)), 'alt')); return box;
}

// ---------- photos ----------
const src = (p, big) => p.id.startsWith('seed-') ? `/photos/${p.id.slice(5)}.jpg` : `/media/${p.id}${big ? '' : '/s'}`;
const SPOT = { studio: 'Studio, tall arch', round: 'Studio, small circle', c0: 'Nikkah', c1: 'Reception', c2: 'Mehndi & Dholki', c3: 'Centerpieces' };
VIEWS.photos = () => {
  const ps = S.content.photos, list = ps.filter((p) => pfilter === 'All' || (pfilter === 'Hidden' ? p.hidden : p.c === pfilter));
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => { if (input.files.length) upload([...input.files]); input.value = ''; } });
  const drop = h('div.drop', { ondragover: (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); drop.classList.add('hot'); } }, ondragleave: () => drop.classList.remove('hot'), ondrop: (e) => { e.preventDefault(); drop.classList.remove('hot'); const f = [...e.dataTransfer.files]; if (f.length) upload(f); } }, input, btn('Add photos', () => input.click()), h('p.help', {}, 'Choose as many as you like. We resize them for you.'));
  let from = null;
  const grid = h('div.grid', {}, list.map((p) => { const e = h('button.ph', { type: 'button', cls: p.hidden ? 'off' : '', draggable: 'true', 'aria-label': `Edit photo: ${p.t || p.c}`, onclick: () => editPhoto(p.id),
    ondragstart: (ev) => { from = p.id; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', p.id); e.classList.add('drag'); }, ondragend: () => { e.classList.remove('drag'); from = null; }, ondragover: (ev) => { if (from && from !== p.id) { ev.preventDefault(); e.classList.add('over'); } }, ondragleave: () => e.classList.remove('over'),
    ondrop: (ev) => { ev.preventDefault(); ev.stopPropagation(); if (from && from !== p.id) { const ids = S.content.photos.map((x) => x.id), i = ids.indexOf(from), j = ids.indexOf(p.id); ids.splice(i, 1); ids.splice(j, 0, from); reorder(ids); } } },
    h('img', { src: src(p), alt: '', loading: 'lazy', draggable: 'false' }), (p.hidden || p.solo) && h('b.tag', {}, p.hidden ? 'Hidden' : 'Main photo only'), h('span', {}, p.t || p.c)); return e; }));
  return [head('Photos', `${ps.filter((p) => !p.hidden && !p.solo).length} showing on your website. Tap one to edit it.`, h('a.btn.alt', { href: '/?edit' }, 'Edit on your website')), drop,
    h('div.scroll', { style: 'margin-top:20px' }, ['All', ...S.categories.filter((c) => ps.some((p) => p.c === c)), ps.some((p) => p.hidden) && 'Hidden'].filter(Boolean).map((c) => h('button.chip', { type: 'button', 'aria-pressed': String(pfilter === c), onclick: () => { pfilter = c; draw(); } }, c))),
    list.length ? grid : h('div.card.empty', { style: 'margin-top:20px' }, h('p', {}, ps.length ? 'No photos here.' : 'Add your first photo and it goes straight on your website.'))];
};
async function reorder(ids) { const old = S.content.photos, m = new Map(old.map((p) => [p.id, p])); S.content.photos = ids.map((i) => m.get(i)); draw(); try { S.content.photos = (await api('admin/order', { ids })).photos; draw(); toast('Order saved'); } catch (e) { if (S) { S.content.photos = old; draw(); } toast(e.message); } }

function upload(list) {
  let cat = S.categories.includes(pfilter) ? pfilter : S.categories[0];
  sheet(list.length === 1 ? 'Add 1 photo' : `Add ${list.length} photos`, (box, close, d) => {
    const urls = list.slice(0, 12).map((f) => URL.createObjectURL(f)), chips = h('div.row'), err = h('div', { role: 'alert' });
    const paint = () => chips.replaceChildren(...S.categories.map((c) => h('button.chip', { type: 'button', 'aria-pressed': String(c === cat), onclick: () => { cat = c; paint(); } }, c))); paint();
    const start = btn(list.length === 1 ? 'Add photo' : 'Add photos', async () => {
      d.dataset.busy = 1; start.disabled = true; const shut = $('.x button', d); shut.disabled = true; const bar = h('i', { style: 'width:0' }), msg = h('p.mut', {}, ''); start.replaceWith(h('div', {}, h('div.bar', {}, bar), msg));
      let ok = 0; const bad = [];
      for (const [i, f] of list.entries()) {
        msg.textContent = `Adding ${i + 1} of ${list.length}. Keep this page open.`;
        try { const r = await window.mhShrink(f), b = new FormData(); b.set('large', r.large, 'l.jpg'); b.set('small', r.small, 's.jpg'); b.set('ratio', r.ratio); b.set('category', cat); const j = await api('admin/upload', b, true); S.content.photos.unshift(j.photo); ok++; }
        catch (e) { bad.push([f.name, e.message]); if (!S) return; }
        bar.style.width = (i + 1) / list.length * 100 + '%';
      }
      delete d.dataset.busy; shut.disabled = false; urls.forEach((u) => URL.revokeObjectURL(u)); pfilter = 'All'; draw();
      if (!bad.length) { close(); return toast(ok === 1 ? 'Photo is live on your website' : `${ok} photos are live on your website`); }
      box.replaceChildren(h('p', {}, `${ok} added. ${bad.length} didn't work:`), ...bad.map(([n, m]) => h('p', {}, h('b', { style: 'font-weight:500' }, n), h('br'), h('span', { style: 'color:var(--red)' }, m))), btn('Done', close));
    }, 'wide');
    box.append(h('div.pick', {}, urls.map((u) => h('img', { src: u, alt: '' }))), h('div', {}, h('div.lab', {}, 'What are these from?'), chips), h('p.help', {}, 'They go live right away. You can add a title after.'), err, start);
  });
}
function editPhoto(id) {
  const get = () => S.content.photos.find((p) => p.id === id);
  sheet('Edit photo', (box, close) => {
    const put = async (patch) => { const j = await api('admin/photo', { id, ...patch }); S.content.photos = S.content.photos.map((p) => p.id === id ? j.photo : p); draw(); };
    const paint = () => {
      const p = get(), err = h('p.err', { role: 'alert' }), title = h('input', { id: 'pt', value: p.t, maxlength: 80, placeholder: 'For example: Red rose reception stage' });
      const ids = S.content.photos.map((x) => x.id), at = ids.indexOf(id), shift = (to) => act(async () => { const a = ids.filter((x) => x !== id); a.splice(to, 0, id); await reorder(a); paint(); }, err);
      box.replaceChildren(h('img.hero', { src: src(p, true), alt: p.t || p.c }),
        h('form', { onsubmit: act(async () => { await put({ t: title.value }); toast('Title saved'); }, err) }, h('label', { for: 'pt' }, 'Title'), h('div.copy', {}, title, btn('Save', null, 'alt', { type: 'submit' }))),
        h('div', {}, h('div.lab', {}, 'Celebration'), h('div.row', {}, S.categories.map((c) => h('button.chip', { type: 'button', 'aria-pressed': String(c === p.c), onclick: act(async () => { await put({ c }); paint(); toast('Saved'); }, err) }, c)))),
        h('div', {}, h('div.lab', {}, `Order: ${at + 1} of ${ids.length}`), h('div.row', {}, btn('Move first', shift(0), 'alt', { disabled: at === 0 }), btn('Earlier', shift(at - 1), 'alt', { disabled: at === 0 }), btn('Later', shift(at + 1), 'alt', { disabled: at === ids.length - 1 }))),
        h('div', {}, h('div.lab', {}, 'Also use it as the main photo for'), h('div.spots', {}, Object.entries(SPOT).map(([k, l]) => { const cur = S.content.photos.find((x) => x.id === S.content.slots[k]); return h('button', { type: 'button', 'aria-pressed': String(cur?.id === id), onclick: act(async () => { S.content.slots = (await api('admin/slot', { slot: k, id })).slots; paint(); toast(`Now showing in ${l}`); }, err) }, cur && h('img', { src: src(cur), alt: '' }), l); }))),
        err, h('div.row', { style: 'border-top:1px solid var(--line);padding-top:16px' }, btn(p.hidden ? 'Show on website' : 'Hide from website', act(async () => { await put({ hidden: !p.hidden }); paint(); toast(p.hidden ? 'Showing again' : 'Hidden from your website'); }, err), 'alt'),
          btn('Delete photo', act(async () => { if (!await ask('Delete this photo?', 'It comes off your website and can\'t be brought back.', 'Delete')) return; S.content.photos = (await api('admin/remove-photo', { id })).photos; close(); draw(); toast('Photo deleted'); }, err), 'bad')));
    };
    paint();
  });
}

// ---------- text ----------
let n = 0; const uid = () => 'f' + ++n;
VIEWS.text = () => {
  const c = structuredClone(S.content);
  const inp = (label, obj, key, max, area, help) => { const id = uid(); return field(id, label, { area, value: obj[key], maxlength: max, oninput: (e) => { obj[key] = e.target.value; dirty = true; } }, help); };
  const saver = (name, get) => { const err = h('p.err', { role: 'alert' }); return h('div', {}, err, btn('Save', act(async () => { const v = (await api('admin/section', { name, value: get() })).value; S.content[name] = v; dirty = false; toast('Saved. It\'s live on your website.'); }, err))); };
  const sec = (title, sub, body, openIt) => h('details.card.sec', { open: openIt }, h('summary', {}, h('div', {}, h('h3', {}, title), h('div.small.mut', {}, sub))), h('div', {}, body));
  const many = (key, blank, row, addLabel, none) => { const box = h('div'), paint = () => box.replaceChildren(...(c[key].length ? [] : [h('p.mut', {}, none)]), ...c[key].map((x, i) => h('div.part', {}, row(x), h('div.row', { style: 'margin-top:12px' }, i > 0 && btn('Move up', () => { c[key].splice(i - 1, 0, c[key].splice(i, 1)[0]); dirty = true; paint(); }, 'alt'), btn('Remove', () => { c[key].splice(i, 1); dirty = true; paint(); }, 'bad')))), h('div', { style: 'margin-top:18px' }, btn(addLabel, () => { c[key].push({ ...blank }); dirty = true; paint(); box.querySelectorAll('.part:last-of-type input,.part:last-of-type textarea')[0]?.focus(); }, 'alt'))); paint(); return [box, saver(key, () => c[key])]; };
  return [head('Text', 'Change the words on your website.', h('a.btn.alt', { href: '/?edit' }, 'Edit on your website')),
    sec('Reviews', c.reviews.length ? `${c.reviews.length} on your website` : 'None yet, so this section is hidden', many('reviews', { q: '', who: '', what: '' }, (r) => [inp('What they said', r, 'q', 500, true), inp('Name', r, 'who', 80), inp('Event and place (optional)', r, 'what', 80, false, 'For example: Reception, Virginia')], 'Add a review', 'Add words from real clients and the reviews section appears on your website.')),
    sec('Welcome and about', 'The first words people read', [inp('Welcome text', c.text, 'lead', 400, true), inp('About, first paragraph', c.text, 'about1', 900, true), inp('About, second paragraph', c.text, 'about2', 900, true), saver('text', () => c.text)]),
    sec('Celebrations', c.services.map((s) => s.name).join(', '), [c.services.map((s) => { const o = { f: s.feats.join('\n') }, id = uid(); return h('div.part', {}, h('h3', {}, s.name), inp('Small heading', s, 'kicker', 60), inp('Description', s, 'copy', 500, true), field(id, 'What\'s included, one per line', { area: true, value: o.f, oninput: (e) => { s.feats = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); dirty = true; } })); }), saver('services', () => c.services)]),
    sec('Looks', 'Classic, Signature, Couture', [c.looks.map((l) => inp(l.name, l, 'copy', 240, true)), saver('looks', () => c.looks)]),
    sec('Questions', `${c.faqs.length} on your website`, many('faqs', { q: '', a: '' }, (f) => [inp('Question', f, 'q', 160), inp('Answer', f, 'a', 900, true)], 'Add a question', 'No questions yet.'))];
};
window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

// ---------- account ----------
VIEWS.account = () => {
  const e1 = h('p.err', { role: 'alert' }), e2 = h('p.err', { role: 'alert' });
  return [head('Account', `Signed in as ${S.user.email}`, btn('Sign out', act(async () => { await api('auth/logout', {}); S = null; gate(); }), 'alt')), h('div.stack', { style: 'max-width:560px' },
    h('div.card', {}, h('h2', {}, 'Booking alerts'), h('p.mut', { style: 'margin-top:6px' }, 'Get an email when someone asks about a date. It never includes their details.'),
      h('form', { onsubmit: act(async () => { const j = await api('admin/alert', { email: $('#al').value }); S.settings.alertEmail = j.alertEmail; e1.style.color = 'var(--ink)'; e1.textContent = !j.alertEmail ? 'Alerts are off.' : j.sent?.ok ? 'Saved. We sent a test email, so check your inbox and spam.' : 'Saved. Check your inbox for an activation email from FormSubmit and click it, then press Save again to test.'; }, e1) }, field('al', 'Send alerts to', { type: 'email', value: S.settings.alertEmail, maxlength: 120, placeholder: 'you@example.com' }, 'Leave it empty to turn alerts off.'), e1, btn('Save and send a test', null, '', { type: 'submit' }))),
    h('div.card', {}, h('h2', {}, 'Share your links'), h('div.f', {}, h('div.lab', {}, 'Website'), copyBox(location.origin + '/', 'Website link')), h('div.f', {}, h('div.lab', {}, 'Digital card'), copyBox(location.origin + '/card/', 'Digital card link'))),
    S.user.manager && people(),
    h('div.card', {}, h('h2', {}, 'Password'), h('form', { onsubmit: act(async (ev) => { await api('auth/password', { current: $('#p0').value, password: $('#p1').value }); ev.target.reset(); toast('Password changed. Other devices were signed out.'); }, e2) }, h('input', { type: 'email', value: S.user.email, autocomplete: 'username', readonly: true, hidden: true }), pwField('p0', 'Current password', 'current-password'), pwField('p1', 'New password', 'new-password', PWHELP), e2, btn('Change password', null, '', { type: 'submit' })),
      h('details', {}, h('summary', {}, 'Lost a phone or computer?'), h('p.help', { style: 'margin-bottom:12px' }, 'This signs you out on every device, including this one.'), btn('Sign out everywhere', act(async () => { await api('auth/everywhere', {}); S = null; gate('You\'re signed out on every device.'); }), 'alt'))))];
};
function people() {
  const list = h('div', {}, h('p.mut', { style: 'margin-top:10px' }, 'Loading…')), err = h('p.err', { role: 'alert' }), result = h('div');
  const show = (j, who) => result.replaceChildren(h('div.card', { style: 'background:var(--goldbg);margin-top:14px' }, h('p', { style: 'margin-bottom:10px' }, `${j.reset ? 'New password' : 'Invite'} link for ${who}. Send it only to them. It works once and expires in ${j.hours / 24} days.`), copyBox(j.url, 'Private link')));
  const load = async () => { try { const { people: ps } = await api('admin/people'); list.replaceChildren(...ps.map((p) => h('div.item', { style: 'flex-wrap:wrap' }, h('div', {}, h('b', { style: 'font-weight:500' }, p.name), p.email === S.user.email && ' (you)', h('div.small.mut', { style: 'overflow-wrap:anywhere' }, `${p.email} · last signed in ${ago(p.seen)}`)), p.email !== S.user.email && h('div.row', {}, btn('Password link', act(async () => show(await api('admin/invite', { email: p.email }), p.name), err), 'alt'), btn('Remove', act(async () => { if (!await ask(`Remove ${p.name}?`, 'They are signed out right away and can\'t get back in.', 'Remove')) return; await api('admin/remove-person', { email: p.email }); await load(); }, err), 'bad'))))); } catch (e) { list.replaceChildren(h('p.err', {}, e.message)); } };
  load();
  const mg = h('input', { type: 'checkbox', id: 'mg', style: 'width:22px;height:22px;accent-color:#86672c' });
  return h('div.card', {}, h('h2', {}, 'People'), h('div', { style: 'margin-top:10px' }, list), h('details', {}, h('summary', {}, 'Invite someone'), h('form', { onsubmit: act(async (ev) => { const nm = $('#in').value; show(await api('admin/invite', { name: nm, email: $('#ie').value, manager: mg.checked }), nm); ev.target.reset(); }, err) }, field('in', 'Name', { maxlength: 60, required: true }), field('ie', 'Email', { type: 'email', maxlength: 120, required: true }), h('div.row', { style: 'margin-top:16px' }, mg, h('label', { for: 'mg', style: 'margin:0' }, 'Can invite and remove people')), h('div', { style: 'margin-top:16px' }, btn('Create invite link', null, '', { type: 'submit' })))), err, result);
}

// ---------- start ----------
(async () => {
  if (await fromLink()) return;
  try { const { user } = await api('auth/me'); if (user) await open(); else gate(); } catch (e) { gate(e.message); }
})();
window.addEventListener('hashchange', fromLink);
})();
