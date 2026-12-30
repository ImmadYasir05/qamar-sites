import json
from common import *
from content import *

PROPOSED = '<span class="tag-proposed" data-preview-only>Proposed</span>'

def biz_schema():
    return json.dumps({
        "@context": "https://schema.org", "@type": "ProfessionalService",
        "name": "Hala Bridal Veil & Styling Atelier", "alternateName": "Hala Veil Designer",
        "description": "Bridal veil and hijab styling for brides in Washington DC, Maryland, Virginia and beyond.",
        "url": SITE, "image": SITE + "assets/og-image.png", "logo": SITE + "assets/apple-touch-icon.png",
        "sameAs": [IG_URL],
        "areaServed": [{"@type": "City", "name": "Washington, DC"}, {"@type": "State", "name": "Maryland"}, {"@type": "State", "name": "Virginia"}],
        "knowsAbout": ["Bridal hijab styling", "Bridal veil styling", "Modest bridal styling", "Nikah styling"],
    })

def crumbs(items):
    out = [f'<a href="{BASE}">Hala</a>']
    for href, label in items:
        out.append('<span aria-hidden="true">/</span>')
        out.append(f'<a href="{BASE}{href}">{label}</a>' if href else f'<span aria-current="page">{label}</span>')
    return f'<nav class="crumbs" aria-label="Breadcrumb">{"".join(out)}</nav>'

def crumb_schema(items):
    lst = [{"@type": "ListItem", "position": 1, "name": "Hala", "item": SITE}]
    for i, (href, label) in enumerate(items):
        lst.append({"@type": "ListItem", "position": i+2, "name": label, "item": SITE + href})
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": lst}

def page_hero(eyebrow_t, h1, lead, crumb_items=None, extra=''):
    c = crumbs(crumb_items) if crumb_items else ''
    return f'''<section class="phero"><div class="wrap">{c}
  <div class="phero-grid"><div>{eyebrow(eyebrow_t, 'rv')}<h1 class="split" style="margin-top:26px">{split_words(h1)}</h1></div>
  <div class="phero-side" style="display:flex;flex-direction:column;gap:26px"><p class="lead rv d2">{lead}</p>{extra}</div></div>
</div></section>'''

def cine(headline, text, cta_label, cta_href, shot='Full length bride, veil caught in evening light', fold='f5'):
    return f'''<section class="cine" aria-labelledby="cine-h">
  {ph(shot, fold, 'dark', attrs='data-parallax="0.12"')}
  <div class="cine-in">{eyebrow('Inquire', 'plain rv')}<h2 id="cine-h" class="h-l split">{split_words(headline)}</h2><p class="rv d2">{text}</p><a class="btn btn-light magnetic rv d3" href="{cta_href}"><span>{cta_label}</span>{ARROW}</a></div>
</section>'''

# =================================================================== HOME
def home():
    svc_rows = ''.join(f'''<article class="svc-row rv">
  <span class="svc-n">{s["n"]}</span>
  <div><h3><a href="{BASE}services/{s["slug"]}/">{s["name"]}</a>{PROPOSED}</h3>
    <div class="svc-actions"><a class="tlink" href="{BASE}services/{s["slug"]}/">Discover {ARROW}</a><a class="tlink" href="{BASE}inquire/?service={s["slug"]}">Inquire {ARROW}</a></div></div>
  <p class="svc-desc">{s["short"]}</p>
  <div class="svc-media">{ph(s["shots"][0], s["fold"])}</div>
</article>''' for s in SERVICES if s['home'])

    tiles = ''.join(f'''<button type="button" class="tile rv{' d'+str(i%3) if i%3 else ''}" data-lb="featured" data-cap="{esc(c)}" aria-label="Open image: {esc(c)}">
  <span class="tile-meta">{i+1:02d}</span>{ph(c, f, ratio=r, tag=cat)}</button>''' for i, (c, cat, f, r) in enumerate(FEATURED))

    stages = ''.join(f'''<div class="stage" data-stage="{i}"><span class="stage-k">Stage {n}</span><h3>{t}</h3><p class="sline">{line}</p><p class="more">{more}</p></div>''' for i, (n, t, line, more) in enumerate(STAGES))
    nums = ''.join(f'<span class="{"on" if i == 0 else ""}">{n}</span>' for i, (n, *_r) in enumerate(STAGES))

    areas = ''.join(f'<li><b>{a}</b><span>{d}</span></li>' for a, d in AREAS)

    body = f'''
<section class="hero" aria-labelledby="hero-h">
  <div class="hero-media" data-parallax="0.18">{veil_hero_svg()}</div>
  <p class="hero-loc rv">Washington DC · Maryland · Virginia · Beyond</p>
  <p class="hero-film" data-preview-only>Hero film to come: Hala's bride in a cathedral veil, soft natural light</p>
  <div class="hero-in">
    <h1 id="hero-h" class="split" style="--d:600ms">{split_words('Elegance,|*in every fold.')}</h1>
    <div class="hero-copy">
      <p class="lead rv d3">A personalized bridal veil and hijab styling experience, thoughtfully designed to honor your beauty, individuality and most meaningful moments.</p>
      <div class="btn-row rv d4"><a class="btn btn-solid magnetic" href="{BASE}inquire/"><span>Begin Your Bridal Journey</span>{ARROW}</a><a class="btn btn-ghost magnetic" href="{BASE}atelier/"><span>Explore the Atelier</span></a></div>
    </div>
  </div>
  <span class="scroll-cue" aria-hidden="true"></span>
</section>

<section class="section" aria-labelledby="intro-h"><div class="wrap intro">
  <div class="intro-media"><div class="mask">{ph('Intimate bridal portrait, veil framing the face', 'f1')}</div><span class="frame" aria-hidden="true"></span></div>
  <div class="intro-text">
    {eyebrow('The Hala approach', 'rv')}
    <h2 id="intro-h" class="h-m split">{split_words('More than a veil.|*A moment, preserved.')}</h2>
    <p class="rv d1">Bridal styling is not about following a trend. It is about creating a look that feels authentically yours: comfortable enough to forget about, beautiful enough to remember forever, and coordinated with every detail of the wedding you have imagined.</p>
    <p class="rv d2">From the first conversation to the final fold, every choice is made with you in mind. Your features, your dress, your faith and the way you want to feel as you walk toward your forever.</p>
    <div class="rv d3">{signature('sig-sm', 'Hala')}</div>
  </div>
</div></section>

<section class="section on-silk" aria-labelledby="svc-h"><div class="wrap">
  <div class="svc-head"><div>{eyebrow('Signature services', 'rv')}<h2 id="svc-h" class="h-l split" style="margin-top:22px">{split_words('The art of|*the finishing touch.')}</h2></div>
  <a class="tlink rv" href="{BASE}services/">All bridal services {ARROW}</a></div>
  <div class="svc-list">{svc_rows}</div>
</div></section>

<section class="section" aria-labelledby="port-h"><div class="wrap">
  <div class="svc-head"><div>{eyebrow('Featured brides', 'rv')}<h2 id="port-h" class="h-l split" style="margin-top:22px">{split_words('Beautifully veiled.|*Uniquely you.')}</h2></div>
  <a class="tlink rv" href="{BASE}portfolio/">View the portfolio {ARROW}</a></div>
  <div class="masonry">{tiles}</div>
  <p class="cg-note" data-preview-only>Every image above is a placeholder. Hala's own bridal photography replaces them before launch.</p>
</div></section>

<section class="section on-dark" aria-labelledby="exp-h"><div class="wrap story" data-story>
  <div class="story-pin">{eyebrow('The Hala Experience', 'rv')}<h2 id="exp-h" class="h-m split">{split_words('Four quiet steps|*to your bridal look.')}</h2>
    <div class="story-num" aria-hidden="true">{nums}</div><div class="story-bar" aria-hidden="true"><i data-story-bar></i></div>
    <p class="note-proposed" data-preview-only>A proposed client journey, ready to be shaped around Hala's own process.</p>
    <a class="tlink" href="{BASE}experience/" style="align-self:flex-start;color:var(--champ)">The full experience {ARROW}</a></div>
  <div class="stages">{stages}</div>
</div></section>

<section class="section" aria-labelledby="testi-h"><div class="wrap testi">
  {eyebrow('Kind words', 'plain rv')}
  <h2 id="testi-h" class="sr-only">Bridal testimonials</h2>
  <div class="qmark rv" aria-hidden="true">&ldquo;</div>
  <div data-testimonials><p class="testi-q rv">For the moments that become <em>memories.</em></p>
  <p class="testi-empty rv d2" data-preview-only>This space is reserved for genuine reviews from Hala's brides. Nothing here is invented: reviews, names and wedding details appear only once Hala shares them with permission.</p></div>
</div></section>

<section class="section on-silk" aria-labelledby="area-h"><div class="wrap areas">
  <div>{eyebrow('Service areas', 'rv')}<h2 id="area-h" class="h-l split" style="margin:22px 0 40px">{split_words('Wherever your|*forever begins.')}</h2>
    <ul class="area-list rv d1">{areas}</ul>
    <p class="cg-note rv d2">Travel arrangements are confirmed individually for every wedding.</p></div>
  <div class="map rv d2" aria-hidden="true">{dmv_map()}</div>
</div></section>

{cine('Every bride deserves|*to feel extraordinary.', 'Your wedding day is uniquely yours. Let&rsquo;s create a bridal look that reflects it.', 'Inquire About Your Date', BASE + 'inquire/')}
'''
    return page('Hala | Bridal Veil & Hijab Styling Atelier in DC, Maryland & Virginia',
                'Hala is a bridal veil and hijab styling atelier for modest brides in Washington DC, Maryland, Virginia and beyond. Elegance, in every fold.',
                '', body, schema=biz_schema(), body_cls='on-hero', with_loader=True)

def dmv_map():
    # Abstract, typographic map of the region. Not to scale.
    return '''<svg viewBox="0 0 500 500">
  <circle cx="250" cy="250" r="230" fill="none" stroke="#D4C2AA" stroke-opacity=".5"/>
  <circle cx="250" cy="250" r="160" fill="none" stroke="#D4C2AA" stroke-opacity=".35" stroke-dasharray="2 6"/>
  <path d="M40,150 C120,170 170,215 215,245 C250,268 268,300 300,340 C330,378 360,410 420,470" fill="none" stroke="#A99A8B" stroke-width="1.2" stroke-opacity=".7"/>
  <text x="300" y="400" transform="rotate(48 300 400)" style="font-size:9px">POTOMAC</text>
  <circle class="ring pulse" cx="238" cy="252" r="26"/>
  <circle cx="238" cy="252" r="5" fill="#332A25"/>
  <text class="big" x="252" y="246">Washington</text><text x="254" y="266">DC</text>
  <circle cx="318" cy="150" r="3.5" fill="#A99A8B"/><text class="big" x="330" y="146">Maryland</text><text x="332" y="166">MD</text>
  <circle cx="140" cy="330" r="3.5" fill="#A99A8B"/><text class="big" x="62" y="364">Virginia</text><text x="64" y="384">VA</text>
  <path d="M420,90 l30,-30 M450,60 h-18 M450,60 v18" stroke="#A99A8B" fill="none"/><text x="350" y="56">BEYOND</text>
</svg>'''

# =================================================================== ATELIER
def atelier():
    pillars = [
        ('i.', 'Modest elegance', 'Modesty and elegance are never in tension. Every look is designed to honor your faith and your comfort while feeling unmistakably bridal.'),
        ('ii.', 'Attention to detail', 'The angle of a pin, the weight of a fold, the way a veil settles as you turn. Small decisions, made carefully, are what make a look feel effortless.'),
        ('iii.', 'Your individuality', 'No two brides are styled the same. Your features, your dress and your story shape a look that could only ever be yours.'),
    ]
    p_html = ''.join(f'<div class="pillar rv d{i}"><span class="k">{k}</span><h3>{t}</h3><p>{d}</p></div>' for i, (k, t, d) in enumerate(pillars))
    items = [('atelier/', 'The Atelier')]
    body = page_hero('The Atelier', 'The hands|*behind the fold.', 'An atelier devoted to one moment: the finishing touch that turns a bridal look into a memory.', [(None, 'The Atelier')]) + f'''
<section class="section-tight"><div class="wrap founder">
  <div class="mask">{ph('Portrait of Hala in the atelier', 'f3', ratio='3/4')}</div>
  <div class="founder-text">
    {eyebrow('Meet Hala', 'rv')}
    <h2 class="h-m split">{split_words('A designer, a stylist|*and a quiet presence.')}</h2>
    <span class="fill rv d1" data-preview-only><b>Founder introduction</b>Hala's own words about who she is, how she began and what she loves about bridal styling. To be supplied by Hala. Nothing about her background, training or experience has been assumed.</span>
    <p class="rv d2" style="color:var(--muted)">Hala works with brides who want their veil and hijab to feel like a natural extension of who they are. Her approach is calm, attentive and personal, so that the morning of the wedding feels as considered as the moment itself.</p>
    <span class="fill rv d3" data-preview-only><b>Credentials and experience</b>Optional. Add only verified details such as years styling, training or notable features.</span>
    <div class="rv d3">{signature('sig-sm', 'Hala')}</div>
  </div>
</div></section>

<section class="section on-dark"><div class="wrap">
  {eyebrow('The philosophy', 'rv')}
  <h2 class="h-l split" style="margin:22px 0 clamp(48px,6vw,90px)">{split_words('Three principles,|*in every look.')}</h2>
  <div class="pillars">{p_html}</div>
</div></section>

<section class="section"><div class="wrap">
  <div class="svc-head"><div>{eyebrow('Behind the scenes', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('The work|*no one sees.')}</h2></div>
  <p class="lead rv">Steaming tulle at dawn, testing pins against silk, the last look in the mirror. The quiet rituals that make the day feel easy.</p></div>
  <div class="bts">
    <div class="a rv">{ph('Veils steamed and waiting on the rail', 'f2', ratio='4/5')}</div>
    <div class="b rv d1">{ph('Pins, combs and fabric swatches', 'f6', ratio='5/4')}</div>
    <div class="c rv d2">{ph('Hands setting the final fold', 'f3', ratio='1/1')}</div>
    <div class="d rv d3">{ph('Bride and stylist in the mirror', 'f1', ratio='3/4')}</div>
  </div>
</div></section>

<section class="section on-silk"><div class="wrap">
  {eyebrow('A personal styling philosophy', 'rv')}
  <p class="bigquote rv" style="margin-top:34px">&ldquo;A bride should never feel styled. She should feel <em>like herself, on the most beautiful day of her life.</em>&rdquo;</p>
  <p class="cg-note rv d1" data-preview-only>Draft line for Hala to approve or replace with her own words.</p>
</div></section>

<section class="section"><div class="wrap" style="max-width:860px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:28px">
  {eyebrow('A note from the atelier', 'plain rv')}
  <p class="h-s rv" style="font-style:italic">Thank you for considering Hala for your wedding. Whatever you are dreaming of, I would be honored to help you bring it to life, one fold at a time.</p>
  <div class="rv d2">{signature('sig-sm', 'Hala')}</div>
  <a class="btn btn-solid magnetic rv d3" href="{BASE}inquire/"><span>Begin Your Bridal Journey</span>{ARROW}</a>
</div></section>
'''
    return page('The Atelier | Hala Bridal Veil & Hijab Stylist, DMV', 'Meet Hala, a bridal veil designer and hijab stylist for modest brides across Washington DC, Maryland and Virginia, and the philosophy behind every look.', 'atelier/', body, active='atelier', schema=json.dumps(crumb_schema(items)))

# =================================================================== SERVICES
def services():
    accs = ''.join(f'''<details class="acc rv"{' open' if i == 0 else ''}>
  <summary><span class="svc-n">{s["n"]}</span><h3>{s["name"]}{PROPOSED}</h3><span class="acc-ic">{PLUS}</span></summary>
  <div class="acc-body"><div class="copy"><p>{s["overview"]}</p>
    <p class="pricing-note"><b data-price="{s["slug"]}">Personalized quotation</b><span>Shared after your inquiry</span></p>
    <div class="btn-row"><a class="btn btn-solid" href="{BASE}services/{s["slug"]}/"><span>Explore the service</span>{ARROW}</a><a class="btn btn-ghost" href="{BASE}inquire/?service={s["slug"]}"><span>Check availability</span></a></div></div>
    {ph(s["shots"][0], s["fold"])}</div>
</details>''' for i, s in enumerate(SERVICES))
    items = [('services/', 'Bridal Services')]
    body = page_hero('Bridal services', 'Styled with|*intention.', 'Every service is shaped around you, your dress and the moments that matter most. Pricing is personal, and shared with care once your vision is known.', [(None, 'Bridal Services')],
                     '<p class="cg-note" data-preview-only>Services marked Proposed are suggestions until Hala confirms what she offers. Only confirmed services are published at launch.</p>') + f'''
<section class="section-tight" style="padding-top:0"><div class="wrap"><div class="svc-acc">{accs}</div></div></section>
{cine('Not sure where|*to begin?', 'Most brides start with a consultation. Share your date and your vision, and we will guide you from there.', 'Begin Your Bridal Journey', BASE + 'inquire/', 'Consultation, inspiration laid on linen', 'f3')}
'''
    return page('Bridal Services | Hijab & Veil Styling in DC, MD & VA | Hala', 'Bridal hijab styling, veil styling, consultations, trials, Nikah and wedding day styling for modest brides in Washington DC, Maryland and Virginia.', 'services/', body, active='services', schema=json.dumps(crumb_schema(items)))

def service_detail(s):
    inc = ''.join(f'<li>{x}</li>' for x in s['includes'])
    prep = ''.join(f'<li>{x}</li>' for x in s['prep'])
    faq = ''.join(f'<details><summary>{q}<span class="acc-ic">{PLUS}</span></summary><p class="ans">{a}</p></details>' for q, a in s['faq'])
    shots = s['shots'] + ['Styling detail, close up', 'Finished look, full length']
    insp = ''.join(f'<div class="rv d{i}">{ph(t, ["f1","f2","f6"][i % 3])}</div>' for i, t in enumerate(shots[:3]))
    related = [c for c in COLLECTIONS][:3]
    rel = ''.join(f'<a class="coll-card rv d{i}" href="{BASE}portfolio/{c["slug"]}/">{ph(c["name"], c["fold"])}<h3>{c["name"]} {ARROW}</h3></a>' for i, c in enumerate(related))
    items = [('services/', 'Bridal Services'), (f'services/{s["slug"]}/', s['name'])]
    schema = json.dumps([{"@context": "https://schema.org", "@type": "Service", "name": s['name'], "serviceType": s['name'], "description": s['overview'],
                          "provider": {"@type": "ProfessionalService", "name": "Hala Bridal Veil & Styling Atelier", "url": SITE},
                          "areaServed": ["Washington, DC", "Maryland", "Virginia"]}, crumb_schema(items)])
    body = f'''
<section class="sd-hero">
  <div class="sd-hero-text">{crumbs([('services/', 'Bridal Services'), (None, s['name'])])}
    {eyebrow('Service ' + s['n'], 'rv')}<h1 class="split">{split_words(s['name'])}</h1>{PROPOSED}
    <p class="lead rv d2">{s['short']}</p>
    <div class="btn-row rv d3"><a class="btn btn-solid magnetic" href="{BASE}inquire/?service={s['slug']}"><span>Check your date</span>{ARROW}</a></div></div>
  <div class="mask">{ph(s['shots'][0], s['fold'])}</div>
</section>
<section class="section"><div class="wrap cols2">
  <div>{eyebrow('Overview', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('About this|*experience.')}</h2></div>
  <div style="display:flex;flex-direction:column;gap:26px"><p class="lead rv" style="max-width:none">{s['overview']}</p>
    <p class="pricing-note rv d1"><b data-price="{s['slug']}">Personalized quotation</b><span>Pricing is shared once your date and needs are known.</span></p></div>
</div></section>
<section class="section on-dark"><div class="wrap cols2">
  <div>{eyebrow('What it includes', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('Every detail,|*considered.')}</h2><p class="note-proposed rv" style="margin-top:20px" data-preview-only>Proposed outline, to be confirmed by Hala.</p></div>
  <ol class="list-num rv d1">{inc}</ol>
</div></section>
<section class="section"><div class="wrap cols2">
  <div>{eyebrow('Preparation', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('Before|*we meet.')}</h2></div>
  <ol class="list-num rv d1">{prep}</ol>
</div></section>
<section class="section-tight on-silk"><div class="wrap">
  <div class="svc-head">{eyebrow('Styling inspiration', 'rv')}</div>
  <div class="insp">{insp}</div>
</div></section>
<section class="section"><div class="wrap cols2">
  <div>{eyebrow('Questions', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('Good to|*know.')}</h2></div>
  <div class="faq rv d1">{faq}</div>
</div></section>
<section class="section-tight"><div class="wrap">
  <div class="svc-head"><div>{eyebrow('From the portfolio', 'rv')}<h2 class="h-m split" style="margin-top:22px">{split_words('Related|*collections.')}</h2></div></div>
  <div class="coll-grid">{rel}</div>
</div></section>
<section class="section on-silk"><div class="wrap avail">
  <div>{eyebrow('Availability', 'rv')}<h2 class="h-l split" style="margin-top:22px">{split_words('Is your date|*still open?')}</h2>
  <p class="lead rv d1" style="margin-top:24px">Wedding dates are limited. Share yours and we will let you know personally. An inquiry does not reserve a date.</p></div>
  <a class="btn btn-solid magnetic rv d2" href="{BASE}inquire/?service={s['slug']}"><span>Inquire about your date</span>{ARROW}</a>
</div></section>
'''
    return page(f'{s["name"]} in DC, Maryland & Virginia | Hala', f'{s["short"]} {s["name"]} for modest brides across Washington DC, Maryland and Virginia.', f'services/{s["slug"]}/', body, active='services', schema=schema)
