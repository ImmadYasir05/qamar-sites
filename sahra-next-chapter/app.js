/* Sahra & Soul — The Next Chapter. Interactions. No data leaves the browser. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var CFG = window.SAHRA_CONFIG || {};
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('sns-next:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('sns-next:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  var chapters = $$('main > .ch');

  /* ---------- Index ---------- */
  var list = $('#index-list');
  chapters.forEach(function (c, i) {
    var li = document.createElement('li');
    li.innerHTML = '<a href="#' + c.id + '" data-go="' + i + '"><span>' + String(i + 1).padStart(2, '0') + '</span>' + c.getAttribute('data-title') + '</a>';
    list.appendChild(li);
  });
  var index = $('#index');
  function toggleIndex(force) {
    var open = typeof force === 'boolean' ? force : !index.classList.contains('is-open');
    index.classList.toggle('is-open', open);
    index.setAttribute('aria-hidden', String(!open));
    $$('[data-action="index"]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
    if (open) { var a = $('a', index); if (a) a.focus(); }
  }
  list.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    toggleIndex(false);
    if (document.body.classList.contains('is-present')) { e.preventDefault(); go(+a.getAttribute('data-go')); }
  });

  /* ---------- Bar + progress ---------- */
  var bar = $('#bar'), prog = $('.progress');
  function onScroll() {
    var y = window.scrollY;
    bar.classList.toggle('is-solid', y > window.innerHeight * 0.75);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Reveal ---------- */
  var rvs = $$('.rv');
  rvs.forEach(function (el) {
    var sibs = $$('.rv', el.closest('.ch'));
    el.style.setProperty('--i', Math.min(sibs.indexOf(el), 12));
  });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) { io.observe(el); });
  } else { rvs.forEach(function (el) { el.classList.add('is-in'); }); }

  /* ---------- Presentation mode ---------- */
  var cur = 0, presenting = false;
  var pnotes = $('#pnotes-body'), deckcount = $('#deckcount'), deckfill = $('#deckfill');
  function nearestChapter() {
    var best = 0, bd = Infinity;
    chapters.forEach(function (c, i) { var d = Math.abs(c.getBoundingClientRect().top); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function go(i) {
    i = Math.max(0, Math.min(chapters.length - 1, i));
    chapters.forEach(function (c, k) {
      c.classList.toggle('is-current', k === i);
      c.classList.toggle('is-prev', k < i);
      c.setAttribute('aria-hidden', String(k !== i));
      if (k !== i) c.setAttribute('inert', ''); else c.removeAttribute('inert');
    });
    cur = i;
    var c = chapters[i];
    c.scrollTop = 0;
    $$('.rv', c).forEach(function (el) { el.classList.add('is-in'); });
    deckcount.textContent = String(i + 1).padStart(2, '0') + ' / ' + chapters.length + ' · ' + c.getAttribute('data-title').replace(/&amp;/g, '&');
    deckfill.style.width = ((i + 1) / chapters.length) * 100 + '%';
    pnotes.textContent = c.getAttribute('data-notes') || '';
    try { if (history.replaceState) history.replaceState(null, '', '#' + c.id); } catch (e) {}
    onEnter(c);
  }
  function present(on) {
    presenting = on;
    document.body.classList.toggle('is-present', on);
    if (on) { toggleIndex(false); go(nearestChapter()); }
    else {
      chapters.forEach(function (c) { c.classList.remove('is-current', 'is-prev'); c.removeAttribute('aria-hidden'); c.removeAttribute('inert'); });
      document.body.classList.remove('show-notes');
      var target = chapters[cur];
      requestAnimationFrame(function () { target.scrollIntoView({ behavior: 'auto' }); });
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    }
  }
  function fullscreen() {
    var el = document.documentElement;
    if (!document.fullscreenElement) { if (el.requestFullscreen) el.requestFullscreen().catch(function () {}); }
    else if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
  }
  function togglePresenter() {
    var on = !document.body.classList.contains('is-presenter');
    document.body.classList.toggle('is-presenter', on);
    if (on) { var p = $('#pricing'); if (presenting) { var idx = chapters.indexOf(p.closest('.ch')); if (idx !== cur) go(idx); } setTimeout(function () { p.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }, 60); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]'); if (!b) return;
    var a = b.getAttribute('data-action');
    if (a === 'present') present(true);
    else if (a === 'exit') present(false);
    else if (a === 'next') go(cur + 1);
    else if (a === 'prev') go(cur - 1);
    else if (a === 'index') toggleIndex();
    else if (a === 'notes') { var on = document.body.classList.toggle('show-notes'); b.setAttribute('aria-pressed', String(on)); }
    else if (a === 'fullscreen') fullscreen();
    else if (a === 'print') { toggleIndex(false); if (presenting) present(false); setTimeout(function () { window.print(); }, 300); }
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (typing) return;
    if (e.key === 'Escape') { if (index.classList.contains('is-open')) toggleIndex(false); else if (presenting) present(false); return; }
    if (e.key === 'p' || e.key === 'P') { togglePresenter(); return; }
    if (e.key === 'm' || e.key === 'M') { toggleIndex(); return; }
    if (!presenting) { if (e.key === 'Enter' && e.shiftKey) present(true); return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) { e.preventDefault(); go(cur - 1); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(chapters.length - 1);
    else if (e.key === 'n' || e.key === 'N') { var on = document.body.classList.toggle('show-notes'); $('[data-action="notes"]').setAttribute('aria-pressed', String(on)); }
    else if (e.key === 'f' || e.key === 'F') fullscreen();
  });
  // swipe in presentation
  var sx = null, sy = null;
  document.addEventListener('touchstart', function (e) { if (!presenting) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!presenting || sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && !e.target.closest('.feed,.stories,.cal,.kanban,.att,.journey__track,.month,.devtabs')) go(cur + (dx < 0 ? 1 : -1));
    sx = sy = null;
  }, { passive: true });
  var params = new URLSearchParams(location.search);
  if (params.has('presenter')) document.body.classList.add('is-presenter');

  function onEnter(c) {
    if (c.id === 'ch-18') $('#path').classList.add('is-in');
  }

  /* ---------- Devices ---------- */
  var pages = [
    { k: 'Homepage', d: 'd-home', m: 'm-home', n: 'The homepage brings the next retreat, the Umrah waitlist, the next Fajr Move Club class and all four divisions into one first screen.' },
    { k: 'Explore', d: 'd-explore', m: 'm-explore', n: 'Every experience in one place, filtered by date, type, division, location, availability, distance and activity, as a grid, list or calendar.' },
    { k: 'Bangladesh retreat', d: 'd-bangladesh', m: 'm-home', n: 'Uplift Our Ummah: dates, eligibility, what is included, payment terms summarised from the brochure, and a clear way to apply.' },
    { k: 'Umrah', d: 'd-umrah', m: 'm-home', n: 'Back to the Beginning is sold out, so the page says so honestly and offers a waitlist that makes no promises.' },
    { k: 'Applications', d: 'd-apply', m: 'm-home', n: 'A six-step guided application, pre-filled with a fictional applicant. It asks for no passport, medical or payment details.' },
    { k: 'Sahra & Strength', d: 'd-strength', m: 'm-passes', n: 'Personal training and Fajr Move Club under one identity, with Ameena\u2019s credentials and approach.' },
    { k: 'Fajr Move Club', d: 'd-fajr', m: 'm-passes', n: 'Where and when, the upcoming classes by masjid, and a pass guide that suggests the better-value pass for how often she plans to come.' },
    { k: 'Soul Strikers FC', d: 'd-football', m: 'm-home', t: 't-football-join', n: 'A bold club identity, a four-step joining process and a registration preview with a shirt that updates as you type. Shown on tablet.' },
    { k: 'Sahra Academy', d: 'd-academy', m: 'm-home', n: 'Teaching retreats and resources, led by a working teacher. Resources marked as samples until real products are confirmed.' },
    { k: 'My Sahra', d: 'd-account', m: 'm-home', n: 'A member area with application status, class passes, updates and saved resources. Shown with a fictional member, Maryam.' }
  ];
  var devtabs = $('#devtabs'), devices = $('#devices');
  pages.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === 0)); b.textContent = p.k;
    b.addEventListener('click', function () { showPage(i); });
    devtabs.appendChild(b);
  });
  function swap(img, src, alt) {
    if (img.getAttribute('src') === src) return;
    img.classList.add('is-swap');
    setTimeout(function () { img.src = src; img.alt = alt; img.onload = function () { img.classList.remove('is-swap'); }; if (img.complete) img.classList.remove('is-swap'); }, reduce ? 0 : 260);
  }
  function showPage(i) {
    var p = pages[i];
    $$('button', devtabs).forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); });
    swap($('#scr-d'), 'img/' + p.d + '.jpg', 'Prototype ' + p.k + ' page on desktop');
    swap($('#scr-m'), 'img/' + p.m + '.jpg', 'Prototype page on a phone');
    devices.classList.toggle('show-tablet', !!p.t);
    $('#devnote').textContent = p.n;
  }

  /* ---------- Journey ---------- */
  var steps = [
    { b: 'Discover', s: 'Social or search' },
    { b: 'Explore', s: 'The website' },
    { b: 'Choose', s: 'One experience' },
    { b: 'Register', s: 'Apply or book' },
    { b: 'Confirm', s: 'Messages' },
    { b: 'Take part', s: 'The day itself' },
    { b: 'Return', s: 'What comes next' }
  ];
  var J = {
    retreat: [
      ['She sees the destination announcement.', 'A Reel of Cox\u2019s Bazar at sunrise appears on Instagram, or she searches for Muslim women\u2019s retreats.', ['Instagram', 'Search'], '<h4>Uplift Our Ummah</h4><p>Applications open · March 20 to April 3, 2027</p><span class="pill">Reel · concept</span>'],
      ['She reads the retreat page.', 'Dates, eligibility, inclusions and the brochure are in one place, readable on her phone.', ['Website'], '<div class="row"><span>Dates</span><b>Mar 20 – Apr 3</b></div><div class="row"><span>Place</span><b>Cox\u2019s Bazar</b></div><div class="row"><span>Length</span><b>15 days</b></div>'],
      ['She decides this is for her.', 'She saves the retreat and checks the questions section about visas and insurance.', ['Website'], '<div class="row"><span>Do I need to be a teacher?</span><span>No</span></div><div class="row"><span>Does applying hold my place?</span><span>No</span></div>'],
      ['She applies.', 'A guided six-step application. It asks for nothing she should not share yet.', ['Website', 'Command'], '<div class="row"><span>Step 3 of 6</span><b>Experience</b></div><span class="btnx">Continue</span>'],
      ['She hears back.', 'An automatic “application received” email, then a personal reply once Ameena reviews it in Sahra Command.', ['Email', 'Command'], '<div class="row"><span>Application received</span><span class="pill">Transactional</span></div><div class="row"><span>Status</span><b>Under review</b></div>'],
      ['She travels.', 'Orientation call, WhatsApp group and the fifteen days themselves.', ['WhatsApp', 'In person'], '<h4>Orientation</h4><p>Video call with Ameena, one month before departure.</p>'],
      ['She stays close.', 'A recap, a thank-you and, if she asked, news of the next retreat.', ['Email', 'Instagram'], '<div class="row"><span>Next retreat updates</span><span class="pill">Opted in</span></div>']
    ],
    class: [
      ['She sees the monthly schedule.', 'The Fajr Move Club schedule is shared to Instagram, or she searches for women\u2019s fitness classes in the DMV.', ['Instagram', 'Search'], '<h4>Fajr Move Club</h4><p>After Fajr · four masjids · women only</p>'],
      ['She finds the nearest masjid.', 'The class page filters by masjid and shows the next dates.', ['Website'], '<div class="row"><span>Sunday</span><b>Madina Islamic Center</b></div><div class="row"><span>Saturday</span><b>Dar Al-Hijrah</b></div>'],
      ['She picks a pass.', 'The pass guide suggests daily, weekly or unlimited for how often she plans to come.', ['Website'], '<div class="row"><span>Weekly pass</span><b>$60</b></div><div class="row"><span>Up to four classes</span><span></span></div>'],
      ['She pays.', 'Through the existing Stripe checkout, linked from the page.', ['Stripe'], '<div class="row"><span>Checkout</span><span class="pill">Existing Stripe link</span></div>'],
      ['She gets a reminder.', 'Her pass appears in My Sahra, with a reminder before class if she wants one.', ['Email', 'My Sahra'], '<div class="row"><span>Classes left</span><b>3 of 4</b></div>'],
      ['She trains.', 'Attendance is marked in Sahra Command, so passes stay accurate.', ['In person', 'Command'], '<div class="row"><span>Attendance</span><span class="pill">Marked</span></div>'],
      ['She keeps coming.', 'Next month\u2019s schedule arrives, and perhaps an invitation to personal training.', ['Email', 'Instagram'], '<div class="row"><span>January classes</span><span class="pill">Class updates</span></div>']
    ],
    football: [
      ['She sees a recruitment post.', 'A bold Soul Strikers graphic: beginners welcome.', ['Instagram'], '<h4 style="font-family:var(--display-sport);text-transform:uppercase">Join the club</h4><p>Women\u2019s football · founded 2026</p>'],
      ['She reads about the club.', 'The story, how joining works and what membership involves.', ['Website'], '<div class="row"><span>Founded</span><b>2026</b></div><div class="row"><span>Level</span><b>All welcome</b></div>'],
      ['She decides to play.', 'She checks the questions about sessions and photos.', ['Website'], '<div class="row"><span>Will there be photos?</span><span>Your choice</span></div>'],
      ['She registers interest.', 'A short form, with her photo preference recorded.', ['Website', 'Command'], '<div class="row"><span>Experience</span><b>New to football</b></div><span class="btnx" style="background:#C8372A">Register interest</span>'],
      ['She hears back.', 'Training details once dates and venues are set.', ['Email'], '<div class="row"><span>Session details</span><span class="pill">Members</span></div>'],
      ['She plays.', 'Her first session. Membership forms are complete.', ['In person'], '<h4>First session</h4><p>Venue and time set by the club.</p>'],
      ['She belongs.', 'Weekly session updates and seasonal news.', ['Email', 'Instagram'], '<div class="row"><span>Weekly updates</span><span class="pill">Opted in</span></div>']
    ],
    academy: [
      ['She reads a journal article.', '“A classroom by the sea” appears in a search for educational volunteering.', ['Search', 'Journal'], '<h4 style="font-style:italic">A classroom by the sea</h4><p>Journal · concept</p>'],
      ['She explores the Academy.', 'Teaching retreats and resources, led by a working teacher.', ['Website'], '<div class="row"><span>Teaching retreat</span><b>Bangladesh</b></div>'],
      ['She chooses a path.', 'A teaching retreat, or a resource when products are ready.', ['Website'], '<div class="row"><span>Resources</span><span class="pill">To be confirmed</span></div>'],
      ['She signs up.', 'For Academy updates, or applies to teach.', ['Website', 'Command'], '<span class="btnx">Get Academy updates</span>'],
      ['She receives it.', 'A welcome email and, when available, her resource.', ['Email'], '<div class="row"><span>Welcome</span><span class="pill">Academy</span></div>'],
      ['She learns or teaches.', 'In a classroom, or using the resource at home.', ['In person'], '<h4>Grades 1 to 5</h4><p>Kutupalong, with local educators.</p>'],
      ['She contributes.', 'Perhaps as a returning volunteer or educator partner.', ['Email'], '<div class="row"><span>Educator partners</span><span class="pill">Possible</span></div>']
    ]
  };
  var jtrack = $('#jtrack'), jpath = 'retreat', jstep = 0;
  steps.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'jstep'; b.setAttribute('role', 'listitem');
    b.innerHTML = '<span class="dot">' + (i + 1) + '</span><b>' + s.b + '</b><span>' + s.s + '</span>';
    b.addEventListener('click', function () { setStep(i); });
    jtrack.appendChild(b);
  });
  function setStep(i) {
    jstep = i;
    var d = J[jpath][i];
    $$('.jstep', jtrack).forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('is-past', k < i); });
    $('#jfill').style.width = (i / (steps.length - 1)) * 100 + '%';
    $('#jtitle').textContent = d[0];
    $('#jtext').textContent = d[1];
    $('#jwho').innerHTML = d[2].map(function (w) { return '<span class="chip">' + esc(w) + '</span>'; }).join('');
    var card = $('#jcard');
    card.classList.add('is-swap');
    setTimeout(function () { $('#jui').innerHTML = d[3]; card.classList.remove('is-swap'); }, reduce ? 0 : 220);
  }
  $$('#jpath button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#jpath button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      jpath = b.getAttribute('data-path'); setStep(jstep);
    });
  });
  setStep(0);

  /* ---------- Command demo ---------- */
  var apps = {
    New: [['Layla A.', 'Applied 2 days ago', 1], ['Hana R.', 'Applied today', 0]],
    'In review': [['Sumaya K.', 'Reference checked', 2], ['Noor F.', 'Awaiting reply', 1]],
    Accepted: [['Maryam S.', 'Deposit due', 3]],
    'Ready to travel': [['Aisha M.', 'Visa and check cleared', 5]]
  };
  var cmdViews = {
    apps: function () {
      var cols = Object.keys(apps).map(function (k, ci) {
        return '<div class="col" data-col="' + ci + '"><h5>' + k + '<span>' + apps[k].length + '</span></h5>' + apps[k].map(function (a, ai) {
          var chk = ''; for (var n = 0; n < 5; n++) chk += '<i class="' + (n < a[2] ? 'ok' : '') + '"></i>';
          return '<div class="kcard" data-c="' + ci + '" data-a="' + ai + '"><b>' + a[0] + '</b><span>' + a[1] + '</span><div class="chk" title="Steps: application, review, deposit, background check, visa">' + chk + '</div></div>';
        }).join('') + '</div>';
      }).join('');
      return '<h4>Uplift Our Ummah · applications</h4><div class="sub">Each card tracks the five steps from the retreat terms: application, review, deposit, background check and visa.</div><div class="kanban">' + cols + '</div><div class="cmd__actions"><button type="button" data-cmdact="advance">Move the next application forward</button><button type="button" data-cmdact="reset">Reset demo</button></div>';
    },
    fajr: function () {
      var days = [['Sun', 'Madina IC', 14], ['Tue', 'MAS', 9], ['Wed', 'McLean IC', 11], ['Sat', 'Dar Al-Hijrah', 16], ['Sun', 'Madina IC', 12], ['Tue', 'MAS', 10], ['Wed', 'McLean IC', 13]];
      return '<h4>Fajr Move Club · this week</h4><div class="sub">Attendance marked at the door updates each woman\u2019s pass automatically.</div><div class="att">' + days.map(function (d) {
        return '<div><b>' + d[0] + '</b>' + d[1] + '<div class="bar-in"><i style="width:' + (d[2] / 20) * 100 + '%"></i></div><div style="margin-top:6px">' + d[2] + ' attended</div></div>';
      }).join('') + '</div><table class="tablex" style="margin-top:18px"><thead><tr><th>Member</th><th>Pass</th><th>Classes left</th><th>Note</th></tr></thead><tbody><tr><td>Zainab H.</td><td>Unlimited</td><td>All month</td><td><span class="cmd-badge">Regular</span></td></tr><tr><td>Maryam S.</td><td>Weekly</td><td>1 of 4</td><td><span class="cmd-badge">Renewal reminder</span></td></tr><tr><td>Iman B.</td><td>Daily</td><td>0</td><td><span class="cmd-badge">First class</span></td></tr></tbody></table>';
    },
    members: function () {
      return '<h4>Community records</h4><div class="sub">One record per woman, across every division she chooses to join.</div><table class="tablex"><thead><tr><th>Name</th><th>Divisions</th><th>Interests</th><th>Consent</th></tr></thead><tbody><tr><td>Maryam S.</td><td>Soul · Strength</td><td>Retreats, classes</td><td><span class="cmd-badge">Email yes</span></td></tr><tr><td>Hana R.</td><td>Soul</td><td>Retreats</td><td><span class="cmd-badge">Email yes</span></td></tr><tr><td>Sara T.</td><td>Strikers</td><td>Football</td><td><span class="cmd-badge">Photos no</span></td></tr><tr><td>Noor F.</td><td>Academy · Soul</td><td>Teaching</td><td><span class="cmd-badge">Email yes</span></td></tr></tbody></table>';
    },
    content: function () {
      return '<h4>Website content</h4><div class="sub">Change it once here, and the website, emails and My Sahra all show the same thing.</div><table class="tablex"><thead><tr><th>Experience</th><th>Status shown</th><th>Updated by</th><th></th></tr></thead><tbody><tr><td>Back to the Beginning</td><td>Sold out · waitlist</td><td>SteepSites</td><td><span class="cmd-badge">Live</span></td></tr><tr><td>Uplift Our Ummah</td><td>Applications open</td><td>SteepSites</td><td><span class="cmd-badge">Live</span></td></tr><tr><td>Fajr Move Club · January</td><td>Schedule pending</td><td>Ameena</td><td><span class="cmd-badge">Draft</span></td></tr></tbody></table>';
    },
    tasks: function () {
      return '<h4>Tasks</h4><div class="sub">Shared between Ameena and SteepSites, so nothing lives only in a chat thread.</div><table class="tablex"><thead><tr><th>Task</th><th>Owner</th><th>Due</th></tr></thead><tbody><tr><td>Approve January content batch</td><td>Ameena</td><td>Friday</td></tr><tr><td>Publish January class schedule</td><td>SteepSites</td><td>After approval</td></tr><tr><td>Send orientation call invites</td><td>Ameena</td><td>Feb</td></tr><tr><td>Monthly report</td><td>SteepSites</td><td>1st of month</td></tr></tbody></table>';
    }
  };
  var appsOrig = JSON.stringify(apps);
  var cmdmain = $('#cmdmain'), cmdView = 'apps';
  function renderCmd(v) { cmdView = v; cmdmain.innerHTML = cmdViews[v](); $$('#cmdnav button').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-cmd') === v)); }); }
  $$('#cmdnav button').forEach(function (b) { b.addEventListener('click', function () { renderCmd(b.getAttribute('data-cmd')); }); });
  cmdmain.addEventListener('click', function (e) {
    var a = e.target.closest('[data-cmdact]'); if (!a) return;
    if (a.getAttribute('data-cmdact') === 'reset') { apps = JSON.parse(appsOrig); renderCmd('apps'); return; }
    var keys = Object.keys(apps);
    for (var i = keys.length - 2; i >= 0; i--) {
      if (apps[keys[i]].length) {
        var card = $('.kcard[data-c="' + i + '"][data-a="0"]', cmdmain);
        var item = apps[keys[i]].shift(); item[2] = Math.min(5, item[2] + (i === keys.length - 2 ? 2 : 1));
        item[1] = ['Reviewed by Ameena', 'Accepted · deposit due', 'Visa and check cleared'][i] || item[1];
        apps[keys[i + 1]].push(item);
        if (card && !reduce) { card.classList.add('is-moving'); setTimeout(function () { renderCmd('apps'); }, 380); } else renderCmd('apps');
        return;
      }
    }
    apps = JSON.parse(appsOrig); renderCmd('apps');
  });
  renderCmd('apps');

  // Command live link + screenshots from config
  if (CFG.commandUrl) {
    ['#cmd-link', '#cmd-link-2'].forEach(function (s) { var a = $(s); if (a) { a.href = CFG.commandUrl; a.hidden = false; } });
    var slot = $('#cmd-slot'); if (slot) slot.remove();
    var tb = $('#cmd-demo .cmd__top span'); if (tb) tb.textContent = 'Sahra Command · workflow illustration';
    if (CFG.commandShots && CFG.commandShots.length) {
      var wrap = $('#cmd-shots');
      wrap.innerHTML = CFG.commandShots.map(function (s) { return '<figure class="rv is-in"><img src="' + esc(s.src) + '" alt="' + esc(s.alt || s.caption) + '" loading="lazy"><figcaption>' + esc(s.caption) + ' · fictional data</figcaption></figure>'; }).join('');
      wrap.hidden = false;
    }
  }

  /* ---------- Ecosystem ---------- */
  var nodes = [
    { id: 'cmd', x: 50, y: 44, hub: 1, st: 'simulated', t: 'Sahra Command', d: 'The private workspace where applications, members, passes, content and campaigns are managed.', x2: 'Prototype with fictional data. Production needs sign-in, security and data decisions.' },
    { id: 'web', x: 20, y: 16, st: 'proposed', t: 'Customer website', d: 'The new Sahra & Soul site, where every experience is discovered and every journey begins.', x2: 'Prototype complete. Replaces the current site at launch, on your approval.' },
    { id: 'my', x: 50, y: 10, st: 'simulated', t: 'My Sahra', d: 'The member area: applications, class passes, saved experiences and resources.', x2: 'Demonstrated with a fictional member.' },
    { id: 'content', x: 80, y: 16, st: 'proposed', t: 'Shared content', d: 'One source for dates, prices, availability and descriptions, shown everywhere.', x2: 'Edited in Command, published to the website and emails.' },
    { id: 'pay', x: 14, y: 50, st: 'existing', t: 'Stripe payments', d: 'Fajr Move Club passes are already sold through Stripe checkout links.', x2: 'Existing. Kept as-is at first, then connected so passes update automatically, if approved.' },
    { id: 'forms', x: 18, y: 76, st: 'existing', t: 'Forms', d: 'Google Forms for retreat applications and the newsletter, Jotform for personal training.', x2: 'Existing. They stay in use until the new flows are tested and approved.' },
    { id: 'email', x: 50, y: 78, st: 'proposed', t: 'Email', d: 'Transactional messages and consent-based newsletters, segmented by interest.', x2: 'Proposed. Platform to be chosen together.' },
    { id: 'analytics', x: 82, y: 76, st: 'proposed', t: 'Analytics', d: 'Privacy-respecting measurement of visits, applications and registrations.', x2: 'Proposed. Baselines set in Phase 1.' },
    { id: 'social', x: 86, y: 50, st: 'existing', t: 'Instagram & WhatsApp', d: 'Where the community already gathers: four Instagram accounts and the WhatsApp community.', x2: 'Existing. Content is planned in Command, then published as agreed.' }
  ];
  var links = [['cmd', 'web', 'proposed'], ['cmd', 'my', 'simulated'], ['cmd', 'content', 'proposed'], ['content', 'web', 'proposed'], ['web', 'my', 'simulated'], ['cmd', 'pay', 'proposed'], ['cmd', 'forms', 'proposed'], ['cmd', 'email', 'proposed'], ['cmd', 'analytics', 'proposed'], ['cmd', 'social', 'proposed'], ['web', 'pay', 'existing'], ['web', 'forms', 'existing'], ['content', 'email', 'proposed'], ['web', 'analytics', 'proposed']];
  var map = $('#ecomap'), svg = $('#ecolines'), NS = 'http://www.w3.org/2000/svg';
  var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
  links.forEach(function (l) {
    var a = byId[l[0]], b = byId[l[1]], p = document.createElementNS(NS, 'path');
    var ya = a.y * 0.82, yb = b.y * 0.82, mx = (a.x + b.x) / 2, my = (ya + yb) / 2 - 4;
    p.setAttribute('d', 'M' + a.x + ' ' + ya + ' Q ' + mx + ' ' + my + ' ' + b.x + ' ' + yb);
    p.setAttribute('class', 'eco-line st-' + l[2]); p.setAttribute('vector-effect', 'non-scaling-stroke');
    p.dataset.a = l[0]; p.dataset.b = l[1];
    svg.appendChild(p);
  });
  nodes.forEach(function (n) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'node' + (n.hub ? ' node--hub' : ''); b.dataset.st = n.st; b.dataset.id = n.id;
    b.style.left = n.x + '%'; b.style.top = n.y + '%'; b.textContent = n.t; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { pickNode(n.id); });
    map.appendChild(b);
  });
  var stLabel = { existing: 'Existing today', proposed: 'Proposed', simulated: 'Simulated in prototype' };
  function pickNode(id) {
    var n = byId[id];
    $$('.node', map).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.id === id)); });
    $$('.eco-line', svg).forEach(function (p) { p.classList.toggle('is-on', p.dataset.a === id || p.dataset.b === id); });
    var st = $('#eco-st'); st.className = 'tag tag--' + n.st; st.textContent = stLabel[n.st];
    $('#eco-t').textContent = n.t; $('#eco-d').textContent = n.d; $('#eco-x').textContent = n.x2;
  }
  pickNode('cmd');

  /* ---------- Brand boards ---------- */
  $$('#boardtabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-board');
      $$('#boardtabs button').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      $$('.board').forEach(function (bd) { bd.classList.toggle('is-active', bd.getAttribute('data-board') === k); });
    });
  });

  /* ---------- Social designs ---------- */
  function P(o) { return o; }
  var designs = {
    soul: [
      P({ t: 'Destination announcement', type: 'Feed', html: '<div class="pbg shade" style="background-image:url(img/x-boats.jpg)"></div><span class="brandmark">Sahra&amp;Soul · 2027</span><div><div class="t-serif" style="font-size:2.3em;font-weight:300">Cox\u2019s Bazar,<br><em>Bangladesh</em></div><div style="margin-top:.6em;opacity:.85">March 20 – April 3</div></div>', cap: 'Our next retreat takes us to Cox\u2019s Bazar. Fifteen days teaching children at Kutupalong, and sunrise on the beach between camp days.' }),
      P({ t: 'Retreat philosophy', type: 'Feed', html: '<div class="pbg" style="background:var(--ivory)"></div><span class="brandmark" style="color:var(--terracotta)">Uplift Our Ummah</span><div class="t-serif" style="font-size:1.9em;color:var(--espresso)">We don\u2019t travel to see.<br><em style="color:var(--terracotta)">We travel to serve.</em></div><span style="color:var(--muted);font-size:.8em">A volunteer teaching retreat</span>', cap: 'A programme built around classroom support for children at Kutupalong, alongside local educators.' }),
      P({ t: 'Itinerary carousel', type: 'Carousel', html: '<div class="pbg" style="background:var(--terracotta)"></div><span class="brandmark">1 / 6 · The fifteen days</span><div><div style="font:600 .7em/1 var(--sans);letter-spacing:.14em;opacity:.8">MOST MORNINGS</div><div class="t-serif" style="font-size:2em;margin-top:.3em">Sunrise movement on the beach</div></div><div class="foot"><span>Swipe</span><span>→</span></div>', cap: 'Arrive, move, teach, explore, return. Swipe through the rhythm of the fifteen days.' }),
      P({ t: 'Founder story', type: 'Reel', html: '<div class="pbg shade" style="background-image:url(img/p-ameena.jpg);background-position:center 35%"></div><span class="brandmark">From Ameena</span><div class="t-serif" style="font-size:1.6em;font-style:italic">\u201cIt began as a simple calling in my heart.\u201d</div>', cap: 'Ameena on why she started Sahra & Soul, and why Bangladesh came next.' }),
      P({ t: 'Past experience recap', type: 'Reel', html: '<div class="pbg shade" style="background-image:url(img/p-hike.jpg);background-position:center 60%"></div><span class="brandmark">Where we\u2019ve been</span><div><div class="t-serif" style="font-size:1.8em">Five experiences</div><div style="opacity:.85">since October 2025</div></div>', cap: 'A look back at the retreats that brought us here, from West Virginia to Malaysia. Shared with the permission of everyone shown.' }),
      P({ t: 'Applications open', type: 'Feed', html: '<div class="pbg" style="background:var(--espresso)"></div><span class="brandmark" style="color:var(--sand)">Applications open</span><div class="t-serif" style="font-size:2.1em;font-weight:300">Uplift<br>Our Ummah</div><div class="foot"><span>Women 18+ · No teaching experience needed</span></div>', cap: 'Applications are open for Uplift Our Ummah. Applying does not hold a place, and you pay only if accepted.' }),
      P({ t: 'Questions answered', type: 'Carousel', html: '<div class="pbg" style="background:var(--sand-2)"></div><span class="brandmark" style="color:var(--terracotta)">Your questions</span><div style="color:var(--espresso)"><div class="t-serif" style="font-size:1.5em">Do I need to be a teacher?</div><div style="margin-top:.5em;font-size:.9em">No. You will work alongside local educators.</div></div><span style="color:var(--muted);font-size:.8em">1 / 5</span>', cap: 'Eligibility, visas, insurance and what is included, answered from the brochure.' }),
      P({ t: '10% to the classrooms', type: 'Feed', html: '<div class="pbg" style="background:var(--olive-2)"></div><span class="brandmark">Every ticket</span><div><div class="t-serif" style="font-size:3.6em;line-height:.9">10%</div><div style="margin-top:.4em">goes to supplies, nutrition and learning materials at Kutupalong.</div></div>', cap: '10% of every ticket goes to the classrooms at Kutupalong.' }),
      P({ t: 'Umrah waitlist', type: 'Feed', html: '<div class="pbg shade" style="background-image:url(img/x-ladder.jpg)"></div><span class="brandmark">Back to the Beginning</span><div><div class="t-serif" style="font-size:1.8em">Umrah 2027 is full.</div><div style="opacity:.85;margin-top:.3em">Join the waitlist for a released place or the next journey.</div></div>', cap: 'Umrah 2027 is sold out. The waitlist does not guarantee a place, and we will say so every time.' })
    ],
    strength: [
      P({ t: 'January schedule', type: 'Feed', html: '<div class="pbg" style="background:#1C1A18"></div><span class="brandmark" style="color:#C9A77A">Fajr Move Club</span><div><div style="font:700 2.6em/.9 var(--sans);letter-spacing:-.04em">January<br>classes</div><div style="margin-top:.6em;opacity:.7">Schedule to be announced</div></div><div class="foot"><span>4 masjids · women only</span></div>', cap: 'The January schedule, once it is published. Same four masjids, same hour after Fajr.' }),
      P({ t: 'Before the city wakes', type: 'Reel', html: '<div class="pbg shade" style="background-image:url(img/x-stars.jpg)"></div><span class="brandmark">6:30 am</span><div style="font:700 1.9em/.95 var(--sans);letter-spacing:-.03em">Pray Fajr.<br>Stay for strength.</div>', cap: 'An hour on the mat after Fajr. Meet yourself where you are.' }),
      P({ t: 'Pass options', type: 'Carousel', html: '<div class="pbg" style="background:#F2ECE2"></div><span class="brandmark" style="color:#1C1A18">Class passes</span><div style="color:#1C1A18;font-size:.95em"><div style="display:flex;justify-content:space-between;border-bottom:1px solid #d9d1c4;padding:.4em 0"><b>Daily</b><span>$20</span></div><div style="display:flex;justify-content:space-between;border-bottom:1px solid #d9d1c4;padding:.4em 0"><b>Weekly</b><span>$60</span></div><div style="display:flex;justify-content:space-between;padding:.4em 0"><b>Unlimited</b><span>$100</span></div></div><span style="color:#6f6158;font-size:.75em">Prices from sahraandsoul.com</span>', cap: 'Daily, weekly or unlimited. Prices as shown on the class page today.' }),
      P({ t: 'Coaching credibility', type: 'Feed', html: '<div class="pbg shade" style="background-image:url(img/p-strength.jpg);filter:grayscale(1)"></div><span class="brandmark">Sahra &amp; Strength</span><div><div style="font:700 1.6em/1 var(--sans)">Coach Ameena</div><div style="opacity:.85">NASM Certified Personal Trainer</div></div>', cap: 'Science-based training, rooted in sunnah, with weekly check-ins.' }),
      P({ t: 'Community story', type: 'Feed', html: '<div class="pbg shade" style="background-image:url(img/p-fajr.jpg);background-position:center 40%"></div><span class="brandmark">Fajr Move Club</span><div class="t-serif" style="font-size:1.5em;font-style:italic">Meet yourself where you are.</div><span style="font-size:.8em;opacity:.8">Member story · with permission</span>', cap: 'A member story in her own words, shared only with her permission. Words to be supplied.' }),
      P({ t: 'Personal training', type: 'Feed', html: '<div class="pbg" style="background:#3B4A5C"></div><span class="brandmark">One to one</span><div style="font:700 2.1em/.95 var(--sans);letter-spacing:-.03em">Your strength<br>is vast.</div><div class="foot"><span>Apply for personal training</span><span>→</span></div>', cap: 'One-to-one programmes built around your life and goals.' })
    ],
    strikers: [
      P({ t: 'Recruitment', type: 'Feed', html: '<div class="pbg" style="background:#111312"></div><span class="brandmark" style="color:#C8372A">Soul Strikers FC</span><div class="t-sport" style="font-size:3.1em">Join<br>the club</div><div class="foot"><span>Beginners welcome</span></div>', cap: 'Women\u2019s football in the DMV. Beginners welcome. Register to play.' }),
      P({ t: 'Session notice', type: 'Story', html: '<div class="pbg" style="background:#C8372A"></div><span class="brandmark">This week</span><div class="t-sport" style="font-size:2.6em">On the<br>pitch</div><div class="foot"><span>Details once confirmed</span></div>', cap: 'One template for every session, filled in once venues and times are set.' }),
      P({ t: 'Club story', type: 'Reel', html: '<div class="pbg shade" style="background-image:url(img/x-flood.jpg)"></div><span class="brandmark">Our story</span><div class="t-sport" style="font-size:2em">Take up<br>space</div>', cap: 'Ameena\u2019s father was her first coach. He taught his daughters to take up space.' }),
      P({ t: 'Partners wanted', type: 'Feed', html: '<div class="pbg" style="background:#EEF0EA"></div><span class="brandmark" style="color:#111312">Partnerships</span><div style="color:#111312"><div class="t-sport" style="font-size:2.2em">Back the<br><span style="color:#C8372A">club</span></div><div style="font-size:.8em;margin-top:.5em">Pitches · kit · coaching</div></div>', cap: 'Local businesses can support the club with pitches, kit or coaching. No sponsors are shown until they are real.' }),
      P({ t: 'Your number', type: 'Story', html: '<div class="pbg" style="background:#111312"></div><span class="brandmark">Kit concept</span><svg viewBox="0 0 120 120" style="width:70%;align-self:center"><path d="M38 14l-22 12 8 22 10-5v63h52V43l10 5 8-22-22-12c-3 8-11 12-21 12S41 22 38 14z" fill="#C8372A"/><text x="60" y="92" font-family="Anton" font-size="36" fill="#fff" text-anchor="middle">10</text></svg><span style="font-size:.75em;opacity:.7">Illustrative</span>', cap: 'Pick your dream shirt number when you register interest.' }),
      P({ t: 'Season update', type: 'Feed', html: '<div class="pbg" style="background:linear-gradient(160deg,#C8372A,#7d1f17)"></div><span class="brandmark">Season</span><div class="t-sport" style="font-size:2.4em">Spring<br>sessions</div><div class="foot"><span>Dates to be announced</span></div>', cap: 'Seasonal announcements, posted only when dates are confirmed.' })
    ],
    academy: [
      P({ t: 'Teaching retreat', type: 'Feed', html: '<div class="pbg" style="background:#3E4A35"></div><span class="brandmark" style="color:#EFEADF">Sahra Academy</span><div class="t-serif" style="font-size:2em;font-style:italic">Teach in<br>Bangladesh</div><div class="foot"><span>Grades 1–5 · March 2027</span></div>', cap: 'Uplift Our Ummah brings volunteers into classrooms at Kutupalong.' }),
      P({ t: 'Resource announcement', type: 'Feed', html: '<div class="pbg" style="background:#EFEADF"></div><span class="brandmark" style="color:#3E4A35">New resource · concept</span><div style="color:#2A2F24"><div class="t-serif" style="font-size:1.7em">Resource title</div><div style="font-size:.8em;margin-top:.4em;color:#6b6f62">Placeholder until a real product is confirmed</div></div>', cap: 'Template for announcing a resource once it exists.' }),
      P({ t: 'Journal article', type: 'Carousel', html: '<div class="pbg shade" style="background-image:url(img/x-library.jpg)"></div><span class="brandmark">From the journal</span><div class="t-serif" style="font-size:1.6em;font-style:italic">A classroom<br>by the sea</div>', cap: 'What volunteers will do during fifteen days in Cox\u2019s Bazar.' }),
      P({ t: 'Educator story', type: 'Reel', html: '<div class="pbg" style="background:#A9925E"></div><span class="brandmark">Led by a teacher</span><div class="t-serif" style="font-size:1.5em">Ameena teaches third grade, every week.</div>', cap: 'Why the Academy is led by a working teacher.' }),
      P({ t: 'Curriculum preview', type: 'Carousel', html: '<div class="pbg" style="background:#fff"></div><span class="brandmark" style="color:#3E4A35">Curriculum · concept</span><div style="color:#2A2F24;font-size:.85em"><div style="border-bottom:1px solid #e5e0d4;padding:.35em 0">Week 1 · Topic</div><div style="border-bottom:1px solid #e5e0d4;padding:.35em 0">Week 2 · Topic</div><div style="padding:.35em 0">Week 3 · Topic</div></div><span style="color:#6b6f62;font-size:.75em">Illustrative layout</span>', cap: 'A layout for previewing a curriculum, once one is written.' }),
      P({ t: 'Educator partners', type: 'Feed', html: '<div class="pbg" style="background:#2c3526"></div><span class="brandmark">Partnerships · concept</span><div class="t-serif" style="font-size:1.7em">Teach with us.</div>', cap: 'A possible future invitation to educator partners.' })
    ]
  };
  function renderFeed(id, key) {
    var el = $('#' + id); if (!el) return;
    el.innerHTML = designs[key].map(function (d, i) {
      return '<button class="post" type="button" data-feed="' + key + '" data-i="' + i + '" aria-label="Open the ' + esc(d.t) + ' concept">' + d.html + '</button>';
    }).join('');
  }
  renderFeed('feed-soul', 'soul'); renderFeed('feed-strength', 'strength'); renderFeed('feed-strikers', 'strikers'); renderFeed('feed-academy', 'academy');
  var storiesSoul = [
    { bg: 'url(img/x-boats.jpg)', t: '<div style="font:300 22px/1 var(--serif)">Where next?</div>', s: 'Cox\u2019s Bazar ✦' },
    { bg: 'var(--terracotta)', t: '<div style="font:400 18px/1.15 var(--serif)">Teach grades one to five at Kutupalong</div>', s: 'See the retreat' },
    { bg: 'var(--sand-2)', t: '<div style="font:400 18px/1.15 var(--serif);color:var(--espresso)">Ask Ameena anything about Bangladesh</div>', s: 'Your question' },
    { bg: 'var(--espresso)', t: '<div style="font:300 20px/1.1 var(--serif)">Applications are open</div>', s: 'Apply' },
    { bg: 'url(img/p-sisterhood.jpg)', t: '<div style="font:300 18px/1.1 var(--serif)">Last spring in West Virginia</div>', s: 'Past retreats' }
  ];
  $('#stories-soul').innerHTML = storiesSoul.map(function (s, i) {
    var bars = ''; for (var k = 0; k < storiesSoul.length; k++) bars += '<i class="' + (k <= i ? 'on' : '') + '"></i>';
    return '<div class="story"><div class="pbg" style="background:' + s.bg + ';background-size:cover;background-position:center"></div><div class="bars">' + bars + '</div>' + s.t + '<div class="sticker">' + s.s + '</div></div>';
  }).join('');

  var dlg = $('#postdlg');
  function openPost(key, i) {
    var d = designs[key][i];
    $('#dlg-art').innerHTML = '<div class="post" style="cursor:default;font-size:20px;width:100%">' + d.html + '</div>';
    $('#dlg-meta').innerHTML = '<span class="tag tag--proposed">Proposed concept</span><h3 class="h-m" style="margin:14px 0 6px">' + esc(d.t) + '</h3><p class="small">' + esc(d.type) + ' · ' + ({ soul: 'Sahra & Soul', strength: 'Sahra & Strength', strikers: 'Soul Strikers FC', academy: 'Sahra Academy' })[key] + '</p><p style="margin-top:18px"><b>Caption draft</b><br>' + esc(d.cap) + '</p><div class="approval" style="grid-template-columns:repeat(3,1fr);margin-top:24px"><div><b>Draft</b>SteepSites</div><div class="me"><b>Approve</b>Ameena</div><div><b>Schedule</b>As agreed</div></div>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  document.addEventListener('click', function (e) {
    var p = e.target.closest('.post[data-feed]'); if (p) { openPost(p.getAttribute('data-feed'), +p.getAttribute('data-i')); return; }
    var c = e.target.closest('.citem'); if (c) { openPost(c.getAttribute('data-k'), +c.getAttribute('data-i')); return; }
    if (e.target.closest('[data-close]') || e.target === dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  });

  /* ---------- Calendar ---------- */
  var divColor = { soul: '#B0573A', strength: '#1C1A18', strikers: '#C8372A', academy: '#3E4A35' };
  var divName = { soul: 'Sahra & Soul', strength: 'Sahra & Strength', strikers: 'Soul Strikers FC', academy: 'Sahra Academy' };
  // [week, day, division, design index, category, campaign, platform, status]
  var plan = [
    [1, 'Mon', 'strength', 0, 'Event announcement', 'Fajr Move Club', 'Feed', 'approved'],
    [1, 'Tue', 'soul', 0, 'Event announcement', 'Uplift Our Ummah', 'Feed', 'approved'],
    [1, 'Wed', 'soul', 1, 'Founder', 'Uplift Our Ummah', 'Feed', 'scheduled'],
    [1, 'Thu', 'strikers', 0, 'Conversion', 'Join the club', 'Feed', 'review'],
    [1, 'Fri', 'strength', 1, 'Behind the scenes', 'Fajr Move Club', 'Reel', 'draft'],
    [1, 'Sat', 'academy', 0, 'Educational', 'Uplift Our Ummah', 'Feed', 'draft'],
    [2, 'Mon', 'soul', 2, 'Educational', 'Uplift Our Ummah', 'Carousel', 'review'],
    [2, 'Tue', 'strength', 2, 'Conversion', 'Fajr Move Club', 'Carousel', 'draft'],
    [2, 'Wed', 'soul', 3, 'Founder', 'Uplift Our Ummah', 'Reel', 'draft'],
    [2, 'Thu', 'strikers', 2, 'Community story', 'Always on', 'Reel', 'draft'],
    [2, 'Sat', 'academy', 2, 'Educational', 'Academy launch', 'Carousel', 'draft'],
    [2, 'Sun', 'strength', 4, 'Community story', 'Always on', 'Feed', 'draft'],
    [3, 'Mon', 'soul', 6, 'Educational', 'Uplift Our Ummah', 'Carousel', 'draft'],
    [3, 'Tue', 'strength', 3, 'Founder', 'Always on', 'Feed', 'draft'],
    [3, 'Wed', 'strikers', 1, 'Event announcement', 'Join the club', 'Story', 'draft'],
    [3, 'Thu', 'soul', 5, 'Conversion', 'Uplift Our Ummah', 'Feed', 'draft'],
    [3, 'Sat', 'academy', 3, 'Founder', 'Academy launch', 'Reel', 'draft'],
    [3, 'Sun', 'soul', 4, 'Community story', 'Always on', 'Reel', 'draft'],
    [4, 'Mon', 'strength', 5, 'Conversion', 'Always on', 'Feed', 'draft'],
    [4, 'Tue', 'soul', 7, 'Behind the scenes', 'Uplift Our Ummah', 'Feed', 'draft'],
    [4, 'Wed', 'strikers', 3, 'Conversion', 'Join the club', 'Feed', 'draft'],
    [4, 'Thu', 'academy', 1, 'Event announcement', 'Academy launch', 'Feed', 'draft'],
    [4, 'Fri', 'soul', 8, 'Event announcement', 'Always on', 'Feed', 'draft'],
    [4, 'Sat', 'strikers', 5, 'Event announcement', 'Always on', 'Feed', 'draft']
  ];
  var stName = { draft: 'Draft', review: 'In review', approved: 'Approved', scheduled: 'Scheduled' };
  var cal = $('#cal');
  for (var w = 1; w <= 4; w++) {
    var col = document.createElement('div'); col.className = 'week';
    col.innerHTML = '<h4>Week ' + w + '<span></span></h4>' + plan.filter(function (p) { return p[0] === w; }).map(function (p) {
      var d = designs[p[2]][p[3]];
      return '<button type="button" class="citem" data-k="' + p[2] + '" data-i="' + p[3] + '" data-div="' + p[2] + '" data-cat="' + p[4] + '" data-camp="' + p[5] + '" data-plat="' + p[6] + '" data-week="' + p[0] + '" style="--c:' + divColor[p[2]] + '"><span class="th"></span><span><b>' + esc(d.t) + '</b><span>' + p[1] + ' · ' + p[6] + ' · ' + divName[p[2]] + '</span><span class="status st-' + p[7] + '">' + stName[p[7]] + '</span></span></button>';
    }).join('');
    cal.appendChild(col);
  }
  function filterCal() {
    var f = {}; $$('#calf select').forEach(function (s) { f[s.getAttribute('data-f')] = s.value; });
    var n = 0;
    $$('.citem', cal).forEach(function (c) {
      var ok = Object.keys(f).every(function (k) { return !f[k] || c.getAttribute('data-' + k) === f[k]; });
      c.classList.toggle('is-hidden', !ok); if (ok) n++;
    });
    $$('.week', cal).forEach(function (wk) { var v = $$('.citem:not(.is-hidden)', wk).length; $('h4 span', wk).textContent = v + (v === 1 ? ' post' : ' posts'); });
    $('#calcount').textContent = n + ' of ' + plan.length + ' pieces shown';
  }
  $$('#calf select').forEach(function (s) { s.addEventListener('change', filterCal); });
  filterCal();
  var mix = [['Educational', '#6C6B3E'], ['Founder', '#B0573A'], ['Community story', '#D8C2A0'], ['Event announcement', '#2A1D16'], ['Behind the scenes', '#9C8E80'], ['Conversion', '#8C3F27']];
  var mb = $('#mixbar'), ml = $('#mixlegend');
  mix.forEach(function (m) {
    var cnt = plan.filter(function (p) { return p[4] === m[0]; }).length;
    var i = document.createElement('i'); i.style.width = (cnt / plan.length * 100) + '%'; i.style.background = m[1]; i.title = m[0]; mb.appendChild(i);
    var s = document.createElement('span'); s.style.setProperty('--c', m[1]); s.textContent = m[0] + ' · ' + cnt; ml.appendChild(s);
  });

  /* ---------- Emails ---------- */
  var emails = [
    { k: 'Community welcome', tag: 'Welcome', subj: 'Welcome to Sahra & Soul', hero: 'img/p-sisterhood.jpg', h: 'Asalaamu alaikum, and welcome.', b: 'You\u2019ve joined a community of women seeking the vastness of their potential. Here is how to find your place: retreats, Fajr Move Club, Soul Strikers FC and Sahra Academy. Your WhatsApp community invitation is below.', cta: 'Join the WhatsApp community' },
    { k: 'Retreat announcement', tag: 'Retreats', subj: 'Our next retreat: Cox\u2019s Bazar, Bangladesh', hero: 'img/x-boats.jpg', h: 'A classroom by the sea', b: 'Fifteen days in Cox\u2019s Bazar, March 20 to April 3, 2027, teaching children in grades one to five at Kutupalong alongside local educators. No teaching experience needed.', cta: 'Read the retreat' },
    { k: 'Application reminder', tag: 'Retreats', subj: 'Applications for Uplift Our Ummah', hero: 'img/x-boats.jpg', h: 'Still thinking about Bangladesh?', b: 'Sent only to women who saved the retreat or started an application, and only once a real deadline is set. Applying does not hold a place, and you pay only if accepted.', cta: 'Continue your application' },
    { k: 'Local experiences', tag: 'Local events', subj: 'What\u2019s on near you this month', hero: 'img/p-hike.jpg', h: 'Close to home', b: 'Local gatherings across Virginia and the DMV, from farm days to workshops. Dates listed here come straight from the events calendar.', cta: 'See local events' },
    { k: 'Fitness class update', tag: 'Fajr Move Club', subj: 'Fajr Move Club: the new month\u2019s classes', hero: 'img/x-stars.jpg', h: 'Before the city wakes', b: 'The new schedule is live across Madina Islamic Center, Muslim American Society, McLean Islamic Center and Dar Al-Hijrah. Check your masjid\u2019s iqama time before you set out.', cta: 'See classes and passes' },
    { k: 'Football registration', tag: 'Soul Strikers FC', subj: 'Soul Strikers FC: register to play', hero: 'img/x-flood.jpg', h: 'Take up space.', b: 'Women\u2019s football, founded in 2026. Register your interest and the club will reply with training details once dates and venues are set. Beginners welcome.', cta: 'Register to play', sport: true },
    { k: 'Academy resource', tag: 'Sahra Academy', subj: 'From Sahra Academy (concept)', hero: 'img/x-library.jpg', h: 'Learning that serves', b: 'A template for announcing a new Academy resource once one exists. No product is named here because none has been confirmed.', cta: 'Explore the Academy' },
    { k: 'Monthly newsletter', tag: 'Everyone', subj: 'The Sahra letter · this month', hero: 'img/p-ameena.jpg', h: 'This month at Sahra & Soul', b: 'A short note from Ameena, the month\u2019s experiences across every division, a story from the community and early ticket access for subscribers.', cta: 'Read the letter' }
  ];
  function emailHtml(e) {
    return '<div class="email"><div class="email__head"><b>' + esc(e.subj) + '</b><span>From Sahra &amp; Soul · Segment: ' + esc(e.tag) + '</span></div><div class="email__hero" style="background-image:url(' + e.hero + ')"></div><div class="email__in"><h4' + (e.sport ? ' style="font-family:var(--display-sport);text-transform:uppercase;font-size:30px"' : '') + '>' + esc(e.h) + '</h4><p>' + esc(e.b) + '</p><span class="email__cta"' + (e.sport ? ' style="background:#C8372A"' : '') + '>' + esc(e.cta) + '</span></div><div class="email__foot">You are receiving this because you chose ' + esc(e.tag.toLowerCase()) + ' updates. Unsubscribe or change preferences at any time. · Preview only, nothing is sent.</div></div>';
  }
  var elist = $('#elist');
  emails.forEach(function (e, i) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === 0));
    b.innerHTML = '<span>' + esc(e.k) + '</span><small>' + esc(e.tag) + '</small>';
    b.addEventListener('click', function () { showEmail(i); });
    elist.appendChild(b);
  });
  function showEmail(i) {
    $$('button', elist).forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); });
    $('#email-d').innerHTML = emailHtml(emails[i]); $('#email-m').innerHTML = emailHtml(emails[i]);
  }
  showEmail(0);

  /* ---------- Growth path ---------- */
  var pth = $('#pthon');
  if (pth && pth.getTotalLength) { var L = Math.ceil(pth.getTotalLength()); pth.style.setProperty('--len', L); }
  if ('IntersectionObserver' in window) {
    var pio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { $('#path').classList.add('is-in'); pio.disconnect(); } }); }, { threshold: 0.3 });
    pio.observe($('#path'));
  } else $('#path').classList.add('is-in');

  /* ---------- Month ---------- */
  var month = $('#month');
  ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (d) { var h = document.createElement('div'); h.className = 'dh'; h.textContent = d; month.appendChild(h); });
  var mItems = {
    1: [['Monthly planning', '#2A1D16']], 2: [['Feed · Soul', '#B0573A'], ['Stories', '#9C8E80']], 3: [['Feed · Strength', '#1C1A18']], 4: [['Email · newsletter', '#6C6B3E']],
    5: [['Feed · Strikers', '#C8372A']], 7: [['Stories', '#9C8E80']], 8: [['Approval batch', '#8C3F27']], 9: [['Feed · Academy', '#3E4A35'], ['Site update', '#5B5F7A']],
    11: [['Feed · Soul', '#B0573A']], 12: [['Stories', '#9C8E80']], 14: [['Campaign concept', '#8C3F27']], 15: [['Email · retreat', '#6C6B3E']],
    16: [['Feed · Strength', '#1C1A18']], 18: [['Feed · Strikers', '#C8372A'], ['Stories', '#9C8E80']], 19: [['SEO check', '#5B5F7A']], 21: [['Feed · Soul', '#B0573A']],
    22: [['Strategy meeting', '#2A1D16']], 23: [['Feed · Academy', '#3E4A35']], 25: [['Stories', '#9C8E80']], 26: [['Email · classes', '#6C6B3E']], 28: [['Feed · Soul', '#B0573A'], ['CRM support', '#5B5F7A']],
    30: [['Monthly report', '#2A1D16']]
  };
  for (var d = 1; d <= 30; d++) {
    var cell = document.createElement('div'); cell.className = 'd';
    cell.innerHTML = '<em>' + d + '</em>' + (mItems[d] || []).map(function (x) { return '<span style="--c:' + x[1] + '">' + x[0] + '</span>'; }).join('');
    month.appendChild(cell);
  }

  /* ---------- Dashboard ---------- */
  var metrics = [
    ['Qualified retreat applications', 'Sahra & Soul'], ['Application completion', 'Sahra & Soul'], ['Event registrations', 'All divisions'], ['Class participation', 'Sahra & Strength'],
    ['Training enquiries', 'Sahra & Strength'], ['Football registrations', 'Soul Strikers FC'], ['Academy resource interest', 'Sahra Academy'], ['Email engagement', 'All divisions'],
    ['Website conversion activity', 'Website'], ['Repeat participation', 'All divisions'], ['Admin time saved', 'Operations'], ['Your choice', 'Agreed in discovery']
  ];
  $('#dash').innerHTML = metrics.map(function (m) {
    return '<div class="metric"><h4>' + m[0] + '</h4><span class="div-dot">' + m[1] + '</span><svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 28 L100 28"/></svg><div class="vals"><div>Baseline<b>Pending</b></div><div>Target<b>To agree</b></div></div></div>';
  }).join('');

  /* ---------- Pricing (presenter only, local) ---------- */
  var price = store.get('price', {});
  $$('[data-price]').forEach(function (inp) {
    var k = inp.getAttribute('data-price'); if (price[k] != null) inp.value = price[k];
    inp.addEventListener('input', function () { price[k] = inp.value; store.set('price', price); priceOut(); });
  });
  function num(v) { var n = parseFloat(String(v || '').replace(/[^0-9.]/g, '')); return isNaN(n) ? null : n; }
  function priceOut() {
    var c = price.cur || 'USD', f = function (n) { return n == null ? 'draft' : c + ' ' + n.toLocaleString(undefined, { maximumFractionDigits: 0 }); };
    var a1 = num(price.a1), am = num(price.am), b1 = num(price.b1), bm = num(price.bm);
    var yr = function (o, m) { return (o == null && m == null) ? 'draft' : f((o || 0) + (m || 0) * 12); };
    $('#price-out').innerHTML = '<b>Option A:</b> ' + f(a1) + ' one-time' + (am != null ? ' + ' + f(am) + ' a month' : '') + ' · first year ' + yr(a1, am) + '<br><b>Option B:</b> ' + f(b1) + ' one-time + ' + f(bm) + ' a month · first year ' + yr(b1, bm) + '<br><span class="small">Excludes subscriptions, ad spend, payment fees, photography, video and extra development.</span>';
  }
  priceOut();

  /* ---------- Discovery (local) ---------- */
  var areas = ['Website refinement', 'Retreat operations', 'Event management', 'Fitness operations', 'Football operations', 'Academy development', 'Brand refinement', 'Social media', 'Email marketing', 'SEO', 'Ongoing digital partnership'];
  var picked = store.get('areas', []);
  var tg = $('#toggles');
  areas.forEach(function (a) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = a; b.setAttribute('aria-pressed', String(picked.indexOf(a) > -1));
    b.addEventListener('click', function () {
      var i = picked.indexOf(a); if (i > -1) picked.splice(i, 1); else picked.push(a);
      b.setAttribute('aria-pressed', String(i === -1)); store.set('areas', picked); saved();
    });
    tg.appendChild(b);
  });
  var dn = $('#dnotes'); dn.value = store.get('notes', '');
  var t; dn.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { store.set('notes', dn.value); saved(); }, 300); });
  function saved() { $('#disc-saved').textContent = 'Saved in this browser only'; }
  $('#clear-disc').addEventListener('click', function () {
    picked = []; store.set('areas', []); store.set('notes', ''); dn.value = '';
    $$('button', tg).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    $('#disc-saved').textContent = 'Cleared';
  });

  /* ---------- Roadmap ---------- */
  $$('#roadtabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-ph');
      $$('#roadtabs button').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      $$('.road__panel').forEach(function (x) { x.classList.toggle('is-active', x.getAttribute('data-ph') === p); });
    });
  });

  /* ---------- Tabs: arrow keys ---------- */
  $$('[role="tablist"]').forEach(function (tl) {
    tl.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var tabs = $$('[role="tab"]', tl), i = tabs.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); e.stopPropagation();
      var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; n.focus(); n.click();
    });
  });

  /* ---------- Deep link ---------- */
  if (params.has('present')) present(true);
})();
