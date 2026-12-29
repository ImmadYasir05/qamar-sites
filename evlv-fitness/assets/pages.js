/* Content driven sections: packages, challenge, classes, results, journal, booking */
(function () {
  'use strict';
  var C = window.EVLV_CONTENT, U = window.EVLV_UTIL, $ = U.$, $$ = U.$$, esc = U.esc, token = U.token;
  var preview = window.EVLV_MODE === 'preview';
  var P = (document.querySelector('link[rel=stylesheet][href*="assets/styles.css"]').getAttribute('href').split('assets/')[0]);
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
  var ARR = '<svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  function observe(root) {
    $$('.reveal', root).forEach(function (el) { el.classList.add('in'); });
  }

  // Packages
  $$('[data-packages]').forEach(function (host) {
    var list = (C.packages || {})[host.getAttribute('data-packages')] || [];
    if (list.length === 1) host.style.gridTemplateColumns = '1fr';
    host.innerHTML = list.map(function (p) {
      var sessions = p.sessions != null ? esc(p.sessions) + ' sessions ' + esc(p.unit || '') : (p.unit === 'per week' ? (preview ? token('SESSIONS PER WEEK') : 'Sessions agreed at your consultation') : '');
      var type = host.getAttribute('data-packages') === 'online' ? 'online' : 'pt';
      return '<article class="package' + (p.featured && list.length > 1 ? ' featured' : '') + '">' +
        (p.flag ? '<span class="flag">' + esc(p.flag) + '</span>' : '') +
        '<h3>' + esc(p.name) + '</h3>' +
        '<div class="price">' + window.EVLV_PRICE(p.price, p.price != null ? p.unit : '') + '</div>' +
        (sessions ? '<p class="muted small" style="margin:0">' + sessions + '</p>' : '') +
        '<ul>' + p.includes.map(function (i) { return '<li>' + CHECK + '<span>' + esc(i) + '</span></li>'; }).join('') + '</ul>' +
        '<a class="btn ' + (p.featured ? 'btn-primary' : 'btn-ghost') + '" href="' + P + 'start/?type=' + type + '">Enquire about ' + esc(p.name) + ' ' + ARR + '</a></article>';
    }).join('');
  });

  // Challenge
  var ch = C.challenge || {};
  var fmtDate = function (d) { return d ? new Date(d + 'T00:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) : null; };
  $$('[data-challenge-kv]').forEach(function (dl) {
    var full = dl.hasAttribute('data-full');
    var rows = [
      ['Duration', 'Eight weeks'],
      ['Start date', fmtDate(ch.startDate) || (preview ? token('START DATE') : 'To be announced')],
      ['Registration', ch.status === 'open' ? 'Open now' : ch.status === 'closed' ? 'Closed' : 'Register your interest'],
      ['Investment', ch.price != null ? window.EVLV_PRICE(ch.price) : (preview ? token('PRICE AUD') : 'Announced with dates')]
    ];
    if (full) rows.push(['Registration closes', fmtDate(ch.registrationCloses) || (preview ? token('CLOSING DATE') : 'Announced with dates')], ['Places', ch.spots != null ? esc(ch.spots) : (preview ? token('NUMBER OF PLACES') : 'Announced with dates')]);
    dl.innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
  });
  $$('[data-challenge-status]').forEach(function (el) {
    el.textContent = ch.status === 'open' ? 'Registration is open now. Places are limited.' : ch.status === 'closed' ? 'Registration for this intake has closed. Register your interest for the next one.' : 'The next intake will be announced soon. Register your interest to hear first.';
  });
  if (ch.status === 'open' && ch.registrationUrl) $$('[data-challenge-cta]').forEach(function (a) { a.href = ch.registrationUrl; a.firstChild.textContent = 'Register now '; });

  // Lists and chips from content
  $$('[data-list]').forEach(function (ul) {
    var v = U.get(ul.getAttribute('data-list')) || [];
    if (!v.length) {
      if (preview) ul.innerHTML = '<li><em>01</em><div><b>' + token('TO BE CONFIRMED') + '</b><span>Add confirmed items in assets/content.js</span></div></li>';
      else { var sec = ul.closest('[data-section]'); if (sec) sec.hidden = true; else ul.innerHTML = '<li><em>01</em><div><b>Full details are shared when you register</b></div></li>'; }
      return;
    }
    ul.innerHTML = v.map(function (q, i) {
      var t = typeof q === 'string' ? q : q.title, s = typeof q === 'string' ? '' : [q.issuer, q.year].filter(Boolean).join(', ');
      return '<li><em>' + (i < 9 ? '0' : '') + (i + 1) + '</em><div><b>' + esc(t) + '</b>' + (s ? '<span>' + esc(s) + '</span>' : '') + '</div></li>';
    }).join('');
  });
  $$('[data-chips]').forEach(function (d) {
    var v = U.get(d.getAttribute('data-chips')) || [];
    d.innerHTML = v.length ? v.map(function (x) { return '<span class="chip" style="cursor:default">' + esc(x) + '</span>'; }).join('') : (preview ? token('SPECIALITIES') : '');
    if (!v.length && !preview) d.previousElementSibling && (d.previousElementSibling.hidden = true);
  });
  // Online inclusions confirmation state
  $$('[data-inclusion]').forEach(function (el) {
    var t = el.getAttribute('data-inclusion');
    var item = (C.onlineInclusions || []).filter(function (i) { return i.title === t; })[0];
    if (item && item.confirmed) { el.textContent = 'Confirmed'; el.classList.add('live'); }
  });

  // Classes
  var cats = C.classCategories || [];
  var catDesc = { Strength: 'Build strength with coached lifts and progressions.', Conditioning: 'Raise your fitness with energetic, structured circuits.', Mobility: 'Move better with control, range and recovery work.', Community: "Member's nights and social sessions together." };
  var catHost = $('[data-class-cats]');
  if (catHost) catHost.innerHTML = cats.map(function (c, i) { return '<div class="card"><span class="c-num">0' + (i + 1) + '</span><h3>' + esc(c) + '</h3><p>' + esc(catDesc[c] || '') + '</p></div>'; }).join('') + (preview ? '<div class="dev-note" style="grid-column:1/-1">Class categories and descriptions are placeholders until Amina confirms her timetable.</div>' : '');
  var sched = $('[data-schedule]'), filt = $('[data-class-filters]');
  function renderSchedule(cat) {
    var list = (C.classes || []).filter(function (c) { return !cat || cat === 'All' || c.category === cat; });
    if (!(C.classes || []).length) {
      sched.innerHTML = '<div class="empty" style="margin-top:24px"><h3>The next timetable is on its way.</h3><p>Class times are published here as soon as they are confirmed. Register your interest and you will hear first.</p><div class="btn-row" style="justify-content:center"><a class="btn btn-primary" href="' + P + 'start/?type=classes">Register interest ' + ARR + '</a><a class="btn btn-ghost" href="' + C.brand.instagramUrl + '" target="_blank" rel="noopener">See classes on Instagram</a></div></div>';
      return;
    }
    if (!list.length) { sched.innerHTML = '<div class="empty" style="margin-top:24px"><p>No ' + esc(cat.toLowerCase()) + ' classes this week.</p></div>'; return; }
    sched.innerHTML = list.map(function (c) {
      var lv = '<span class="level" aria-label="Difficulty ' + c.level + ' of 3">' + [1, 2, 3].map(function (n) { return '<i class="' + (n <= c.level ? 'on' : '') + '"></i>'; }).join('') + '</span>';
      var spots = c.spotsLeft != null ? esc(c.spotsLeft) + ' of ' + esc(c.capacity) + ' places left' : (c.capacity ? 'Up to ' + esc(c.capacity) + ' people' : '');
      var full = c.spotsLeft === 0;
      var btn = c.bookingUrl ? '<a class="btn ' + (full ? 'btn-ghost' : 'btn-primary') + ' btn-sm" href="' + esc(c.bookingUrl) + '">' + (full ? 'Join waitlist' : 'Book') + '</a>' : '<a class="btn btn-ghost btn-sm" href="' + P + 'start/?type=classes">Register interest</a>';
      return '<div class="class-row"><div class="when"><b>' + esc(c.time) + '</b><span>' + esc(c.day) + ' &middot; ' + esc(c.duration) + ' min</span></div><div><h3>' + esc(c.name) + '</h3><span class="meta">' + esc(c.category) + (c.location ? ' &middot; ' + esc(c.location) : '') + '</span></div><div class="meta">' + spots + '</div><div class="lv">' + lv + '</div><div class="act">' + btn + '</div></div>';
    }).join('');
  }
  if (sched) {
    if (filt) {
      filt.innerHTML = ['All'].concat(cats).map(function (c, i) { return '<button type="button" class="chip" aria-pressed="' + (i === 0) + '">' + esc(c) + '</button>'; }).join('');
      filt.addEventListener('click', function (e) {
        var b = e.target.closest('.chip'); if (!b) return;
        $$('.chip', filt).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        renderSchedule(b.textContent);
      });
    }
    renderSchedule('All');
  }

  // Results (only genuine, consented results render)
  var results = (C.results || []).filter(function (r) { return r.consent === true; });
  var testimonials = (C.testimonials || []).filter(function (t) { return t.consent === true; });
  $$('[data-results]').forEach(function (host) {
    if (!results.length && !testimonials.length) {
      if (!preview) host.innerHTML = '<div class="empty"><h3>Client stories, shared with permission.</h3><p>Real results will be featured here as clients choose to share them. In the meantime, see the Results highlight on Instagram.</p><a class="btn btn-ghost" href="' + C.brand.instagramUrl + '" target="_blank" rel="noopener">View on Instagram ' + ARR + '</a></div>';
      return;
    }
    var html = '<div class="results-grid">';
    results.forEach(function (r) {
      html += '<article class="result-card">' + (r.before && r.after ? '<div class="compare"><div class="c-before"><img src="' + esc(r.before) + '" alt="' + esc(r.name) + ' before" loading="lazy"><span class="c-label">Before</span></div><div class="c-after"><img src="' + esc(r.after) + '" alt="' + esc(r.name) + ' after" loading="lazy"><span class="c-label">After</span></div><input type="range" min="0" max="100" value="50" aria-label="Compare before and after for ' + esc(r.name) + '"><span class="c-handle"></span></div>' : '') +
        '<span class="caps muted">' + esc(r.programme || '') + '</span><h3 style="font-size:24px">' + esc(r.name) + '</h3>' + (r.milestone ? '<span class="metric">' + esc(r.milestone) + '</span>' : '') + '<p class="muted">' + esc(r.story || '') + '</p></article>';
    });
    testimonials.forEach(function (t) { html += '<article class="result-card"><span class="caps muted">Testimonial</span><p style="font-family:var(--display);font-size:21px;line-height:1.35">' + esc(t.quote) + '</p><span class="small muted">' + esc(t.name) + '</span></article>'; });
    host.innerHTML = html + '</div>';
    $$('.compare', host).forEach(function (c) { var r = $('input', c); r.addEventListener('input', function () { c.style.setProperty('--pos', r.value + '%'); }); });
  });

  // Journal
  var jHost = $('[data-journal]');
  if (jHost) {
    var posts = (C.journal || []).filter(function (p) { return p.published; });
    var jcats = ['All'].concat(posts.map(function (p) { return p.category; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    var icons = ['book', 'kettlebell', 'spark'];
    var render = function (cat) {
      var list = posts.filter(function (p) { return cat === 'All' || p.category === cat; });
      jHost.innerHTML = list.map(function (p) {
        return '<a class="post-card" href="' + P + 'journal/' + esc(p.slug) + '/"><div class="ph img-zoom"><span class="ph-cap"><b>' + esc(p.category) + '</b><span>' + esc(p.minutes) + ' min read</span></span></div><div class="meta"><span>' + esc(p.category) + '</span><span>' + esc(p.minutes) + ' min</span></div><h3>' + esc(p.title) + '</h3><p class="muted" style="margin:0">' + esc(p.excerpt) + '</p></a>';
      }).join('') + (list.length < 3 ? '<div class="post-card"><div class="empty" style="aspect-ratio:4/3;display:grid;place-items:center"><div><h3 style="font-size:20px">More articles soon</h3><p style="margin-bottom:0">Training guidance and community updates are on the way.</p></div></div></div>' : '');
    };
    var jf = $('[data-journal-filters]');
    if (jf) {
      jf.innerHTML = jcats.map(function (c, i) { return '<button type="button" class="chip" aria-pressed="' + (i === 0) + '">' + esc(c) + '</button>'; }).join('');
      jf.addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; $$('.chip', jf).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); render(b.textContent); });
    }
    render('All');
  }

  // Booking embed (only a real scheduling provider)
  var emb = $('[data-booking-embed]');
  if (emb && C.bookingUrl && /^https:\/\//.test(C.bookingUrl)) {
    emb.innerHTML = '<iframe src="' + esc(C.bookingUrl) + '" title="Book a consultation with Amina" loading="lazy"></iframe>';
  }
})();
