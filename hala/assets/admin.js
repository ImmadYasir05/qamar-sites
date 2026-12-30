/* Hala business dashboard: front end demo. Sample data saved to this browser only. */
(function () {
  'use strict';
  var root = document.getElementById('admin'); if (!root) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var sig = document.getElementById('sig-tpl').innerHTML;
  var phTpl = document.getElementById('ph-tpl').innerHTML;
  var KEY = 'hala_admin_demo_v1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m) { var t = $('[data-toast]'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 3400); }
  function iso(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function fmt(s) { if (!s) return ''; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }

  var STAGES = ['New Inquiry', 'Consultation', 'Proposal Sent', 'Awaiting Deposit', 'Confirmed', 'Upcoming Wedding', 'Completed'];
  var SERVICES = ['Bridal Hijab Styling', 'Bridal Veil Styling', 'Personalized Bridal Consultation', 'Wedding Day Styling', 'Styling Trial', 'Nikah Styling', 'Reception Styling', 'Destination Bridal Styling'];
  var LOCS = ['Washington DC', 'Maryland', 'Virginia', 'Destination'];
  var names = ['Sample Bride A', 'Sample Bride B', 'Sample Bride C', 'Sample Bride D', 'Sample Bride E', 'Sample Bride F', 'Sample Bride G', 'Sample Bride H', 'Sample Bride I'];
  function seed() {
    var inq = names.map(function (n, i) {
      return { id: 'q' + i, name: n, email: 'sample' + (i + 1) + '@example.com', phone: '(000) 000 000' + i, date: iso(30 + i * 23), event: ['Wedding', 'Nikah', 'Reception', 'Multiple events'][i % 4],
        loc: LOCS[i % 4], venue: i % 3 ? 'Venue to confirm' : '', services: [SERVICES[i % 4], SERVICES[(i + 1) % 8]], vision: ['Classic and timeless', 'Romantic and soft', 'Regal and dramatic', 'Modern and minimal'][i % 4],
        stage: STAGES[Math.min(6, i % 7)], received: iso(-i * 3 - 1), notes: '' };
    });
    return {
      inquiries: inq,
      blocked: [iso(12), iso(13), iso(55)],
      consults: [{ who: 'Sample Bride B', date: iso(4), time: '18:00' }, { who: 'Sample Bride C', date: iso(9), time: '11:00' }],
      services: SERVICES.map(function (s, i) { return { name: s, confirmed: false, published: i < 4, priceMode: 'quote', price: '' }; }),
      quotes: [{ id: 'Q1', client: 'Sample Bride C', items: [['Bridal Hijab Styling', 0], ['Bridal Veil Styling', 0]], status: 'Draft' }],
      agreements: [{ client: 'Sample Bride E', title: 'Bridal styling agreement', status: 'Awaiting signature' }, { client: 'Sample Bride F', title: 'Bridal styling agreement', status: 'Signed (sample)' }],
      payments: [{ client: 'Sample Bride D', kind: 'Deposit', amount: '', status: 'Awaiting' }, { client: 'Sample Bride E', kind: 'Deposit', amount: '', status: 'Paid (sample)' }],
      portfolio: [['Cathedral veil trailing down stone steps', 'Cathedral Veils', true], ['Lace edge against ivory silk', 'Lace & Detail', true], ['Soft hijab drape, profile portrait', 'Soft Draping', true], ['Structured styling, front portrait', 'Structured Styling', false]],
      testimonials: [],
      content: { heroTitle: 'Elegance, in every fold.', heroCopy: 'A personalized bridal veil and hijab styling experience, thoughtfully designed to honor your beauty, individuality and most meaningful moments.', ctaTitle: 'Every bride deserves to feel extraordinary.' },
      journal: [['Choosing the perfect bridal veil', 'Published'], ['How to prepare for your bridal hijab styling appointment', 'Published'], ['Coordinating your hijab with your wedding dress', 'Published'], ['Bridal styling considerations for your Nikah', 'Published'], ['Cathedral veils and timeless bridal elegance', 'Draft']],
      templates: {
        'Inquiry received': 'Dear {first_name},\n\nThank you for sharing your vision for {wedding_date}. I have received your inquiry and will be in touch personally soon. Please note that an inquiry does not reserve your date.\n\nWith warmth,\nHala',
        'Consultation confirmed': 'Dear {first_name},\n\nYour consultation is confirmed for {consultation_date}. Please bring photographs of your dress and any inspiration you love.\n\nHala',
        'Deposit request': 'Dear {first_name},\n\nTo reserve {wedding_date}, the booking deposit is due by {due_date}. You can pay securely here: {payment_link}\n\nHala'
      }
    };
  }
  var S; try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }
  function save(msg) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (msg) toast(msg); }

  var VIEWS = [
    ['Studio', [['overview', 'Overview'], ['inquiries', 'Inquiries'], ['pipeline', 'Booking pipeline'], ['calendar', 'Calendar and availability'], ['clients', 'Clients']]],
    ['Business', [['services', 'Services and packages'], ['quotes', 'Quotations'], ['agreements', 'Agreements'], ['payments', 'Deposits and payments'], ['analytics', 'Analytics']]],
    ['Website', [['portfolio', 'Portfolio'], ['testimonials', 'Testimonials'], ['content', 'Website content'], ['journal', 'Journal'], ['emails', 'Email templates'], ['setup', 'Integrations']]],
  ];
  var view = 'overview';

  function gate() {
    root.innerHTML = '<section class="gate">' + phTpl.replace('no-cap', '') + '<div class="gate-in">' + sig + '<p class="eyebrow">Studio dashboard</p><h1>Hala<br><em>studio.</em></h1>' +
      '<p class="lead">Inquiries, bookings, availability, payments and website content, in one private workspace.</p>' +
      '<p class="gate-note">Sign in is not connected yet. At launch only Hala\'s account, protected by Supabase authentication and role based access, can open this dashboard. The demo below uses sample data saved in this browser only.</p>' +
      '<button type="button" class="btn btn-solid" data-demo style="align-self:flex-start"><span>Open the demo dashboard</span></button></div></section>';
    $('[data-demo]').addEventListener('click', shell);
  }
  function shell() {
    root.innerHTML = '<div class="adm"><aside class="adm-side">' + sig + '<nav aria-label="Dashboard">' +
      VIEWS.map(function (g) { return '<p>' + g[0] + '</p>' + g[1].map(function (v) { return '<button type="button" data-view="' + v[0] + '">' + v[1] + '</button>'; }).join(''); }).join('') +
      '</nav></aside><div class="adm-main" data-main tabindex="-1"></div></div><div class="drawer" data-drawer role="dialog" aria-modal="true" aria-label="Details"></div>';
    $$('[data-view]').forEach(function (b) { b.addEventListener('click', function () { view = b.getAttribute('data-view'); render(); $('[data-main]').focus({ preventScroll: true }); window.scrollTo(0, 0); }); });
    render();
  }
  function head(t, sub, extra) { return '<div class="adm-h"><div><p class="eyebrow">' + (sub || 'Studio') + '</p><h1>' + t + '</h1></div>' + (extra || '') + '</div>'; }
  function status(s) { var c = /Paid|Signed|Confirmed|Completed|Published/.test(s) ? 'ok' : /Await|Draft|Sent|Proposal/.test(s) ? 'wait' : ''; return '<span class="status ' + c + '">' + esc(s) + '</span>'; }

  function render() {
    $$('[data-view]').forEach(function (b) { b.setAttribute('aria-current', b.getAttribute('data-view') === view); });
    var m = $('[data-main]'), h = '';
    var q = S.inquiries;
    if (view === 'overview') {
      var upcoming = q.filter(function (x) { return /Confirmed|Upcoming/.test(x.stage); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      h = head('Good day, <em>Hala.</em>', 'Overview') +
        '<div class="stats"><div class="stat"><b>' + q.filter(function (x) { return x.stage === 'New Inquiry'; }).length + '</b><span>New inquiries</span></div><div class="stat"><b>' + S.consults.length + '</b><span>Consultations booked</span></div><div class="stat"><b>' + q.filter(function (x) { return x.stage === 'Awaiting Deposit'; }).length + '</b><span>Awaiting deposit</span></div><div class="stat"><b>' + upcoming.length + '</b><span>Upcoming weddings</span></div></div>' +
        '<div class="pgrid"><div class="panel w8"><span class="k">Latest inquiries</span>' + table(q.slice(0, 5)) + '</div>' +
        '<div class="panel w4"><span class="k">Next weddings</span><ol class="timeline">' + upcoming.slice(0, 4).map(function (x) { return '<li><b>' + fmt(x.date) + '</b><span>' + esc(x.name) + ' · ' + esc(x.loc) + '</span></li>'; }).join('') + '</ol></div></div>' +
        '<p class="integr" style="margin-top:20px">Live inquiries from the website currently arrive in Netlify Forms. Connecting the database brings them into this dashboard automatically.</p>';
    }
    if (view === 'inquiries') {
      h = head('Bridal <em>inquiries.</em>', 'Studio') +
        '<div class="fbar"><select data-f="stage" aria-label="Filter by status"><option value="">All statuses</option>' + STAGES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' +
        '<select data-f="service" aria-label="Filter by service"><option value="">All services</option>' + SERVICES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' +
        '<select data-f="loc" aria-label="Filter by location"><option value="">All locations</option>' + LOCS.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' +
        '<label class="sr-only" for="fd">Weddings from</label><input id="fd" type="date" data-f="from" aria-label="Weddings from date"></div><div data-tbl></div>';
    }
    if (view === 'pipeline') {
      h = head('Booking <em>pipeline.</em>', 'Studio', '<p class="cg-note" style="margin:0">Drag a card, or use the arrows.</p>') + '<div class="kanban">' + STAGES.map(function (st, si) {
        var items = q.filter(function (x) { return x.stage === st; });
        return '<div class="kcol" data-col="' + st + '"><h3><span>' + st + '</span><span>' + items.length + '</span></h3>' + items.map(function (x) {
          return '<div class="kcard" draggable="true" data-card="' + x.id + '"><b>' + esc(x.name) + '</b><span>' + fmt(x.date) + ' · ' + esc(x.loc) + '</span><span style="color:var(--muted)">' + esc(x.services.join(', ')) + '</span><div class="mv">' +
            (si > 0 ? '<button type="button" data-mv="-1" data-id="' + x.id + '" aria-label="Move ' + esc(x.name) + ' back">Back</button>' : '') + (si < 6 ? '<button type="button" data-mv="1" data-id="' + x.id + '" aria-label="Move ' + esc(x.name) + ' forward">Forward</button>' : '') + '</div></div>';
        }).join('') + '</div>';
      }).join('') + '</div>';
    }
    if (view === 'calendar') h = head('Calendar and <em>availability.</em>', 'Studio', '<div class="btn-row"><button class="mini-btn" data-mon="-1">Previous</button><button class="mini-btn" data-mon="1">Next</button></div>') + '<p class="cg-note" style="margin:-10px 0 18px">Select a day to mark it unavailable. Weddings show dark, consultations show champagne.</p><div data-cal></div>' +
      '<div class="panel w12" style="margin-top:20px"><span class="k">Schedule a consultation</span><form class="fgrid" data-consult style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="field"><label for="cw">Client</label><select id="cw" required>' + q.map(function (x) { return '<option>' + esc(x.name) + '</option>'; }).join('') + '</select></div><div class="field"><label for="cd">Date</label><input id="cd" type="date" required></div><div class="field"><label for="ct">Time</label><input id="ct" type="time" required></div><div><button class="btn btn-solid" type="submit"><span>Add consultation</span></button></div></form><p class="integr">Calendar invitations need Google Calendar or a booking tool connected. This adds the consultation to the demo calendar only.</p></div>';
    if (view === 'clients') h = head('Client <em>profiles.</em>', 'Studio') + '<div class="pgrid">' + q.filter(function (x) { return x.stage !== 'New Inquiry'; }).map(function (x) { return '<div class="panel w4"><span class="k">' + esc(x.stage) + '</span><h3>' + esc(x.name) + '</h3><dl class="kv"><dt>Wedding</dt><dd>' + fmt(x.date) + '</dd><dt>Location</dt><dd>' + esc(x.loc) + '</dd><dt>Vision</dt><dd>' + esc(x.vision) + '</dd></dl><button class="mini-btn" type="button" data-open="' + x.id + '">Open profile</button></div>'; }).join('') + '</div>';
    if (view === 'services') h = head('Services and <em>packages.</em>', 'Business') + '<p class="integr" style="margin-bottom:18px">Only services marked confirmed and published appear on the live website. Prices stay hidden unless a display mode is chosen.</p><table class="tbl"><thead><tr><th>Service</th><th>Confirmed</th><th>Published</th><th>Price display</th><th>Starting price (USD)</th></tr></thead><tbody>' +
      S.services.map(function (s, i) { return '<tr><td>' + esc(s.name) + '</td><td><label class="switch"><input type="checkbox" data-svc="' + i + '" data-k="confirmed"' + (s.confirmed ? ' checked' : '') + '><span class="sr-only">Confirmed</span></label></td><td><label class="switch"><input type="checkbox" data-svc="' + i + '" data-k="published"' + (s.published ? ' checked' : '') + '><span class="sr-only">Published</span></label></td><td><select data-svc="' + i + '" data-k="priceMode" aria-label="Price display for ' + esc(s.name) + '"><option value="quote"' + (s.priceMode === 'quote' ? ' selected' : '') + '>Personalized quotation</option><option value="starting"' + (s.priceMode === 'starting' ? ' selected' : '') + '>Starting price</option><option value="hidden"' + (s.priceMode === 'hidden' ? ' selected' : '') + '>Hidden</option></select></td><td><input data-svc="' + i + '" data-k="price" inputmode="numeric" value="' + esc(s.price) + '" placeholder="Not set" aria-label="Starting price for ' + esc(s.name) + '" style="width:110px;border:1px solid var(--line);padding:8px;background:transparent;font:inherit"></td></tr>'; }).join('') + '</tbody></table>';
    if (view === 'quotes') h = head('Custom <em>quotations.</em>', 'Business') + S.quotes.map(function (qt, qi) {
      var total = qt.items.reduce(function (a, b) { return a + (+b[1] || 0); }, 0);
      return '<div class="panel w12" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><h3>' + esc(qt.id) + ' · ' + esc(qt.client) + '</h3>' + status(qt.status) + '</div><table class="tbl"><thead><tr><th>Item</th><th>Amount (USD)</th></tr></thead><tbody>' +
        qt.items.map(function (it, ii) { return '<tr><td><input value="' + esc(it[0]) + '" data-qi="' + qi + '" data-ii="' + ii + '" data-p="0" aria-label="Item name" style="width:100%;border:0;border-bottom:1px solid var(--line);background:transparent;font:inherit;padding:6px 0"></td><td><input value="' + (it[1] || '') + '" inputmode="decimal" data-qi="' + qi + '" data-ii="' + ii + '" data-p="1" aria-label="Amount" placeholder="0" style="width:120px;border:0;border-bottom:1px solid var(--line);background:transparent;font:inherit;padding:6px 0"></td></tr>'; }).join('') +
        '<tr><td><b>Total</b></td><td><b>$' + total.toLocaleString('en-US') + '</b></td></tr></tbody></table><div class="btn-row"><button class="mini-btn" type="button" data-additem="' + qi + '">Add line</button><button class="mini-btn" type="button" disabled title="Needs email sending connected">Send to client</button></div></div>';
    }).join('') + '<button class="btn btn-solid" type="button" data-newquote><span>New quotation</span></button><p class="integr" style="margin-top:16px">Sending quotations needs an email provider such as Resend. Quotations are saved in this browser only.</p>';
    if (view === 'agreements') h = head('<em>Agreements.</em>', 'Business') + '<table class="tbl"><thead><tr><th>Client</th><th>Document</th><th>Status</th></tr></thead><tbody>' + S.agreements.map(function (a) { return '<tr><td>' + esc(a.client) + '</td><td>' + esc(a.title) + '</td><td>' + status(a.status) + '</td></tr>'; }).join('') + '</tbody></table><p class="integr" style="margin-top:16px">Agreement templates and e signatures need Hala\'s own terms and a signing provider. Clients sign their own agreements; nothing is signed on their behalf.</p>';
    if (view === 'payments') h = head('Deposits and <em>payments.</em>', 'Business') + '<div class="integr" style="margin-bottom:18px">Stripe is not connected. Once Hala connects her own Stripe account, deposit links and payment status update automatically through webhooks. Amounts below are placeholders.</div><table class="tbl"><thead><tr><th>Client</th><th>Type</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>' + S.payments.map(function (p, i) { return '<tr><td>' + esc(p.client) + '</td><td>' + esc(p.kind) + '</td><td>' + (p.amount ? '$' + esc(p.amount) : '[AMOUNT]') + '</td><td>' + status(p.status) + '</td><td><button class="mini-btn" type="button" disabled>Send payment link</button></td></tr>'; }).join('') + '</tbody></table>';
    if (view === 'analytics') {
      var bySvc = {}; q.forEach(function (x) { x.services.forEach(function (s) { bySvc[s] = (bySvc[s] || 0) + 1; }); });
      var max = Math.max.apply(null, Object.keys(bySvc).map(function (k) { return bySvc[k]; }));
      var byLoc = {}; q.forEach(function (x) { byLoc[x.loc] = (byLoc[x.loc] || 0) + 1; });
      h = head('Business <em>analytics.</em>', 'Business') + '<div class="integr" style="margin-bottom:18px">Sample figures from demo data. Website traffic and conversion events appear once Google Analytics 4 is connected.</div>' +
        '<div class="stats"><div class="stat"><b>' + q.length + '</b><span>Inquiries (sample)</span></div><div class="stat"><b>' + Math.round(q.filter(function (x) { return /Confirmed|Upcoming|Completed/.test(x.stage); }).length / q.length * 100) + '%</b><span>Inquiry to booking</span></div><div class="stat"><b>' + q.filter(function (x) { return x.loc === 'Destination'; }).length + '</b><span>Destination inquiries</span></div><div class="stat"><b>n/a</b><span>Site visitors</span></div></div>' +
        '<div class="pgrid"><div class="panel w8"><span class="k">Inquiries by service</span>' + Object.keys(bySvc).map(function (k) { return '<div style="display:grid;grid-template-columns:220px 1fr 30px;gap:12px;align-items:center;font-size:13.5px"><span>' + esc(k) + '</span><span style="height:8px;background:var(--silk)"><i style="display:block;height:100%;width:' + (bySvc[k] / max * 100) + '%;background:var(--esp)"></i></span><span>' + bySvc[k] + '</span></div>'; }).join('') + '</div>' +
        '<div class="panel w4"><span class="k">By location</span><dl class="kv">' + Object.keys(byLoc).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + byLoc[k] + '</dd>'; }).join('') + '</dl></div></div>';
    }
    if (view === 'portfolio') h = head('Portfolio <em>manager.</em>', 'Website') + '<div class="integr" style="margin-bottom:18px">Upload genuine client photographs with the bride\'s permission. Storage connects with Supabase; this demo lists placeholders.</div><div class="pgrid">' + S.portfolio.map(function (p, i) { return '<div class="panel w4"><div style="aspect-ratio:4/5;position:relative;overflow:hidden">' + phTpl + '</div><h3>' + esc(p[0]) + '</h3><span class="k">' + esc(p[1]) + '</span><label class="switch"><input type="checkbox" data-pf="' + i + '"' + (p[2] ? ' checked' : '') + '> Featured on homepage</label></div>'; }).join('') + '</div>';
    if (view === 'testimonials') h = head('<em>Testimonials.</em>', 'Website') + '<p class="integr" style="margin-bottom:18px">Add only genuine reviews from Hala\'s brides, with their permission. Reviews without consent are never shown on the website.</p>' +
      (S.testimonials.length ? '<table class="tbl"><thead><tr><th>Quote</th><th>Name</th><th>Consent</th></tr></thead><tbody>' + S.testimonials.map(function (t) { return '<tr><td>' + esc(t.quote) + '</td><td>' + esc(t.name) + '</td><td>' + status(t.consent ? 'Consent given' : 'No consent') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p style="color:var(--muted);margin-bottom:20px">No testimonials yet.</p>') +
      '<form class="panel w12" data-testi style="margin-top:20px"><span class="k">Add a review</span><div class="field"><label for="tq">Quote</label><textarea id="tq" required></textarea></div><div class="fgrid"><div class="field"><label for="tn">First name</label><input id="tn" required></div><div class="field"><label for="tdet">Detail (optional)</label><input id="tdet" placeholder="Nikah, Maryland"></div></div><label class="switch"><input type="checkbox" id="tc" required> The bride has given written permission to publish this</label><button class="btn btn-solid" type="submit" style="align-self:flex-start"><span>Save review</span></button></form>';
    if (view === 'content') h = head('Website <em>content.</em>', 'Website') + '<form class="panel w12" data-content><div class="field"><label for="c1">Homepage headline</label><input id="c1" name="heroTitle" value="' + esc(S.content.heroTitle) + '"></div><div class="field"><label for="c2">Homepage introduction</label><textarea id="c2" name="heroCopy">' + esc(S.content.heroCopy) + '</textarea></div><div class="field"><label for="c3">Closing call to action</label><input id="c3" name="ctaTitle" value="' + esc(S.content.ctaTitle) + '"></div><button class="btn btn-solid" type="submit" style="align-self:flex-start"><span>Save draft</span></button><p class="integr">Publishing edits to the live website needs the content database. Drafts are saved in this browser.</p></form>';
    if (view === 'journal') h = head('Journal <em>publishing.</em>', 'Website') + '<table class="tbl"><thead><tr><th>Article</th><th>Status</th></tr></thead><tbody>' + S.journal.map(function (j) { return '<tr><td>' + esc(j[0]) + '</td><td>' + status(j[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<form class="panel w12" data-jnew style="margin-top:20px"><span class="k">New article draft</span><div class="field"><label for="jt">Title</label><input id="jt" required></div><div class="fgrid"><div class="field"><label for="jc">Category</label><select id="jc"><option>Veils</option><option>Preparation</option><option>Styling</option><option>Nikah</option><option>Inspiration</option></select></div><div class="field"><label for="jm">Meta description</label><input id="jm" maxlength="160"></div></div><div class="field"><label for="jb">Article</label><textarea id="jb" style="min-height:160px"></textarea></div><button class="btn btn-solid" type="submit" style="align-self:flex-start"><span>Save draft</span></button></form>';
    if (view === 'emails') h = head('Email <em>templates.</em>', 'Website') + '<p class="integr" style="margin-bottom:18px">Branded emails send once a provider such as Resend is connected with Hala\'s own domain. Nothing is sent from this demo.</p>' + Object.keys(S.templates).map(function (k, i) { return '<form class="panel w12" data-tpl="' + esc(k) + '" style="margin-bottom:16px"><span class="k">' + esc(k) + '</span><div class="field"><label for="tp' + i + '" class="sr-only">' + esc(k) + '</label><textarea id="tp' + i + '" style="min-height:180px">' + esc(S.templates[k]) + '</textarea></div><button class="mini-btn" type="submit" style="align-self:flex-start">Save template</button></form>'; }).join('');
    if (view === 'setup') {
      var rows = [['Inquiry form', 'Live: Netlify Forms on the preview site', 'ok'], ['Database and dashboard data', 'Needs a Supabase project (Postgres with row level security)', ''], ['Client and studio sign in', 'Needs Supabase Auth with client and admin roles', ''], ['Secure file uploads', 'Needs a private Supabase storage bucket', ''], ['Transactional email', 'Needs Resend (or similar) and Hala\'s domain', ''], ['Payments', 'Needs Hala\'s own Stripe account and webhooks', ''], ['Calendar sync', 'Needs Google Calendar or a booking tool', ''], ['Analytics', 'Needs a Google Analytics 4 measurement ID', '']];
      h = head('<em>Integrations.</em>', 'Website') + '<table class="tbl"><thead><tr><th>Feature</th><th>State</th><th></th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + status(r[2] ? 'Connected' : 'Not connected') + '</td></tr>'; }).join('') + '</tbody></table><p class="cg-note" style="margin-top:20px"><button class="tlink" type="button" data-reset>Reset demo data</button></p>';
    }
    m.innerHTML = h;
    bind();
  }

  function table(list) {
    if (!list.length) return '<p style="color:var(--muted)">No inquiries match these filters.</p>';
    return '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Bride</th><th>Wedding</th><th>Location</th><th>Services</th><th>Status</th></tr></thead><tbody>' + list.map(function (x) {
      return '<tr class="click" tabindex="0" data-open="' + x.id + '"><td><b style="font-weight:500">' + esc(x.name) + '</b><br><span style="color:var(--muted);font-size:12.5px">Received ' + fmt(x.received) + '</span></td><td>' + fmt(x.date) + '</td><td>' + esc(x.loc) + '</td><td>' + esc(x.services.join(', ')) + '</td><td>' + status(x.stage) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  var calOffset = 0;
  function cal() {
    var box = $('[data-cal]'); if (!box) return;
    var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + calOffset);
    var y = d.getFullYear(), mo = d.getMonth(), start = (d.getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate();
    var h = '<h2 style="font-size:32px;margin-bottom:14px">' + d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</h2><div class="cal">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (w) { return '<div class="dow">' + w + '</div>'; }).join('');
    for (var i = 0; i < start; i++) h += '<div class="out"></div>';
    for (var n = 1; n <= days; n++) {
      var k = y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(n).padStart(2, '0');
      var ev = S.inquiries.filter(function (x) { return x.date === k; }).map(function (x) { return '<span class="ev">' + esc(x.name) + '</span>'; }).join('') +
        S.consults.filter(function (c) { return c.date === k; }).map(function (c) { return '<span class="ev c">' + esc(c.time) + ' ' + esc(c.who) + '</span>'; }).join('');
      var bl = S.blocked.indexOf(k) > -1;
      h += '<div class="day' + (bl ? ' blocked' : '') + '" role="button" tabindex="0" data-day="' + k + '" aria-label="' + k + (bl ? ', unavailable' : ', available') + '">' + n + (bl ? ' <span style="font-size:10px;color:var(--muted)">Unavailable</span>' : '') + ev + '</div>';
    }
    box.innerHTML = h + '</div>';
    $$('[data-day]').forEach(function (el) {
      var act = function () { var k = el.getAttribute('data-day'), i = S.blocked.indexOf(k); if (i > -1) S.blocked.splice(i, 1); else S.blocked.push(k); save(i > -1 ? 'Marked available (demo).' : 'Marked unavailable (demo).'); cal(); };
      el.addEventListener('click', act); el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
  }
  function drawer(id) {
    var x = S.inquiries.filter(function (i) { return i.id === id; })[0]; if (!x) return;
    var dr = $('[data-drawer]');
    dr.innerHTML = '<button class="mm-close" type="button" data-close aria-label="Close details" style="margin-left:auto;display:grid"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" style="width:22px"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<p class="eyebrow">' + esc(x.stage) + '</p><h2>' + esc(x.name) + '</h2><dl class="kv" style="margin:18px 0 24px"><dt>Wedding</dt><dd>' + fmt(x.date) + '</dd><dt>Event</dt><dd>' + esc(x.event) + '</dd><dt>Location</dt><dd>' + esc(x.loc) + (x.venue ? ', ' + esc(x.venue) : '') + '</dd><dt>Vision</dt><dd>' + esc(x.vision) + '</dd><dt>Services</dt><dd>' + esc(x.services.join(', ')) + '</dd><dt>Email</dt><dd>' + esc(x.email) + '</dd><dt>Phone</dt><dd>' + esc(x.phone) + '</dd></dl>' +
      '<div class="field"><label for="ds">Status</label><select id="ds">' + STAGES.map(function (s) { return '<option' + (s === x.stage ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div class="field" style="margin-top:18px"><label for="dn">Private notes</label><textarea id="dn">' + esc(x.notes) + '</textarea></div>' +
      '<div class="btn-row" style="margin-top:20px"><button class="btn btn-solid" type="button" data-savei><span>Save</span></button><button class="btn btn-ghost" type="button" disabled title="Needs email connected"><span>Email bride</span></button></div><p class="integr" style="margin-top:16px">Sample record. Replying by email connects at launch.</p>';
    dr.classList.add('on'); $('[data-close]', dr).focus();
    var close = function () { dr.classList.remove('on'); };
    $('[data-close]', dr).addEventListener('click', close);
    dr.onkeydown = function (e) { if (e.key === 'Escape') close(); };
    $('[data-savei]', dr).addEventListener('click', function () { x.stage = $('#ds').value; x.notes = $('#dn').value; save('Saved on this device (demo).'); close(); render(); });
  }

  function bind() {
    $$('[data-open]').forEach(function (r) { r.addEventListener('click', function () { drawer(r.getAttribute('data-open')); }); r.addEventListener('keydown', function (e) { if (e.key === 'Enter') drawer(r.getAttribute('data-open')); }); });
    var tbl = $('[data-tbl]');
    if (tbl) {
      var apply = function () {
        var f = {}; $$('[data-f]').forEach(function (s) { f[s.getAttribute('data-f')] = s.value; });
        var list = S.inquiries.filter(function (x) { return (!f.stage || x.stage === f.stage) && (!f.service || x.services.indexOf(f.service) > -1) && (!f.loc || x.loc === f.loc) && (!f.from || x.date >= f.from); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        tbl.innerHTML = table(list); $$('[data-open]', tbl).forEach(function (r) { r.addEventListener('click', function () { drawer(r.getAttribute('data-open')); }); r.addEventListener('keydown', function (e) { if (e.key === 'Enter') drawer(r.getAttribute('data-open')); }); });
      };
      $$('[data-f]').forEach(function (s) { s.addEventListener('change', apply); }); apply();
    }
    $$('[data-mv]').forEach(function (b) { b.addEventListener('click', function () { var x = S.inquiries.filter(function (i) { return i.id === b.getAttribute('data-id'); })[0]; var i = STAGES.indexOf(x.stage) + (+b.getAttribute('data-mv')); x.stage = STAGES[Math.max(0, Math.min(6, i))]; save('Moved to ' + x.stage + ' (demo).'); render(); }); });
    $$('[data-card]').forEach(function (c) { c.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', c.getAttribute('data-card')); }); });
    $$('[data-col]').forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', function () { col.classList.remove('over'); });
      col.addEventListener('drop', function (e) { e.preventDefault(); var id = e.dataTransfer.getData('text/plain'); var x = S.inquiries.filter(function (i) { return i.id === id; })[0]; if (x) { x.stage = col.getAttribute('data-col'); save('Moved to ' + x.stage + ' (demo).'); render(); } });
    });
    if ($('[data-cal]')) cal();
    $$('[data-mon]').forEach(function (b) { b.addEventListener('click', function () { calOffset += +b.getAttribute('data-mon'); cal(); }); });
    var cf = $('[data-consult]'); if (cf) cf.addEventListener('submit', function (e) { e.preventDefault(); S.consults.push({ who: $('#cw').value, date: $('#cd').value, time: $('#ct').value }); save('Consultation added to the demo calendar. No invitation was sent.'); render(); });
    $$('[data-svc]').forEach(function (el) { el.addEventListener('change', function () { var s = S.services[+el.getAttribute('data-svc')]; var k = el.getAttribute('data-k'); s[k] = el.type === 'checkbox' ? el.checked : el.value; save('Saved on this device (demo).'); }); });
    $$('[data-qi]').forEach(function (el) { el.addEventListener('change', function () { S.quotes[+el.getAttribute('data-qi')].items[+el.getAttribute('data-ii')][+el.getAttribute('data-p')] = el.getAttribute('data-p') === '1' ? (parseFloat(el.value) || 0) : el.value; save(); render(); }); });
    $$('[data-additem]').forEach(function (b) { b.addEventListener('click', function () { S.quotes[+b.getAttribute('data-additem')].items.push(['New item', 0]); save(); render(); }); });
    var nq = $('[data-newquote]'); if (nq) nq.addEventListener('click', function () { S.quotes.push({ id: 'Q' + (S.quotes.length + 1), client: 'Select client', items: [['Service', 0]], status: 'Draft' }); save('Draft quotation added (demo).'); render(); });
    $$('[data-pf]').forEach(function (el) { el.addEventListener('change', function () { S.portfolio[+el.getAttribute('data-pf')][2] = el.checked; save('Saved on this device (demo).'); }); });
    var tf = $('[data-testi]'); if (tf) tf.addEventListener('submit', function (e) { e.preventDefault(); if (!$('#tc').checked) { toast('Permission from the bride is required.'); return; } S.testimonials.push({ quote: $('#tq').value, name: $('#tn').value, detail: $('#tdet').value, consent: true }); save('Review saved on this device (demo).'); render(); });
    var cf2 = $('[data-content]'); if (cf2) cf2.addEventListener('submit', function (e) { e.preventDefault(); $$('[name]', cf2).forEach(function (i) { S.content[i.name] = i.value; }); save('Draft saved on this device. The live site is unchanged.'); });
    var jf = $('[data-jnew]'); if (jf) jf.addEventListener('submit', function (e) { e.preventDefault(); S.journal.push([$('#jt').value, 'Draft']); save('Draft saved on this device (demo).'); render(); });
    $$('[data-tpl]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); S.templates[f.getAttribute('data-tpl')] = $('textarea', f).value; save('Template saved on this device (demo).'); }); });
    var rs = $('[data-reset]'); if (rs) rs.addEventListener('click', function () { S = seed(); save('Demo data reset.'); render(); });
  }
  gate();
})();
