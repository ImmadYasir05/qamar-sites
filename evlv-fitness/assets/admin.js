/* EVLV coach dashboard. Front end experience with demo data, for Amina.
   Production needs authenticated coach role access and a database: see LAUNCH.md. */
(function () {
  'use strict';
  var U = window.EVLV_UTIL, $ = U.$, $$ = U.$$, esc = U.esc;
  var C = window.EVLV_CONTENT;
  var root = $('#admin');
  if (!root) return;
  var preview = window.EVLV_MODE === 'preview';
  var LOGO = $('#logo-tpl').innerHTML;
  var ic = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' + d + '</svg>'; };
  var VIEWS = [
    ['overview', 'Overview', ic('<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'), 'Business'],
    ['leads', 'Lead pipeline', ic('<path d="M4 5h16l-6 7v6l-4 2v-8z"/>'), 'Business'],
    ['applications', 'Applications', ic('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'), 'Business'],
    ['clients', 'Clients', ic('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14c1.9.8 3 2.9 3 6"/>'), 'Coaching'],
    ['calendar', 'Calendar', ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'), 'Coaching'],
    ['programmes', 'Programmes', ic('<path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8"/>'), 'Coaching'],
    ['checkins', 'Check ins', ic('<path d="M5 12.5l4.2 4.2L19 7"/>'), 'Coaching'],
    ['classes', 'Group classes', ic('<circle cx="12" cy="8" r="3"/><circle cx="5" cy="10" r="2.4"/><circle cx="19" cy="10" r="2.4"/><path d="M7 20c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5"/>'), 'Coaching'],
    ['challenge', 'Challenge', ic('<path d="M6 21V4h11l-2 4 2 4H6"/>'), 'Coaching'],
    ['payments', 'Payments', ic('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'), 'Business'],
    ['content', 'Website content', ic('<path d="M4 20h4L19 9l-4-4L4 16z"/>'), 'Website'],
    ['testimonials', 'Testimonials', ic('<path d="M4 5h16v11H9l-5 4z"/>'), 'Website'],
    ['analytics', 'Analytics', ic('<path d="M3 20h18M6 16l4-5 3 3 5-7"/>'), 'Business']
  ];
  var KEY = 'evlv-admin-demo';
  function day(off) { var d = new Date(); d.setDate(d.getDate() + off); return d; }
  function fmt(d) { return d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); }
  var STAGES = ['New enquiry', 'Contacted', 'Consultation booked', 'Proposal sent', 'Client'];
  var defaults = {
    leads: [
      { id: 1, name: 'Example lead A', type: 'Face to face training', stage: 0, src: 'Website application', when: -1 },
      { id: 2, name: 'Example lead B', type: 'Online coaching', stage: 0, src: 'Instagram', when: -2 },
      { id: 3, name: 'Example lead C', type: 'Group classes', stage: 1, src: 'Website application', when: -3 },
      { id: 4, name: 'Example lead D', type: 'Fitness challenge', stage: 2, src: 'Challenge interest', when: -4 },
      { id: 5, name: 'Example lead E', type: 'Face to face training', stage: 3, src: 'Referral', when: -6 },
      { id: 6, name: 'Example client F', type: 'Online coaching', stage: 4, src: 'Website application', when: -12 }
    ],
    clients: [
      { name: 'Example client F', prog: 'Online coaching', block: 'Strength block, week 3', last: -2, status: 'Active', checkin: 'Due' },
      { name: 'Example client G', prog: 'Face to face training', block: 'Foundations, week 5', last: -1, status: 'Active', checkin: 'Received' },
      { name: 'Example client H', prog: 'Face to face training', block: 'Build, week 2', last: -4, status: 'Active', checkin: 'Due' },
      { name: 'Example client I', prog: 'Online coaching', block: 'Conditioning, week 6', last: -9, status: 'Paused', checkin: 'Not due' }
    ],
    checkins: [
      { name: 'Example client G', energy: 4, recovery: 4, sessions: 4, wins: 'Hit every session.', reply: '' },
      { name: 'Example client F', energy: 3, recovery: 2, sessions: 3, wins: 'Squat felt stronger.', reply: '' }
    ],
    classes: [],
    testimonials: [{ name: 'Example client G', quote: 'Example testimonial text awaiting written consent.', consent: false, published: false }],
    content: { price: '', bookingUrl: C.bookingUrl || '', challengeStart: '', bio: '' }
  };
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || JSON.parse(JSON.stringify(defaults)); } catch (e) { S = JSON.parse(JSON.stringify(defaults)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var banner = '<div class="demo-banner"><b>DEMO</b><span>Example records to show how the dashboard works. Changes stay in this browser only. Real enquiries currently arrive through Netlify Forms; the full dashboard connects at launch.</span><button class="btn btn-ghost btn-sm" type="button" data-reset>Reset demo</button></div>';
  function top(h, p, act) { return '<div class="app-top"><div><h1>' + h + '</h1><p>' + p + '</p></div>' + (act || '') + '</div>'; }
  function notConnected(what) { return '<span class="badge a">' + what + ' not connected</span>'; }

  function signIn() {
    root.innerHTML = '<div class="sign-in"><div class="si-art">' + $('#ph-tpl').innerHTML + '</div><div class="si-form"><a class="side-logo" href="../" aria-label="EVLV Fitness home">' + LOGO + '</a><span class="eyebrow">Coach dashboard</span><h1 class="display-l" style="margin:22px 0 18px">Coach<br><span class="accent">sign in.</span></h1><p class="muted">Restricted to EVLV Fitness coaches.</p>' +
      '<form novalidate style="margin-top:24px"><div class="form-grid"><div class="field full"><label for="ad-e">Email</label><input id="ad-e" type="email" disabled></div><div class="field full"><label for="ad-p">Password</label><input id="ad-p" type="password" disabled></div></div><button class="btn btn-primary" type="submit" disabled aria-disabled="true" style="margin-top:22px;width:100%">Sign in</button><p class="form-status" style="color:var(--grey-2)">Coach access opens once secure accounts are connected.</p></form>' +
      (preview ? '<div class="dev-note">Coach sign in needs authentication with a coach role. Use the demo below to review the dashboard.</div><button class="btn btn-ghost" type="button" data-demo>Explore the demo dashboard</button>' : '') + '</div></div>';
    var d = $('[data-demo]', root); if (d) d.addEventListener('click', function () { location.hash = 'overview'; });
  }
  function shell(view) {
    var groups = {};
    VIEWS.forEach(function (v) { (groups[v[3]] = groups[v[3]] || []).push(v); });
    var side = Object.keys(groups).map(function (g) { return '<span class="side-label">' + g + '</span>' + groups[g].map(function (v) { var cnt = v[0] === 'leads' ? S.leads.filter(function (l) { return l.stage === 0; }).length : v[0] === 'checkins' ? S.checkins.filter(function (c) { return !c.reply; }).length : 0; return '<button class="nav-item" type="button" data-view="' + v[0] + '"' + (v[0] === view ? ' aria-current="page"' : '') + '>' + v[2] + v[1] + (cnt ? '<span class="count">' + cnt + '</span>' : '') + '</button>'; }).join(''); }).join('');
    var tabs = VIEWS.map(function (v) { return '<button type="button" data-view="' + v[0] + '"' + (v[0] === view ? ' aria-current="page"' : '') + '>' + v[2] + v[1].split(' ')[0] + '</button>'; }).join('');
    root.innerHTML = '<div class="app-shell"><aside class="app-side" aria-label="Dashboard navigation"><a class="side-logo" href="../" aria-label="EVLV Fitness home">' + LOGO + '</a>' + side + '<div class="side-foot"><a class="nav-item" href="../">EVLV website</a><button class="nav-item" type="button" data-signout>Leave demo</button></div></aside><main class="app-main" id="main"><div class="app-mobile-top"><a class="side-logo" href="../">' + LOGO + '</a><button class="btn btn-ghost btn-sm" type="button" data-signout>Leave demo</button></div>' + banner + '<div class="view" id="view"></div></main><nav class="app-tabbar" aria-label="Dashboard sections">' + tabs + '</nav></div>';
    $$('[data-view]', root).forEach(function (b) { b.addEventListener('click', function () { location.hash = b.getAttribute('data-view'); }); });
    $$('[data-signout]', root).forEach(function (b) { b.addEventListener('click', function () { location.hash = ''; }); });
    $('[data-reset]', root).addEventListener('click', function () { S = JSON.parse(JSON.stringify(defaults)); save(); render(); });
  }
  var V = {};
  V.overview = function (v) {
    var active = S.clients.filter(function (c) { return c.status === 'Active'; }).length;
    var newL = S.leads.filter(function (l) { return l.stage === 0; }).length;
    var due = S.checkins.filter(function (c) { return !c.reply; }).length;
    v.innerHTML = top('Good ' + (new Date().getHours() < 12 ? 'morning' : 'afternoon') + ', Amina.', 'Here is your week at a glance.', '<a class="btn btn-primary btn-sm" href="#leads">Review new enquiries</a>') +
      '<div class="panels">' + [['Active clients', active], ['New enquiries', newL], ['Sessions this week', 6], ['Outstanding check ins', due]].map(function (s) { return '<section class="panel span-3"><div class="stat"><span>' + s[0] + '</span><b>' + s[1] + '</b><span>Demo data</span></div></section>'; }).join('') +
      '<section class="panel span-6"><h2>Upcoming sessions <a class="link-arrow" href="#calendar" style="padding:0">Calendar</a></h2><table class="tbl"><tbody>' + [[1, '6:30 am', 'Example client G', 'PT'], [1, '5:30 pm', 'Group class', 'Class'], [2, '7:00 am', 'Example client H', 'PT'], [3, '9:00 am', 'Example client F', 'Online review']].map(function (r) { return '<tr><td><b>' + fmt(day(r[0])) + '</b></td><td class="muted">' + r[1] + '</td><td>' + r[2] + '</td><td><span class="badge p">' + r[3] + '</span></td></tr>'; }).join('') + '</tbody></table></section>' +
      '<section class="panel span-6"><h2>Needs your attention</h2>' + S.checkins.filter(function (c) { return !c.reply; }).map(function (c) { return '<div class="task"><span class="t-box"></span><span class="t-name">Reply to ' + esc(c.name) + '\u2019s check in</span><a class="badge" href="#checkins">Open</a></div>'; }).join('') + S.leads.filter(function (l) { return l.stage === 0; }).map(function (l) { return '<div class="task"><span class="t-box"></span><span class="t-name">Contact ' + esc(l.name) + '</span><a class="badge" href="#leads">Open</a></div>'; }).join('') + '</section></div>';
  };
  V.leads = function (v) {
    v.innerHTML = top('Lead pipeline', 'Move enquiries through each stage.') + '<div class="kanban">' + STAGES.map(function (s, i) {
      var ls = S.leads.filter(function (l) { return l.stage === i; });
      return '<div class="col"><h3>' + s + '<span>' + ls.length + '</span></h3>' + ls.map(function (l) { return '<div class="lead"><b>' + esc(l.name) + '</b><span class="l-meta">' + esc(l.type) + ' &middot; ' + esc(l.src) + '</span><div class="l-act">' + (i > 0 ? '<button type="button" data-mv="' + l.id + '" data-d="-1" aria-label="Move ' + esc(l.name) + ' back">Back</button>' : '') + (i < STAGES.length - 1 ? '<button type="button" data-mv="' + l.id + '" data-d="1" aria-label="Move ' + esc(l.name) + ' forward">Move on</button>' : '') + '</div></div>'; }).join('') + '</div>';
    }).join('') + '</div>';
    $$('[data-mv]', v).forEach(function (b) { b.addEventListener('click', function () { var l = S.leads.filter(function (x) { return x.id == b.getAttribute('data-mv'); })[0]; l.stage = Math.max(0, Math.min(4, l.stage + +b.getAttribute('data-d'))); save(); render(); }); });
  };
  V.applications = function (v) {
    v.innerHTML = top('Coaching applications', 'Answers from the Start Your Journey flow.') + '<div class="panels"><section class="panel span-12"><h2>Live submissions <small>Netlify Forms</small></h2><p class="muted">Real applications are stored securely in Netlify Forms (form name: evlv-coaching-application). Connecting the database brings them into this table automatically, with email notifications to Amina.</p></section>' +
      '<section class="panel span-12"><h2>Example application <small>Demo</small></h2><div class="scroll-x"><table class="tbl"><tbody>' + [['Coaching type', 'Online coaching'], ['Goals', 'Build strength, Build consistent habits'], ['Experience', 'Some experience'], ['Prefers to train', 'My own gym'], ['Frequency', 'Three times a week'], ['Challenges', 'Staying consistent'], ['Start', 'Within the next month'], ['Contact by', 'Email']].map(function (r) { return '<tr><td class="muted" style="width:220px">' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div><div class="btn-row" style="margin-top:16px"><button class="btn btn-primary btn-sm" type="button" data-convert>Add to pipeline</button></div><p class="form-status" role="status"></p></section></div>';
    $('[data-convert]', v).addEventListener('click', function () { S.leads.push({ id: Date.now(), name: 'Example applicant', type: 'Online coaching', stage: 0, src: 'Website application', when: 0 }); save(); $('.form-status', v).textContent = 'Added to New enquiry in this demo.'; });
  };
  V.clients = function (v) {
    v.innerHTML = top('Client directory', S.clients.length + ' clients (demo)') + '<section class="panel"><div class="field" style="margin-bottom:16px;max-width:360px"><label for="cs">Search clients</label><input id="cs" type="search"></div><div class="scroll-x"><table class="tbl"><thead><tr><th>Client</th><th>Programme</th><th>Current block</th><th>Last session</th><th>Check in</th><th>Status</th></tr></thead><tbody data-rows></tbody></table></div></section>';
    var draw = function (q) { $('[data-rows]', v).innerHTML = S.clients.filter(function (c) { return !q || c.name.toLowerCase().indexOf(q) > -1; }).map(function (c) { return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(c.prog) + '</td><td class="muted">' + esc(c.block) + '</td><td>' + fmt(day(c.last)) + '</td><td><span class="badge ' + (c.checkin === 'Due' ? 'a' : c.checkin === 'Received' ? 'g' : '') + '">' + c.checkin + '</span></td><td><span class="badge ' + (c.status === 'Active' ? 'g' : '') + '">' + c.status + '</span></td></tr>'; }).join(''); };
    draw(''); $('#cs', v).addEventListener('input', function (e) { draw(e.target.value.toLowerCase()); });
  };
  V.calendar = function (v) {
    var start = day(-((new Date().getDay() + 6) % 7));
    var hours = ['6 am', '7 am', '8 am', '9 am', '5 pm', '6 pm'];
    var evs = { '0-0': ['Example client G', ''], '1-4': ['Group class', 'grp'], '2-1': ['Example client H', ''], '3-3': ['Online review', ''], '4-0': ['Example client G', ''], '5-3': ['Group class', 'grp'] };
    var cells = '<div class="ch"></div>';
    for (var d = 0; d < 7; d++) { var dt = new Date(start); dt.setDate(start.getDate() + d); cells += '<div class="ch' + (dt.toDateString() === new Date().toDateString() ? ' today' : '') + '">' + dt.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric' }) + '</div>'; }
    hours.forEach(function (h, hi) { cells += '<div class="tm">' + h + '</div>'; for (var d = 0; d < 7; d++) { var e = evs[d + '-' + hi]; cells += '<div>' + (e ? '<span class="ev ' + e[1] + '">' + e[0] + '</span>' : '') + '</div>'; } });
    v.innerHTML = top('Appointment calendar', 'This week (demo).', notConnected('Calendar sync')) + '<div class="panel scroll-x"><div class="cal">' + cells + '</div></div><div class="dev-note">At launch this calendar reads from the scheduling provider (Cal.com, Calendly or Acuity) and syncs with Google Calendar.</div>';
  };
  V.programmes = function (v) {
    v.innerHTML = top('Programme assignments', 'Assign training blocks to clients.') + '<div class="panels"><section class="panel span-6"><h2>Assign a programme</h2><div class="form-grid"><div class="field full"><label for="pa-c">Client</label><select id="pa-c">' + S.clients.map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join('') + '</select></div><div class="field full"><label for="pa-p">Programme</label><select id="pa-p"><option>Foundations</option><option>Strength block</option><option>Build</option><option>Conditioning</option></select></div><div class="field"><label for="pa-w">Weeks</label><input id="pa-w" type="number" value="6" min="1" max="16"></div><div class="field"><label for="pa-d">Sessions per week</label><input id="pa-d" type="number" value="3" min="1" max="7"></div></div><button class="btn btn-primary btn-sm" type="button" data-assign style="margin-top:16px">Assign</button><p class="form-status" role="status"></p></section>' +
      '<section class="panel span-6"><h2>Current assignments</h2><table class="tbl"><tbody data-assigned>' + S.clients.map(function (c) { return '<tr><td>' + esc(c.name) + '</td><td class="muted">' + esc(c.block) + '</td></tr>'; }).join('') + '</tbody></table></section></div>';
    $('[data-assign]', v).addEventListener('click', function () { var n = $('#pa-c', v).value, c = S.clients.filter(function (x) { return x.name === n; })[0]; c.block = $('#pa-p', v).value + ', week 1 of ' + $('#pa-w', v).value; save(); V.programmes(v); $('.form-status', v).textContent = 'Assigned in this demo.'; });
  };
  V.checkins = function (v) {
    v.innerHTML = top('Check in management', 'Review weekly check ins and reply.') + '<div class="panels">' + S.checkins.map(function (c, i) { return '<section class="panel span-6"><h2>' + esc(c.name) + ' <small>' + (c.reply ? 'Replied' : 'Awaiting reply') + '</small></h2><div class="kv" style="grid-template-columns:repeat(3,1fr)"><div><dt>Energy</dt><dd>' + c.energy + ' / 5</dd></div><div><dt>Recovery</dt><dd>' + c.recovery + ' / 5</dd></div><div><dt>Sessions</dt><dd>' + c.sessions + '</dd></div></div><p style="margin:14px 0" class="muted">' + esc(c.wins) + '</p>' + (c.reply ? '<div class="msg me" style="max-width:100%">' + esc(c.reply) + '</div>' : '<div class="field"><label for="rp' + i + '">Your response</label><textarea id="rp' + i + '" rows="3"></textarea></div><button class="btn btn-primary btn-sm" type="button" data-rp="' + i + '" style="margin-top:12px">Send response</button>') + '</section>'; }).join('') + '</div><div class="dev-note">Progress reviews sit alongside check ins: each client record holds goals, strength milestones and photos shared with consent.</div>';
    $$('[data-rp]', v).forEach(function (b) { b.addEventListener('click', function () { var i = b.getAttribute('data-rp'), t = $('#rp' + i, v).value.trim(); if (!t) return; S.checkins[i].reply = t; save(); render(); }); });
  };
  V.classes = function (v) {
    v.innerHTML = top('Group class management', 'Add and manage classes without editing code.') + '<div class="panels"><section class="panel span-6"><h2>Add a class</h2><form id="ac" class="form-grid" novalidate><div class="field full"><label for="ac-n">Class name</label><input id="ac-n" required></div><div class="field"><label for="ac-d">Day</label><select id="ac-d"><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option>Saturday</option><option>Sunday</option></select></div><div class="field"><label for="ac-t">Time</label><input id="ac-t" placeholder="6:00 am" required></div><div class="field"><label for="ac-c">Category</label><select id="ac-c">' + C.classCategories.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div><div class="field"><label for="ac-cap">Capacity</label><input id="ac-cap" type="number" min="1" value="12"></div><div class="field"><label for="ac-l">Difficulty</label><select id="ac-l"><option value="1">All levels</option><option value="2">Intermediate</option><option value="3">Advanced</option></select></div><div class="field"><label for="ac-m">Duration (minutes)</label><input id="ac-m" type="number" value="45"></div><div class="full"><button class="btn btn-primary btn-sm" type="submit">Add class</button></div></form><p class="form-status" role="status"></p></section>' +
      '<section class="panel span-6"><h2>Scheduled classes</h2>' + (S.classes.length ? '<table class="tbl"><tbody>' + S.classes.map(function (c, i) { return '<tr><td><b>' + esc(c.day) + '</b> ' + esc(c.time) + '</td><td>' + esc(c.name) + '</td><td class="muted">' + esc(c.capacity) + ' places</td><td><button class="badge" type="button" data-del="' + i + '">Remove</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">No classes yet. Classes added here appear on the website schedule once the database is connected.</p>') + '</section></div>';
    $('#ac', v).addEventListener('submit', function (e) { e.preventDefault(); var n = $('#ac-n', v).value.trim(), t = $('#ac-t', v).value.trim(); if (!n || !t) { $('.form-status', v).textContent = 'Add a class name and time.'; return; } S.classes.push({ name: n, day: $('#ac-d', v).value, time: t, category: $('#ac-c', v).value, capacity: $('#ac-cap', v).value, level: +$('#ac-l', v).value, duration: $('#ac-m', v).value }); save(); V.classes(v); });
    $$('[data-del]', v).forEach(function (b) { b.addEventListener('click', function () { S.classes.splice(+b.getAttribute('data-del'), 1); save(); V.classes(v); }); });
  };
  V.challenge = function (v) {
    v.innerHTML = top('Challenge registrations', C.challenge.name) + '<div class="panels"><section class="panel span-4"><div class="stat"><span>Status</span><b style="font-size:26px">' + (C.challenge.status === 'open' ? 'Open' : 'Interest list') + '</b></div></section><section class="panel span-4"><div class="stat"><span>Interest sign ups</span><b>Netlify</b><span>Form: evlv-challenge-interest</span></div></section><section class="panel span-4"><div class="stat"><span>Paid registrations</span><b style="font-size:26px">' + notConnected('Payments') + '</b></div></section><section class="panel span-12"><h2>Registrations <small>Demo</small></h2><table class="tbl"><thead><tr><th>Name</th><th>Signed up</th><th>Status</th></tr></thead><tbody><tr><td>Example registrant A</td><td>' + fmt(day(-2)) + '</td><td><span class="badge">Interested</span></td></tr><tr><td>Example registrant B</td><td>' + fmt(day(-5)) + '</td><td><span class="badge">Interested</span></td></tr></tbody></table></section></div>';
  };
  V.payments = function (v) {
    v.innerHTML = top('Payment records', 'Packages, challenges and class passes.', notConnected('Stripe')) + '<div class="panels"><section class="panel span-12"><div class="empty" style="border:0"><h3>No payments yet.</h3><p>Connect Stripe to take payments in AUD for packages, the challenge and class bookings. Records then appear here with receipts and refunds.</p></div></section></div>';
  };
  V.content = function (v) {
    var k = S.content;
    v.innerHTML = top('Website content', 'Update prices, dates and text without touching code.') + '<div class="panels"><section class="panel span-8"><form id="cf" class="form-grid" novalidate><div class="field"><label for="cf-p">Online coaching price (AUD per month)</label><input id="cf-p" inputmode="decimal" value="' + esc(k.price) + '"></div><div class="field"><label for="cf-s">Next challenge start date</label><input id="cf-s" type="date" value="' + esc(k.challengeStart) + '"></div><div class="field full"><label for="cf-b">Booking link (Cal.com, Calendly or Acuity)</label><input id="cf-b" type="url" value="' + esc(k.bookingUrl) + '" placeholder="https://"></div><div class="field full"><label for="cf-bio">About Amina</label><textarea id="cf-bio" rows="5">' + esc(k.bio) + '</textarea></div><div class="full btn-row"><button class="btn btn-primary btn-sm" type="submit">Save changes</button></div></form><p class="form-status" role="status"></p></section><section class="panel span-4"><h2>How publishing works</h2><p class="small muted">In this preview, content lives in assets/content.js. Once the database is connected, saving here publishes straight to the website.</p></section></div>';
    $('#cf', v).addEventListener('submit', function (e) { e.preventDefault(); S.content = { price: $('#cf-p', v).value, challengeStart: $('#cf-s', v).value, bookingUrl: $('#cf-b', v).value, bio: $('#cf-bio', v).value }; save(); $('.form-status', v).textContent = 'Saved in this demo. Publishing to the live site needs the database connection.'; });
  };
  V.testimonials = function (v) {
    v.innerHTML = top('Testimonial management', 'Only publish with written client consent.') + '<div class="panels">' + S.testimonials.map(function (t, i) { return '<section class="panel span-6"><h2>' + esc(t.name) + ' <small>' + (t.published ? 'Published' : 'Draft') + '</small></h2><p style="font-family:var(--display);font-size:19px">' + esc(t.quote) + '</p><div class="setting"><div>Written consent received</div><label class="toggle"><input type="checkbox" data-cons="' + i + '"' + (t.consent ? ' checked' : '') + ' aria-label="Written consent received"><span></span></label></div><div class="setting"><div>Show on website<p>' + (t.consent ? 'Ready to publish' : 'Needs consent first') + '</p></div><label class="toggle"><input type="checkbox" data-pub="' + i + '"' + (t.published ? ' checked' : '') + (t.consent ? '' : ' disabled') + ' aria-label="Show on website"><span></span></label></div></section>'; }).join('') + '</div>';
    $$('[data-cons]', v).forEach(function (b) { b.addEventListener('change', function () { var t = S.testimonials[b.getAttribute('data-cons')]; t.consent = b.checked; if (!b.checked) t.published = false; save(); V.testimonials(v); }); });
    $$('[data-pub]', v).forEach(function (b) { b.addEventListener('change', function () { S.testimonials[b.getAttribute('data-pub')].published = b.checked; save(); V.testimonials(v); }); });
  };
  V.analytics = function (v) {
    var bars = [3, 5, 4, 7, 6, 8, 5];
    v.innerHTML = top('Analytics', 'Basic business view (demo figures).', notConnected('Analytics')) + '<div class="panels">' + [['Website visits', 'Connect analytics'], ['Applications', S.leads.length], ['Consultations booked', S.leads.filter(function (l) { return l.stage >= 2; }).length], ['Conversion to client', Math.round(S.leads.filter(function (l) { return l.stage === 4; }).length / S.leads.length * 100) + '%']].map(function (s) { return '<section class="panel span-3"><div class="stat"><span>' + s[0] + '</span><b style="font-size:' + (typeof s[1] === 'string' && s[1].length > 6 ? '20px' : '38px') + '">' + s[1] + '</b><span>Demo</span></div></section>'; }).join('') +
      '<section class="panel span-12"><h2>Enquiries by week <small>Demo</small></h2><div style="display:flex;align-items:flex-end;gap:12px;height:180px" role="img" aria-label="Example bar chart of enquiries over seven weeks">' + bars.map(function (b, i) { return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px"><div style="width:100%;height:' + (b * 18) + 'px;background:linear-gradient(180deg,var(--lavender),var(--purple));border-radius:3px 3px 0 0"></div><span class="small muted">W' + (i + 1) + '</span></div>'; }).join('') + '</div></section></div>';
  };

  function render() {
    var h = location.hash.replace('#', '');
    if (!preview || !V[h]) { signIn(); document.title = 'Coach Dashboard | EVLV Fitness'; return; }
    shell(h); V[h]($('#view'));
    document.title = VIEWS.filter(function (x) { return x[0] === h; })[0][1] + ' | EVLV Coach Dashboard (demo)';
    var t = $('h1', root); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  render();
})();
