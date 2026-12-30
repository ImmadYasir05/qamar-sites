/* Page templates. Each function returns { title, desc, html, tone }.
   Runs in the browser (hash links) and in build.mjs (real URLs). */
{
const S = globalThis.SITE, G = globalThis.LOGOS;
const env = globalThis.ENV = globalThis.ENV || { static: false, base: '' };
const href = p => env.static ? env.base + (p ? `/${p}/` : '/') : '#' + (p ? p.replace(/\//g, '-') : 'home');
const asset = p => (env.static ? env.base + '/' : '') + p;
const money = n => '$' + n.toLocaleString('en-US');
const cats = Object.entries(S.categories).filter(([, c]) => !c.needs || S.show[c.needs]);
const pack = id => S.packages.find(p => p.id === id);
const priceOf = p => (p.starting ? 'Starting at ' : '') + money(p.price);
const travel = `${money(S.travel.min)}–${money(S.travel.max)}`;

function img(id, o = {}) {
  const p = S.photos[id], tall = o.tall && S.photos[o.tall] ;
  const src = (n, w) => S.imageCDN && env.static ? `/.netlify/images?url=${env.base}/img/${n}.webp&w=${w}` : asset(`img/${n}${w === 800 ? '-800' : ''}.webp`);
  const set = (n, w) => `${src(n, 800)} 800w, ${src(n, w)} ${w}w`;
  const el = `<img src="${src(id, 800)}" srcset="${set(id, p.w)}" sizes="${o.sizes || '100vw'}" width="${p.w}" height="${p.h}" alt="${o.alt ?? (S.standInArtwork ? 'Stand-in artwork: ' : '') + p.alt}" ${o.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" style="object-position:${p.focal}"${o.vt ? ' class="vt"' : ''}>`;
  return o.tallFile ? `<picture><source media="(max-aspect-ratio:4/5)" srcset="${set(o.tallFile, 1080)}" sizes="100vw">${el}</picture>` : el;
}
const zoom = (id, o = {}) => `<button class="zoom ${o.cls || ''}" data-zoom="${id}" data-set="${o.set || ''}" aria-label="View larger: ${S.photos[id].caption}"><span class="pic">${img(id, o)}</span></button>`;
const fig = (id, o = {}) => `<figure class="${o.fig || ''}">${zoom(id, o)}${o.nocap ? '' : `<figcaption>${S.photos[id].caption}</figcaption>`}</figure>`;
const btn = (p, t, c = '', x = '') => `<a class="btn ${c}" href="${href(p)}" ${x}><span>${t}</span></a>`;
const link = (p, t, x = '') => `<a class="more" href="${href(p)}" ${x}>${t}</a>`;
const crumbs = (...l) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${l.map(([t, p]) => `<li>${p == null ? `<span aria-current="page">${t}</span>` : `<a href="${href(p)}">${t}</a>`}</li>`).join('')}</ol></nav>`;
const sprig = `<svg class="sprig" viewBox="0 0 240 24" aria-hidden="true"><path d="M0 12H96M144 12H240"/><path d="M104 12c10 0 22 0 32 0M112 12c2-5 6-7 10-7-1 4-4 7-10 7zM112 12c2 5 6 7 10 7-1-4-4-7-10-7zM122 12c2-5 6-7 10-7-1 4-4 7-10 7zM122 12c2 5 6 7 10 7-1-4-4-7-10-7z"/></svg>`;
const standin = S.standInArtwork ? `<p class="standin">Pictures are drawn stand-ins until Eiman’s photographs are added.</p>` : '';
const packRows = (ids = S.packages.map(p => p.id)) => `<div class="packs">${ids.map(id => { const p = pack(id); return `<a class="pack" href="${href('book')}" data-book='{"pack":"${id}"}'>
  <span class="pk-n"><b>${p.name}</b><i>${p.for}</i></span><span class="pk-h">${p.hours}</span><span class="pk-p">${p.starting ? '<small>Starting at</small>' : ''}${money(p.price)}</span><span class="pk-i" aria-hidden="true">${img(p.photo, { sizes: '220px', alt: '' })}</span></a>`; }).join('')}</div>`;
const travelLine = `<p class="travel">Travel is ${travel}, depending on location. Eiman confirms the exact amount before you book.</p>`;
const faqList = qs => `<div class="faq">${qs.map(([q, a, topic]) => `<details><summary>${q}</summary><p>${a || `Eiman will confirm ${topic} with you directly before you book. <a href="${href('contact')}">Ask her about it</a>.`}</p></details>`).join('')}</div>`;
const pickFaq = (...frag) => faqList(S.faqs.flatMap(g => g[1]).filter(q => frag.some(f => q[0].includes(f))));
const invite = (photo, head, text, cta, book = '{}') => `<section class="invite"><div class="bleed">${img(photo, { alt: '' })}</div><div class="in"><h2>${head}</h2><p>${text}</p>${btn('book', cta, 'light mag', `data-book='${book}'`)}</div></section>`;

const P = {};

/* ---------- Home ---------- */
P[''] = () => ({ tone: 'over', title: 'Captured by Eiman | Couples, family and event photographer in Bucks County, PA', desc: 'Photography for the people, moments and memories that matter most. Couples, families and events in Bucks County, Pennsylvania. Sessions from $250.', html: `
<section class="hero" aria-label="Introduction">
  <div class="reel" data-reel='["meadow","lights"]'><div class="shot on">${img('dock', { eager: 1, tallFile: 'dock-tall' })}</div></div>
  <div class="hero-t"><p class="label">${S.place}</p><h1><span><i>Some moments deserve</i></span> <span><i><em>to last forever.</em></i></span></h1>
   <div class="hero-b"><p>Photography for the people, moments and memories that matter most.</p><div class="acts">${btn('portfolio', 'Explore the portfolio', 'light mag')}${link('book', 'Let’s tell your story')}</div></div></div>
  <button class="pause" type="button" aria-pressed="false">Pause motion</button>
</section>

<section class="state band">
  <h2>Life moves quickly. <em>Memories shouldn’t.</em></h2>
  <figure class="state-f">${zoom('letter', { sizes: '(max-width:760px) 70vw, 34vw' })}<figcaption>${S.photos.letter.caption}</figcaption></figure>
  <div class="state-t"><p>The laughter, the quiet glances, the little details you never want to forget. Photography is a way of holding onto the feeling of a moment, long after it has passed.</p><div class="sign">${G.sign}</div>${standin}</div>
</section>

<section class="work band" aria-labelledby="work-h">
  <header><h2 id="work-h">Stories worth keeping.</h2>${link('portfolio', 'See the whole portfolio')}</header>
  <a class="w-a" href="${href('portfolio/couples')}" data-cursor="View couples"><span class="pic">${img('meadow', { sizes: '(max-width:760px) 100vw, 66vw' })}</span><span class="w-n">Couples <em>&amp; Engagements</em></span></a>
  ${fig('path', { fig: 'w-b', sizes: '(max-width:760px) 60vw, 28vw', set: 'path,balloon,meadow,ridge,lights' })}
  ${fig('balloon', { fig: 'w-c', sizes: '(max-width:760px) 60vw, 28vw', set: 'balloon,path,meadow,ridge,lights' })}
  <a class="w-d" href="${href('portfolio/families')}" data-cursor="View families"><span class="pic">${img('ridge', { sizes: '(max-width:760px) 100vw, 58vw' })}</span><span class="w-n">Families</span></a>
</section>
<a class="spread" href="${href('portfolio/events')}" data-cursor="View events"><span class="pic">${img('lights')}</span><span class="w-n">Events <em>&amp; Celebrations</em></span></a>

<section class="scrolly" aria-labelledby="exp-h">
  <h2 id="exp-h" class="sr">The photographic experience</h2>
  <div class="stick" aria-hidden="true">${['path', 'balloon', 'letter'].map((p, i) => `<div class="${i ? '' : 'on'}">${img(p, { alt: '', sizes: '50vw' })}</div>`).join('')}</div>
  <div class="chaps">${[['The connection', 'Photography begins with understanding your story.', 'path'], ['The little moments', 'Genuine interactions, real emotion and the moments in between.', 'balloon'], ['The memories', 'Beautifully edited photographs to revisit for years to come.', 'letter']].map(([t, d, p], i) => `<article data-ch="${i}"><div class="ch-i">${img(p, { alt: '' })}</div><p class="num">${'0' + (i + 1)}</p><h3>${t}</h3><p>${d}</p>${i === 2 ? link('experience', 'What a session feels like') : ''}</article>`).join('')}</div>
</section>

<section class="meet"><div class="meet-p">${img('camera', { sizes: '(max-width:760px) 100vw, 50vw' })}</div>
  <div class="meet-t"><h2>Behind <em>the lens.</em></h2><p>I’m Eiman, the photographer behind Captured by Eiman, based in Bucks County, Pennsylvania. I love dreamy photographs, a good story, and the kind of moment you only notice once it has almost gone.</p><div class="sign">${G.sign}</div>${link('about', 'A little more about me')}</div></section>

<section class="colls band" aria-labelledby="col-h"><header><h2 id="col-h">Three ways <em>to remember.</em></h2><p>Every collection comes with unlimited edited photos delivered.</p></header>${packRows()}<footer>${travelLine}${btn('investment', 'Explore the investment', 'mag')}</footer></section>

<section class="motion"><div class="mo-t"><h2>When memories <em>move.</em></h2><p>Short, quiet clips. A few seconds are sometimes all it takes to be back there.</p>${link('films', 'Watch the mini films')}</div>
  <button class="film" data-film="1"><span class="pic">${img('lights', { alt: '', sizes: '(max-width:760px) 100vw, 70vw' })}</span><span class="play" aria-hidden="true"></span><span class="sr">Play </span><span class="film-t">${S.films[1].title}</span></button></section>

${S.show.kindWords && S.testimonials.length ? `<section class="band">${letters()}</section>` : ''}
${invite('stems', 'Let’s make something <em>you’ll remember forever.</em>', 'Whatever season of life you’re in, I’d love to help you remember it beautifully.', 'Let’s tell your story')}` });

/* ---------- About ---------- */
P.about = () => ({ tone: 'light', title: 'Meet Eiman | Photographer in Bucks County, PA', desc: 'Eiman is the person behind the camera at Captured by Eiman, photographing couples, families and events in Bucks County, Pennsylvania.', html: `
<section class="ab-top"><div class="ab-pic">${img('camera', { eager: 1, sizes: '(max-width:760px) 100vw, 55vw' })}</div><h1>Hi, I’m <em>Eiman.</em></h1><p class="ab-sub">The person behind the camera, and a dreamer behind the scenes.</p></section>
<section class="ab-let band"><p class="drop">I take photographs of people who love each other. Couples, families, whole rooms of friends. I’m drawn to soft light and small gestures, and to pictures that feel less like a record and more like the memory itself.</p>
 <div><p>I don’t need you to be good in front of a camera. I need you to be with your people. I’ll give you a place to stand and something to do with your hands, and then I’ll wait for the part that’s really yours.</p><p>A photograph can’t stop time. It can let you visit.</p><div class="sign">${G.sign}</div></div></section>
<section class="strip" aria-labelledby="way-h"><div class="band"><h2 id="way-h">The way I <em>see things.</em></h2><p>A handful of frames, in the order I’d show them to you.</p></div>
 <div class="film-roll" tabindex="0" role="region" aria-label="Film strip, scroll sideways"><div>${['path', 'stems', 'dock', 'window', 'ridge', 'coupes', 'balloon', 'letter'].map((p, i, a) => `<figure>${zoom(p, { set: a.join(','), sizes: '420px' })}<figcaption><span>${i + 1}A</span>${S.photos[p].caption}</figcaption></figure>`).join('')}</div></div></section>
<section class="kit band"><div class="kit-m">${G.mono}</div><div><h2>In my hands</h2><p>A Fujifilm X-T20. It’s small enough that people forget about it, which is exactly when the good pictures happen.</p></div></section>
<section class="ab-end band">${sprig}<h2>Now tell me <em>about you.</em></h2><p>Who are they, and what do you want to remember about right now?</p><div class="acts">${btn('book', 'Tell me your story', 'mag')}${link('contact', 'Or just say hello')}</div></section>` });

/* ---------- Portfolio ---------- */
const order = ['dock', 'path', 'ridge', 'cake', 'letter', 'lights', 'balloon', 'stems', 'bridge', 'coupes', 'window', 'meadow'];
P.portfolio = () => ({ tone: 'light', title: 'The Portfolio | Couples, families and events by Eiman', desc: 'Walk through the portfolio: couples and engagements, families, events and celebrations photographed in warm natural light around Bucks County, PA.', html: `
<section class="pf-top band"><h1>The <em>exhibition</em></h1><p>Take your time. Open anything that makes you slow down.</p>
 <div class="pf-ctl"><div class="seg" role="group" aria-label="View">${[['ed', 'Editorial'], ['co', 'Collections'], ['cs', 'Contact sheet']].map(([k, t], i) => `<button type="button" data-view="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
 <div class="flt" role="group" aria-label="Filter photographs"><button type="button" data-cat="" aria-pressed="true">Everything</button>${cats.map(([k, c]) => `<button type="button" data-cat="${k}" aria-pressed="false">${c.name}</button>`).join('')}</div></div><p class="sr" role="status" id="pf-st"></p></section>
<div class="pf" data-v="ed">
 <section class="wall band" aria-label="Photographs">${order.map(p => fig(p, { fig: `c-${S.photos[p].cat} ${S.photos[p].w > S.photos[p].h ? 'land' : 'port'}`, set: order.join(','), sizes: '(max-width:760px) 100vw, 55vw' }).replace('<figure', `<figure data-c="${S.photos[p].cat}"`)).join('')}</section>
 <section class="rooms" aria-label="Collections">${cats.map(([k, c]) => `<a href="${href('portfolio/' + k)}" data-cursor="Enter"><span class="pic">${img(c.photo)}</span><span><b>${c.name}</b><i>${c.line}</i></span></a>`).join('')}<a href="${href('films')}" data-cursor="Watch"><span class="pic">${img('curtain')}</span><span><b>Motion</b><i>Memories, for a few seconds at a time.</i></span></a></section>
 <section class="sheet" aria-label="Contact sheet"><div class="sh-big" aria-live="polite">${img('dock', { alt: '' })}<p>${S.photos.dock.caption}</p></div><div class="sh-g">${order.map((p, i) => `<button type="button" data-c="${S.photos[p].cat}" data-sheet="${p}" aria-label="Frame ${i + 1}: ${S.photos[p].caption}" ${i ? '' : 'aria-current="true"'}>${img(p, { alt: '', sizes: '200px' })}<span>${i + 1}</span></button>`).join('')}</div></section>
</div>
<section class="pf-st band"><h2>Read them as <em>stories.</em></h2>${storyLinks(S.stories)}</section>
${invite('path', 'Which one <em>felt like you?</em>', 'Tell me the frame you kept coming back to. It’s the best place for us to start.', 'Start your story')}` });

function storyLinks(list) { return `<div class="st-l">${list.map(s => `<a href="${href('stories/' + s.slug)}" data-cursor="View story" data-share><span class="pic">${img(s.cover, { sizes: '(max-width:760px) 100vw, 33vw' })}</span><b>${s.title}</b><i>${S.categories[s.cat].name}</i></a>`).join('')}</div>`; }

/* ---------- Collections ---------- */
P['portfolio/couples'] = () => ({ tone: 'over', title: 'Couples & Engagement Photographer in Bucks County, PA', desc: 'Warm, candid couples and engagement photography in Bucks County, Pennsylvania. What to expect, what to wear, where to go, and sessions from $250.', html: `
<section class="cp-top"><div class="bleed">${img('meadow', { eager: 1, tallFile: 'meadow-tall' })}</div><div class="cp-h">${crumbs(['Portfolio', 'portfolio'], ['Couples & Engagements'])}<h1>For the love that <em>feels like home.</em></h1></div></section>
<section class="cp-in band"><p class="drop">You already know how to be together. My job is to find the light, keep things easy, and be ready when one of you says something that makes the other one laugh.</p></section>
<section class="cp-g band">${fig('path', { fig: 'g1', set: 'path,stems,dock,letter,meadow', sizes: '(max-width:760px) 100vw, 45vw' })}${fig('stems', { fig: 'g2', set: 'stems,path,dock,letter,meadow', sizes: '(max-width:760px) 70vw, 30vw' })}${fig('dock', { fig: 'g3', set: 'dock,path,stems,letter,meadow' })}</section>
<section class="kinds band"><h2>Made for</h2><ul><li><b>Engagements</b><span>The ring, yes. Mostly the two of you, still a bit stunned.</span></li><li><b>Romantic portraits</b><span>No occasion needed. You’re reason enough.</span></li>${S.show.anniversaries ? '<li><b>Anniversaries</b><span>One year or thirty. Same two people, better stories.</span></li>' : ''}</ul></section>
<section class="cp-ex"><div>${img('letter', { sizes: '(max-width:760px) 100vw, 45vw' })}</div><div class="cp-et"><h2>What to <em>expect</em></h2><ol><li>We talk first, about you two, the place and the mood you’re after.</li><li>We start slowly. The first ten minutes are for getting used to me.</li><li>I’ll suggest things to do more often than ways to stand.</li><li>We finish as the light does.</li></ol><h3>Outfits and places</h3><p>Choose clothes from the same warm family without matching exactly. Pick somewhere that means something, or somewhere quiet enough to hear each other. Open fields, water and tree lines are kind to evening light.</p>${link('experience', 'Read the couples guide')}</div></section>
<section class="colls band"><header><h2>Sessions that <em>suit two</em></h2><p>Unlimited edited photos delivered with each one.</p></header>${packRows(['little', 'storytelling'])}<footer>${travelLine}</footer></section>
<section class="band qa"><h2>Good to know</h2>${pickFaq('wear', 'location', 'How do I book', 'weather')}</section>
${invite('dock', 'Bring each other. <em>I’ll bring the camera.</em>', 'Your inquiry will open with couples and engagements already chosen.', 'Plan our session', '{"type":"couples"}')}` });

P['portfolio/families'] = () => ({ tone: 'light', title: 'Family Photographer in Bucks County, PA', desc: 'Relaxed, natural family photography in Bucks County, Pennsylvania. How sessions work, how to prepare with children, and packages from $250.', html: `
<section class="fa-top band">${crumbs(['Portfolio', 'portfolio'], ['Families'])}<h1>The little things become <em>the big things.</em></h1><div class="album"><figure class="al1">${zoom('ridge', { eager: 1, set: 'ridge,balloon,window,bridge', sizes: '(max-width:760px) 92vw, 60vw' })}<figcaption>${S.photos.ridge.caption}</figcaption></figure><figure class="al2">${zoom('balloon', { set: 'balloon,ridge,window,bridge', sizes: '(max-width:760px) 46vw, 24vw' })}<figcaption>${S.photos.balloon.caption}</figcaption></figure></div></section>
<section class="fa-in band"><p class="drop">The way she holds your sleeve. The gap in his teeth. How everyone fits on one blanket, for now. These are the pictures your children will look for one day.</p></section>
<section class="fa-two band"><div><h2>How it goes</h2><p>We’ll keep it loose. Children can run, sulk, climb and come back. I’ll take the picture where everyone’s looking, and then I’ll take the better one straight after.</p><p>Sessions can be outdoors or at home, subject to availability. If you’re not sure which suits your family, ask me.</p></div><figure>${zoom('window', { set: 'window,ridge,balloon,bridge', sizes: '(max-width:760px) 100vw, 38vw' })}<figcaption>${S.photos.window.caption}</figcaption></figure></section>
<section class="prep"><div class="band"><h2>Before <em>the day</em></h2><ul><li>Plan around naps and meals before you plan around light.</li><li>Bring snacks, water and one favorite thing from home.</li><li>Dress everyone in layers they can move and sit on the ground in.</li><li>Tell the little ones it’s an afternoon out. That’s what it is.</li><li>Let me know about access needs, and we’ll choose a place that works for everybody.</li></ul></div></section>
<figure class="full">${zoom('bridge', { set: 'bridge,ridge,balloon,window' })}<figcaption class="band">${S.photos.bridge.caption}</figcaption></figure>
<section class="colls band"><header><h2>Time enough <em>for everyone</em></h2><p>Two hours is plenty for a small family. Choose longer if grandparents are coming.</p></header>${packRows(['little', 'storytelling'])}<footer>${travelLine}</footer></section>
<section class="band qa"><h2>Parents ask</h2>${pickFaq('wear', 'weather', 'edited photos', 'travel fee')}</section>
<section class="ab-end band">${sprig}<h2>They won’t be <em>this small again.</em></h2>${btn('book', 'Plan a family session', 'mag', `data-book='{"type":"families"}'`)}</section>` });

P['portfolio/events'] = () => ({ tone: 'dark', title: 'Event Photographer in Bucks County, PA | Showers, birthdays, celebrations', desc: 'Documentary-style event photography in Bucks County, Pennsylvania: showers, engagement parties, birthdays and gatherings. Extended coverage from $400.', html: `
<section class="ev-top"><div class="bleed">${img('lights', { eager: 1 })}</div><div class="ev-h">${crumbs(['Portfolio', 'portfolio'], ['Events & Celebrations'])}<h1>Be present. <em>I’ll remember the rest.</em></h1></div></section>
<section class="ev-in band"><p class="drop">You’ll be pouring drinks, hugging people and missing half of it. I’ll be somewhere near the edge of the room, watching for the speech, the tears and the cousin who can’t dance.</p></section>
<section class="run" aria-labelledby="run-h"><div class="band"><h2 id="run-h">An evening, <em>in order</em></h2></div><div class="run-s" tabindex="0" role="region" aria-label="How an evening is photographed, scroll sideways">${[['window', 'Before anyone arrives', 'The room, still quiet. Flowers, place cards, the light.'], ['cake', 'The details', 'Everything you chose, while it’s still perfect.'], ['coupes', 'The toast', 'Faces, not only glasses.'], ['lights', 'The middle of it', 'Candid, close and unposed.'], ['letter', 'What’s left', 'Notes, empty chairs, the last hug at the door.']].map(([p, t, d]) => `<figure>${zoom(p, { set: 'window,cake,coupes,lights,letter', sizes: '360px' })}<figcaption><b>${t}</b>${d}</figcaption></figure>`).join('')}</div></section>
<section class="kinds band"><h2>Occasions</h2><ul><li><b>Showers and engagement parties</b><span>The build-up deserves pictures too.</span></li><li><b>Birthdays</b><span>First, fiftieth, or the one you said you weren’t celebrating.</span></li><li><b>Family gatherings</b><span>Everyone in one place, at last.</span></li><li><b>Community and private events</b><span>Tell me what it is and we’ll work out the coverage.</span></li></ul></section>
<section class="colls band"><header><h2>How long <em>should I stay?</em></h2><p>Longer events are quoted once I know the schedule.</p></header>${packRows(['heirloom', 'storytelling'])}<footer>${travelLine}</footer></section>
<section class="band qa"><h2>Hosts ask</h2>${pickFaq('private events', 'travel fee', 'edited photos', 'delivered')}</section>
<section class="ab-end band">${sprig}<h2>What are we <em>celebrating?</em></h2><p>Bring the date, the guest count and the parts you can’t miss.</p>${btn('book', 'Inquire about your event', 'light mag', `data-book='{"type":"events"}'`)}</section>` });

P['portfolio/portraits'] = () => ({ tone: 'light', off: !S.show.portraits, title: 'Portrait Photography in Bucks County, PA', desc: 'Quiet, natural-light portraits in Bucks County, Pennsylvania.', html: `<section class="split"><div>${img('window', { eager: 1, sizes: '(max-width:760px) 100vw, 50vw' })}</div><div class="band">${crumbs(['Portfolio', 'portfolio'], ['Portraits'])}<h1>A quiet hour <em>that belongs to you.</em></h1><p class="drop">Natural light, no rush, and a picture that looks like you on a good day.</p><div class="acts">${btn('book', 'Ask about portraits', 'mag', `data-book='{"type":"portraits"}'`)}</div></div></section>` });

/* ---------- Stories ---------- */
P.stories = () => ({ tone: 'light', title: 'Photography Stories | Captured by Eiman', desc: 'Complete photography stories, sequenced like a magazine feature: couples, families and celebrations by Eiman.', html: `
<section class="sx band"><h1 class="sx-h">Selected stories</h1><ol>${S.stories.map((s, i) => `<li><a href="${href('stories/' + s.slug)}" data-share data-cursor="View story"><span class="sx-t">${s.title}</span><span class="sx-c">${S.categories[s.cat].name}</span><span class="pic">${img(s.cover, { eager: !i, sizes: '(max-width:760px) 100vw, 40vw' })}</span></a></li>`).join('')}</ol><p class="standin">${S.stories.some(s => s.sample) ? 'These three are sample stories. They show how a real session will be laid out.' : ''}</p></section>` });
S.stories.forEach((s, i) => P['stories/' + s.slug] = () => {
  const set = [s.cover, ...s.layout.filter(b => b[0] !== 'text' && b[0] !== 'quote').flatMap(b => b.slice(1))].join(','), next = S.stories[(i + 1) % S.stories.length];
  return { tone: 'over', cover: s.cover, title: `${s.title} | A photography story by Eiman`, desc: s.intro, html: `<article class="story">
<header class="so-top"><div class="bleed">${img(s.cover, { eager: 1, vt: 1 })}</div><div>${crumbs(['Stories', 'stories'], [s.title])}<h1>${s.title}</h1><p>${S.categories[s.cat].name}${s.place ? ' · ' + s.place : ''}</p></div></header>
<div class="so-in band"><p class="drop">${s.intro}</p>${s.sample ? '<p class="standin">Sample story, with stand-in artwork.</p>' : ''}</div>
${s.layout.map(([k, ...v]) => k === 'text' ? `<p class="so-x">${v[0]}</p>` : k === 'quote' ? `<p class="so-q">${v[0]}</p>` : `<div class="so-${k}">${v.map(p => fig(p, { set, sizes: k === 'wide' ? '100vw' : '(max-width:760px) 100vw, 50vw' })).join('')}</div>`).join('')}
<footer class="so-f band"><div><h2>Want one like this?</h2><p>${pack(s.pack).name} suits it: ${pack(s.pack).hours.toLowerCase()}, ${priceOf(pack(s.pack)).toLowerCase()}.</p><div class="acts">${btn('book', 'Begin yours', 'mag', `data-book='{"type":"${s.cat}","pack":"${s.pack}"}'`)}${link('portfolio/' + s.cat, 'More ' + S.categories[s.cat].name.toLowerCase())}</div></div>
<a class="so-n" href="${href('stories/' + next.slug)}" data-share><span class="pic">${img(next.cover, { alt: '', sizes: '(max-width:760px) 100vw, 45vw' })}</span><span>Next story</span><b>${next.title}</b></a></footer></article>` }; });

/* ---------- Experience ---------- */
const guides = [
  ['Couples', ['Arrive a little early and take a walk before we start.', 'Bring something you do together: coffee, a dog, a record, a terrible card game.', 'Eat first. Hungry people look it.', 'Leave phones and keys in the car, or give them to me.']],
  ['Families', ['Choose a time of day when the youngest is happiest.', 'Pack snacks that don’t stain, and a spare top for everyone small.', 'Give children one job, like holding the blanket or finding a good stick.', 'Don’t ask for smiles. I’d rather earn them.']],
  ['Event hosts', ['Send the schedule, even a rough one.', 'List the five people or moments you’d be sad to miss.', 'Point me to one person who knows everybody.', 'Leave ten quiet minutes for the room before guests come in.']],
  ['What to wear', ['Start with one outfit you love and build the others around it.', 'Earthy, faded and soft tones suit warm light.', 'Texture photographs better than pattern: linen, knit, denim, lace.', 'Wear shoes you can walk through grass in.']],
  ['Choosing a place', ['Think of somewhere you’d go anyway.', 'Look for open sky to the west if you want evening light.', 'Check the parking, the walk and whether it allows photography.', 'Your own home counts, especially if you won’t live there forever.']],
];
P.experience = () => ({ tone: 'light', title: 'The Experience | What a session with Eiman feels like', desc: 'From the first hello to reliving the photographs: how a session with Bucks County photographer Eiman works, plus guides on outfits, locations and preparation.', html: `
<section class="ex-top band"><h1>You don’t need to know <em>what to do with your hands.</em></h1><p>Most people have never done this before. Here’s the whole thing, start to finish.</p></section>
<ol class="ex">${[['Say hello', 'Send an inquiry and tell me a little about what you’re picturing. A sentence is fine.', 'letter'], ['Make it yours', 'We’ll talk through the session, the place, the time of day and how you’d like it to feel.', 'bridge'], ['Prepare for the day', 'If you’d like help with outfits, locations or a plan, I have short guides for each. You’ll find them below.', 'window'], ['Enjoy the moment', 'This is the easy part. Walk, talk, dance, sit down. I’ll follow along.', 'dock'], ['Relive it all', 'Your edited photographs come to you in the way we agreed when you booked.', 'stems']].map(([t, d, p], i) => `<li><div class="ex-p"><span class="pic">${img(p, { sizes: '(max-width:760px) 100vw, 45vw' })}</span></div><div class="ex-t"><p class="num">Chapter ${'0' + (i + 1)}</p><h2>${t}</h2><p>${d}</p></div></li>`).join('')}</ol>
<section class="gd"><div class="band"><h2>Little guides <em>for the day</em></h2><div class="tabs"><div role="tablist" aria-label="Session guides">${guides.map(([t], i) => `<button role="tab" type="button" id="gt${i}" aria-controls="gp${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${t}</button>`).join('')}</div>${guides.map(([t, l], i) => `<div role="tabpanel" id="gp${i}" aria-labelledby="gt${i}" ${i ? 'hidden' : ''}><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></div></section>
${invite('meadow', 'Chapter one <em>is just hello.</em>', 'No commitment, no perfect plan. Tell me what you’re thinking about.', 'Say hello')}` });

/* ---------- Investment ---------- */
P.investment = () => ({ tone: 'light', title: 'Packages & Investment | Photography from $250 in Bucks County', desc: 'Clear photography pricing: 2 hours $250, 3–4 hours $350, half or full day from $400. Unlimited edited photos delivered. Travel $20–$40 depending on location.', html: `
<section class="iv-top band"><h1>An investment in the <em>moments that matter.</em></h1><p>Beautiful memories deserve to be preserved. Find the photography experience that feels right for your story.</p></section>
${S.packages.map((p, i) => `<section class="iv" aria-labelledby="iv${i}"><div class="iv-p">${img(p.photo, { eager: !i, sizes: '(max-width:760px) 100vw, 50vw' })}</div><div class="iv-t"><p class="num">Collection ${'0' + (i + 1)}</p><h2 id="iv${i}">${p.name}</h2><p class="price">${p.starting ? '<small>Starting at</small>' : ''}${money(p.price)}<small>USD</small></p><p>${p.hours} of photography. ${p.for}</p><ul>${p.includes.map(x => `<li>${x}</li>`).join('')}</ul>${btn('book', 'Inquire about this collection', 'mag', `data-book='{"pack":"${p.id}"}'`)}</div></section>`).join('')}
<section class="iv-tr"><p><b>${travel}</b> Travel, depending on location. It’s added to any collection, and Eiman confirms the exact amount with you before you book.</p></section>
<section class="cmp band" aria-labelledby="cmp-h"><h2 id="cmp-h">Side by side</h2><table><thead><tr><td></td>${S.packages.map(p => `<th scope="col">${p.name.replace('The ', '').replace(' Collection', '')}</th>`).join('')}</tr></thead><tbody>${[['Time together', p => p.short], ['Price', p => (p.starting ? 'From ' : '') + money(p.price)], ['Edited photos', () => 'Unlimited'], ['Suits', p => p.best], ['Travel', () => travel]].map(([t, f]) => `<tr><th scope="row">${t}</th>${S.packages.map(p => `<td data-l="${p.name.replace('The ', '').replace(' Collection', '')}">${f(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
<section class="xp"><form class="band" id="explorer"><div class="xp-q"><h2>What would <em>mine</em> be?</h2>
<fieldset><legend>What are we photographing?</legend><div class="chips">${[...cats.map(([k, c]) => [k, c.name]), ['other', 'Something else']].map(([k, t], i) => `<label><input type="radio" name="xt" id="xt-${k}" value="${k}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>How long do you need?</legend><div class="chips">${S.packages.map((p, i) => `<label><input type="radio" name="xp" id="xp-${p.id}" value="${p.id}" ${i ? '' : 'checked'}><span>${p.short}</span></label>`).join('')}</div></fieldset></div>
<div class="xp-a" aria-live="polite" id="xp-out"></div></form></section>
<section class="ab-end band">${sprig}<h2>Not sure where to begin? <em>Let’s figure it out together.</em></h2>${btn('book', 'Help me choose', 'mag', `data-book='{"pack":"help"}'`)}</section>` });

/* ---------- Films ---------- */
P.films = () => ({ tone: 'dark', title: 'Mini Films & Motion | Captured by Eiman', desc: 'Memories in motion: short, quiet clips and atmospheric moments by photographer Eiman.', html: `
<section class="fl-top"><button class="film" data-film="0"><span class="pic">${img('dock', { eager: 1, alt: '' })}</span><span class="play" aria-hidden="true"></span><span class="sr">Play </span><span class="film-t">${S.films[0].title}</span></button><h1>Memories <em>in motion.</em></h1></section>
<section class="fl band"><p class="drop">Some things don’t hold still. Steam off a cup, a dress in the wind, the second before everyone laughs. These are the ones I kept moving.</p>
${S.films.map((f, i) => `<article><button class="film" data-film="${i}"><span class="pic">${img(f.poster, { alt: '', sizes: '(max-width:760px) 100vw, 65vw' })}</span><span class="play" aria-hidden="true"></span><span class="sr">Play </span><span class="film-t">${f.title}</span></button><div><p class="num">${f.chapter}</p><h2>${f.title}</h2><p>${f.note}</p></div></article>`).join('')}
${S.standInArtwork ? '<p class="standin">Preview clips, animated from the stand-in artwork. Silent. Eiman’s Mini Snips will play here.</p>' : ''}
<div class="acts">${`<a class="more" href="${S.instagram.url}" target="_blank" rel="noopener">Watch more on Instagram</a>`}</div></section>` });

/* ---------- Kind words ---------- */
function letters() { return `<div class="letters" role="region" aria-label="Client letters">${S.testimonials.map(t => `<blockquote><p>${t.words}</p><footer>${t.from}<span>${t.session || ''}</span></footer></blockquote>`).join('')}</div>`; }
P['kind-words'] = () => ({ tone: 'light', off: !S.show.kindWords, title: 'Kind Words | Captured by Eiman', desc: 'Letters from people photographed by Eiman.', html: `<section class="kw band"><h1>Words I’ll <em>keep forever.</em></h1>${S.testimonials.length ? letters() : `<div class="letters"><blockquote class="blank"><img class="seal" src="${asset('brand/wax-seal.svg')}" alt="" width="120" height="120"><p>The first letters are on their way.</p><footer>This page opens once clients have said yes to sharing theirs.</footer></blockquote></div>`}<div class="acts">${btn('portfolio', 'See the photographs', 'mag')}</div></section>` });

/* ---------- FAQ ---------- */
P.faq = () => ({ tone: 'light', faq: 1, title: 'Frequently Asked Questions | Captured by Eiman', desc: 'Answers about booking, pricing, travel, locations, outfits and events with Bucks County photographer Eiman.', html: `
<section class="fq band"><div class="fq-s"><h1>Before <em>you ask</em></h1><nav aria-label="Question topics">${S.faqs.map(([t], i) => `<button type="button" data-to="fq${i}">${t}</button>`).join('')}</nav></div><div>${S.faqs.map(([t, q], i) => `<section id="fq${i}" tabindex="-1"><h2>${t}</h2>${faqList(q)}</section>`).join('')}<p class="fq-e">Still wondering about something? ${link('contact', 'Ask me')}</p></div></section>` });

/* ---------- Contact ---------- */
P.contact = () => ({ tone: 'light', title: 'Contact Eiman | Bucks County photographer', desc: 'Say hello to Eiman, photographer in Bucks County, Pennsylvania. Message @capturedbyeiman on Instagram or send an inquiry.', html: `
<section class="ct"><div class="ct-p">${img('curtain', { eager: 1, alt: '' })}</div><div class="ct-c"><img class="seal" src="${asset('brand/wax-seal.svg')}" alt="" width="110" height="110"><h1>Write <em>to me.</em></h1><p>The quickest way to reach me is a direct message on Instagram. If you already have a date or an idea, the inquiry form gives me everything I need to reply properly.</p>
<dl><div><dt>Instagram</dt><dd><a href="${S.instagram.url}" target="_blank" rel="noopener">${S.instagram.handle}</a></dd></div>${S.email ? `<div><dt>Email</dt><dd><a href="mailto:${S.email}">${S.email}</a></dd></div>` : ''}${S.phone ? `<div><dt>Phone</dt><dd><a href="tel:${S.phone}">${S.phone}</a></dd></div>` : ''}<div><dt>Based in</dt><dd>${S.place}</dd></div></dl><div class="acts">${btn('book', 'Start an inquiry', 'mag')}${link('faq', 'Read the questions first')}</div></div></section>` });

/* ---------- Client gallery ---------- */
P['client-gallery'] = () => ({ tone: 'dark', off: !S.show.clientGallery || !S.galleryServiceUrl, title: 'Client Gallery | Captured by Eiman', desc: 'Private gallery access for clients.', html: `<section class="cg"><div class="bleed">${img('curtain', { eager: 1, alt: '' })}</div><div class="cg-c">${G.emblem}<h1>Your photographs <em>live here.</em></h1>${S.galleryServiceUrl ? `<p>Galleries open on a private, secure delivery service. You’ll need the link or code Eiman sent you.</p><a class="btn light" href="${S.galleryServiceUrl}" target="_blank" rel="noopener"><span>Open my gallery</span></a>` : `<p>Client galleries aren’t open yet. If you’re waiting on photographs, message Eiman and she’ll help.</p><a class="btn light" href="${S.instagram.url}" target="_blank" rel="noopener"><span>Message Eiman</span></a>`}</div></section>` });

/* ---------- Booking ---------- */
P.book = () => ({ tone: 'light', bare: 1, title: 'Book Your Session | Captured by Eiman', desc: 'Tell Eiman your story: choose a session, a collection, a date and a place, and send your photography inquiry in Bucks County, PA.', html: `
<div class="bk"><div class="bk-l"><div class="bk-pic" id="bk-pic">${img('path', { eager: 1, alt: '', sizes: '(max-width:900px) 100vw, 42vw' })}</div><a class="bk-logo" href="${href('')}" aria-label="Captured by Eiman, home">${G.horiz}</a><p id="bk-say">Every story starts with someone saying hello.</p></div>
<div class="bk-r"><div class="bk-bar"><div class="bk-prog" role="progressbar" aria-label="Inquiry progress" aria-valuemin="1" aria-valuemax="8" aria-valuenow="1"><i></i></div><span id="bk-n">1 of 8</span><a href="${href('')}">Save and leave</a></div>
<form id="bk" novalidate><h1>Tell me your story</h1><p>This form needs JavaScript. You can also message <a href="${S.instagram.url}">${S.instagram.handle}</a> on Instagram.</p></form></div></div>` });

/* ---------- Legal ---------- */
const legal = (title, desc, h, body) => () => ({ tone: 'light', title: title + ' | Captured by Eiman', desc, html: `<section class="lg band"><h1>${h}</h1><div>${body}</div></section>` });
P.privacy = legal('Privacy Policy', 'How Captured by Eiman handles the details you share.', 'Privacy', `<p class="draft">Draft for Eiman’s review before launch.</p>
<h2>What you share</h2><p>When you send an inquiry, this site collects what you type into the form: your name, email address, session details, and, if you choose to add them, your phone number, Instagram handle, inspiration links and one reference image.</p>
<h2>Why</h2><p>To reply to you, plan your session and prepare a quote. Your details aren’t sold.</p>
<h2>Where it goes</h2><p>Inquiries are processed by the website’s hosting provider, Netlify, and passed to Eiman. While you’re filling in the form, your draft is kept in your own browser so you can come back to it. It’s cleared when the inquiry is sent, and you can clear it yourself from the form.</p>
<h2>Cookies and analytics</h2><p>This site doesn’t set advertising cookies and has no analytics switched on. This page will be updated if that changes.</p>
<h2>Photographs</h2><p>Whether photographs from your session may be shown publicly is something Eiman agrees with you directly.</p>
<h2>Your choices</h2><p>To see, correct or delete what you’ve sent, message <a href="${S.instagram.url}" target="_blank" rel="noopener">${S.instagram.handle}</a>.</p>`);
P.terms = legal('Terms & Conditions', 'Terms for using this website and sending an inquiry.', 'Terms', `<p class="draft">Draft for Eiman’s review before launch. Payment, cancellation, rescheduling and delivery terms are deliberately left out until she sets them.</p>
<h2>Inquiries</h2><p>Sending an inquiry is a request, not a booking. A date is reserved only when Eiman confirms it with you.</p>
<h2>Prices</h2><p>Listed prices are in US dollars: ${S.packages.map(p => `${priceOf(p)} for ${p.short}`).join(', ')}. Sessions of five hours or more are quoted individually. Travel is ${travel} depending on location.</p>
<h2>Session agreement</h2><p>The terms of your session are agreed with Eiman directly before it takes place.</p>
<h2>Photographs on this site</h2><p>Photographs and text belong to Captured by Eiman. Please ask before using them.</p>`);
P.accessibility = legal('Accessibility Statement', 'How this website is built to work for everyone.', 'Accessibility', `<p>This site should work for everyone who wants to remember something. It’s built toward the Web Content Accessibility Guidelines 2.2, level AA. That’s a goal we test against, not a guarantee of compliance.</p>
<h2>What’s in place</h2><ul><li>Everything can be reached and used with a keyboard, with a visible focus outline.</li><li>Photographs have descriptions, and decorative pictures are skipped by screen readers.</li><li>If your device asks for reduced motion, animations and automatic picture changes are switched off.</li><li>The homepage pictures can be paused.</li><li>Films never play by themselves, and have standard controls.</li><li>Text can be enlarged to 200% without losing content.</li></ul>
<h2>Tell us</h2><p>If something doesn’t work for you, message <a href="${S.instagram.url}" target="_blank" rel="noopener">${S.instagram.handle}</a> and say which page you were on. Session access needs are welcome in the inquiry form too.</p>`);

P['404'] = () => ({ tone: 'over', off: 1, title: 'Page not found | Captured by Eiman', desc: '', html: `<section class="nf"><div class="bleed">${img('bridge', { eager: 1 })}</div><div><h1>Some moments are <em>hard to find.</em></h1><p>This page is one of them.</p><div class="acts">${btn('', 'Return home', 'light')}${link('portfolio', 'Or wander the portfolio')}</div></div></section>` });

/* ---------- Brand ---------- */
P.brand = () => ({ tone: 'light', off: 1, title: 'Brand marks | Captured by Eiman', desc: '', html: `<section class="br band"><h1>The marks</h1><p class="drop">A proposed identity, waiting for Eiman’s approval. A signature for the name, a woven C and E for everything small, and a seal for the occasions in between.</p>
<div class="br-g">${[['wordmark-dark', 'Primary wordmark', 'a'], ['wordmark-light', 'On dark', 'a d'], ['monogram-dark', 'Woven CE monogram', ''], ['emblem-dark', 'Heirloom emblem', ''], ['wax-seal', 'Wax seal', ''], ['horizontal-dark', 'Horizontal, for navigation and email', 'a'], ['signature-light', 'Signature', 'a d'], ['watermark-light', 'Photograph watermark', 'a p'], ['favicon', 'Favicon', ''], ['emblem-light', 'Emblem on dark', 'd']].map(([f, t, c]) => `<figure class="${c}">${c.includes('p') ? img('stems', { alt: '' }) : ''}<div><img src="${asset(`brand/${f}.svg`)}" alt="${t}"></div><figcaption>${t}</figcaption></figure>`).join('')}</div>
<h2>Colors</h2><ul class="sw">${[['Heirloom Ivory', 'F8F5EF'], ['Warm Parchment', 'EFE8DD'], ['Soft Linen', 'E2D3C3'], ['Dusty Rose', 'B89A8D'], ['Vintage Olive', '75634E'], ['Espresso Brown', '49362E'], ['Film Black', '25231F']].map(([n, c]) => `<li><i style="background:#${c}"></i>${n}<span>#${c}</span></li>`).join('')}</ul></section>` });

/* ---------- Shell ---------- */
const navA = [['portfolio', 'Portfolio'], ['stories', 'Stories'], ['experience', 'Experience'], ['investment', 'Investment']];
const header = `<a class="skip" href="${env.static ? '#main' : '#main'}">Skip to content</a>
<header class="hd"><a class="logo" href="${href('')}" aria-label="Captured by Eiman, home">${G.horiz}</a><nav aria-label="Main">${navA.map(([p, t]) => `<a href="${href(p)}">${t}</a>`).join('')}</nav><a class="hd-b" href="${href('book')}">Inquire</a><button class="mn" type="button" aria-haspopup="dialog" aria-controls="menu"><span>Menu</span></button></header>
<dialog id="menu" class="menu" aria-label="Menu"><div class="menu-p" aria-hidden="true"></div><div class="menu-c"><button type="button" class="x" data-close>Close</button><nav aria-label="Full menu"><ul class="big">${cats.map(([k, c]) => `<li><a href="${href('portfolio/' + k)}" data-pic="${c.photo}">${c.name}</a></li>`).join('')}<li><a href="${href('portfolio')}" data-pic="bridge">The whole portfolio</a></li><li><a href="${href('films')}" data-pic="curtain">Mini films</a></li></ul><ul class="small">${[['about', 'Meet Eiman'], ['stories', 'Stories'], ['experience', 'The experience'], ['investment', 'Investment'], ...(S.show.kindWords ? [['kind-words', 'Kind words']] : []), ['faq', 'Questions'], ['contact', 'Contact'], ['book', 'Book your session'], ...(S.show.clientGallery ? [['client-gallery', 'Client gallery']] : [])].map(([p, t]) => `<li><a href="${href(p)}" data-pic="camera">${t}</a></li>`).join('')}</ul></nav><a class="menu-i" href="${S.instagram.url}" target="_blank" rel="noopener">${S.instagram.handle}</a></div></dialog>`;
const footer = `<footer class="ft"><div class="ft-w">${G.word}</div><div class="ft-g"><div class="ft-m">${G.mono}<p>${S.place}</p></div><nav aria-label="Photography"><h2>Photography</h2>${cats.map(([k, c]) => `<a href="${href('portfolio/' + k)}">${c.name}</a>`).join('')}<a href="${href('stories')}">Stories</a><a href="${href('films')}">Mini films</a></nav><nav aria-label="Your session"><h2>Your session</h2><a href="${href('experience')}">The experience</a><a href="${href('investment')}">Investment</a><a href="${href('faq')}">Questions</a><a href="${href('book')}">Book</a></nav><nav aria-label="Eiman"><h2>Eiman</h2><a href="${href('about')}">Meet Eiman</a>${S.show.kindWords ? `<a href="${href('kind-words')}">Kind words</a>` : ''}<a href="${href('contact')}">Contact</a><a href="${S.instagram.url}" target="_blank" rel="noopener">Instagram ${S.instagram.handle}</a>${S.email ? `<a href="mailto:${S.email}">${S.email}</a>` : ''}</nav></div><div class="ft-e"><p>The art of remembering.</p><nav aria-label="Legal"><a href="${href('privacy')}">Privacy</a><a href="${href('terms')}">Terms</a><a href="${href('accessibility')}">Accessibility</a></nav><p>Designed by SteepSites</p></div></footer>
<a class="stickb" href="${href('book')}">Inquire</a><dialog id="lb" class="lb" aria-label="Photograph viewer"></dialog><dialog id="fp" class="fp" aria-label="Film player"></dialog><div class="cur" aria-hidden="true"></div>`;
globalThis.SITE_PAGES = { P, header, footer, img, href, asset, money, pack, priceOf, travel, cats };
}
