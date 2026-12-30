/* Hala bridal inquiry concierge: multi step, validated, real Netlify Forms submission */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var form = $('#cg'); if (!form) return;
  var steps = $$('.step', form), bars = $$('.cg-steps i'), count = $('[data-count]');
  var back = $('[data-back]'), next = $('[data-next]'), submit = $('[data-submit]');
  var confirmBox = $('[data-confirm]'), errBox = $('[data-form-error]');
  var cur = 1, total = steps.length, files = [];
  var KEY = 'hala_inquiry_draft';

  /* restore draft (text answers only, never images) */
  try {
    var d = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (d) Object.keys(d).forEach(function (k) {
      var v = d[k];
      $$('[name="' + k + '"]', form).forEach(function (el) {
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = Array.isArray(v) ? v.indexOf(el.value) > -1 : el.value === v;
        else el.value = v;
      });
    });
  } catch (e) {}
  /* prefill service from ?service= */
  var q = new URLSearchParams(location.search).get('service');
  if (q) { var box = $('[data-slug="' + q.replace(/[^a-z0-9-]/g, '') + '"]', form); if (box) box.checked = true; }
  /* no past dates */
  var dateEl = $('#f-date'); var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  if (dateEl) dateEl.min = today.toISOString().slice(0, 10);

  function data() {
    var o = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name || el.type === 'file' || el.name === 'company') return;
      if (el.type === 'checkbox') {
        if (el.name === 'date_flexible') { o[el.name] = el.checked ? 'Yes' : ''; return; }
        o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); return;
      }
      if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; else if (!(el.name in o)) o[el.name] = ''; return; }
      o[el.name] = el.value.trim();
    });
    return o;
  }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(data())); } catch (e) {} }
  form.addEventListener('change', save);
  form.addEventListener('input', save);

  function setErr(el, msg) {
    var f = el.closest('.field'); if (!f) return;
    f.classList.toggle('invalid', !!msg);
    var e = $('[data-err]', f); if (e) e.textContent = msg || '';
    var input = $('input,select,textarea', f);
    if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  }
  function validate(n) {
    var o = data(), bad = [];
    var need = function (name, msg) {
      var el = $('[name="' + name + '"]', form); var v = o[name];
      var empty = Array.isArray(v) ? !v.length : !v;
      setErr(el, empty ? msg : ''); if (empty) bad.push(el);
    };
    if (n === 1) {
      need('wedding_date', 'Please choose your wedding date.');
      if (o.wedding_date && dateEl.min && o.wedding_date < dateEl.min) { setErr(dateEl, 'Please choose a date in the future.'); bad.push(dateEl); }
      need('event_type', 'Please choose your event.');
      need('location', 'Please share where your wedding will be.');
    }
    if (n === 2) need('vision', 'Please choose the direction closest to your vision.');
    if (n === 3) need('services', 'Please choose at least one service.');
    if (n === 5) {
      need('full_name', 'Please share your name.');
      need('email', 'Please share your email address.');
      if (o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(o.email)) { var em = $('#f-email'); setErr(em, 'Please check your email address.'); bad.push(em); }
      need('phone', 'Please share a phone number.');
      if (o.phone && o.phone.replace(/\D/g, '').length < 7) { var ph = $('#f-phone'); setErr(ph, 'Please check your phone number.'); bad.push(ph); }
      need('contact_method', 'Please choose how you prefer to be contacted.');
    }
    if (bad.length) { bad[0].focus(); return false; }
    return true;
  }
  $$('input,select,textarea', form).forEach(function (el) { el.addEventListener('change', function () { setErr(el, ''); }); });

  function show(n, dir) {
    cur = n;
    steps.forEach(function (s) { var on = +s.getAttribute('data-step') === n; s.classList.toggle('on', on); s.classList.toggle('back', on && dir < 0); });
    bars.forEach(function (b, i) { b.classList.toggle('done', i < n); });
    count.textContent = 'Step ' + n + ' of ' + total;
    back.hidden = n === 1;
    next.hidden = n === total; submit.hidden = n !== total;
    if (n === total) review();
    var h = $('.step.on h2', form); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    var top = $('.cg-main').getBoundingClientRect().top + window.scrollY - 80;
    if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    if (window.halaTrack) window.halaTrack('inquiry_step', { step: n });
  }
  next.addEventListener('click', function () { if (validate(cur)) show(cur + 1, 1); });
  back.addEventListener('click', function () { show(cur - 1, -1); });
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio') { e.preventDefault(); if (cur < total) next.click(); }
  });

  /* ---------------- review */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtDate(v) { if (!v) return ''; var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); }
  function review() {
    var o = data();
    var rows = [
      ['Wedding date', fmtDate(o.wedding_date) + (o.date_flexible ? ' (flexible)' : ''), 1],
      ['Event', o.event_type, 1],
      ['Location', [o.location, o.venue].filter(Boolean).join(', '), 1],
      ['Bridal vision', o.vision, 2],
      ['Styling needs', (o.services || []).join(', '), 3],
      ['Dress', [o.neckline, o.silhouette].filter(Boolean).join(', '), 4],
      ['Veil', o.veil_preference, 4],
      ['Accessories', o.own_accessories, 4],
      ['Inspiration', files.length ? files.length + ' image' + (files.length > 1 ? 's' : '') : '', 4],
      ['Notes', o.preferences, 4],
      ['Name', o.full_name, 5],
      ['Contact', [o.email, o.phone].filter(Boolean).join(' · '), 5],
      ['Prefers', o.contact_method, 5],
      ['Instagram', o.instagram, 5],
    ];
    $('[data-review]').innerHTML = rows.map(function (r) {
      return '<div class="review-row"><dt>' + r[0] + '</dt><dd>' + (r[1] ? esc(r[1]) : '<span style="color:var(--taupe)">Not provided</span>') + '</dd><button type="button" data-edit="' + r[2] + '">Edit<span class="sr-only"> ' + r[0] + '</span></button></div>';
    }).join('');
    $$('[data-edit]').forEach(function (b) { b.addEventListener('click', function () { show(+b.getAttribute('data-edit'), -1); }); });
  }

  /* ---------------- inspiration uploads (resized on device, max 3) */
  var up = $('[data-upload]'), thumbs = $('[data-thumbs]');
  function resize(file) {
    return new Promise(function (res) {
      if (!/^image\//.test(file.type)) return res(null);
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(url); res(b ? { blob: b, url: URL.createObjectURL(b), name: file.name.replace(/\.[^.]+$/, '') + '.jpg' } : null); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(null); };
      img.src = url;
    });
  }
  function drawThumbs() {
    thumbs.innerHTML = files.map(function (f, i) {
      return '<figure><img src="' + f.url + '" alt="Inspiration image ' + (i + 1) + '"><button type="button" data-rm="' + i + '" aria-label="Remove inspiration image ' + (i + 1) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 5l14 14M19 5L5 19"/></svg></button></figure>';
    }).join('');
    $$('[data-rm]', thumbs).forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-rm'); URL.revokeObjectURL(files[i].url); files.splice(i, 1); drawThumbs(); }); });
  }
  if (up) up.addEventListener('change', function () {
    var list = Array.prototype.slice.call(up.files || []).slice(0, 3 - files.length);
    Promise.all(list.map(resize)).then(function (r) { r.forEach(function (x) { if (x && files.length < 3) files.push(x); }); drawThumbs(); up.value = ''; });
  });

  /* ---------------- submit to Netlify Forms (no success state unless the server accepts it) */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    for (var i = 1; i < total; i++) { if (!validate(i)) { show(i, -1); return; } }
    var hp = $('input[name="company"]', form);
    if (hp && hp.value) return; // bot
    var o = data(), fd = new FormData();
    fd.append('form-name', 'hala-inquiry');
    Object.keys(o).forEach(function (k) { fd.append(k, Array.isArray(o[k]) ? o[k].join(', ') : o[k]); });
    fd.append('source_page', location.href.split('?')[0]);
    files.forEach(function (f, i) { fd.append('inspiration_' + (i + 1), f.blob, f.name); });
    errBox.classList.remove('on');
    submit.disabled = true; submit.querySelector('span').textContent = 'Sending';
    fetch('/', { method: 'POST', body: fd })
      .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); })
      .then(function () {
        try { sessionStorage.removeItem(KEY); } catch (e) {}
        form.hidden = true; $('[data-prog]').hidden = true;
        confirmBox.classList.add('on'); confirmBox.focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (window.halaTrack) window.halaTrack('inquiry_submitted', { services: (o.services || []).length, event_type: o.event_type });
      })
      .catch(function () {
        errBox.innerHTML = 'Your inquiry could not be sent just now, and nothing was submitted. Please try again in a moment, or message Hala on <a href="' + ((window.HALA && window.HALA.instagram) || '#') + '" target="_blank" rel="noopener" style="border-bottom:1px solid">Instagram</a>.';
        errBox.classList.add('on'); errBox.focus && errBox.setAttribute('tabindex', '-1'); errBox.focus();
      })
      .then(function () { submit.disabled = false; submit.querySelector('span').textContent = 'Send My Bridal Inquiry'; });
  });

  show(1, 1);
  // focus on first heading should not steal focus on page load
  var h1 = $('.step.on h2', form); if (h1) h1.blur();
})();
