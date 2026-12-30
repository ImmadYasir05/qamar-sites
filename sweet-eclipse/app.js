/* Behaviour. Runs on both the hash routed preview and the static site. */
{
const { P, env, href, menuPanel, itemDialog, icon, star, btn, phase, esc, A, today, fmtDate, fmtTime } = PAGES, S = SITE;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const main = $('#main'), nav = $('#nav'), mm = $('#mm'), live = $('#live');
let route = { slug: '', p: '' }, tidy = [];
const say = t => { live.textContent = ''; setTimeout(() => live.textContent = t, 60) };
const setLogo = v => document.documentElement.dataset.logo = v;
setLogo(S.preview && store.get('se-logo') || S.logo);

/* ---- navigation */
const onScroll = () => { nav.classList.toggle('on', scrollY > 60 || !$('#ddp').hidden); const st = $('.stick'); st.classList.toggle('on', scrollY > innerHeight * .7); drift() };
const dd = o => { $('#ddp').hidden = !o; $('#ddb').setAttribute('aria-expanded', o); onScroll() };
$('#ddb').onclick = () => dd($('#ddp').hidden);
if (matchMedia('(hover:hover)').matches) { let t; const w = $('.dd'); w.onmouseenter = () => { clearTimeout(t); t = setTimeout(() => dd(true), 120) }; w.onmouseleave = () => { clearTimeout(t); t = setTimeout(() => dd(false), 260) }; $('#ddb').onclick = () => { clearTimeout(t); dd(true) } }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ddp').hidden) { dd(false); $('#ddb').focus() } });
$('.dd').addEventListener('focusout', e => { if (e.relatedTarget && !$('.dd').contains(e.relatedTarget)) dd(false) });
$('#mb').onclick = () => { mm.showModal(); $('#mb').setAttribute('aria-expanded', 'true'); setTimeout(() => $('.ecl', mm).classList.add('seen'), 200) };
$('#mc').onclick = () => mm.close(); mm.onclose = () => $('#mb').setAttribute('aria-expanded', 'false');
mm.addEventListener('click', e => { if (e.target.closest('a')) mm.close() });
addEventListener('scroll', onScroll, { passive: true });

/* ---- scroll motion, never touching native scroll */
let dr = [], tick = 0;
const drift = () => { if (calm || tick) return; tick = requestAnimationFrame(() => { tick = 0; for (const i of dr) { const b = i.parentNode.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue; i.style.translate = `0 ${(((b.top + b.height / 2) / innerHeight - .5) * -7).toFixed(2)}%` } }) };
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add(e.target.matches('.ecl') ? 'seen' : 'v'); io.unobserve(e.target) } }), { threshold: .12, rootMargin: '0px 0px -5% 0px' });

const INIT = {
  ''() { film(); tale() },
  menu() { menu() }, gallery() { filters() }, book() { booking() }, 'brand-activations'() { cupSketch() }, loyalty() { moonCard() }, faq() { faqSearch() }, 'bottled-lattes'() { steppers() }, 'brand-sheet'() { logoPick() }
};
function init(first) {
  const page = P[route.slug] || P['404'];
  tidy.forEach(f => f()); tidy = [];
  document.body.classList.toggle('bare', !!page.bare); nav.classList.toggle('dk', !!(page.nav === 'dark' || (page.bare && innerWidth <= 820)));
  $$('.lk a[data-s]').forEach(a => a.dataset.s === route.slug ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  dd(false); $$('[data-r],[data-m],.ecl', main).forEach(e => io.observe(e)); dr = $$('[data-m]>.pic>img', main);
  const f = store.get('se-fields') || {}; $$('.form input[id],.form textarea[id],.form select[id]', main).forEach(e => { if (f[e.id] && e.type !== 'file') e.value = f[e.id] });
  INIT[route.slug]?.(); onScroll();
}
main.addEventListener('input', e => { if (e.target.id && e.target.closest('.form')) { const f = store.get('se-fields') || {}; f[e.target.id] = e.target.value; store.set('se-fields', f) } });

/* ---- routing */
const parse = () => { const [s, p = ''] = location.hash.slice(1).split('--'); return { slug: s === 'home' ? '' : s, p } };
function go(first) {
  const n = parse(); if (!first && n.slug === route.slug && n.p === route.p) return;
  route = n; const page = P[n.slug] || P['404'];
  const swap = () => { main.innerHTML = page.html(n.p); document.title = n.slug === 'pop-ups' && n.p ? (S.events.find(e => e.id === n.p)?.title || 'Pop-Ups') + ' | Sweet Eclipse' : page.title; scrollTo(0, 0); init() };
  if (first && !n.slug) return init(true);
  if (first || calm || !document.startViewTransition) swap(); else document.startViewTransition(swap);
  if (!first) setTimeout(() => { const h = $('h1', main); if (h && document.activeElement?.closest('#booking') === null) { h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }) } say(document.title) }, 80);
}
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-skip]')) { e.preventDefault(); main.focus(); return }
  const j = t.closest('[data-jump]'); if (j) { const h = document.getElementById(j.dataset.jump); h.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }) }
  const a = t.closest('a[href^="#"]'); if (a && !env.web && a.getAttribute('href') === location.hash) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  const l = t.closest('[data-lb]'); if (l) lightbox(+l.dataset.lb, l);
  const it = t.closest('[data-item]'); if (it) { const [c, i] = it.dataset.item.split(':'), cat = S.menu.categories.find(x => x.id === c); dialog(itemDialog(cat, cat.items[i])) }
  const cp = t.closest('[data-copy]'); if (cp) copy($$('li', document.getElementById(cp.dataset.copy)).map((x, i) => `${i + 1}. ${x.textContent}`).join('\n'), $('.cp'));
});
async function copy(text, out) { try { await navigator.clipboard.writeText(text); out.textContent = 'Copied.' } catch (e) { out.textContent = 'Your browser blocked copying. Select the text instead.' } }

/* ---- home */
function film() {
  const v = $('#film'), b = $('#filmBtn'); if (!v) return; let user = calm || navigator.connection?.saveData;
  const label = () => { const p = v.paused; b.textContent = p ? 'Play film' : 'Pause film'; b.setAttribute('aria-pressed', p) };
  v.onplay = v.onpause = label; v.onerror = $('source', v).onerror = () => b.hidden = true;
  b.onclick = () => { if (v.paused) { user = false; v.play().catch(() => { }) } else { user = true; v.pause() } }; label();
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting && !user) v.play().catch(() => { }); else if (!e.isIntersecting) v.pause() }); o.observe(v); tidy.push(() => o.disconnect());
}
function tale() {
  const st = $$('.step'), fr = $$('.frames img'), set = i => { st.forEach((s, k) => s.classList.toggle('on', k === i)); fr.forEach((f, k) => f.classList.toggle('on', k === i)) }; set(0);
  const o = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && set(+e.target.dataset.i)), { rootMargin: innerWidth > 820 ? '-50% 0px -49% 0px' : '-68% 0px -30% 0px' }); st.forEach(s => o.observe(s)); tidy.push(() => o.disconnect());
}

/* ---- menu */
function menu() {
  const tabs = $$('[role=tab]', main), panel = $('#panel');
  const pick = (t, f) => { tabs.forEach(x => { x.setAttribute('aria-selected', x === t); x.tabIndex = x === t ? 0 : -1 }); panel.innerHTML = menuPanel(S.menu.categories.find(c => c.id === t.dataset.cat)); panel.setAttribute('aria-labelledby', t.id); f && t.focus(); const w = t.parentNode; w.scrollTo({ left: t.offsetLeft - w.clientWidth / 2 + t.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }) };
  tabs.forEach((t, i) => { t.onclick = () => pick(t); t.onkeydown = e => { const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); pick(tabs[(n + tabs.length) % tabs.length], true) } } });
  const cat = env.web ? location.hash.slice(1) : ''; const t = cat && tabs.find(x => x.dataset.cat === cat); if (t) pick(t);
}
function dialog(html) {
  const d = document.createElement('dialog'), back = document.activeElement; d.className = 'dlg'; d.setAttribute('aria-labelledby', 'dlg-h'); d.innerHTML = `<button class="x" type="button">Close</button><div class="bd">${html}</div>`;
  document.body.append(d); d.showModal(); $('#dlg-h', d).focus(); d.onclick = e => { if (e.target === d || e.target.closest('.x,a')) d.close() }; d.onclose = () => { d.remove(); back?.isConnected && back.focus() };
}

/* ---- gallery */
function filters() {
  const bs = $$('[data-filter]', main), items = $$('.gi', main);
  const set = k => { let n = 0; bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === k)); items.forEach(g => { const on = k === 'all' || g.dataset.cat.split(' ').includes(k); g.hidden = !on; g.classList.remove('pop'); if (on) { n++; void g.offsetWidth; g.classList.add('pop') } }); $('#gcount').textContent = `${n} pictures` };
  bs.forEach(b => b.onclick = () => set(b.dataset.filter)); const q = env.web ? new URLSearchParams(location.search).get('show') : route.p; if (q && bs.some(b => b.dataset.filter === q)) set(q);
}
function lightbox(i, from) {
  const list = $$('[data-lb]', main).filter(b => !b.closest('.gi').hidden).map(b => +b.dataset.lb); let k = list.indexOf(i), sx = null;
  const d = document.createElement('dialog'); d.className = 'lb'; d.setAttribute('aria-label', 'Picture viewer'); d.innerHTML = `<button class="x" type="button">Close</button><figure><img alt="" draggable="false"><figcaption><div><b></b><br><span></span></div><div class="nv"><button type="button" data-d="-1">Previous</button><button type="button" data-d="1">Next</button></div></figcaption></figure><p class="vh" role="status"></p>`;
  const im = $('img', d), show = s => { k = (k + s + list.length) % list.length; const g = S.gallery[list[k]]; im.style.opacity = 0; im.style.transform = s ? `translateX(${s * 40}px)` : 'scale(.97)'; const n = new Image; n.onload = n.onerror = () => { im.src = n.src; im.alt = g.alt; requestAnimationFrame(() => { im.style.opacity = 1; im.style.transform = 'none' }) }; n.src = A(`img/${g.img}.webp`); $('b', d).textContent = g.cap; $('span', d).textContent = (S.preview ? (g.real ? 'From Instagram' : 'Concept image, not a real event') + '. ' : '') + `${k + 1} of ${list.length}`; $('[role=status]', d).textContent = `${g.cap}. ${g.alt}` };
  document.body.append(d); d.showModal(); show(0);
  d.onclick = e => { const b = e.target.closest('[data-d]'); if (b) show(+b.dataset.d); else if (e.target.closest('.x')) d.close() };
  d.onkeydown = e => { if (e.key === 'ArrowRight') show(1); if (e.key === 'ArrowLeft') show(-1) };
  const f = $('figure', d); f.onpointerdown = e => sx = e.clientX; f.onpointerup = e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) show(e.clientX < sx ? 1 : -1); sx = null };
  d.onclose = () => { d.remove(); from.focus() };
}

/* ---- small pages */
function cupSketch() { const i = $('#mkn'), t = $('#mkx'); i.oninput = () => { const v = i.value.trim() || 'your name'; t.textContent = v; t.style.fontSize = Math.min(30, 210 / v.length) + 'px' }; $$('[name=mkc]').forEach(r => r.onchange = () => $('#mkm').style.fill = r.value) }
const moonPath = (p, r = 86, c = 100) => `M${c} ${c - r}A${r} ${r} 0 0 1 ${c} ${c + r}A${Math.abs(1 - 2 * p) * r} ${r} 0 0 ${p < .5 ? 0 : 1} ${c} ${c - r}Z`;
function moonCard() { const r = $('#ph'), o = $('#pho'), set = () => { const p = r.value / 100; $('#moon').setAttribute('d', moonPath(Math.max(.004, p))); const t = p < .04 ? 'New moon' : p < .42 ? 'Waxing crescent' : p < .58 ? 'First quarter' : p < .97 ? 'Nearly there' : 'Full moon'; o.textContent = t; r.setAttribute('aria-valuetext', t); $('#card').style.transform = `rotate(${(-4 + p * 8).toFixed(1)}deg)` }; $('.cn').innerHTML = LOGO.stacked; r.oninput = set; set() }
function faqSearch() { const i = $('#fqs'); i.oninput = () => { const q = i.value.trim().toLowerCase(); let n = 0; $$('.grps section').forEach(s => { let m = 0; $$('details', s).forEach(d => { const on = d.textContent.toLowerCase().includes(q); d.hidden = !on; m += on; d.open = !!q && on && q.length > 2 }); s.hidden = !m; n += m }); $('#fqn').textContent = q ? (n ? `${n} ${n === 1 ? 'answer' : 'answers'}` : 'Nothing yet. Try another word, or ask us directly.') : '' } }
function steppers() { $$('[data-q]').forEach(b => b.onclick = () => { const i = $('#q' + b.dataset.q); i.value = Math.max(0, Math.min(60, +i.value + +b.dataset.d)); i.dispatchEvent(new Event('input', { bubbles: true })) }); $('#pkd').min = today() }
function logoPick() { const c = document.documentElement.dataset.logo; $$('[name=lg]').forEach(r => { r.checked = r.value === c; r.onchange = () => { setLogo(r.value); store.set('se-logo', r.value) } }) }

/* ---- forms */
const mailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const err = (id, m) => { const i = document.getElementById(id), e = document.getElementById(id + '-e'); if (!i || !e) return; e.hidden = !m; e.textContent = m || ''; if (m) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', id + '-e') } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby') } };
async function send(kind, data) { const c = new AbortController, t = setTimeout(() => c.abort(), 20000); try { const r = await fetch(S.forms.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, ...data }), signal: c.signal }), j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.message || 'We could not send that just now.'); return j } finally { clearTimeout(t) } }
const opened = Date.now();
document.addEventListener('submit', async e => {
  const f = e.target; e.preventDefault(); if (!f.dataset.kind) return; const out = $('.out', f), bad = [];
  $$('[required]', f).forEach(i => { const v = i.value.trim(), m = !v ? 'Please fill this in.' : i.type === 'email' && !mailOk(v) ? 'That email does not look complete. Example: name@example.com' : i.type === 'date' && v < today() ? 'Please choose a day that has not passed.' : ''; err(i.id, m); if (m) bad.push(i) });
  if (bad.length) { bad[0].focus(); return }
  if (f.id === 'pickup' && !$$('[id^=q]', f).some(i => +i.value > 0)) { out.textContent = 'Choose at least one bottle.'; $('#q0').focus(); return }
  if (!S.forms.endpoint) { out.textContent = 'Everything looks right, but nothing was sent. This form is a demonstration until the site is connected.'; return }
  const b = $('button[type=submit]', f), d = Object.fromEntries(new FormData(f)); b.disabled = true; out.textContent = 'Sending.';
  try { const r = await send(f.dataset.kind, { ...d, elapsed: Date.now() - opened }); f.reset(); store.set('se-fields', null); out.textContent = `Sent. Thank you.${r.reference ? ' Your reference is ' + r.reference + '.' : ''}` } catch (x) { out.textContent = `${x.name === 'AbortError' ? 'That took too long.' : x.message} Nothing was lost, so please try again, or message ${S.instagram.handle}.` } finally { b.disabled = false }
});

/* ---- booking */
function booking() {
  const B = S.booking, root = $('#booking'), blank = { step: 0, type: '', date: '', alt: '', flexible: false, start: '', duration: '', venue: '', city: '', setup: '', details: '', guests: 60, interests: [], vision: '', requests: '', budget: '', dietary: '', name: '', email: '', phone: '', company: '', contactBy: 'Email' };
  const v = { ...blank, ...(store.get('se-booking') || {}) }; let files = [], editing = false, dir = 1;
  const pre = env.web ? new URLSearchParams(location.search).get('type') : route.p; if (pre && B.types.some(t => t[0] === pre)) { v.type = pre; if (v.step > 6) v.step = 0 }
  const save = () => store.set('se-booking', v), tname = () => B.types.find(t => t[0] === v.type)?.[1] || '';
  const F = (id, l, o = {}) => `<div class="fld ${o.wide ? 'wide' : ''}"><label for="b-${id}">${l}${o.opt ? ' <small>Optional</small>' : ''}</label>${o.area ? `<textarea id="b-${id}" data-k="${id}" ${o.at || ''}>${esc(v[id])}</textarea>` : `<input id="b-${id}" data-k="${id}" type="${o.type || 'text'}" value="${esc(v[id])}" ${o.at || ''}>`}${o.hint ? `<p class="hint">${o.hint}</p>` : ''}<p class="err" id="b-${id}-e" hidden></p></div>`;
  const chips = (k, l, list, multi) => `<fieldset class="wide"><legend class="lab">${l}</legend><div class="chips">${list.map((x, i) => `<label class="chip"><input type="${multi ? 'checkbox' : 'radio'}" name="b-${k}" data-k="${k}" value="${x}" ${v[k] === x ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div></fieldset>`;
  const long = d => fmtDate(d);
  const summary = () => [['Occasion', tname(), 0], ['Date', [v.date && long(v.date), v.alt && 'or ' + long(v.alt), v.flexible && 'Flexible'].filter(Boolean).join(', '), 1], ['Time', [v.start && 'from ' + fmtTime(v.start), v.duration].filter(Boolean).join(', '), 1], ['Place', [v.venue, v.city, v.setup].filter(Boolean).join(', '), 2], ['Venue notes', v.details, 2], ['Guests', String(v.guests), 3], ['Interested in', v.interests.join(', '), 4], ['Vision', v.vision, 5], ['Requests', v.requests, 5], ['Dietary', v.dietary, 5], ['Budget', v.budget, 5], ['Files', files.map(f => f.name).join(', '), 5], ['Name', [v.name, v.company].filter(Boolean).join(', '), 6], ['Contact', [v.email, v.phone, `prefers ${v.contactBy.toLowerCase()}`].filter(Boolean).join(', '), 6]];
  const text = () => 'Hello Sweet Eclipse! I would love to ask about an event.\n\n' + summary().filter(r => r[1] && r[0] !== 'Files').map(r => `${r[0]}: ${r[1]}`).join('\n');
  const steps = [
    ['Occasion', 'What are we celebrating?', 'Pick the closest one. We can talk about the rest.', () => `<fieldset><legend class="vh">Type of event</legend><div class="tiles" id="b-type" tabindex="-1">${B.types.map(([k, n, i]) => `<label class="tile"><input type="radio" name="b-type" data-k="type" value="${k}" ${v.type === k ? 'checked' : ''}>${icon(i)}<span>${n}</span></label>`).join('')}</div></fieldset><p class="err" id="b-type-e" hidden></p>`, () => v.type ? [] : [['type', 'Choose an occasion to continue.']]],
    ['Date', 'When is your event?', 'We will check these with you. Choosing a date here does not hold it.', () => `<div class="gridf">${F('date', 'Preferred date', { type: 'date', at: `min="${today()}"` })}${F('alt', 'Another date that works', { type: 'date', opt: true, at: `min="${today()}"` })}<div class="wide chips"><label class="chip"><input type="checkbox" data-k="flexible" ${v.flexible ? 'checked' : ''}><span>My date is flexible</span></label></div>${F('start', 'Coffee from', { type: 'time', opt: true })}${chips('duration', 'For how long?', B.durations)}</div>`, () => !v.date && !v.flexible ? [['date', 'Add a date, or tick flexible below.']] : v.date && v.date < today() ? [['date', 'That day has passed. Please choose another.']] : v.alt && v.alt < today() ? [['alt', 'That day has passed. Please choose another.']] : []],
    ['Place', 'Where are we gathering?', 'A city is enough if the venue is not settled.', () => `<div class="gridf">${F('venue', 'Venue name', { opt: true })}${F('city', 'Address or city', { at: 'autocomplete="street-address"' })}${chips('setup', 'Where will the cart stand?', ['Indoors', 'Outdoors', 'Not sure yet'])}${F('details', 'Anything about the venue?', { area: true, opt: true, wide: true, hint: 'Stairs, parking, power, noise rules. Whatever comes to mind.' })}</div>`, () => v.city.trim() ? [] : [['city', 'Tell us the city, at least.']]],
    ['Guests', 'How many guests?', 'A good guess is fine.', () => `<div class="gst"><output id="gout" for="grange b-guests">${v.guests}</output><label class="vh" for="grange">Number of guests, slider</label><input type="range" id="grange" min="10" max="400" step="5" value="${v.guests}"><div class="ex2"><label for="b-guests">Exact number</label><input id="b-guests" type="number" inputmode="numeric" min="1" max="5000" value="${v.guests}"></div><p class="err" id="b-guests-e" hidden></p></div>`, () => v.guests >= 1 && v.guests <= 5000 ? [] : [['guests', 'Enter a number between 1 and 5000.']]],
    ['Coffee', 'Curate your experience', 'Choose anything that sounds good. We will confirm what is possible.', () => `<fieldset><legend class="vh">Interests</legend><div class="ints">${B.interests.map(([n, d]) => `<label class="chip"><input type="checkbox" data-k="interests" value="${n}" ${v.interests.includes(n) ? 'checked' : ''}><b>${n}</b><span>${d}</span></label>`).join('')}</div></fieldset>`, () => []],
    ['Details', 'Tell us more', 'All optional. The small things help.', () => `<div class="gridf">${F('vision', 'How should it feel?', { area: true, opt: true, wide: true })}${F('requests', 'Special requests', { area: true, opt: true })}${F('dietary', 'Dietary needs and allergies', { area: true, opt: true })}${F('budget', 'Estimated budget', { opt: true })}<div class="fld"><label for="b-files">Attachments <small>Optional</small></label><input id="b-files" type="file" multiple accept="image/*,.pdf"><p class="hint">Up to 3 images or PDFs, 4 MB in total.</p><p class="files" id="fl">${files.map(f => esc(f.name)).join(', ')}</p><p class="err" id="b-files-e" hidden></p></div></div>`, () => []],
    ['You', 'Your details', 'So we know who to say hello to.', () => `<div class="gridf">${F('name', 'Full name', { at: 'autocomplete="name"' })}${F('email', 'Email', { type: 'email', at: 'autocomplete="email" inputmode="email"' })}${F('phone', 'Phone', { type: 'tel', opt: true, at: 'autocomplete="tel"' })}${F('company', 'Company or organization', { opt: true, at: 'autocomplete="organization"' })}${chips('contactBy', 'How should we reach you?', B.contactBy)}</div>`, () => { const e = []; if (!v.name.trim()) e.push(['name', 'Please add your name.']); if (!mailOk(v.email.trim())) e.push(['email', 'Add a full email address. Example: name@example.com']); if (/Phone|Text/.test(v.contactBy) && v.phone.replace(/\D/g, '').length < 7) e.push(['phone', 'Add a phone number, or choose another way to reach you.']); return e }],
    ['Review', 'One last look', '', () => `<dl class="sum">${summary().filter(r => r[1]).map(([k, t, s]) => `<div><dt>${k}</dt><dd>${esc(t)}</dd><button type="button" data-edit="${s}" aria-label="Edit ${k.toLowerCase()}">Edit</button></div>`).join('')}</dl><p class="note">Sending an inquiry does not confirm a booking. Your date is only reserved once Sweet Eclipse has agreed the details with you in writing.</p>${S.forms.endpoint ? '' : `<p class="note"><b>Demonstration.</b> Booking is not connected yet, so the next button will not send anything. It will prepare your inquiry to copy into an Instagram message.</p>`}<div class="hp" aria-hidden="true"><input id="b-web" tabindex="-1" autocomplete="off" aria-label="Leave empty"></div><p class="err" id="send-e" role="alert" hidden></p>`, () => []]
  ];
  const all = () => steps.slice(0, 7).findIndex(s => s[4]().length);
  function draw(focus = true) {
    const [n, h, p, body] = steps[v.step], last = v.step === 7;
    root.innerHTML = `<aside><div class="pm"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="dk" cx="100" cy="100" r="86"/><path d="${moonPath(Math.max(.03, (v.step + 1) / 8))}"/></svg></div><p>${v.type ? tname() : 'Your event'}${v.city ? ' in ' + esc(v.city) : ''}<small>${[v.date && long(v.date), v.step > 3 && v.guests + ' guests'].filter(Boolean).join('. ') || 'The moon fills as you go.'}</small></p></aside><div class="bm"><div class="bt"><span>${n}. Step ${v.step + 1} of 8</span><button type="button" id="over">Start over</button></div><div class="bar" role="progressbar" aria-label="Inquiry progress" aria-valuemin="1" aria-valuemax="8" aria-valuenow="${v.step + 1}"><i style="width:${v.step / 8 * 100}%"></i></div><div class="scr ${dir < 0 ? 'back' : ''}"><h1 tabindex="-1">${h}</h1><p>${p}</p>${body()}</div><div class="bn">${v.step ? '<button type="button" class="bk2" id="prev">Back</button>' : '<span></span>'}<button type="button" class="btn" id="next"><span>${last ? (S.forms.endpoint ? 'Send inquiry' : 'Prepare my inquiry') : editing ? 'Save and review' : 'Continue'}</span><i class="ph" aria-hidden="true"></i></button></div></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => { const b = $('.bar i', root); if (b) b.style.width = (v.step + 1) / 8 * 100 + '%' }));
    if (focus) { $('.scr h1', root).focus({ preventScroll: true }); scrollTo(0, 0) }
    $('#next').onclick = next; $('#prev') && ($('#prev').onclick = () => { dir = -1; editing = false; v.step--; save(); draw() });
    $('#over').onclick = e => { const b = e.target; if (b.dataset.sure) { Object.assign(v, blank, { interests: [] }); files = []; store.set('se-booking', null); draw() } else { b.dataset.sure = 1; b.textContent = 'Clear everything? Press again' } };
    if (v.step === 3) { const r = $('#grange'), x = $('#b-guests'), o = $('#gout'); r.oninput = () => { v.guests = +r.value; x.value = v.guests; o.textContent = v.guests; save() }; x.oninput = () => { v.guests = +x.value || 0; r.value = v.guests; o.textContent = v.guests || 0; save() } }
    if (v.step === 5) $('#b-files').onchange = e => { const l = [...e.target.files], sz = l.reduce((a, f) => a + f.size, 0); if (l.length > 3 || sz > 4e6) { err('b-files', 'That is a little too much. Up to 3 files, 4 MB in total.'); e.target.value = ''; return } err('b-files', ''); files = l; $('#fl').textContent = l.map(f => f.name).join(', ') };
    $$('[data-edit]', root).forEach(b => b.onclick = () => { dir = -1; editing = true; v.step = +b.dataset.edit; draw() });
  }
  root.oninput = e => { const k = e.target.dataset.k; if (!k) return; if (k === 'interests') v.interests = $$('[data-k=interests]:checked', root).map(i => i.value); else if (e.target.type === 'checkbox') v[k] = e.target.checked; else v[k] = e.target.value; err('b-' + k, ''); save() };
  root.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input:not([type=file])')) { e.preventDefault(); next() } };
  async function next() {
    const bad = steps[v.step][4]();
    if (bad.length) { bad.forEach(([k, m]) => err('b-' + k, m)); const el = $('#b-' + bad[0][0]); (el.matches('.tiles') ? $('input', el) : el).focus(); say(bad[0][1]); return }
    dir = 1; if (v.step < 7) { const miss = all(); v.step = editing ? (miss >= 0 ? miss : 7) : v.step + 1; if (v.step === 7) { editing = false; if (miss >= 0 && miss < 7) v.step = miss } save(); return draw() }
    if (!S.forms.endpoint) return finish(null);
    const b = $('#next'), er = $('#send-e'); b.disabled = true; $('span', b).textContent = 'Sending'; er.hidden = true;
    try { const att = await Promise.all(files.map(f => new Promise((ok, no) => { const r = new FileReader; r.onload = () => ok({ filename: f.name, type: f.type, content: r.result.split(',')[1] }); r.onerror = no; r.readAsDataURL(f) }))); const { step, ...data } = v; const j = await send('booking', { ...data, typeName: tname(), attachments: att, website: $('#b-web').value, elapsed: Date.now() - opened }); if (!j.reference) throw Error('We did not get a confirmation back.'); store.set('se-booking', null); finish(j.reference) }
    catch (x) { er.hidden = false; er.textContent = `${x.name === 'AbortError' ? 'That took too long.' : x.message} Your answers are safe here. Please try again, or message ${S.instagram.handle}.`; b.disabled = false; $('span', b).textContent = 'Try again' }
  }
  function finish(ref) {
    const ex = 'target="_blank" rel="noopener"';
    root.innerHTML = `<aside><div class="pm"><svg viewBox="0 0 200 200" aria-hidden="true"><path d="${moonPath(1)}"/></svg></div><p>${ref ? 'Full moon.' : 'Ready to send.'}<small>${esc(tname())}</small></p></aside><div class="bm"><div class="scr done"><h1 tabindex="-1">${ref ? `Thank you, ${esc(v.name.split(' ')[0])}.` : 'Nothing has been sent yet.'}</h1>${ref ? `<p class="ref">Reference ${esc(ref)}</p><p>Your inquiry has reached us. This is not a booking confirmation.</p><ol><li>We read it and check the date.</li><li>We reply by ${esc(v.contactBy.toLowerCase())} with questions or a proposal.</li><li>Your date is reserved once we agree the details in writing.</li></ol>${btn('Back to the site', href())}` : `<p>This booking page is a demonstration. Once it is connected, this is where your reference number and next steps appear. Until then, copy your inquiry and send it to Sweet Eclipse on Instagram.</p><pre tabindex="0" aria-label="Your inquiry"></pre><p class="acts"><button type="button" class="btn" id="cpy"><span>Copy my inquiry</span><i class="ph" aria-hidden="true"></i></button><a class="tl" href="${S.instagram.dm}" ${ex}>Open Instagram messages</a><button type="button" class="tl" id="bkk">Back to review</button></p><p role="status" class="cp"></p>`}</div></div>`;
    if (!ref) { $('pre', root).textContent = text(); $('#cpy').onclick = () => copy(text(), $('.cp', root)); $('#bkk').onclick = () => { dir = -1; draw() } }
    $('.scr h1', root).focus({ preventScroll: true }); scrollTo(0, 0);
  }
  draw(false);
}

/* ---- start */
if (env.web) { route = { slug: document.body.dataset.slug, p: '' }; init(true) } else { addEventListener('hashchange', () => go()); go(true) }
}
