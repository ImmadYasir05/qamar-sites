const at = (s, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), s);
const HOLE = /\{\{\s*([\w.]+)\s*\}\}/g;
class DCLogic {
  constructor(p) { this.props = p; }
  setState(patch) { const prev = this.state; this.state = Object.assign({}, prev, patch); paint(); if (this.componentDidUpdate) this.componentDidUpdate(this.props, prev); }
}
function bind(node, scope, ups, refs) {
  if (node.nodeType === 3) {
    const src = node.data; if (!src.includes('{{')) return;
    let last; ups.push((s) => { const v = src.replace(HOLE, (_, p) => at(s, p) ?? ''); if (v !== last) node.data = last = v; }); return;
  }
  if (node.nodeType !== 1) return;
  if (node.localName === 'sc-if') return branch(node, ups, refs);
  if (node.localName === 'sc-for') return loop(node, ups, refs);
  for (const { name, value } of [...node.attributes]) {
    const one = /^\{\{\s*([\w.]+)\s*\}\}$/.exec(value);
    if (one && name.startsWith('on')) {
      let fn; ups.push((s) => { fn = at(s, one[1]); });
      node.removeAttribute(name);
      node.addEventListener(name === 'onchange' ? 'input' : name.slice(2), (e) => fn(e));
    } else if (one && name === 'ref') { node.removeAttribute(name); refs.push([one[1], node]); }
    else if (one && name === 'value') { node.removeAttribute(name); ups.push((s) => { const v = at(s, one[1]) ?? ''; if (node.value !== v) node.value = v; }); }
    else if (value.includes('{{')) { let last; ups.push((s) => { const v = value.replace(HOLE, (_, p) => at(s, p) ?? ''); if (v !== last) node.setAttribute(name, last = v); }); }
  }
  [...node.childNodes].forEach((c) => bind(c, scope, ups, refs));
}
function make(tpl, s) {
  const frag = tpl.cloneNode(true), ups = [], refs = [];
  [...frag.childNodes].forEach((c) => bind(c, s, ups, refs));
  const v = { nodes: [], update: (x) => ups.forEach((u) => u(x)), refs };
  v.update(s); v.nodes = [...frag.childNodes]; v.frag = frag;
  refs.forEach(([p, el]) => at(s, p)?.(el));
  return v;
}
const hold = (node) => { const f = document.createDocumentFragment(); f.append(...node.childNodes); const mark = document.createComment(''); node.replaceWith(mark); return [f, mark]; };
function branch(node, ups) {
  const path = HOLE.exec(node.getAttribute('value'))[1]; HOLE.lastIndex = 0;
  const [tpl, mark] = hold(node); let live = null;
  ups.push((s) => {
    const on = !!at(s, path);
    if (on && live) live.update(s);
    else if (on) { live = make(tpl, s); mark.before(live.frag); }
    else if (live) { live.nodes.forEach((n) => n.remove()); live = null; }
  });
}
function loop(node, ups) {
  const path = HOLE.exec(node.getAttribute('list'))[1]; HOLE.lastIndex = 0;
  const as = node.getAttribute('as'); const [tpl, mark] = hold(node); const live = [];
  ups.push((s) => {
    const list = at(s, path) || [];
    while (live.length > list.length) live.pop().nodes.forEach((n) => n.remove());
    list.forEach((it, i) => { const x = Object.assign({}, s, { [as]: it }); if (live[i]) live[i].update(x); else { live[i] = make(tpl, x); mark.before(live[i].frag); } });
  });
}
let root = null, self = null;
function paint() { const s = self.renderVals(); if (root) root.update(s); }

const EMPTY = { events: [], date: '', flexible: false, region: '', guests: '', notes: '', name: '', reach: '' };
const SAMPLE = null;
const STEPS = [
  { key: 'events', title: 'What are you celebrating?', help: 'Choose all that apply.', opts: ['Nikkah', 'Wedding reception', 'Mehndi', 'Dholki', 'Engagement', 'Something else'], miss: 'Choose at least one celebration.' },
  { key: 'date', title: 'When is your event?', help: 'If there are several, give us the first date.', miss: 'Add a date, or choose Still choosing a date.' },
  { key: 'region', title: 'Where will it be?', help: 'We confirm travel and availability when we reply.', opts: ['Washington DC', 'Maryland', 'Virginia', 'Pennsylvania', 'New Jersey', 'Somewhere else'], miss: 'Choose a location.' },
  { key: 'guests', title: 'How many guests?', help: 'A rough number is fine.', opts: ['Under 75', '75 to 150', '150 to 300', '300 to 500', 'Over 500', 'Not sure yet'], miss: 'Choose a guest count.' },
  { key: 'notes', title: 'Anything you have in mind?', help: 'Tell us what you are picturing, or skip this one.' },
  { key: 'contact', title: 'How can we reach you?', help: 'We only use this to reply to your inquiry.' }
];
class Component extends DCLogic {
  state = {};
  head = null;
  timer = null;
  card = null;
  tiltRef = (el) => { this.card = el; };
  tilt = (e) => {
    const el = this.card;
    if (!el || this.state.turning || e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const b = el.parentElement.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / b.width));
    const y = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / b.height));
    el.style.transform = 'rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg)';
    el.style.setProperty('--fx', (50 + x * 50).toFixed(1) + '%');
  };
  headRef = (el) => { this.head = el; };
  componentWillUnmount() { clearTimeout(this.timer); }
  componentDidUpdate(pp, ps) {
    const a = this.state, b = ps || {};
    if (a.moved && (a.screen !== b.screen || a.step !== b.step) && this.head) {
      this.head.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }
  data() { return this.state.d || (this.props.sample ? SAMPLE : EMPTY); }
  put(patch) { this.setState({ d: Object.assign({}, this.data(), patch), error: '', copied: '' }); }
  go(screen, step) { this.setState({ screen, step: step ?? 0, error: '', moved: true, copied: '', home: false }); }
  turnOver() {
    if (this.state.turning) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return this.go('menu');
    this.setState({ turning: true });
    if (this.card) this.card.style.transform = '';
    this.timer = setTimeout(() => {
      this.setState({ leaving: true });
      this.timer = setTimeout(() => { this.go('menu'); this.setState({ turning: false, leaving: false }); }, 480);
    }, 2300);
  }
  joined(l) { return l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; }
  rows(d) {
    const p = (d.date || '').split('-').map(Number);
    const date = d.flexible || !p[0] ? 'Still choosing' : new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    return [['Name', d.name.trim()], ['Event', this.joined(d.events)], ['Date', date], ['Location', d.region], ['Guests', d.guests], ['Notes', d.notes.trim()], ['Contact', d.reach.trim()]]
      .filter((r) => r[1]).map((r) => ({ k: r[0], v: r[1] }));
  }
  noteText(d) { return 'Hello Events by M and H, I would like to inquire about décor for my event.\n\n' + this.rows(d).map((r) => r.k + ': ' + r.v).join('\n'); }
  copy(text) {
    const t = document.createElement('textarea');
    t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.append(t); t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    t.remove();
    if (ok) return Promise.resolve(true);
    try { return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (e) { return Promise.resolve(false); }
  }
  check(i, d) {
    const s = STEPS[i];
    if (s.key === 'events') return d.events.length ? '' : s.miss;
    if (s.key === 'date') return d.date || d.flexible ? '' : s.miss;
    if (s.key === 'notes') return '';
    if (s.key === 'contact') {
      if (!d.name.trim()) return 'Add your name.';
      const r = d.reach.trim();
      const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r);
      const tel = /^[+()\d\s.-]+$/.test(r) && r.replace(/\D/g, '').length >= 10;
      return mail || tel ? '' : 'Add a full email address or phone number.';
    }
    return d[s.key] ? '' : s.miss;
  }
  saveContact() { window.location.href = '/card/events-by-m-and-h.vcf'; }
  async send() {
    if (this.state.sending) return;
    const d = this.data(), reach = d.reach.trim(), mail = reach.includes('@');
    this.setState({ sending: true, error: '', failed: false });
    try {
      const r = await fetch('/api/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: 'card', date: d.flexible ? '' : d.date, type: this.joined(d.events), guests: d.guests, region: d.region, name: d.name, email: mail ? reach : '', phone: mail ? '' : reach, pref: mail ? 'Email' : 'Phone call', notes: d.notes }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return this.setState({ sending: false, failed: true, error: j.error || "That didn't send. Please try again." });
      this.setState({ sending: false }); this.go('sent');
    } catch (e) { this.setState({ sending: false, failed: true, error: "That didn't send. Check your connection and try again, or message us on Instagram." }); }
  }
  renderVals() {
    const st = this.state, d = this.data();
    const screen = st.screen ?? this.props.start ?? 'front';
    const step = st.step ?? Number(this.props.startStep ?? 0);
    const q = STEPS[step];
    const paint = (on) => on ? { bg: '#D6BA80', fg: '#11100E', border: '#D6BA80' } : { bg: 'rgba(21,18,13,0.78)', fg: '#F5EFE3', border: '#A98B54' };
    const options = (q.opts || []).map((o, i) => {
      const on = q.key === 'events' ? d.events.includes(o) : d[q.key] === o;
      return Object.assign({ label: o, on, delay: (0.1 + i * 0.05) + 's', pick: () => q.key === 'events'
        ? this.put({ events: q.opts.filter((x) => x === o ? !on : d.events.includes(x)) })
        : this.put({ [q.key]: o }) }, paint(on));
    });
    const now = new Date(), pad = (n) => String(n).padStart(2, '0');
    const field = (k) => (e) => this.put({ [k]: e.target.value });
    return {
      d, q, options, headRef: this.headRef, hasOptions: options.length > 0,
      isCard: screen === 'front', isMenu: screen === 'menu', isInquiry: screen === 'inquiry', isReview: screen === 'review', isSent: screen === 'sent', first: d.name.trim().split(' ')[0], send: () => this.send(), sendLabel: st.sending ? 'Sending…' : 'Send my inquiry', failed: !!st.failed,
      tilt: this.tilt, tiltRef: this.tiltRef,
      stageClass: screen === 'front' ? 'intro' : 'in',
      cardOpacity: st.leaving ? '0' : '1', cardScale: st.leaving ? 'scale(1.06)' : 'scale(1)', hintOpacity: st.turning ? '0' : '1',
      stepAnim: step % 2 ? 'qb' : 'qa', progress: 'scaleX(' + ((step + 1) / STEPS.length).toFixed(3) + ')',
      flipTransform: st.turning ? 'rotateY(180deg)' : 'rotateY(0deg)',
      turnOver: () => this.turnOver(), toMenu: () => this.go('menu'), begin: () => this.go('inquiry', 0), edit: () => this.go('inquiry', 0),
      saveContact: () => this.saveContact(), homeOpen: !!st.home, contactOpen: !!st.contact, toggleHome: () => this.setState({ home: !st.home }),
      isDate: q.key === 'date', isNotes: q.key === 'notes', isContact: q.key === 'contact',
      stepLabel: 'Question ' + (step + 1) + ' of ' + STEPS.length, backLabel: step ? 'Back' : 'Back to card',
      nextLabel: step === STEPS.length - 1 ? 'Review inquiry' : 'Next',
      prev: () => step ? this.go('inquiry', step - 1) : this.go('menu'),
      next: () => {
        const error = this.check(step, d);
        if (error) return this.setState({ error });
        if (step < STEPS.length - 1) return this.go('inquiry', step + 1);
        this.go('review');
      },
      error: st.error || '',
      today: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()),
      setDate: (e) => this.put({ date: e.target.value, flexible: false }),
      setFlexible: () => this.put({ flexible: !d.flexible, date: '' }), flex: paint(d.flexible),
      setNotes: field('notes'), setName: field('name'), setReach: field('reach'),
      rows: this.rows(d), note: this.noteText(d), showNote: !!st.copied,
      copyNote: () => { this.copy(this.noteText(d)).then((ok) => this.setState({ copied: ok ? 'yes' : 'no' })); },
      noteLabel: st.copied === 'no' ? 'Copy this text into your message' : 'Copied. Paste this into your message'
    };
  }
}

self = new Component({});

root = make(document.getElementById('view').content, self.renderVals());
document.getElementById('app').append(root.frag);
