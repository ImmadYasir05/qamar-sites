/* EVLV client portal. Front end experience with clearly marked demo data.
   Real accounts need Supabase (or similar) auth with row level security: see LAUNCH.md. */
(function () {
  'use strict';
  var U = window.EVLV_UTIL, $ = U.$, $$ = U.$$, esc = U.esc;
  var root = $('#portal');
  if (!root) return;
  var preview = window.EVLV_MODE === 'preview';
  var LOGO = $('#logo-tpl').innerHTML;
  var CK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
  var I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8"/></svg>',
    prog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 20h18M6 16l4-5 3 3 5-7"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
    acct: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>'
  };
  var VIEWS = [['dashboard', 'Dashboard', 'home'], ['training', 'Training', 'train'], ['progress', 'Progress', 'prog'], ['checkins', 'Check ins', 'check'], ['account', 'Account', 'acct']];

  // Demo state lives in this browser only
  var KEY = 'evlv-portal-demo';
  function today(off) { var d = new Date(); d.setDate(d.getDate() + (off || 0)); return d; }
  function fmt(d, o) { return d.toLocaleDateString('en-AU', o || { weekday: 'short', day: 'numeric', month: 'short' }); }
  var defaults = {
    name: 'Demo client',
    done: { 0: true, 1: true },
    week: (function () { var d = (new Date().getDay() + 6) % 7; return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return i < d && i % 2 === 0; }); })(),
    habits: { 'Train as planned': [1, 0, 1, 0, 0, 0, 0], 'Drink water': [1, 1, 1, 0, 0, 0, 0], 'Walk 20 minutes': [1, 0, 1, 1, 0, 0, 0] },
    checkins: [{ date: fmt(today(-7)), energy: 4, recovery: 3, sessions: 3, wins: 'Finished every session this week.', challenges: 'Busy Thursday.', reply: 'Great consistency. Next week we add a little load to the squat.' }],
    prefs: { email: true, sms: false, reminders: true, photos: false }
  };
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || JSON.parse(JSON.stringify(defaults)); } catch (e) { S = JSON.parse(JSON.stringify(defaults)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var workout = { name: 'Lower body strength', block: 'Example strength block, week 3', ex: [
    { n: 'Goblet squat', s: '3 x 10', r: '90 sec rest', tip: 'Chest tall, knees track over toes, sit between your heels.' },
    { n: 'Romanian deadlift', s: '3 x 8', r: '90 sec rest', tip: 'Soft knees, push the hips back, keep the weights close.' },
    { n: 'Walking lunge', s: '3 x 12 steps', r: '60 sec rest', tip: 'Long stride, back knee towards the floor, drive through the front heel.' },
    { n: 'Glute bridge', s: '3 x 15', r: '45 sec rest', tip: 'Pause at the top for one second.' },
    { n: 'Dead bug', s: '3 x 10 each side', r: '45 sec rest', tip: 'Lower back stays heavy on the floor.' }
  ] };

  function demoBanner() { return '<div class="demo-banner"><b>DEMO</b><span>Example data to show the client experience. Nothing is saved to a server: changes stay in this browser only. Real accounts connect at launch.</span><button class="btn btn-ghost btn-sm" type="button" data-reset>Reset demo</button></div>'; }

  function signIn() {
    var art = '<div class="si-art">' + $('#ph-tpl').innerHTML + '</div>';
    root.innerHTML = '<div class="sign-in">' + art + '<div class="si-form"><a class="side-logo" href="../" aria-label="EVLV Fitness home">' + LOGO + '</a>' +
      '<span class="eyebrow">Client portal</span><h1 class="display-l" style="margin:22px 0 18px">Welcome<br><span class="accent">back.</span></h1>' +
      '<p class="muted" style="max-width:40ch">Your programme, progress and check ins in one private place. Each client can only ever see their own information.</p>' +
      '<form id="si" novalidate style="margin-top:28px"><div class="form-grid"><div class="field full"><label for="si-email">Email</label><input id="si-email" type="email" autocomplete="email" disabled></div><div class="field full"><label for="si-pass">Password</label><input id="si-pass" type="password" autocomplete="current-password" disabled></div></div>' +
      '<button class="btn btn-primary" type="submit" style="margin-top:22px;width:100%" disabled aria-disabled="true">Sign in</button>' +
      '<p class="form-status" style="color:var(--grey-2)">Client accounts are being set up. Amina will send you an invitation when your portal is ready.</p></form>' +
      (preview ? '<div class="dev-note">Sign in is disabled until secure authentication (for example Supabase Auth with row level security) is connected. No fake logins are accepted.</div><button class="btn btn-ghost" type="button" data-demo style="margin-top:6px">Explore the demo portal</button>' : '') +
      '<p class="small muted" style="margin-top:32px"><a href="../" style="text-decoration:underline;text-underline-offset:3px">Back to EVLV Fitness</a></p></div></div>';
    var d = $('[data-demo]', root); if (d) d.addEventListener('click', function () { location.hash = 'dashboard'; });
  }

  function shell(view) {
    var side = VIEWS.map(function (v) { return '<button class="nav-item" type="button" data-view="' + v[0] + '"' + (v[0] === view ? ' aria-current="page"' : '') + '>' + I[v[2]] + v[1] + '</button>'; }).join('');
    var tabs = VIEWS.map(function (v) { return '<button type="button" data-view="' + v[0] + '"' + (v[0] === view ? ' aria-current="page"' : '') + '>' + I[v[2]] + v[1] + '</button>'; }).join('');
    root.innerHTML = '<div class="app-shell"><aside class="app-side" aria-label="Portal navigation"><a class="side-logo" href="../" aria-label="EVLV Fitness home">' + LOGO + '</a><span class="side-label">Client portal</span>' + side +
      '<div class="side-foot"><a class="nav-item" href="../">' + I.home + 'EVLV website</a><button class="nav-item" type="button" data-signout>' + I.out + 'Leave demo</button></div></aside>' +
      '<main class="app-main" id="main"><div class="app-mobile-top"><a class="side-logo" href="../" aria-label="EVLV Fitness home">' + LOGO + '</a><button class="btn btn-ghost btn-sm" type="button" data-signout>Leave demo</button></div>' + demoBanner() + '<div class="view" id="view"></div></main>' +
      '<nav class="app-tabbar" aria-label="Portal sections">' + tabs + '</nav></div>';
    $$('[data-view]', root).forEach(function (b) { b.addEventListener('click', function () { location.hash = b.getAttribute('data-view'); }); });
    $$('[data-signout]', root).forEach(function (b) { b.addEventListener('click', function () { location.hash = ''; }); });
    $('[data-reset]', root).addEventListener('click', function () { S = JSON.parse(JSON.stringify(defaults)); save(); render(); });
  }

  function ring(pct) { var c = 2 * Math.PI * 44; return '<svg viewBox="0 0 104 104" aria-hidden="true"><circle class="track" cx="52" cy="52" r="44"/><circle class="val" cx="52" cy="52" r="44" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - pct)) + '"/></svg>'; }

  function dashboard(v) {
    var doneCount = workout.ex.filter(function (e, i) { return S.done[i]; }).length;
    var trained = S.week.filter(Boolean).length;
    var dow = (new Date().getDay() + 6) % 7;
    var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    v.innerHTML = '<div class="app-top"><div><h1>Hello, ' + esc(S.name) + '.</h1><p>' + fmt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }) + '</p></div><a class="btn btn-primary btn-sm" href="#training">Start today\u2019s training</a></div>' +
      '<div class="panels">' +
      '<section class="panel span-8"><h2>Today\u2019s training <small>' + esc(workout.block) + '</small></h2><p style="font-family:var(--display);font-size:24px;margin:0 0 6px">' + workout.name + '</p><p class="muted small">' + workout.ex.length + ' exercises &middot; about 50 minutes</p>' +
      workout.ex.slice(0, 3).map(function (e, i) { return '<div class="task' + (S.done[i] ? ' done' : '') + '"><span class="t-box">' + CK + '</span><span class="t-name">' + esc(e.n) + '</span><span class="t-meta">' + esc(e.s) + '</span></div>'; }).join('') +
      '<a class="link-arrow" href="#training">View full session</a></section>' +
      '<section class="panel span-4"><h2>Today</h2><div class="ring-wrap">' + ring(doneCount / workout.ex.length) + '<div class="stat"><b>' + doneCount + '/' + workout.ex.length + '</b><span>exercises complete</span></div></div></section>' +
      '<section class="panel span-6"><h2>Weekly progress <small>' + trained + ' of 4 sessions</small></h2><div class="week-dots">' + days.map(function (d, i) { return '<div><i class="' + (S.week[i] ? 'on' : '') + (i === dow ? ' today' : '') + '"></i>' + d + '</div>'; }).join('') + '</div></section>' +
      '<section class="panel span-6"><h2>Upcoming sessions</h2><table class="tbl"><tbody>' +
      [[today(1), '6:30 am', 'Personal training', 'Face to face'], [today(3), '6:30 am', 'Personal training', 'Face to face'], [today(5), '9:00 am', 'Progress review', 'Online']].map(function (r) { return '<tr><td><b>' + fmt(r[0]) + '</b></td><td class="muted">' + r[1] + '</td><td>' + r[2] + '</td><td><span class="badge">' + r[3] + '</span></td></tr>'; }).join('') + '</tbody></table></section>' +
      '<section class="panel span-12"><h2>From your coach</h2><div class="thread"><div class="msg coach">Example announcement: this week is about control. Slow the lowering phase on every lift and log how it feels in your check in.<small>Coach announcement &middot; ' + fmt(today(-1)) + '</small></div></div></section>' +
      '</div>';
  }

  function training(v) {
    v.innerHTML = '<div class="app-top"><div><h1>Training</h1><p>' + esc(workout.block) + '</p></div></div><div class="panels">' +
      '<section class="panel span-8"><h2>' + workout.name + ' <small>Tap to complete</small></h2><div data-ex>' +
      workout.ex.map(function (e, i) { return '<div class="task' + (S.done[i] ? ' done' : '') + '"><button type="button" class="t-box" data-i="' + i + '" aria-pressed="' + !!S.done[i] + '" aria-label="Mark ' + esc(e.n) + ' complete">' + CK + '</button><div style="flex:1"><span class="t-name" style="display:block">' + esc(e.n) + '</span><span class="t-meta">' + esc(e.s) + ' &middot; ' + esc(e.r) + '</span><details style="margin-top:6px"><summary class="small" style="cursor:pointer;color:var(--lavender)">How to</summary><p class="small muted" style="margin:6px 0 0">' + esc(e.tip) + '</p></details></div></div>'; }).join('') +
      '</div><button class="btn btn-primary" type="button" data-finish style="margin-top:20px">Log session</button><p class="form-status" role="status" aria-live="polite"></p></section>' +
      '<section class="panel span-4"><h2>Personal records</h2><table class="tbl"><tbody><tr><td>Goblet squat</td><td class="muted">Example</td></tr><tr><td>Romanian deadlift</td><td class="muted">Example</td></tr><tr><td>Push up</td><td class="muted">Example</td></tr></tbody></table><p class="small muted" style="margin-top:12px">Records are logged by your coach from your sessions.</p></section>' +
      '<section class="panel span-12"><h2>Training history</h2><div class="scroll-x"><table class="tbl"><thead><tr><th>Date</th><th>Session</th><th>Exercises</th><th>Status</th></tr></thead><tbody>' +
      [[-2, 'Upper body strength', 5], [-4, 'Lower body strength', 5], [-7, 'Full body conditioning', 6]].map(function (h) { return '<tr><td>' + fmt(today(h[0])) + '</td><td>' + h[1] + '</td><td>' + h[2] + '</td><td><span class="badge g">Completed</span></td></tr>'; }).join('') + '</tbody></table></div></section></div>';
    $$('[data-i]', v).forEach(function (b) { b.addEventListener('click', function () { var i = b.getAttribute('data-i'); S.done[i] = !S.done[i]; save(); b.closest('.task').classList.toggle('done', S.done[i]); b.setAttribute('aria-pressed', S.done[i]); }); });
    $('[data-finish]', v).addEventListener('click', function () { var dow = (new Date().getDay() + 6) % 7; S.week[dow] = true; save(); $('.form-status', v).textContent = 'Logged in this demo (saved in this browser only).'; });
  }

  function progress(v) {
    var days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    v.innerHTML = '<div class="app-top"><div><h1>Progress</h1><p>Strength, consistency and the habits behind them.</p></div></div><div class="panels">' +
      '<section class="panel span-4"><h2>Goals</h2>' + ['Squat with confidence and good form', 'Train four times a week', 'Feel stronger day to day'].map(function (g, i) { return '<div class="task' + (i === 1 ? ' done' : '') + '"><span class="t-box">' + CK + '</span><span class="t-name">' + g + '</span></div>'; }).join('') + '<p class="small muted" style="margin-top:12px">Example goals. Your goals are set with your coach.</p></section>' +
      '<section class="panel span-8"><h2>Strength milestones <small>Example</small></h2><div class="scroll-x"><table class="tbl"><thead><tr><th>Lift</th><th>Week 1</th><th>Week 3</th><th>Trend</th></tr></thead><tbody><tr><td>Goblet squat</td><td class="muted">Baseline</td><td>Heavier, better depth</td><td><span class="badge g">Up</span></td></tr><tr><td>Romanian deadlift</td><td class="muted">Baseline</td><td>More controlled</td><td><span class="badge g">Up</span></td></tr><tr><td>Push up</td><td class="muted">Baseline</td><td>Two more reps</td><td><span class="badge g">Up</span></td></tr></tbody></table></div></section>' +
      '<section class="panel span-8"><h2>Habit tracking <small>This week</small></h2><div class="scroll-x"><table class="tbl"><thead><tr><th>Habit</th>' + days.map(function (d) { return '<th style="text-align:center">' + d + '</th>'; }).join('') + '</tr></thead><tbody>' +
      Object.keys(S.habits).map(function (h) { return '<tr><td>' + esc(h) + '</td>' + S.habits[h].map(function (on, i) { return '<td style="text-align:center"><button type="button" class="t-box" data-h="' + esc(h) + '" data-d="' + i + '" aria-pressed="' + !!on + '" aria-label="' + esc(h) + ', day ' + (i + 1) + '" style="width:26px;height:26px;border-radius:50%;border:1.5px solid ' + (on ? 'var(--purple)' : 'var(--line-strong)') + ';background:' + (on ? 'var(--purple)' : 'transparent') + ';display:inline-grid;place-items:center;color:#fff">' + (on ? CK.replace('<svg', '<svg width="13" height="13"') : '') + '</button></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="panel span-4"><h2>Optional measurements</h2><p class="small muted">Only if you choose to track them. Private to you and your coach.</p><div class="setting"><div>Track measurements</div><label class="toggle"><input type="checkbox" aria-label="Track measurements"><span></span></label></div></section>' +
      '<section class="panel span-6"><h2>Private progress photos</h2><p class="small muted">Visible only to you and your coach. Never shared without your written consent.</p><div class="cards-3" style="gap:10px;margin-top:12px">' + [1, 2, 3].map(function () { return '<div class="ph ar-3-4"><span class="ph-cap"><b>Private</b></span></div>'; }).join('') + '</div><button class="btn btn-ghost btn-sm" type="button" disabled aria-disabled="true" style="margin-top:14px">Upload photo (opens at launch)</button></section>' +
      '<section class="panel span-6"><h2>Weekly reflection</h2><div class="field"><label for="refl">What went well this week?</label><textarea id="refl" rows="4"></textarea></div><button class="btn btn-ghost btn-sm" type="button" data-refl style="margin-top:12px">Save reflection</button><p class="form-status" role="status" aria-live="polite"></p></section>' +
      '</div>';
    $$('[data-h]', v).forEach(function (b) { b.addEventListener('click', function () { var h = b.getAttribute('data-h'), d = +b.getAttribute('data-d'); S.habits[h][d] = S.habits[h][d] ? 0 : 1; save(); progress(v); }); });
    $('[data-refl]', v).addEventListener('click', function () { $('.form-status', v).textContent = 'Saved in this demo (this browser only).'; });
  }

  function checkins(v) {
    var scale = function (name, label) { return '<div class="field" style="margin-bottom:18px"><span class="label" id="l-' + name + '">' + label + '</span><div class="range-row" role="radiogroup" aria-labelledby="l-' + name + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<label><input type="radio" name="' + name + '" value="' + n + '"' + (n === 3 ? ' checked' : '') + '><span>' + n + '</span></label>'; }).join('') + '</div></div>'; };
    v.innerHTML = '<div class="app-top"><div><h1>Check ins</h1><p>A quick weekly update so your coach can adjust your plan.</p></div></div><div class="panels">' +
      '<section class="panel span-6"><h2>This week\u2019s check in</h2><form id="ci" novalidate>' + scale('energy', 'Energy this week') + scale('recovery', 'Recovery and sleep') +
      '<div class="field" style="margin-bottom:18px"><label for="ci-s">Sessions completed</label><select id="ci-s"><option>0</option><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5 or more</option></select></div>' +
      '<div class="field" style="margin-bottom:18px"><label for="ci-w">Wins and achievements</label><textarea id="ci-w" rows="3"></textarea></div><div class="field"><label for="ci-c">Challenges</label><textarea id="ci-c" rows="3"></textarea></div>' +
      '<button class="btn btn-primary" type="submit" style="margin-top:18px">Submit check in</button><p class="form-status" role="status" aria-live="polite"></p></form></section>' +
      '<section class="panel span-6"><h2>Previous check ins</h2><div data-hist></div></section></div>';
    var hist = function () {
      $('[data-hist]', v).innerHTML = S.checkins.map(function (c) { return '<div style="padding:14px 0;border-bottom:1px solid var(--line)"><div class="row" style="display:flex;justify-content:space-between"><b>' + esc(c.date) + '</b><span class="badge">Energy ' + c.energy + ' &middot; Recovery ' + c.recovery + '</span></div><p class="small muted" style="margin:8px 0">' + esc(c.wins || 'No wins noted') + '</p>' + (c.reply ? '<div class="msg coach" style="max-width:100%">' + esc(c.reply) + '<small>Coach response (example)</small></div>' : '<span class="badge a">Awaiting coach response</span>') + '</div>'; }).join('');
    };
    hist();
    $('#ci', v).addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      S.checkins.unshift({ date: fmt(new Date()), energy: f.energy.value, recovery: f.recovery.value, sessions: $('#ci-s').value, wins: $('#ci-w').value, challenges: $('#ci-c').value, reply: '' });
      save(); hist();
      $('.form-status', v).textContent = 'Saved in this demo only. At launch, check ins go securely to your coach.';
    });
  }

  function account(v) {
    var tog = function (k, t, d) { return '<div class="setting"><div>' + t + '<p>' + d + '</p></div><label class="toggle"><input type="checkbox" data-pref="' + k + '"' + (S.prefs[k] ? ' checked' : '') + ' aria-label="' + t + '"><span></span></label></div>'; };
    v.innerHTML = '<div class="app-top"><div><h1>Account</h1><p>Your details, membership and privacy.</p></div></div><div class="panels">' +
      '<section class="panel span-6"><h2>Personal information</h2><div class="form-grid"><div class="field full"><label for="ac-n">Name</label><input id="ac-n" value="' + esc(S.name) + '"></div><div class="field full"><label for="ac-e">Email</label><input id="ac-e" type="email" value="demo@example.com" disabled></div></div><button class="btn btn-ghost btn-sm" type="button" data-save style="margin-top:16px">Save</button><p class="form-status" role="status"></p></section>' +
      '<section class="panel span-6"><h2>Membership</h2><table class="tbl"><tbody><tr><td class="muted">Programme</td><td>Example: face to face training</td></tr><tr><td class="muted">Status</td><td><span class="badge g">Active (demo)</span></td></tr><tr><td class="muted">Next review</td><td>' + fmt(today(5)) + '</td></tr><tr><td class="muted">Billing</td><td>Managed securely through the payment provider at launch</td></tr></tbody></table></section>' +
      '<section class="panel span-6"><h2>Upcoming appointments</h2><table class="tbl"><tbody><tr><td>' + fmt(today(1)) + '</td><td>Personal training</td><td><button class="badge" type="button" disabled>Reschedule at launch</button></td></tr><tr><td>' + fmt(today(5)) + '</td><td>Progress review</td><td><button class="badge" type="button" disabled>Reschedule at launch</button></td></tr></tbody></table></section>' +
      '<section class="panel span-6"><h2>Notifications</h2>' + tog('email', 'Email updates', 'Programme updates and coach replies') + tog('sms', 'Text reminders', 'Session reminders by text') + tog('reminders', 'Check in reminders', 'A weekly nudge to check in') + '</section>' +
      '<section class="panel span-12"><h2>Privacy</h2>' + tog('photos', 'Allow coach to view progress photos', 'You can turn this off at any time') + '<div class="setting"><div>Your data<p>Request a copy of your information, or ask for it to be deleted.</p></div><a class="btn btn-ghost btn-sm" href="mailto:amina.evolvefitness@gmail.com?subject=Client%20data%20request">Email a request</a></div></section></div>';
    $$('[data-pref]', v).forEach(function (t) { t.addEventListener('change', function () { S.prefs[t.getAttribute('data-pref')] = t.checked; save(); }); });
    $('[data-save]', v).addEventListener('click', function () { S.name = $('#ac-n').value || 'Demo client'; save(); $('.form-status', v).textContent = 'Saved in this demo (this browser only).'; });
  }

  var R = { dashboard: dashboard, training: training, progress: progress, checkins: checkins, account: account };
  function render() {
    var h = location.hash.replace('#', '');
    if (!preview || !R[h]) { signIn(); document.title = 'Client Portal | EVLV Fitness'; return; }
    shell(h);
    R[h]($('#view'));
    document.title = VIEWS.filter(function (x) { return x[0] === h; })[0][1] + ' | EVLV Client Portal (demo)';
    var t = $('h1', root); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  render();
})();
