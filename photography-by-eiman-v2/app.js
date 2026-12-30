/* Behaviour: routing, menu, viewer, films, portfolio, explorer. */
{
const { P, img, href, asset, money, pack, travel } = globalThis.SITE_PAGES, S = globalThis.SITE, env = globalThis.ENV;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
globalThis.STORE = store;
const main = $('#main');
let reelT, watch;

/* ---- each page ---- */
function start(page) {
  clearInterval(reelT); watch?.disconnect();
  $$('.hd nav a').forEach(a => a.getAttribute('href') === href(page.split('/')[0]) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  // hero reel: a slow edit between frames
  const reel = $('[data-reel]');
  if (reel && !calm) {
    const hero = reel.closest('.hero'), more = JSON.parse(reel.dataset.reel); let n = 0, off = false;
    const add = () => { if (!more.length) return; const id = more.shift(), d = document.createElement('div'); d.className = 'shot'; d.innerHTML = img(id, { alt: '', eager: 1, tallFile: S.photos[id + '-tall'] || id === 'meadow' ? 'meadow-tall' : 0 }).replace('fetchpriority="high"', ''); reel.append(d); };
    reelT = setInterval(() => { if (off || document.hidden || scrollY > innerHeight) return; add(); const s = $$('.shot', reel); const next = s[(n + 1) % s.length], im = $('img', next); (im.decode ? im.decode() : Promise.resolve()).then(() => { s[n % s.length]?.classList.remove('on'); s.forEach(x => x.classList.toggle('on', x === next)); n = s.indexOf(next); }).catch(() => {}); }, 6500);
    $('.pause', hero).onclick = e => { off = !off; hero.classList.toggle('paused', off); e.target.setAttribute('aria-pressed', off); e.target.textContent = off ? 'Play motion' : 'Pause motion'; };
  } else $('.pause')?.remove();
  // sticky chapters
  const ch = $$('[data-ch]');
  if (ch.length) { watch = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('.stick>div').forEach((d, i) => d.classList.toggle('on', i <= +e.target.dataset.ch)); }), { rootMargin: '-45% 0px -45% 0px' }); ch.forEach(c => watch.observe(c)); }
  // portfolio
  const pf = $('.pf');
  if (pf) {
    $$('[data-view]').forEach(b => b.onclick = () => { const go = () => { pf.dataset.v = b.dataset.view; $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.flt').hidden = b.dataset.view === 'co'; }; document.startViewTransition && !calm ? document.startViewTransition(go) : go(); });
    $$('[data-cat]').forEach(b => b.onclick = () => { const c = b.dataset.cat; $$('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-c]', pf).forEach(f => f.hidden = c && f.dataset.c !== c); $('.wall').classList.toggle('f', !!c); $('#pf-st').textContent = `${$$('.wall figure:not([hidden])').length} photographs shown`; const v = $('.sh-g button:not([hidden])'); v && v.click(); });
    $$('[data-sheet]').forEach(b => { const show = () => { $('.sh-big').innerHTML = img(b.dataset.sheet, { alt: '', sizes: '50vw' }).replace('loading="lazy"', '') + `<p>${S.photos[b.dataset.sheet].caption}</p>`; $$('.sh-g button').forEach(x => x === b ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); }; b.onclick = show; });
  }
  // guide tabs
  $$('[role=tab]').forEach((t, i, all) => { const pick = n => { all.forEach((x, j) => { x.setAttribute('aria-selected', j === n); x.tabIndex = j === n ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = j !== n; }); all[n].focus(); }; t.onclick = () => pick(i); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + all.length) % all.length); } }; });
  // faq topics
  $$('[data-to]').forEach(b => b.onclick = () => { const s = $('#' + b.dataset.to); s.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); s.focus({ preventScroll: true }); });
  // package explorer
  const xp = $('#explorer');
  if (xp) { const out = () => { const p = pack(xp.elements.xp.value), t = xp.elements.xt.value, lo = money(p.price + S.travel.min), hi = money(p.price + S.travel.max);
    $('#xp-out').innerHTML = `<p>${p.starting ? 'Starting estimate, travel included' : 'Estimate, travel included'}</p><p class="est">${p.starting ? `<span class="sr">from </span>${lo}+` : `${lo}–${hi}`}</p><dl><div><dt>${p.name}</dt><dd>${p.starting ? 'Starting at ' : ''}${money(p.price)}</dd></div><div><dt>Travel, by location</dt><dd>${travel}</dd></div><div><dt>Edited photos</dt><dd>Unlimited</dd></div></dl><p class="fine">${p.starting ? 'Sessions of five hours or more are quoted once Eiman knows the schedule, so the final price may be higher.' : 'The session price is set. Travel depends on where we meet.'} Anything outside this collection is quoted separately.</p><a class="btn" href="${href('book')}" data-book='{"pack":"${p.id}","type":"${t}"}'><span>Take this to my inquiry</span></a>`; }; xp.oninput = out; xp.onsubmit = e => e.preventDefault(); out(); }
  if ($('#bk')) globalThis.startBooking?.();
  $('.stickb').classList.toggle('on', false);
}

/* ---- routes (hash version) ---- */
const routes = Object.fromEntries(Object.keys(P).map(k => [k ? k.replace(/\//g, '-') : 'home', k])), seen = new Map();
let here = null, viaClick = false;
const fromHash = () => { const h = location.hash.slice(1); return h ? (h in routes ? routes[h] : '404') : ''; };
function render(route) {
  const pg = P[route]();
  document.body.dataset.tone = pg.tone; pg.bare ? document.body.dataset.bare = '' : delete document.body.dataset.bare;
  document.title = pg.title; main.innerHTML = pg.html; $('.hd').classList.remove('up'); start(route);
}
function go() {
  const r = fromHash(); if (r === here) return;
  if (here !== null) seen.set(here, scrollY);
  const back = !viaClick && here !== null, y = back ? seen.get(r) || 0 : 0; viaClick = false; here = r;
  const swap = () => { render(r); scrollTo({ top: y, behavior: 'instant' }); };
  if (document.startViewTransition && !calm) { const t = document.startViewTransition(swap); t.ready.catch(() => {}); t.finished.catch(() => {}); t.updateCallbackDone.then(focusTop); } else { swap(); focusTop(); }
}
function focusTop() { const h = $('h1', main); if (h) { h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); } }
if (!env.static) {
  addEventListener('hashchange', () => { if (location.hash !== '#main') go(); });
  const r = fromHash(); if (r !== '') { here = r; render(r); } else { here = ''; start(''); }
} else start(document.body.dataset.route);

/* ---- clicks ---- */
const menu = $('#menu'), lb = $('#lb'), fp = $('#fp');
document.addEventListener('click', e => {
  const t = e.target, a = t.closest('a');
  if (t.closest('.skip')) { e.preventDefault(); main.tabIndex = -1; main.focus(); return; }
  const bk = t.closest('[data-book]'); if (bk) { const d = store.get('eiman-inquiry') || {}; store.set('eiman-inquiry', { ...d, ...JSON.parse(bk.dataset.book), step: 0 }); }
  if (a && t.closest('[data-share]')) { $$('.vt').forEach(v => v.style.viewTransitionName = 'none'); const i = $('img', a); if (i) i.style.viewTransitionName = 'shared'; }
  if (a && /^#/.test(a.getAttribute('href') || '')) { viaClick = true; if (menu.open) menu.close(); if (a.getAttribute('href') === location.hash || (a.getAttribute('href') === '#home' && here === '')) { viaClick = false; scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }
  if (t.closest('.mn')) { menu.showModal(); pic('meadow'); }
  if (t.closest('[data-close]')) t.closest('dialog').close();
  const z = t.closest('[data-zoom]'); if (z) openLb(z);
  const f = t.closest('[data-film]'); if (f) openFilm(+f.dataset.film);
});
const pic = id => { const m = $('.menu-p'); if (m.dataset.p === id || innerWidth <= 860) return; m.dataset.p = id; m.insertAdjacentHTML('beforeend', img(id, { alt: '', sizes: '42vw' }).replace('loading="lazy"', '')); while (m.children.length > 2) m.firstChild.remove(); };
for (const ev of ['mouseover', 'focusin']) menu.addEventListener(ev, e => { const l = e.target.closest('[data-pic]'); l && pic(l.dataset.pic); });

/* ---- photograph viewer ---- */
function openLb(z) {
  const wall = z.closest('.wall.f'), set = (wall ? $$('figure:not([hidden]) [data-zoom]', wall).map(x => x.dataset.zoom) : (z.dataset.set || z.dataset.zoom).split(',')).filter((v, i, a) => S.photos[v] && a.indexOf(v) === i); let i = Math.max(0, set.indexOf(z.dataset.zoom));
  lb.innerHTML = `<div class="lb-b"><span class="lb-n" role="status"></span><button type="button" data-close>Close</button></div><div class="lb-s" tabindex="0" role="region" aria-label="Photographs, swipe or use arrow keys">${set.map(p => `<div>${img(p, { sizes: '100vw' })}</div>`).join('')}</div><div class="lb-b"><button type="button" data-d="-1">Previous</button><span class="lb-c"></span><button type="button" data-d="1">Next</button></div>`;
  const s = $('.lb-s', lb), note = () => { $('.lb-n', lb).textContent = `${i + 1} of ${set.length}`; $('.lb-c', lb).textContent = S.photos[set[i]].caption; $$('[data-d]', lb).forEach(b => b.disabled = false); };
  const to = (n, smooth = !calm) => { i = (n + set.length) % set.length; s.scrollTo({ left: i * s.clientWidth, behavior: smooth ? 'smooth' : 'instant' }); note(); };
  const im = $('img', z), show = () => { im.style.viewTransitionName = ''; lb.showModal(); to(i, false); };
  if (document.startViewTransition && !calm) { $$('.vt').forEach(v => v.style.viewTransitionName = 'none'); im.style.viewTransitionName = 'shared'; const t = document.startViewTransition(() => { show(); const L = $$('.lb-s img', lb)[i]; L.style.viewTransitionName = 'shared'; }); t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => { $$('.lb-s img', lb).forEach(x => x.style.viewTransitionName = ''); $$('.vt').forEach(v => v.style.viewTransitionName = ''); }); } else show();
  s.addEventListener('scrollend', () => { const n = Math.round(s.scrollLeft / s.clientWidth); if (n !== i) { i = n; note(); } });
  $$('[data-d]', lb).forEach(b => b.onclick = () => to(i + +b.dataset.d));
  lb.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); to(i + d); } };
  lb.onclose = () => { lb.innerHTML = ''; z.focus(); };
}
/* ---- films ---- */
function openFilm(n) { const f = S.films[n]; fp.innerHTML = `<div><b>${f.title}</b><button type="button" data-close>Close</button></div><video controls playsinline loop preload="metadata" poster="${asset(`img/${f.poster}.webp`)}" aria-label="${f.title}: ${f.note}"><source src="${asset(`video/clip-${f.file}.mp4`)}" type="video/mp4"></video><p>${f.note} Silent clip.</p>`; fp.showModal(); $('video', fp).play().catch(() => {}); fp.onclose = () => fp.innerHTML = ''; }

/* ---- header, sticky inquiry, pointer details ---- */
let last = 0; addEventListener('scroll', () => { const y = scrollY, h = $('.hd'); if (Math.abs(y - last) < 6) return; h.classList.toggle('up', y > 500 && y < last); last = y; $('.stickb').classList.toggle('on', y > innerHeight * .8 && y + innerHeight < document.documentElement.scrollHeight - 260); }, { passive: true });
if (fine && !calm) {
  const cur = $('.cur');
  addEventListener('pointermove', e => { const el = e.target.closest?.('[data-cursor]'); cur.classList.toggle('on', !!el); if (el) { cur.textContent = el.dataset.cursor; cur.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 150)}px,${e.clientY + 18}px)`; }
    const m = e.target.closest?.('.mag'); if (m) { const r = m.getBoundingClientRect(); m.firstElementChild.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .06}px,${(e.clientY - r.top - r.height / 2) * .14}px)`; m.onpointerleave = () => m.firstElementChild.style.transform = ''; } }, { passive: true });
}
}
