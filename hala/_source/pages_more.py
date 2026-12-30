import json
from common import *
from content import *
from pages_main import page_hero, cine, crumbs, crumb_schema, PROPOSED

# =================================================================== EXPERIENCE
def experience():
    stages = ''.join(f'''<div class="stage" data-stage="{i}"><span class="stage-k">Stage {n}</span><h3>{t}</h3><p class="sline">{line}</p><p class="more">{more}</p></div>''' for i, (n, t, line, more) in enumerate(STAGES))
    nums = ''.join(f'<span class="{"on" if i == 0 else ""}">{n}</span>' for i, (n, *_r) in enumerate(STAGES))
    expect = [
        ('Personal attention', 'You will always know who you are speaking with and what happens next.'),
        ('A clear plan', 'Timings, preparation and responsibilities are shared ahead of the day.'),
        ('Calm on the morning', 'Styling is unhurried, so you can stay present with the people around you.'),
        ('Comfort that lasts', 'Your look is built to stay secure through prayer, embraces and celebration.'),
    ]
    ex = ''.join(f'<div class="pillar rv d{i % 3}" style="padding-top:34px"><span class="k" style="color:var(--taupe)">{i+1:02d}</span><h3 style="font-size:clamp(26px,2.4vw,34px)">{t}</h3><p style="color:var(--muted)">{d}</p></div>' for i, (t, d) in enumerate(expect))
    faq = [('How far in advance should I inquire?', 'As soon as your date is set. Wedding dates are limited and are only held once a booking is confirmed.'),
           ('Does an inquiry reserve my date?', 'No. Submitting an inquiry starts a conversation. Your date is reserved only once your booking is confirmed in writing.'),
           ('Can the experience be adapted?', 'Yes. Every wedding is different, and the journey is shaped around your events, timeline and needs.')]
    fq = ''.join(f'<details><summary>{q}<span class="acc-ic">{PLUS}</span></summary><p class="ans">{a}</p></details>' for q, a in faq)
    items = [('experience/', 'The Experience')]
    body = page_hero('The Hala Experience', 'A journey,|*beautifully considered.', 'From first message to final fold, every step is designed to feel personal, calm and clear. This is a proposed journey, ready to be shaped around your wedding.', [(None, 'The Experience')]) + f'''
<section class="section-tight"><div class="wrap"><div class="mask">{ph('Bride walking, veil trailing behind her', 'f5', ratio='21/9')}</div></div></section>
<section class="section on-dark"><div class="wrap story" data-story>
  <div class="story-pin">{eyebrow('Four stages', 'rv')}<h2 class="h-m split">{split_words('Discover. Curate.|*Refine. Become.')}</h2>
    <div class="story-num" aria-hidden="true">{nums}</div><div class="story-bar" aria-hidden="true"><i data-story-bar></i></div>
    <p class="note-proposed" data-preview-only>Proposed client journey, to be customized to Hala's actual process.</p></div>
  <div class="stages">{stages}</div>
</div></section>
<section class="section"><div class="wrap">
  {eyebrow('What to expect', 'rv')}<h2 class="h-l split" style="margin:22px 0 60px">{split_words('Luxury is|*feeling looked after.')}</h2>
  <div class="pillars" style="grid-template-columns:repeat(4,minmax(0,1fr));border-color:var(--line)">{ex}</div>
</div></section>
<section class="section on-silk"><div class="wrap cols2">
  <div>{eyebrow('Questions', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('Before you|*begin.')}</h2></div>
  <div class="faq rv d1">{fq}</div>
</div></section>
{cine('Your bridal journey|*begins here.', 'Share your date and your vision. We will take it from there, personally.', 'Begin Your Bridal Journey', BASE + 'inquire/')}
'''
    body = body.replace('grid-template-columns:repeat(4,minmax(0,1fr));border-color', 'border-color')  # 4 col handled below
    body = body.replace('<div class="pillars" style="border-color:var(--line)">', '<div class="pillars exp4" style="border-color:var(--line)">')
    return page('The Hala Experience | Bridal Styling Journey | DMV', 'Discover, curate, refine, become. The personal bridal veil and hijab styling journey with Hala, for brides in DC, Maryland and Virginia.', 'experience/', body, active='experience', schema=json.dumps(crumb_schema(items)))

# =================================================================== PORTFOLIO
def portfolio():
    counts = {c['slug']: sum(1 for p in PORTFOLIO if p[1] == c['slug']) for c in COLLECTIONS}
    fbtns = f'<button type="button" aria-pressed="true" data-filter="all">All Brides<sup>{len(PORTFOLIO)}</sup></button>' + ''.join(
        f'<button type="button" aria-pressed="false" data-filter="{c["slug"]}">{c["name"]}<sup>{counts[c["slug"]]}</sup></button>' for c in COLLECTIONS)
    cname = {c['slug']: c['name'] for c in COLLECTIONS}
    tiles = ''.join(f'''<button type="button" class="tile rv" data-lb="portfolio" data-cat="{c}" data-cap="{esc(t)}" aria-label="Open image: {esc(t)}">
  <span class="tile-meta">{cname[c]}</span>{ph(t, f, ratio=r, tag=cname[c])}</button>''' for t, c, f, r in PORTFOLIO)
    cards = ''.join(f'<a class="coll-card rv d{i % 3}" href="{BASE}portfolio/{c["slug"]}/">{ph(c["name"], c["fold"])}<h3>{c["name"]} {ARROW}</h3><p>{c["intro"]}</p></a>' for i, c in enumerate(COLLECTIONS))
    items = [('portfolio/', 'Portfolio')]
    body = page_hero('Portfolio', 'The brides|*of Hala.', 'An editorial record of veils, drapes and the moments in between. Filter by collection, or open any image to view it full screen.', [(None, 'Portfolio')],
                     '<p class="cg-note" data-preview-only>Placeholder frames only. Genuine client photography, with permission and photographer credits, replaces every frame before launch.</p>') + f'''
<section class="section-tight" style="padding-top:0"><div class="wrap">
  <div class="filters" role="toolbar" aria-label="Filter the portfolio">{fbtns}</div>
  <div class="masonry" data-masonry aria-live="polite">{tiles}</div>
</div></section>
<section class="section on-silk"><div class="wrap">
  <div class="svc-head"><div>{eyebrow('Collections', 'rv')}<h2 class="h-l split" style="margin-top:22px">{split_words('Six ways|*to wear a veil.')}</h2></div></div>
  <div class="coll-grid">{cards}</div>
</div></section>
{cine('Imagine yourself|*in the frame.', 'Every bride in this portfolio began with a single message.', 'Inquire About Your Date', BASE + 'inquire/')}
'''
    return page('Bridal Portfolio | Veil & Hijab Styling | Hala, DMV', 'Cathedral veils, lace detail, soft draping and structured hijab styling. The bridal portfolio of Hala, serving Washington DC, Maryland and Virginia.', 'portfolio/', body, active='portfolio', schema=json.dumps(crumb_schema(items)))

def collection(c):
    imgs = [p for p in PORTFOLIO if p[1] == c['slug']]
    tiles = ''.join(f'<button type="button" class="tile rv" data-lb="coll" data-cap="{esc(t)}" aria-label="Open image: {esc(t)}">{ph(t, f, ratio=r)}</button>' for t, _c, f, r in imgs)
    tiles += ''.join(f'<button type="button" class="tile rv" data-lb="coll" data-cap="{esc(t)}" aria-label="Open image: {esc(t)}">{ph(t, c["fold"], ratio=r)}</button>' for t, r in [('Detail of the styling', '1/1'), ('Portrait, natural light', '3/4'), ('Movement study', '4/5')])
    others = [o for o in COLLECTIONS if o['slug'] != c['slug']][:3]
    rel = ''.join(f'<a class="coll-card rv d{i}" href="{BASE}portfolio/{o["slug"]}/">{ph(o["name"], o["fold"])}<h3>{o["name"]} {ARROW}</h3></a>' for i, o in enumerate(others))
    items = [('portfolio/', 'Portfolio'), (f'portfolio/{c["slug"]}/', c['name'])]
    details = [('Veil', 'To be added'), ('Fabric and edge', 'To be added'), ('Wedding location', 'Optional'), ('Photographer', 'Credit to be added')]
    dl = ''.join(f'<div><dt>{k}</dt><dd class="fillv">{v}</dd></div>' for k, v in details)
    body = f'''
<section class="coll-hero">
  {ph(c['name'] + ', opening portrait', c['fold'], attrs='data-parallax="0.1"')}
  <div class="coll-hero-in">{crumbs([('portfolio/', 'Portfolio'), (None, c['name'])])}{eyebrow('Collection', 'rv')}<h1 class="split" style="margin-top:18px">{split_words(c['name'])}</h1></div>
</section>
<section class="section-tight"><div class="wrap cols2">
  <p class="h-s rv" style="font-style:italic">{c['intro']}</p>
  <dl class="details-grid rv d1">{dl}</dl>
</div></section>
<section class="section-tight" style="padding-top:0"><div class="wrap"><div class="masonry">{tiles}</div></div></section>
<section class="section on-silk"><div class="wrap">
  <div class="svc-head"><div>{eyebrow('Related inspiration', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('Continue|*exploring.')}</h2></div><a class="tlink rv" href="{BASE}portfolio/">Full portfolio {ARROW}</a></div>
  <div class="coll-grid">{rel}</div>
</div></section>
{cine('A look of|*your own.', 'Tell us about your dress, your venue and the feeling you want to carry down the aisle.', 'Inquire About Your Date', BASE + 'inquire/')}
'''
    return page(f'{c["name"]} | Bridal Portfolio | Hala', f'{c["intro"]} A collection from Hala, bridal veil and hijab styling in the DMV.', f'portfolio/{c["slug"]}/', body, active='portfolio', schema=json.dumps(crumb_schema(items)))

# =================================================================== JOURNAL
def journal():
    feat = ARTICLES[0]
    rest = ARTICLES[1:]
    cards = ''.join(f'''<a class="j-card rv d{i % 3}" href="{BASE}journal/{a["slug"]}/" data-cat="{a["cat"]}">{ph(a["title"], a["fold"])}
  <span class="j-meta"><span>{a["cat"]}</span><span>{a["read"]}</span></span><h3>{a["title"]}</h3><p>{a["dek"]}</p></a>''' for i, a in enumerate(rest))
    cards += ''.join(f'''<div class="j-card j-soon rv d{(i+len(rest)) % 3}">{ph(t, "f4")}<span class="j-meta"><span>{c}</span><span>In preparation</span></span><h3>{t}</h3></div>''' for i, (c, t) in enumerate(UPCOMING))
    items = [('journal/', 'Bridal Journal')]
    body = page_hero('Bridal Journal', 'Notes on|*bridal elegance.', 'Guidance, inspiration and quiet wisdom for modest brides planning their wedding look.', [(None, 'Bridal Journal')]) + f'''
<section class="section-tight" style="padding-top:0"><div class="wrap">
  <a class="j-feature" href="{BASE}journal/{feat["slug"]}/">
    <div class="mask">{ph(feat["title"], feat["fold"])}</div>
    <div style="display:flex;flex-direction:column;gap:20px"><span class="j-meta rv"><span>Featured</span><span>{feat["cat"]}</span><span>{feat["read"]}</span></span>
      <h2 class="h-m rv d1">{feat["title"]}</h2><p class="lead rv d2">{feat["dek"]}</p><span class="tlink rv d3" style="align-self:flex-start">Read the article {ARROW}</span></div>
  </a>
</div></section>
<section class="section-tight"><div class="wrap"><div class="rule" style="margin-bottom:60px"></div><div class="j-grid">{cards}</div></div></section>
{cine('From inspiration|*to your look.', 'When you are ready, share your vision and we will begin.', 'Begin Your Bridal Journey', BASE + 'inquire/')}
'''
    return page('Bridal Journal | Veil & Hijab Styling Advice | Hala', 'Advice on choosing a bridal veil, preparing for hijab styling, coordinating with your dress and Nikah styling, from Hala in the DMV.', 'journal/', body, active='journal', schema=json.dumps(crumb_schema(items)))

def article(a):
    parts = []
    for kind, text in a['body']:
        if kind == 'p': parts.append(f'<p>{text}</p>')
        elif kind == 'h2': parts.append(f'<h2>{text}</h2>')
        elif kind == 'quote': parts.append(f'<blockquote>{text}</blockquote>')
    others = [o for o in ARTICLES if o['slug'] != a['slug']][:3]
    rel = ''.join(f'<a class="j-card rv d{i}" href="{BASE}journal/{o["slug"]}/">{ph(o["title"], o["fold"])}<span class="j-meta"><span>{o["cat"]}</span><span>{o["read"]}</span></span><h3>{o["title"]}</h3></a>' for i, o in enumerate(others))
    items = [('journal/', 'Bridal Journal'), (f'journal/{a["slug"]}/', a['title'])]
    schema = json.dumps([{"@context": "https://schema.org", "@type": "Article", "headline": a['title'], "description": a['dek'],
                          "author": {"@type": "Organization", "name": "Hala Bridal Veil & Styling Atelier"},
                          "publisher": {"@type": "Organization", "name": "Hala Bridal Veil & Styling Atelier"},
                          "mainEntityOfPage": SITE + f'journal/{a["slug"]}/', "image": SITE + "assets/og-image.png", "articleSection": a['cat']}, crumb_schema(items)])
    body = f'''<div class="progress" data-progress aria-hidden="true"></div>
<article>
<header class="article-hero"><div class="wrap">
  {crumbs([('journal/', 'Bridal Journal'), (None, a['cat'])]).replace('class="crumbs"', 'class="crumbs" style="justify-content:center"')}
  <span class="j-meta rv" style="justify-content:center"><span>{a["cat"]}</span><span>{a["read"]}</span></span>
  <h1 class="split">{split_words(a["title"])}</h1>
  <p class="dek rv d2">{a["dek"]}</p>
</div></header>
<div class="wrap article-media"><div class="mask">{ph(a["title"] + ', editorial image', a["fold"])}</div></div>
<div class="wrap section-tight"><div class="prose" data-prose>{"".join(parts)}
  <div style="margin-top:50px">{signature('sig-sm', 'Hala')}</div></div></div>
</article>
<section class="section-tight on-silk"><div class="wrap">
  <div class="svc-head"><div>{eyebrow('Continue reading', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('From the|*journal.')}</h2></div><a class="tlink rv" href="{BASE}journal/">All articles {ARROW}</a></div>
  <div class="j-grid">{rel}</div>
</div></section>
{cine('Ready to begin|*your look?', 'Share your date, your dress and your inspiration.', 'Inquire About Your Date', BASE + 'inquire/')}
'''
    return page(f'{a["title"]} | Bridal Journal | Hala', a['dek'], f'journal/{a["slug"]}/', body, active='journal', schema=schema, og_type='article')

# =================================================================== INQUIRE
def vision_swatch(seed, apex):
    return f'<span class="swatch ph" aria-hidden="true" style="aspect-ratio:auto"><svg class="ph-art"><use href="#{seed}"/></svg></span>'

def inquire():
    def choice(name, value, title, desc='', typ='radio', sw=None, sm=False, extra=''):
        swh = vision_swatch(sw, None) if sw else ''
        d = f'<span>{desc}</span>' if desc else ''
        return f'<label class="choice{" sm" if sm else ""}"><input type="{typ}" name="{name}" value="{esc(value)}"{extra}><span class="card">{swh}<span class="tick" aria-hidden="true"></span><b>{title}</b>{d}</span></label>'
    events = ['Nikah', 'Wedding', 'Reception', 'Walima', 'Engagement', 'Multiple events']
    visions = [('Classic and timeless', 'Clean lines, soft ivory, effortless grace.', 'f1'), ('Romantic and soft', 'Flowing drapes and gentle movement.', 'f2'),
               ('Regal and dramatic', 'Long veils, presence and structure.', 'f5'), ('Modern and minimal', 'Pared back, precise and quietly striking.', 'f4'),
               ('Still discovering my style', 'We will explore it together.', 'f3')]
    svc_choices = ''.join(choice('services', s['name'], s['name'], typ='checkbox', sm=True, extra=f' data-slug="{s["slug"]}"') for s in SERVICES)
    veil_pref = ['Cathedral length', 'Chapel length', 'Fingertip', 'Elbow or shoulder', 'No veil', 'Not sure yet']
    contact = ['Email', 'Phone call', 'Text message', 'Instagram']
    # hidden form for Netlify detection (must mirror the live field names)
    hidden_fields = ['wedding_date', 'date_flexible', 'event_type', 'location', 'venue', 'vision', 'services', 'neckline', 'silhouette', 'veil_preference', 'own_accessories', 'preferences', 'full_name', 'email', 'phone', 'contact_method', 'instagram', 'source_page']
    hidden = ''.join(f'<input name="{n}">' for n in hidden_fields) + '<input type="file" name="inspiration_1"><input type="file" name="inspiration_2"><input type="file" name="inspiration_3">'
    body = f'''
<form name="hala-inquiry" data-netlify="true" netlify-honeypot="company" enctype="multipart/form-data" hidden><input name="company">{hidden}</form>
<div class="cg">
  <aside class="cg-side">{ph('Bride in soft veil, quiet portrait', 'f1')}
    <div class="cg-side-in">{eyebrow('Bridal inquiry', 'plain')}<h1>Your private<br><em>consultation</em><br>begins here.</h1></div></aside>
  <div class="cg-main">
    <div class="cg-prog" data-prog><div class="cg-steps" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="cg-count" aria-live="polite" data-count>Step 1 of 6</span></div>
    <form class="cg-form" id="cg" novalidate>
      <input class="hp" type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">

      <section class="step on" data-step="1" aria-labelledby="s1">
        <div class="step-h"><p class="eyebrow">01 · Your celebration</p><h2 id="s1">Tell us about<br><em>your day.</em></h2></div>
        <div class="fgrid">
          <div class="field"><label for="f-date">Wedding date</label><input id="f-date" type="date" name="wedding_date" required><span class="err" data-err></span></div>
          <div class="field" style="justify-content:flex-end"><label class="switch"><input type="checkbox" name="date_flexible" value="Yes"> My date is flexible</label></div>
          <fieldset class="field full"><legend>Event type</legend><div class="cards sm" style="margin-top:10px">{''.join(choice('event_type', e, e, sm=True) for e in events)}</div><span class="err" data-err></span></fieldset>
          <div class="field"><label for="f-loc">Wedding location</label><input id="f-loc" name="location" placeholder="City and state" autocomplete="address-level2" required><span class="err" data-err></span></div>
          <div class="field"><label for="f-venue">Venue <span class="opt">(if known)</span></label><input id="f-venue" name="venue"></div>
        </div>
      </section>

      <section class="step" data-step="2" aria-labelledby="s2">
        <div class="step-h"><p class="eyebrow">02 · Your bridal vision</p><h2 id="s2">How do you want<br><em>to feel?</em></h2><p>Choose the direction closest to your heart. There is no wrong answer.</p></div>
        <fieldset class="field"><legend class="sr-only">Bridal vision</legend><div class="cards">{''.join(choice('vision', v, v, d, sw=sw) for v, d, sw in visions)}</div><span class="err" data-err></span></fieldset>
      </section>

      <section class="step" data-step="3" aria-labelledby="s3">
        <div class="step-h"><p class="eyebrow">03 · Your styling needs</p><h2 id="s3">What would you<br><em>like help with?</em></h2><p>Select all that apply. We will confirm what fits your day.</p></div>
        <fieldset class="field"><legend class="sr-only">Styling services</legend><div class="cards sm">{svc_choices}</div><span class="err" data-err></span></fieldset>
      </section>

      <section class="step" data-step="4" aria-labelledby="s4">
        <div class="step-h"><p class="eyebrow">04 · Your bridal details</p><h2 id="s4">The details<br><em>that matter.</em></h2></div>
        <div class="fgrid">
          <div class="field"><label for="f-neck">Dress neckline <span class="opt">(optional)</span></label><select id="f-neck" name="neckline"><option value="">Select</option><option>High neck</option><option>Bateau</option><option>Sweetheart with cover</option><option>Square</option><option>V neck with cover</option><option>Not sure yet</option></select></div>
          <div class="field"><label for="f-sil">Dress silhouette <span class="opt">(optional)</span></label><select id="f-sil" name="silhouette"><option value="">Select</option><option>Ball gown</option><option>A line</option><option>Mermaid or trumpet</option><option>Sheath or column</option><option>Not sure yet</option></select></div>
          <fieldset class="field full"><legend>Veil preference</legend><div class="cards sm" style="margin-top:10px">{''.join(choice('veil_preference', v, v, sm=True) for v in veil_pref)}</div></fieldset>
          <div class="field full"><label for="f-own">Existing veil or accessories <span class="opt">(optional)</span></label><input id="f-own" name="own_accessories" placeholder="For example, a family veil or a headpiece you love"></div>
          <div class="field full"><span class="glabel">Inspiration images <span class="opt">(optional, up to 3)</span></span>
            <div class="upl"><label class="btn btn-ghost" style="cursor:pointer"><input type="file" accept="image/*" multiple data-upload class="sr-only">Add images</label><span class="cg-note" style="margin:0">Images are resized on your device before sending.</span><div class="upl-thumbs" data-thumbs></div></div></div>
          <div class="field full"><label for="f-pref">Anything else we should know? <span class="opt">(optional)</span></label><textarea id="f-pref" name="preferences" placeholder="Comfort, timings, modesty considerations, colors"></textarea></div>
        </div>
      </section>

      <section class="step" data-step="5" aria-labelledby="s5">
        <div class="step-h"><p class="eyebrow">05 · Your details</p><h2 id="s5">How can we<br><em>reach you?</em></h2></div>
        <div class="fgrid">
          <div class="field full"><label for="f-name">Full name</label><input id="f-name" name="full_name" autocomplete="name" required><span class="err" data-err></span></div>
          <div class="field"><label for="f-email">Email address</label><input id="f-email" type="email" name="email" autocomplete="email" required><span class="err" data-err></span></div>
          <div class="field"><label for="f-phone">Phone number</label><input id="f-phone" type="tel" name="phone" autocomplete="tel" required><span class="err" data-err></span></div>
          <fieldset class="field full"><legend>Preferred contact method</legend><div class="cards sm" style="margin-top:10px">{''.join(choice('contact_method', c, c, sm=True) for c in contact)}</div><span class="err" data-err></span></fieldset>
          <div class="field full"><label for="f-ig">Instagram handle <span class="opt">(optional)</span></label><input id="f-ig" name="instagram" placeholder="@yourname"></div>
        </div>
      </section>

      <section class="step" data-step="6" aria-labelledby="s6">
        <div class="step-h"><p class="eyebrow">06 · Review</p><h2 id="s6">Your inquiry,<br><em>at a glance.</em></h2><p>Check everything is right. You can edit any answer.</p></div>
        <dl class="review" data-review></dl>
        <p class="cg-note">Submitting an inquiry does not confirm availability or reserve your wedding date. Hala will reply personally.</p>
        <div class="form-error" role="alert" data-form-error></div>
      </section>

      <div class="cg-nav"><button type="button" class="back" data-back hidden>{ARROW} Back</button><span></span>
        <button type="button" class="btn btn-solid magnetic" data-next><span>Continue</span>{ARROW}</button>
        <button type="submit" class="btn btn-solid magnetic" data-submit hidden><span>Send My Bridal Inquiry</span>{ARROW}</button></div>
    </form>
    <div class="confirm" data-confirm tabindex="-1" aria-live="polite">
      {signature('sig-sm', 'Hala')}
      <h2>Your bridal journey<br><em>begins here.</em></h2>
      <p class="lead">Thank you for sharing your vision. Your inquiry has been received, and we look forward to connecting with you.</p>
      <p class="notice">Your inquiry does not confirm availability or reserve your wedding date. Hala will be in touch personally.</p>
      <div class="btn-row"><a class="btn btn-ghost" href="{BASE}portfolio/"><span>Explore the portfolio</span></a><a class="btn btn-ghost" href="{BASE}journal/"><span>Read the journal</span></a></div>
    </div>
  </div>
</div>
'''
    return (head('Inquire | Begin Your Bridal Journey | Hala', 'Share your wedding date and bridal vision with Hala. A private, step by step bridal inquiry for brides in DC, Maryland, Virginia and beyond.', 'inquire/') +
            '<body class="concierge-page">' + symbols_block() + header('inquire') + f'<main id="main">{body}</main>' + PREVIEW_BAR +
            f'<script src="{BASE}assets/config.js?v={VERSION}"></script><script src="{BASE}assets/app.js?v={VERSION}" defer></script><script src="{BASE}assets/inquire.js?v={VERSION}" defer></script></body></html>')

# =================================================================== APP SHELLS
def app_shell(path, title, rid, script, label):
    return (head(title, label, path) + f'<body class="app">' + symbols_block() +
            f'<a class="skip" href="#{rid}">Skip to content</a>'
            f'<div class="demo-bar" role="note"><span><b>Demo</b>Sample data only. Sign in, payments and messaging are not connected yet.</span><a href="{BASE}">Back to the website</a></div>'
            f'<template id="sig-tpl">{signature("nav-sig", "Hala")}</template>'
            f'<template id="ph-tpl">{ph("Inspiration image", "f2", "no-cap")}</template>'
            f'<main id="{rid}"><noscript><p style="padding:40px">This area needs JavaScript.</p></noscript></main>'
            f'<div class="toast" role="status" aria-live="polite" data-toast></div>'
            f'<script src="{BASE}assets/config.js?v={VERSION}"></script><script src="{BASE}assets/{script}?v={VERSION}" defer></script></body></html>')

# =================================================================== BRAND
def brand():
    sw = [('Porcelain Ivory', '#FAF8F4'), ('Warm Silk', '#F0EAE1'), ('Champagne', '#D4C2AA'), ('Muted Taupe', '#A99A8B'), ('Espresso', '#332A25'), ('Soft Charcoal', '#211F1D')]
    swh = ''.join(f'<div class="swatch-c rv d{i % 3}"><i style="background:{h}"></i><b>{n}</b><span>{h}</span></div>' for i, (n, h) in enumerate(sw))
    tiles = [
        ('', signature('sig', ''), 'Signature wordmark'), ('dk', signature('sig', ''), 'Signature, dark'),
        ('sk', wordmark_serif(), 'Editorial serif wordmark'), ('', monogram('mono'), 'H monogram'),
        ('dk', emblem('emblem', 'b1'), 'Atelier emblem'), ('sk', f'<img src="{BASE}assets/favicon.svg" alt="" style="width:96px">', 'Favicon'),
    ]
    th = ''.join(f'<div class="logo-tile {c} rv d{i % 3}">{svg}<span class="lt">{t}</span></div>' for i, (c, svg, t) in enumerate(tiles))
    body = page_hero('Brand system', 'The Hala|*identity.', 'A refined logo system built around a handwritten signature, with an editorial serif, a monogram and an atelier emblem for every scale.', [(None, 'Brand system')],
                     '<p class="cg-note">The signature is a placeholder drawn in a script typeface. It will be redrawn from Hala\'s original handwritten wordmark once her file is supplied.</p>') + f'''
<section class="section-tight" style="padding-top:0"><div class="wrap"><div class="logo-grid">{th}</div></div></section>
<section class="section on-silk"><div class="wrap">
  {eyebrow('Palette', 'rv')}<h2 class="h-m split" style="margin:22px 0 50px">{split_words('Warm, quiet,|*couture.')}</h2>
  <div class="swatches">{swh}</div>
</div></section>
<section class="section"><div class="wrap cols2">
  <div>{eyebrow('Typography', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('Editorial|*by nature.')}</h2></div>
  <div style="display:flex;flex-direction:column;gap:34px">
    <div class="rv"><p class="label">Display · Cormorant Garamond</p><p style="font-family:var(--serif);font-size:clamp(44px,5vw,80px);line-height:1;font-weight:300">Elegance, <em>in every fold.</em></p></div>
    <div class="rv d1"><p class="label">Body · Manrope</p><p class="lead" style="max-width:none">A personalized bridal veil and hijab styling experience, thoughtfully designed to honor your beauty.</p></div>
    <div class="rv d2"><p class="label">Signature accent</p>{signature('sig-sm', '')}</div>
    <div class="rv d3"><p class="label">Messaging</p><ul class="list-num" style="margin-top:12px"><li>Elegance, in every fold.</li><li>The finishing touch to your forever.</li><li>Beautifully veiled. Uniquely you.</li><li>An artful approach to bridal modesty.</li><li>For the moments that become memories.</li></ul></div>
  </div>
</div></section>
'''
    return page('Brand System | Hala', 'The Hala logo system, palette and typography.', 'brand/', body)

# =================================================================== LEGAL
LEGAL = {
 'privacy': ('Privacy Policy', [
   ('What we collect', 'When you send an inquiry we collect the details you choose to share: your name, email, phone number, Instagram handle, wedding date, location and venue, styling preferences and any inspiration images you upload.'),
   ('How we use it', 'Your details are used only to reply to your inquiry, plan your bridal styling and manage a booking if you choose to make one. We never sell your information.'),
   ('Where it is stored', '[To confirm at launch: the form and database provider, where data is stored and how long it is kept.]'),
   ('Your choices', 'You can ask to see, correct or delete your information at any time by contacting us at [EMAIL].'),
   ('Analytics', '[To confirm at launch: whether analytics or cookies are used, and how to opt out.]'),
 ]),
 'terms': ('Terms', [
   ('Inquiries', 'Submitting an inquiry does not confirm availability or reserve a date. A date is reserved only when a booking is confirmed in writing.'),
   ('Bookings and deposits', '[To be supplied by Hala: deposit amount, payment schedule, cancellation and rescheduling terms.]'),
   ('Travel', 'Travel outside Washington DC, Maryland and Virginia is arranged individually and confirmed in writing.'),
   ('Imagery', 'Photographs on this website are shared with permission. Please do not reuse them without consent.'),
 ]),
 'accessibility': ('Accessibility', [
   ('Our commitment', 'We want every bride to be able to explore this website and send an inquiry with ease. The site is designed with the Web Content Accessibility Guidelines 2.2 at level AA as its target.'),
   ('What we have done', 'Keyboard navigation throughout, visible focus states, descriptive labels on every form field, accessible galleries and dialogs, text alternatives for images and support for reduced motion settings.'),
   ('Tell us', 'If anything on this website is difficult to use, please let us know through Instagram at @halaveildesigner or at [EMAIL] and we will help.'),
 ]),
}

def legal(key):
    title, secs = LEGAL[key]
    s = ''.join(f'<h2>{h}</h2><p>{p}</p>' for h, p in secs)
    body = page_hero('Policies', title, 'Last updated [DATE]. Draft for review before launch.', [(None, title)]) + f'<section class="section-tight" style="padding-top:0"><div class="wrap"><div class="legal">{s}</div></div></section>'
    return page(f'{title} | Hala', f'{title} for Hala Bridal Veil & Styling Atelier.', f'{key}/', body)

def not_found():
    body = f'<section class="nf"><div style="display:flex;flex-direction:column;align-items:center;gap:26px">{signature("sig-sm", "Hala")}<h1 class="h-l">This page has<br><em>slipped away.</em></h1><p class="lead">The page you were looking for could not be found.</p><a class="btn btn-solid" href="{BASE}"><span>Return home</span>{ARROW}</a></div></section>'
    return page('Page not found | Hala', 'This page could not be found.', '404.html', body)
