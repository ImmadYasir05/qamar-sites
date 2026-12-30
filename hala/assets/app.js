/* Hala: shared interactions */
(function () {
  'use strict';
  var C = window.HALA || {};
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  if (C.mode === 'launch') root.classList.add('launch');
  $$('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });

  /* analytics hook: events go to dataLayer only if GA4 is configured */
  window.halaTrack = function (name, params) {
    if (!window.dataLayer) return;
    window.dataLayer.push(Object.assign({ event: name }, params || {}));
  };
  if (C.analytics && C.analytics.ga4) {
    var s = doc.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.analytics.ga4);
    doc.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', C.analytics.ga4);
  }
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="/inquire/"]');
    if (a) window.halaTrack('inquiry_cta_click', { label: a.textContent.trim().slice(0, 60), page: location.pathname });
    var ig = e.target.closest && e.target.closest('a[href*="instagram.com"]');
    if (ig) window.halaTrack('instagram_click', { page: location.pathname });
  });

  /* ---------------- loader (once per visit, skippable) */
  var loader = $('[data-loader]');
  var started = false;
  function start() {
    if (started) return; started = true;
    if (loader) { loader.classList.add('done'); setTimeout(function () { loader.remove(); }, 1000); }
    body.classList.remove('is-loading');
    initReveal();
  }
  if (loader) {
    var seen = false;
    try { seen = sessionStorage.getItem('hala_intro') === '1'; } catch (e) {}
    if (seen || reduced) { loader.remove(); loader = null; start(); }
    else {
      try { sessionStorage.setItem('hala_intro', '1'); } catch (e) {}
      body.classList.add('is-loading');
      var skip = function () { start(); };
      setTimeout(skip, 2700);
      loader.addEventListener('click', skip);
      doc.addEventListener('keydown', function once() { skip(); doc.removeEventListener('keydown', once); });
    }
  } else { start(); }

  /* ---------------- reveal on scroll */
  function initReveal() {
    var els = $$('.rv, .split, .mask');
    if (!('IntersectionObserver' in window) || reduced) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    // clipped elements (.mask) can read as invisible, so watch their parent instead
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target._revealTarget || en.target;
        t.classList.add('in'); io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    els.forEach(function (e) {
      if (e.classList.contains('mask') && e.parentElement) { var w = e.parentElement; if (!w._revealTarget) { w._revealTarget = e; io.observe(w); } else e.classList.add('in'); }
      else io.observe(e);
    });
  }

  /* ---------------- nav */
  var nav = $('[data-nav]'), lastY = 0, ticking = false;
  var sticky = $('[data-sticky-cta]'), foot = $('.foot');
  function onScroll() {
    var y = window.scrollY;
    if (nav) {
      nav.classList.toggle('scrolled', y > 30);
      if (!body.classList.contains('menu-open')) nav.classList.toggle('hide', y > 500 && y > lastY + 4);
      if (y < lastY - 4) nav.classList.remove('hide');
    }
    if (sticky) {
      var nearFoot = foot && foot.getBoundingClientRect().top < window.innerHeight;
      sticky.classList.toggle('on', y > window.innerHeight * 0.7 && !nearFoot);
    }
    parallax();
    progress();
    lastY = y; ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------------- mobile menu */
  var menu = $('#mmenu'), openBtn = $('[data-menu-open]'), closeBtn = $('[data-menu-close]');
  function trap(container, e) {
    if (e.key !== 'Tab') return;
    var f = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', container).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function openMenu() {
    menu.hidden = false; body.classList.add('menu-open'); body.style.overflow = 'hidden';
    openBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { menu.classList.add('open'); });
    setTimeout(function () { closeBtn.focus(); }, 50);
  }
  function closeMenu() {
    menu.classList.remove('open'); body.classList.remove('menu-open'); body.style.overflow = '';
    openBtn.setAttribute('aria-expanded', 'false');
    setTimeout(function () { menu.hidden = true; }, 450);
    openBtn.focus();
  }
  if (menu && openBtn) {
    openBtn.addEventListener('click', openMenu);
    closeBtn.addEventListener('click', closeMenu);
    menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); trap(menu, e); });
  }

  /* ---------------- parallax */
  var px = reduced ? [] : $$('[data-parallax]');
  function parallax() {
    var vh = window.innerHeight;
    px.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var k = parseFloat(el.getAttribute('data-parallax')) || 0.1;
      var off = (r.top + r.height / 2 - vh / 2) * -k;
      el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0) scale(' + (1 + k * 0.6).toFixed(3) + ')';
    });
  }

  /* ---------------- magnetic buttons (desktop only) */
  if (finePointer && !reduced) {
    $$('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.28;
        b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; b.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)'; });
      b.addEventListener('pointerenter', function () { b.style.transition = 'transform .15s linear'; });
    });
  }

  /* ---------------- scroll story */
  $$('[data-story]').forEach(function (story) {
    var stages = $$('.stage', story), nums = $$('.story-num span', story), bar = $('[data-story-bar]', story);
    function set(i) {
      stages.forEach(function (s, j) { s.classList.toggle('on', j === i); });
      nums.forEach(function (n, j) { n.classList.toggle('on', j === i); });
      if (bar) bar.style.width = ((i + 1) / stages.length * 100) + '%';
    }
    set(0);
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) set(+en.target.getAttribute('data-stage')); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    stages.forEach(function (s) { io.observe(s); });
  });

  /* ---------------- portfolio filters */
  var fbtns = $$('[data-filter]');
  fbtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filter');
      fbtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $$('[data-masonry] .tile').forEach(function (t, i) {
        var show = f === 'all' || t.getAttribute('data-cat') === f;
        t.classList.toggle('hidden', !show);
        if (show && !reduced) { t.classList.remove('in'); t.style.transitionDelay = (i % 6) * 50 + 'ms'; requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('in'); }); }); }
      });
      window.halaTrack('portfolio_filter', { collection: f });
    });
  });

  /* ---------------- lightbox */
  var lb = null, lbItems = [], lbIndex = 0, lbReturn = null;
  function buildLb() {
    lb = doc.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer');
    var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>';
    lb.innerHTML = '<div class="lb-top"><span data-lb-count></span><button type="button" class="lb-btn" data-lb-close aria-label="Close viewer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>' +
      '<div class="lb-stage"><div class="lb-fig" data-lb-fig></div></div>' +
      '<div class="lb-bot"><span class="lb-cap" data-lb-cap aria-live="polite"></span><div class="lb-nav"><button type="button" class="lb-btn lb-prev" data-lb-prev aria-label="Previous image">' + arrow + '</button><button type="button" class="lb-btn" data-lb-next aria-label="Next image">' + arrow + '</button></div></div>';
    body.appendChild(lb);
    $('[data-lb-close]', lb).addEventListener('click', closeLb);
    $('[data-lb-prev]', lb).addEventListener('click', function () { go(-1); });
    $('[data-lb-next]', lb).addEventListener('click', function () { go(1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      trap(lb, e);
    });
    var sx = null, stage = $('.lb-stage', lb);
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); sx = null;
    });
    stage.addEventListener('click', function (e) { if (e.target === stage) closeLb(); });
  }
  function render(dir) {
    var t = lbItems[lbIndex], fig = $('[data-lb-fig]', lb);
    var ph = t.querySelector('.ph').cloneNode(true);
    ph.style.aspectRatio = '';
    fig.style.opacity = '0'; fig.style.transform = 'translateX(' + (dir || 0) * 40 + 'px)';
    setTimeout(function () {
      fig.innerHTML = ''; fig.appendChild(ph);
      fig.style.transition = 'none'; fig.style.transform = 'translateX(' + (dir || 0) * -40 + 'px)';
      requestAnimationFrame(function () { fig.style.transition = ''; fig.style.opacity = '1'; fig.style.transform = 'none'; });
    }, dir ? 200 : 0);
    $('[data-lb-cap]', lb).textContent = t.getAttribute('data-cap') || '';
    $('[data-lb-count]', lb).textContent = (lbIndex + 1) + ' / ' + lbItems.length;
  }
  function go(d) { lbIndex = (lbIndex + d + lbItems.length) % lbItems.length; render(d); }
  function openLb(tile) {
    if (!lb) buildLb();
    var group = tile.getAttribute('data-lb');
    lbItems = $$('[data-lb="' + group + '"]').filter(function (t) { return !t.classList.contains('hidden'); });
    lbIndex = lbItems.indexOf(tile); lbReturn = tile;
    lb.hidden = false; body.style.overflow = 'hidden';
    render(0);
    requestAnimationFrame(function () { lb.classList.add('open'); $('[data-lb-close]', lb).focus(); });
    window.halaTrack('gallery_open', { group: group });
  }
  function closeLb() {
    lb.classList.remove('open'); body.style.overflow = '';
    setTimeout(function () { lb.hidden = true; }, 400);
    if (lbReturn) lbReturn.focus();
  }
  $$('[data-lb]').forEach(function (t) { t.addEventListener('click', function () { openLb(t); }); });

  /* ---------------- article progress */
  var prog = $('[data-progress]'), prose = $('[data-prose]');
  function progress() {
    if (!prog || !prose) return;
    var r = prose.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height));
    prog.style.width = (p * 100).toFixed(1) + '%';
  }

  /* ---------------- pricing display */
  var P = C.pricing || {};
  $$('[data-price]').forEach(function (el) {
    var v = P.prices && P.prices[el.getAttribute('data-price')];
    if (P.display === 'starting' && v) el.textContent = 'From ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: P.currency || 'USD', maximumFractionDigits: 0 }).format(v);
    else if (P.display === 'hidden') el.parentElement.style.display = 'none';
  });

  /* ---------------- testimonials (only genuine, consented reviews) */
  var tBox = $('[data-testimonials]');
  var T = (C.testimonials || []).filter(function (t) { return t && t.quote && t.consent === true; });
  if (tBox && T.length) {
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    tBox.innerHTML = T.map(function (t, i) {
      return '<figure class="testi-slide' + (i ? '' : ' on') + '"><blockquote class="testi-q">' + esc(t.quote) + '</blockquote><figcaption class="testi-who">' + esc(t.name || '') + (t.detail ? ' · ' + esc(t.detail) : '') + '</figcaption></figure>';
    }).join('') + (T.length > 1 ? '<div class="testi-nav"><button type="button" class="lb-btn lb-prev" data-t-prev aria-label="Previous review" style="color:var(--esp);border-color:var(--line)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M3 12h17M14 6l6 6-6 6"/></svg></button><button type="button" class="lb-btn" data-t-next aria-label="Next review" style="color:var(--esp);border-color:var(--line)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M3 12h17M14 6l6 6-6 6"/></svg></button></div>' : '');
    var ti = 0, slides = $$('.testi-slide', tBox);
    var show = function (d) { slides[ti].classList.remove('on'); ti = (ti + d + slides.length) % slides.length; slides[ti].classList.add('on'); };
    var p = $('[data-t-prev]', tBox), n = $('[data-t-next]', tBox);
    if (p) { p.addEventListener('click', function () { show(-1); }); n.addEventListener('click', function () { show(1); }); }
  }

  /* ---------------- misc */
  $$('[data-top]').forEach(function (b) { b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); var m = $('#main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); } }); });
  var note = $('[data-preview-note]');
  if (note) {
    var hid = false; try { hid = sessionStorage.getItem('hala_note') === '1'; } catch (e) {}
    if (hid) note.hidden = true;
    else if (window.matchMedia('(max-width:860px)').matches) setTimeout(function () { note.classList.add('fade'); setTimeout(function () { note.hidden = true; }, 700); }, 7000);
    $('[data-preview-close]', note).addEventListener('click', function () { note.hidden = true; try { sessionStorage.setItem('hala_note', '1'); } catch (e) {} });
  }
  onScroll();
})();
