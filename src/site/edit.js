'use strict';
(async () => {
const M = window.mhSite, { D, el } = M, $ = (s) => document.querySelector(s);
const css = el('link'); css.rel = 'stylesheet'; css.href = '/edit.css' + (document.currentScript?.src.match(/\?v=\w+/)?.[0] || ''); document.head.append(css);

const call = async (path, data, raw) => {
  let r; try { r = await fetch('/api/admin/' + path, data === undefined ? {} : raw ? { method: 'POST', body: data } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); } catch { throw new Error('No connection. Your changes are still here, so try again in a moment.'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; } return j;
};
let A; try { A = await call('all'); } catch (e) { if (e.status === 401) return location.replace('/portal/?edit'); alert(e.message); return; }

const pick = (c) => structuredClone({ photos: c.photos, slots: c.slots, text: c.text, services: c.services });
let C = pick(A.content), past = [], saving = false;
const local = new Map(), sent = new Map(); // new photos wait here until Save
const clean = JSON.stringify(C), dirty = () => JSON.stringify(C) !== clean;
const url = (p, small) => local.has(p.id) ? local.get(p.id).url : p.id.startsWith('seed-') ? `/photos/${p.id.slice(5)}.jpg` : `/media/${p.id}${small ? '/s' : ''}`;
const change = (fn) => { past.push(structuredClone(C)); if (past.length > 60) past.shift(); fn(); draw(); };
const b = (label, fn, cls = '') => { const x = el('button', 'ed-btn ' + cls, label); x.type = 'button'; x.onclick = fn; return x; };

// ---------- pop-ups ----------
function dialog(title, fill) {
  const d = el('dialog', 'ed-dlg'), bd = el('div', 'bd'), close = () => { d.close(); d.remove(); };
  d.setAttribute('aria-label', title); d.append(el('div', 'hd', el('h2', null, title), b('Close', close)), bd);
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); d.addEventListener('click', (e) => { if (e.target === d) close(); });
  document.body.append(d); fill(bd, close); d.showModal();
}
const say = (title, text, yes, no = 'Cancel', cls = 'go') => new Promise((ok) => {
  const d = el('dialog', 'ed-dlg'), end = (v) => { d.close(); d.remove(); ok(v); };
  d.append(el('div', 'bd', el('h2', null, title), el('p', null, text), el('div', 'ed-row', b(yes, () => end(true), cls), no && b(no, () => end(false)))));
  d.addEventListener('cancel', (e) => { e.preventDefault(); end(false); }); document.body.append(d); d.showModal();
});
const choose = (multiple) => new Promise((ok) => { const i = el('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = multiple; i.hidden = true; i.onchange = () => { ok([...i.files]); i.remove(); }; i.oncancel = () => { ok([]); i.remove(); }; document.body.append(i); i.click(); });
async function ready(files) { // resizes photos and shows them straight away
  const out = [], bad = []; for (const [n, f] of files.entries()) { status(`Preparing photo ${n + 1} of ${files.length}…`); try { const s = await window.mhShrink(f), id = 'new-' + Math.random().toString(36).slice(2); local.set(id, { ...s, url: URL.createObjectURL(s.large) }); out.push({ id, t: '', c: 'Other', r: s.ratio, hidden: false }); } catch (e) { bad.push(`${f.name}: ${e.message}`); } }
  status(); if (bad.length) await say('Some photos didn\'t work', bad.join(' '), 'OK', null); return out;
}
const catRow = (now, set) => { const row = el('div', 'ed-row'), paint = (v) => row.replaceChildren(...A.categories.map((c) => { const x = b(c, () => { set(c); paint(c); }); x.setAttribute('aria-pressed', c === v); return x; })); paint(now); return row; };

// ---------- photos ----------
async function addAt(afterId, guess) {
  const got = await ready(await choose(true)); if (!got.length) return;
  let c = A.categories.includes(guess) ? guess : 'Nikkah';
  dialog(got.length === 1 ? 'Add 1 photo' : `Add ${got.length} photos`, (bd, close) => {
    const pics = el('div', 'ed-pick', ...got.map((p) => { const i = el('img'); i.src = url(p); i.alt = ''; const w = el('button', null, i); w.type = 'button'; w.tabIndex = -1; return w; }));
    bd.append(pics, el('div', null, el('div', 'lb', 'Which celebration?'), catRow(c, (v) => { c = v; })), b(got.length === 1 ? 'Place photo' : 'Place photos', () => { close(); change(() => { const at = afterId ? C.photos.findIndex((p) => p.id === afterId) + 1 : 0; C.photos.splice(at, 0, ...got.map((p) => ({ ...p, c }))); }); }, 'go'));
  });
}
const swap = (oldId, p) => { const i = C.photos.findIndex((x) => x.id === oldId), o = C.photos[i]; C.photos[i] = { ...p, t: o.t, c: o.c, ...(o.solo ? { solo: true } : {}) }; for (const k in C.slots) if (C.slots[k] === oldId) C.slots[k] = p.id; };
const drop = (id) => change(() => { C.photos = C.photos.filter((p) => p.id !== id); });
function edit(id) {
  const p = C.photos.find((x) => x.id === id);
  dialog('Edit photo', (bd, close) => {
    let c = p.c; const im = el('img', 'big'), t = el('input'), lab = el('label', null, 'Title'); im.src = url(p); im.alt = ''; t.type = 'text'; t.id = 'ed-t'; t.maxLength = 80; t.value = p.t; t.placeholder = 'For example: Red rose reception stage'; lab.htmlFor = 'ed-t';
    bd.append(im, el('div', null, lab, t), el('div', null, el('div', 'lb', 'Celebration'), catRow(c, (v) => { c = v; })),
      el('div', 'ed-row', b('Done', () => { close(); if (t.value.trim() !== p.t || c !== p.c) change(() => { const x = C.photos.find((y) => y.id === id); x.t = t.value.trim(); x.c = c; }); }, 'go'),
        b('Swap for another photo', async () => { const [n] = await ready((await choose(false)).slice(0, 1)); if (n) { close(); change(() => { swap(id, n); const x = C.photos.find((y) => y.id === n.id); x.t = t.value.trim(); x.c = c; }); } }), b('Remove', () => { close(); drop(id); }, 'bad')));
  });
}
M.hook((list, filt) => {
  const g = $('#pf'), vis = C.photos.filter((p) => !p.hidden && !p.solo), add = el('button', 'ed-add', vis.length ? '+ Add photos' : '+ Add your first photos'); add.type = 'button'; add.onclick = () => addAt(null, filt);
  g.replaceChildren(add, ...list.map((p, i) => {
    const im = el('img'); im.src = p.s; im.alt = p.t || p.c; im.loading = 'lazy';
    const tool = (sym, name, fn, off, cls) => { const x = el('button', cls, sym); x.type = 'button'; x.title = name; x.setAttribute('aria-label', `${name}: ${p.t || p.c}`); x.disabled = off; x.dataset.k = p.id + sym; x.onclick = () => { fn(); document.querySelector(`[data-k="${CSS.escape(p.id + sym)}"]`)?.focus(); }; return x; };
    const move = (o) => () => change(() => { const a = C.photos.findIndex((x) => x.id === p.id), to = C.photos.findIndex((x) => x.id === list[i + o].id), [x] = C.photos.splice(a, 1); C.photos.splice(to, 0, x); });
    const t = el('div', 'tile ed', im, el('div', 'ov', el('small', null, p.c), p.t ? el('b', null, p.t) : null), el('div', 'ed-tools', tool('←', 'Move earlier', move(-1), i === 0), tool('→', 'Move later', move(1), i === list.length - 1), tool('✎', 'Edit', () => edit(p.id)), tool('+', 'Add photos after this one', () => addAt(p.id, p.c)), tool('✕', 'Remove', () => drop(p.id), false, 'x')), local.has(p.id) ? el('span', 'ed-tag', 'Not saved yet') : null);
    t.style.aspectRatio = String(Math.min(1.5, Math.max(.68, p.r))); t.style.animation = 'none'; return t;
  }));
});

// ---------- main photos ----------
const SPOT = { studio: ['#arch1', 'Reception'], round: ['#floaty', 'Nikkah'] };
const slotPhoto = (k, cat) => { const s = C.photos.filter((p) => !p.hidden); return s.find((p) => p.id === C.slots[k]) || s.find((p) => p.c === cat) || s[0]; };
function spot(k, cat) {
  dialog('Choose a photo for this spot', (bd, close) => {
    const cur = slotPhoto(k, cat);
    bd.append(b('Upload a new photo', async () => { const [n] = await ready((await choose(false)).slice(0, 1)); if (n) { close(); change(() => { C.photos.push({ ...n, c: A.categories.includes(cat) ? cat : 'Other', solo: true }); C.slots[k] = n.id; }); } }, 'go'),
      el('div', null, el('div', 'lb', 'Or use one you already have'), el('div', 'ed-pick', ...C.photos.filter((p) => !p.hidden).map((p) => { const i = el('img'); i.src = url(p, true); i.alt = p.t || p.c; i.loading = 'lazy'; const x = el('button', null, i); x.type = 'button'; x.setAttribute('aria-pressed', p.id === cur?.id); x.onclick = () => { close(); change(() => { C.slots[k] = p.id; }); }; return x; }))));
  });
}
for (const [k, [s, cat]] of Object.entries(SPOT)) $(s).append(b('Change photo', () => spot(k, cat), 'ed-spot'));
$('#tarch').append(b('Change photo', () => spot('c' + M.tab(), C.services[M.tab()].name), 'ed-spot'));

// ---------- words ----------
function words(id, get, set, max) {
  const e = $('#' + id); e.contentEditable = 'plaintext-only'; if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true';
  e.setAttribute('role', 'textbox'); e.setAttribute('aria-multiline', 'true'); e.spellcheck = true; let was = null;
  e.addEventListener('focus', () => { was = structuredClone(C); });
  e.addEventListener('paste', (v) => { v.preventDefault(); document.execCommand('insertText', false, v.clipboardData.getData('text/plain').replace(/\s+/g, ' ')); });
  e.addEventListener('keydown', (v) => { if (v.key === 'Enter') { v.preventDefault(); e.blur(); } });
  e.addEventListener('input', () => { const t = e.textContent.replace(/\s+/g, ' ').trim(); set(t.slice(0, max)); status(t.length > max ? `That text is too long. Keep it under ${max} characters.` : undefined); });
  e.addEventListener('blur', () => { if (was && JSON.stringify(was) !== JSON.stringify(C)) past.push(was); was = null; if (e.textContent !== get()) e.textContent = get(); draw(); });
  return () => { if (document.activeElement !== e && e.textContent !== get()) e.textContent = get(); };
}
const svc = () => C.services[M.tab()];
const texts = [words('lead', () => C.text.lead, (v) => { C.text.lead = v; }, 400), words('about1', () => C.text.about1, (v) => { C.text.about1 = v; }, 900), words('about2', () => C.text.about2, (v) => { C.text.about2 = v; }, 900)];
words('tkick', () => svc().kicker, (v) => { svc().kicker = v; }, 60); words('tcopy', () => svc().copy, (v) => { svc().copy = v; }, 500);

// ---------- save ----------
const msg = el('p'), undo = b('Undo', () => { C = past.pop(); draw(); }), exit = b('Exit', async () => { if (!dirty() || await say('Leave without saving?', 'Your changes will be lost.', 'Leave', 'Keep editing', 'bad')) { C = JSON.parse(clean); location.href = '/'; } }), save = b('Save', publish, 'go');
const more = el('a', 'ed-btn', 'Portal'); more.href = '/portal/'; msg.setAttribute('role', 'status');
document.body.append(el('div', 'ed-bar', msg, more, undo, exit, save)); document.body.classList.add('ed-on');
function status(t) { const n = dirty(); msg.textContent = t || (n ? 'You have changes that aren\'t live yet.' : 'You\'re editing your website. Change any photo or outlined text.'); undo.disabled = saving || !past.length; save.disabled = saving || !n; exit.disabled = saving; }
function draw() {
  const tab = M.tab();
  D.photos = C.photos.filter((p) => !p.hidden && !p.solo).map((p) => ({ id: p.id, t: p.t, c: p.c, r: p.r, s: url(p, true), l: url(p) }));
  for (const [k, [s, cat]] of Object.entries(SPOT)) { const p = slotPhoto(k, cat); $(s).style.background = p ? `url("${url(p)}") center/cover` : ''; }
  D.services.forEach((s, i) => { const p = slotPhoto('c' + i, s.name); s.img = p ? url(p) : null; s.kicker = C.services[i].kicker; s.copy = C.services[i].copy; });
  M.setTab(tab, true); texts.forEach((f) => f()); M.redraw(); status();
}
async function publish() {
  if (saving || !dirty()) return; saving = true; document.activeElement?.blur();
  const shade = el('dialog', 'ed-dlg'), line = el('p', null, 'Saving…'); shade.append(el('div', 'bd', el('h2', null, 'Putting your changes live'), line, el('p', null, 'Keep this page open.'))); shade.addEventListener('cancel', (e) => e.preventDefault()); document.body.append(shade); shade.showModal();
  try {
    const fresh = C.photos.filter((p) => local.has(p.id) && (!p.solo || Object.values(C.slots).includes(p.id)));
    for (const [i, p] of fresh.entries()) { if (sent.has(p.id)) continue; line.textContent = `Uploading photo ${i + 1} of ${fresh.length}`; const s = local.get(p.id), f = new FormData(); f.set('stage', '1'); f.set('large', s.large, 'l.jpg'); f.set('small', s.small, 's.jpg'); f.set('ratio', s.ratio); sent.set(p.id, (await call('upload', f, true)).id); }
    line.textContent = 'Almost done';
    const real = (id) => sent.get(id) || id, keep = C.photos.filter((p) => !local.has(p.id) || sent.has(p.id));
    await call('publish', { rev: A.rev, photos: keep.map((p) => ({ id: real(p.id), t: p.t, c: p.c, solo: !!p.solo })), slots: Object.fromEntries(Object.entries(C.slots).map(([k, v]) => [k, real(v)])), text: C.text, services: C.services });
    C = JSON.parse(clean); try { sessionStorage.setItem('mh-saved', '1'); } catch {} location.reload();
  } catch (e) {
    shade.close(); shade.remove(); saving = false; status('Not saved yet. Your changes are still here.');
    if (e.status === 410) sent.clear();
    if (e.status === 401) { if (await say('Your login ended', 'Sign in again in the new tab, then come back here and press Save. Your changes are still on this page.', 'Sign in')) window.open('/portal/', '_blank', 'noopener'); } else await say('That didn\'t save', e.message, 'OK', null);
  }
}
window.addEventListener('beforeunload', (e) => { if (dirty()) e.preventDefault(); });
draw();
try { if (sessionStorage.getItem('mh-saved')) { sessionStorage.removeItem('mh-saved'); status('Saved. Your changes are live.'); } } catch {}
})();
