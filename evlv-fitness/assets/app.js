/* EVLV Fitness shared behaviour */
(function () {
  'use strict';
  var C = window.EVLV_CONTENT || {};
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Mode: preview shows development placeholders, production hides them.
  var mode = C.mode === 'production' ? 'production' : 'preview';
  try { if (sessionStorage.getItem('evlv-view') === 'production') mode = 'production'; } catch (e) {}
  if (C.mode === 'production') mode = 'production';
  root.classList.remove('no-js');
  root.classList.add('js', 'mode-' + mode);
  window.EVLV_MODE = mode;

  function get(path) {
    return path.split('.').reduce(function (o, k) { return o == null ? null : o[k]; }, C);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token(label) { return '<span class="field-token" title="Editable content field">' + esc(label) + '</span>'; }
  window.EVLV_UTIL = { get: get, esc: esc, token: token, $: $, $$: $$ };

  // Editable fields: <span data-field="location.suburb" data-token="SUBURB" data-fallback="text">
  $$('[data-field]').forEach(function (el) {
    var v = get(el.getAttribute('data-field'));
    var empty = v == null || v === '' || (Array.isArray(v) && !v.length);
    if (!empty) { el.textContent = Array.isArray(v) ? v.join(', ') : v; return; }
    if (mode === 'preview') el.innerHTML = token(el.getAttribute('data-token') || 'TO CONFIRM');
    else {
      var fb = el.getAttribute('data-fallback');
      if (fb === null) { var hideSel = el.getAttribute('data-hide'); var h = hideSel ? el.closest(hideSel) : null; if (h) h.hidden = true; else el.textContent = ''; }
      else el.textContent = fb;
    }
  });

  // Price formatting in AUD
  window.EVLV_PRICE = function (n, unit) {
    if (n == null || n === '') return mode === 'preview' ? token('PRICE AUD') : '<span class="small muted">Pricing shared at your consultation</span>';
    var s = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(n);
    return s + (unit ? '<small>' + esc(unit) + '</small>' : '');
  };

  // Preview bar
  var bar = $('.preview-bar');
  if (bar) {
    var tgl = $('[data-view-toggle]', bar);
    if (tgl) tgl.addEventListener('click', function () {
      try { sessionStorage.setItem('evlv-view', 'production'); } catch (e) {}
      location.reload();
    });
  }
  var pbc = $('[data-pb-close]');
  if (pbc) {
    try { if (sessionStorage.getItem('evlv-pb-hidden')) bar.classList.add('hide'); } catch (e) {}
    pbc.addEventListener('click', function () { bar.classList.add('hide'); try { sessionStorage.setItem('evlv-pb-hidden', '1'); } catch (e) {} });
  }
  var back = $('[data-view-preview]');
  if (back) {
    try { if (sessionStorage.getItem('evlv-view') === 'production' && C.mode !== 'production') back.hidden = false; } catch (e) {}
    back.addEventListener('click', function () { try { sessionStorage.removeItem('evlv-view'); } catch (e) {} location.reload(); });
  }

  // Navigation
  var nav = $('.nav');
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('scrolled', y > 24);
    var cta = $('.mobile-cta');
    if (cta) {
      var show = y > window.innerHeight * 0.6;
      var footer = $('.final-cta') || $('.footer');
      if (footer && footer.getBoundingClientRect().top < window.innerHeight - 40) show = false;
      cta.classList.toggle('show', show);
      document.body.classList.toggle('has-mobile-cta', show);
      root.classList.toggle('has-mobile-cta', show);
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Dropdown
  $$('.nav-drop').forEach(function (d) {
    var b = $('button', d);
    var close = function () { d.setAttribute('data-open', 'false'); b.setAttribute('aria-expanded', 'false'); };
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = d.getAttribute('data-open') !== 'true';
      d.setAttribute('data-open', open); b.setAttribute('aria-expanded', open);
    });
    d.addEventListener('mouseenter', function () { if (window.matchMedia('(hover:hover)').matches) { d.setAttribute('data-open', 'true'); b.setAttribute('aria-expanded', 'true'); } });
    d.addEventListener('mouseleave', function () { if (window.matchMedia('(hover:hover)').matches) close(); });
    document.addEventListener('click', function (e) { if (!d.contains(e.target)) close(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); b.focus(); } });
    d.addEventListener('focusout', function (e) { if (!d.contains(e.relatedTarget)) close(); });
  });

  // Mobile menu
  var mbtn = $('.menu-btn'), menu = $('.mobile-menu');
  if (mbtn && menu) {
    var links = $$('.mm-link', menu);
    links.forEach(function (l, i) { l.style.transitionDelay = (0.05 + i * 0.035) + 's'; });
    var setOpen = function (open) {
      document.body.classList.toggle('menu-open', open);
      mbtn.setAttribute('aria-expanded', open);
      mbtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.setAttribute('aria-hidden', !open);
      if ('inert' in menu) menu.inert = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) setTimeout(function () { links[0] && links[0].focus(); }, 60);
    };
    if ('inert' in menu) menu.inert = true;
    mbtn.addEventListener('click', function () { setOpen(!document.body.classList.contains('menu-open')); });
    document.addEventListener('keydown', function (e) {
      if (!document.body.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setOpen(false); mbtn.focus(); }
      if (e.key === 'Tab') {
        var f = [mbtn].concat($$('a,button', menu));
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  // Reveal on scroll
  var revealEls = $$('.reveal, .reveal-group');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else revealEls.forEach(function (el) { el.classList.add('in'); });

  // Hero entrance
  var hero = $('.hero');
  if (hero) requestAnimationFrame(function () { setTimeout(function () { hero.classList.add('ready'); }, 80); });

  // Restrained parallax
  var px = $$('[data-parallax]');
  if (px.length && !reduce) {
    var ticking = false;
    var run = function () {
      px.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.15;
        var c = r.top + r.height / 2 - window.innerHeight / 2;
        el.style.transform = 'translate3d(0,' + (-c * speed).toFixed(1) + 'px,0)';
      });
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  // Method storytelling
  var steps = $$('.method-step');
  if (steps.length) {
    var btns = $$('.method-progress button');
    var setActive = function (i) {
      steps.forEach(function (s, j) { s.classList.toggle('active', j === i); });
      btns.forEach(function (b, j) { b.classList.toggle('active', j <= i); b.setAttribute('aria-current', j === i ? 'step' : 'false'); });
    };
    if ('IntersectionObserver' in window) {
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setActive(steps.indexOf(en.target)); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (s) { so.observe(s); });
    }
    btns.forEach(function (b, i) { b.addEventListener('click', function () { steps[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }); });
    setActive(0);
  }

  // Device mockups drift on scroll
  var phones = $$('.phone[data-drift]');
  if (phones.length && !reduce) {
    var dTick = false;
    var drift = function () {
      phones.forEach(function (p) {
        var host = p.parentNode.getBoundingClientRect();
        var prog = Math.max(-1, Math.min(1, (host.top + host.height / 2 - window.innerHeight / 2) / window.innerHeight));
        var amt = parseFloat(p.getAttribute('data-drift'));
        var rot = p.classList.contains('p2') ? 4 - prog * 3 : -prog * 1.5;
        p.style.transform = 'translate3d(0,' + (prog * amt).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
      });
      dTick = false;
    };
    window.addEventListener('scroll', function () { if (!dTick) { dTick = true; requestAnimationFrame(drift); } }, { passive: true });
    drift();
  }

  // Before and after sliders
  $$('.compare').forEach(function (c) {
    var r = $('input[type=range]', c);
    if (!r) return;
    var set = function () { c.style.setProperty('--pos', r.value + '%'); r.setAttribute('aria-valuetext', r.value + ' percent'); };
    r.addEventListener('input', set); set();
  });

  // FAQ accordions
  $$('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var open = q.getAttribute('aria-expanded') !== 'true';
      q.setAttribute('aria-expanded', open);
      var a = document.getElementById(q.getAttribute('aria-controls'));
      if (a) a.setAttribute('aria-hidden', !open);
    });
  });

  // Year
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Netlify form helper (real submission only; success shows only after the server accepts it)
  window.EVLV_SUBMIT = function (form, data, onOk, onErr) {
    var body = new URLSearchParams();
    body.append('form-name', form.getAttribute('name'));
    Object.keys(data).forEach(function (k) { body.append(k, data[k]); });
    return fetch(form.getAttribute('action') || location.pathname, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString()
    }).then(function (res) {
      if (!res.ok) throw new Error('Status ' + res.status);
      onOk && onOk();
    }).catch(function (err) { onErr && onErr(err); });
  };

  // Generic forms: [data-netlify-form]
  $$('form[data-ajax]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      $$('[required]', form).forEach(function (f) {
        var valid = f.type === 'checkbox' ? f.checked : f.value.trim() !== '' && (f.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
        f.setAttribute('aria-invalid', !valid);
        var err = document.getElementById(f.id + '-err');
        if (err) err.textContent = valid ? '' : (f.getAttribute('data-err') || 'Please complete this field.');
        if (!valid && ok) { f.focus(); ok = false; }
      });
      if (!ok) return;
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      var btn = $('[type=submit]', form), status = $('.form-status', form);
      btn.classList.add('loading'); btn.disabled = true; status.textContent = ''; status.classList.remove('error');
      window.EVLV_SUBMIT(form, data, function () {
        var done = document.getElementById(form.getAttribute('data-done'));
        form.hidden = true;
        if (done) { done.hidden = false; var h = $('h2,h3', done); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } }
      }, function () {
        btn.classList.remove('loading'); btn.disabled = false;
        status.classList.add('error');
        status.textContent = 'Your message could not be sent just now. Please try again, or email ' + (C.brand && C.brand.email) + '.';
      });
    });
  });

  // Soft page transitions between internal pages
  if (!reduce) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || a.getAttribute('href').charAt(0) === '#') return;
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(function () { location.href = a.href; }, 260);
    });
    window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); });
  }
})();
