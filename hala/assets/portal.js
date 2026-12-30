/* Hala private bridal portal: front end demo with sample data. No real accounts. */
(function () {
  'use strict';
  var root = document.getElementById('portal'); if (!root) return;
  var BASE = '/hala/';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var sig = document.getElementById('sig-tpl').innerHTML;
  var phTpl = document.getElementById('ph-tpl').innerHTML;
  var KEY = 'hala_portal_demo_v1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m) { var t = $('[data-toast]'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 3200); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); d.setHours(14, 0, 0, 0); return d; }
  function fmt(d, o) { return new Date(d).toLocaleDateString('en-US', o || { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); }

  var seed = {
    bride: 'Sample Bride', wedding: addDays(96).toISOString(), venue: 'Sample venue, Maryland', status: 'Confirmed',
    consultation: { when: addDays(-24).toISOString(), where: 'Online video call', notes: 'Soft draping, champagne undertones, fingertip veil with a lace edge.' },
    prefs: { Vision: 'Romantic and soft', Hijab: 'Silk crepe, ivory', Veil: 'Fingertip, scalloped lace edge', Neckline: 'High neck', Comfort: 'Light pins, long ceremony' },
    appts: [{ t: 'Styling trial', d: addDays(40).toISOString(), w: 'Atelier (location to confirm)' }, { t: 'Final details call', d: addDays(89).toISOString(), w: 'Phone' }],
    check: [['Share dress photographs', true], ['Choose veil length', true], ['Bring hijab and underscarf to trial', false], ['Steam veil the week before', false], ['Confirm getting ready address', false], ['Share timeline from your planner', false]],
    agreements: [{ t: 'Bridal styling agreement', s: 'Signed (sample)', d: addDays(-20).toISOString() }],
    invoices: [{ t: 'Booking deposit', a: '[AMOUNT]', s: 'Paid (sample)' }, { t: 'Remaining balance', a: '[AMOUNT]', s: 'Due before the wedding' }],
    messages: [{ me: false, t: 'Welcome to your bridal portal. Everything for your day will live here.', d: addDays(-22).toISOString() }, { me: true, t: 'Thank you! I uploaded a few veil ideas to the moodboard.', d: addDays(-21).toISOString() }],
    itinerary: [['10:00', 'Arrival and setup at getting ready location'], ['10:30', 'Hijab styling begins'], ['11:30', 'Veil placement and final look'], ['12:00', 'Portraits with veil adjustments'], ['13:00', 'Ceremony']],
    mood: 3
  };
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || JSON.parse(JSON.stringify(seed)); } catch (e) { S = JSON.parse(JSON.stringify(seed)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var moodLocal = [];

  function gate() {
    root.innerHTML = '<section class="gate">' + phTpl.replace('no-cap', '') +
      '<div class="gate-in">' + sig + '<p class="eyebrow">Private bridal portal</p><h1>Your wedding,<br><em>beautifully planned.</em></h1>' +
      '<p class="lead">Your consultation notes, styling preferences, appointments, agreements and wedding day itinerary, gathered in one private place.</p>' +
      '<form class="fgrid" style="grid-template-columns:1fr" onsubmit="return false"><div class="field"><label for="pe">Email</label><input id="pe" type="email" autocomplete="email" disabled></div>' +
      '<button class="btn btn-solid" type="button" disabled style="justify-self:start"><span>Send sign in link</span></button></form>' +
      '<p class="gate-note">Secure sign in is not connected yet. It will use Supabase authentication so each bride sees only her own wedding. Until then you can explore the portal with sample data.</p>' +
      '<button type="button" class="tlink" data-demo style="align-self:flex-start">Explore the demo portal</button></div></section>';
    $('[data-demo]').addEventListener('click', dash);
  }

  var tabs = ['Overview', 'Preferences', 'Moodboard', 'Appointments', 'Checklist', 'Documents', 'Messages', 'Wedding day'];
  var active = 'Overview';
  function dash() {
    var w = new Date(S.wedding);
    root.innerHTML = '<div class="ptl"><div class="ptl-head"><div style="display:flex;flex-direction:column;gap:16px"><p class="eyebrow">' + esc(S.bride) + ' · sample client</p><h1>Your bridal<br><em>planner.</em></h1>' +
      '<p style="color:var(--muted)">' + fmt(w) + ' · ' + esc(S.venue) + ' <span class="status ok" style="margin-left:8px">' + esc(S.status) + '</span></p></div>' +
      '<div class="countdown" aria-label="Countdown to the wedding" data-cd></div></div>' +
      '<div class="ptl-tabs" role="tablist">' + tabs.map(function (t) { return '<button role="tab" type="button" aria-selected="' + (t === active) + '" data-tab="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
      '<div data-panel role="tabpanel"></div>' +
      '<p class="cg-note" style="margin-top:40px"><button type="button" class="tlink" data-reset>Reset demo data</button></p></div>';
    $$('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { active = b.getAttribute('data-tab'); $$('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); panel(); }); });
    $('[data-reset]').addEventListener('click', function () { S = JSON.parse(JSON.stringify(seed)); save(); dash(); toast('Demo data reset on this device.'); });
    tick(); setInterval(tick, 1000 * 30);
    panel();
  }
  function tick() {
    var el = $('[data-cd]'); if (!el) return;
    var ms = new Date(S.wedding) - new Date(); if (ms < 0) ms = 0;
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
    el.innerHTML = '<div><b>' + d + '</b><span>Days</span></div><div><b>' + h + '</b><span>Hours</span></div><div><b>' + m + '</b><span>Minutes</span></div>';
  }
  function panel() {
    var p = $('[data-panel]'), h = '';
    if (active === 'Overview') {
      var done = S.check.filter(function (c) { return c[1]; }).length;
      h = '<div class="pgrid">' +
        '<div class="panel w4"><span class="k">Booking status</span><h2>' + esc(S.status) + '</h2><p style="color:var(--muted)">Your date is held. Everything else is below.</p></div>' +
        '<div class="panel w4"><span class="k">Next appointment</span><h2>' + esc(S.appts[0].t) + '</h2><p style="color:var(--muted)">' + fmt(S.appts[0].d) + '</p></div>' +
        '<div class="panel w4"><span class="k">Preparation</span><h2>' + done + ' of ' + S.check.length + '</h2><p style="color:var(--muted)">Checklist items complete</p></div>' +
        '<div class="panel w8"><span class="k">Consultation</span><h3>' + fmt(S.consultation.when) + ' · ' + esc(S.consultation.where) + '</h3><p>' + esc(S.consultation.notes) + '</p></div>' +
        '<div class="panel w4"><span class="k">Payments</span>' + S.invoices.map(function (i) { return '<div style="display:flex;justify-content:space-between;gap:10px"><span>' + esc(i.t) + '</span><span class="status ' + (/Paid/.test(i.s) ? 'ok' : 'wait') + '">' + esc(i.s) + '</span></div>'; }).join('') + '</div>' +
        '</div>';
    }
    if (active === 'Preferences') {
      h = '<div class="pgrid"><div class="panel w8"><span class="k">Personal styling preferences</span><form data-prefs class="fgrid">' +
        Object.keys(S.prefs).map(function (k, i) { return '<div class="field"><label for="pf' + i + '">' + esc(k) + '</label><input id="pf' + i + '" name="' + esc(k) + '" value="' + esc(S.prefs[k]) + '"></div>'; }).join('') +
        '<div class="full"><button class="btn btn-solid" type="submit"><span>Save preferences</span></button></div></form></div>' +
        '<div class="panel w4"><span class="k">Why this matters</span><p style="color:var(--muted)">Your preferences guide every styling decision, from fabric and pins to how your veil sits for prayer.</p></div></div>';
    }
    if (active === 'Moodboard') {
      var tiles = '';
      for (var i = 0; i < S.mood; i++) tiles += '<div>' + phTpl + '</div>';
      tiles += moodLocal.map(function (u) { return '<div><img src="' + u + '" alt="Your inspiration image"></div>'; }).join('');
      h = '<div class="panel w12"><span class="k">Inspiration moodboard</span><p style="color:var(--muted)">Add images that capture your bridal look. In this demo, images stay on your device and are not uploaded.</p>' +
        '<div class="mood">' + tiles + '<label class="add"><input type="file" accept="image/*" multiple class="sr-only" data-mood>Add images</label></div></div>';
    }
    if (active === 'Appointments') {
      h = '<div class="panel w12"><span class="k">Appointment details</span><table class="tbl"><thead><tr><th>Appointment</th><th>Date</th><th>Where</th></tr></thead><tbody>' +
        S.appts.map(function (a) { return '<tr><td>' + esc(a.t) + '</td><td>' + fmt(a.d) + '</td><td>' + esc(a.w) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p class="integr">Calendar invitations and reminders arrive once email and calendar sync are connected.</p></div>';
    }
    if (active === 'Checklist') {
      h = '<div class="panel w12"><span class="k">Personalized preparation checklist</span><ul class="check">' +
        S.check.map(function (c, i) { return '<li><label><input type="checkbox" data-ck="' + i + '"' + (c[1] ? ' checked' : '') + '><span>' + esc(c[0]) + '</span></label></li>'; }).join('') + '</ul></div>';
    }
    if (active === 'Documents') {
      h = '<div class="pgrid"><div class="panel"><span class="k">Agreements</span>' + S.agreements.map(function (a) { return '<h3>' + esc(a.t) + '</h3><p><span class="status ok">' + esc(a.s) + '</span></p><p style="color:var(--muted);font-size:14px">' + fmt(a.d) + '</p>'; }).join('') +
        '<button class="mini-btn" type="button" disabled>Download PDF</button><p class="integr">Agreements and signatures connect at launch.</p></div>' +
        '<div class="panel"><span class="k">Invoices and payment status</span><table class="tbl"><tbody>' + S.invoices.map(function (i) { return '<tr><td>' + esc(i.t) + '</td><td>' + esc(i.a) + '</td><td><span class="status ' + (/Paid/.test(i.s) ? 'ok' : 'wait') + '">' + esc(i.s) + '</span></td></tr>'; }).join('') + '</tbody></table>' +
        '<button class="mini-btn" type="button" disabled>Pay balance</button><p class="integr">Card payments open once Hala connects Stripe. Nothing can be charged in this demo.</p></div></div>';
    }
    if (active === 'Messages') {
      h = '<div class="panel w12"><span class="k">Messages with Hala</span><div class="msgs" data-msgs>' +
        S.messages.map(function (m) { return '<div class="msg' + (m.me ? ' me' : '') + '">' + esc(m.t) + '<small>' + fmt(m.d, { month: 'short', day: 'numeric' }) + (m.local ? ' · saved on this device only, not sent' : '') + '</small></div>'; }).join('') + '</div>' +
        '<form class="inline-form" data-msgform><div class="field"><label for="mt">New message</label><input id="mt" required></div><button class="btn btn-solid" type="submit"><span>Save</span></button></form>' +
        '<p class="integr">Messaging is a demo. Messages stay on this device and are not delivered to Hala.</p></div>';
    }
    if (active === 'Wedding day') {
      h = '<div class="pgrid"><div class="panel w8"><span class="k">Wedding day styling itinerary</span><h2 style="margin-bottom:10px">' + fmt(S.wedding) + '</h2><ol class="timeline">' +
        S.itinerary.map(function (r) { return '<li><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></li>'; }).join('') + '</ol></div>' +
        '<div class="panel w4"><span class="k">On the morning</span><p style="color:var(--muted)">Have your hijab, underscarf, veil and accessories steamed and laid out. Keep water and a light snack close by.</p></div></div>';
    }
    p.innerHTML = h;
    var pf = $('[data-prefs]'); if (pf) pf.addEventListener('submit', function (e) { e.preventDefault(); $$('input', pf).forEach(function (i) { S.prefs[i.name] = i.value; }); save(); toast('Preferences saved on this device (demo).'); });
    $$('[data-ck]').forEach(function (c) { c.addEventListener('change', function () { S.check[+c.getAttribute('data-ck')][1] = c.checked; save(); }); });
    var mf = $('[data-mood]'); if (mf) mf.addEventListener('change', function () { Array.prototype.slice.call(mf.files).forEach(function (f) { moodLocal.push(URL.createObjectURL(f)); }); panel(); toast('Added to this demo board. Not uploaded.'); });
    var msf = $('[data-msgform]'); if (msf) msf.addEventListener('submit', function (e) { e.preventDefault(); var v = $('#mt').value.trim(); if (!v) return; S.messages.push({ me: true, t: v, d: new Date().toISOString(), local: true }); save(); panel(); toast('Saved on this device only. Not sent.'); });
  }
  gate();
})();
