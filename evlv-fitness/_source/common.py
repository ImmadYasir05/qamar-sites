import os, html

SITE = 'https://qamar-sites.netlify.app/evlv-fitness/'
LOGO_D = open(os.path.join(os.path.dirname(__file__),'logo_path.txt')).read().strip()
MARK_D = open(os.path.join(os.path.dirname(__file__),'mark_path.txt')).read().strip()
VERSION = '1'

def logo(cls='', label='EVLV Fitness'):
    return f'<svg class="{cls}" viewBox="0 0 1620 640" role="img" aria-label="{label}"><path fill="currentColor" d="{LOGO_D}"/></svg>'

def mark(cls=''):
    return f'<svg class="{cls}" viewBox="0 0 1620 500" aria-hidden="true"><path fill="currentColor" d="{MARK_D}"/></svg>'

ARROW = '<svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>'
CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r=".8" fill="currentColor"/></svg>'
MAIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>'

ICONS = {
 'kettlebell': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M22 24c0-7 4.5-12 10-12s10 5 10 12"/><path d="M26 24c0-4.5 2.7-7.5 6-7.5s6 3 6 7.5"/><path d="M18 34c0-6 6-10 14-10s14 4 14 10c0 9-5 16-14 16s-14-7-14-16z"/><path d="M24 50h16"/></svg>',
 'dumbbell': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="8" y="24" width="6" height="16" rx="1"/><rect x="14" y="20" width="6" height="24" rx="1"/><rect x="44" y="20" width="6" height="24" rx="1"/><rect x="50" y="24" width="6" height="16" rx="1"/><path d="M20 32h24"/></svg>',
 'person': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="32" cy="18" r="7"/><path d="M18 54c0-10 6-18 14-18s14 8 14 18"/></svg>',
 'group': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="32" cy="20" r="6"/><circle cx="16" cy="25" r="5"/><circle cx="48" cy="25" r="5"/><path d="M21 50c0-8 5-14 11-14s11 6 11 14"/><path d="M6 48c0-6 4-11 10-11 2 0 4 .6 5.4 1.6M58 48c0-6-4-11-10-11-2 0-4 .6-5.4 1.6"/></svg>',
 'phone': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="20" y="8" width="24" height="48" rx="5"/><path d="M28 13h8"/><path d="M26 40l5-6 4 4 5-8"/></svg>',
 'mountain': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M6 50l16-24 9 12 7-9 20 21z"/><circle cx="46" cy="16" r="4"/></svg>',
 'barbell': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 32h56"/><rect x="12" y="20" width="5" height="24" rx="1"/><rect x="17" y="23" width="4" height="18" rx="1"/><rect x="47" y="20" width="5" height="24" rx="1"/><rect x="43" y="23" width="4" height="18" rx="1"/></svg>',
 'spark': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M32 8v48M8 32h48M15 15l34 34M49 15L15 49"/></svg>',
 'calendar': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="10" y="14" width="44" height="40" rx="3"/><path d="M10 24h44M22 8v10M42 8v10"/></svg>',
 'book': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M10 14c8-3 15-3 22 2 7-5 14-5 22-2v36c-8-3-15-3-22 2-7-5-14-5-22-2z"/><path d="M32 16v36"/></svg>',
 'video': '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="8" y="16" width="48" height="32" rx="3"/><path d="M28 25l10 7-10 7z"/></svg>',
}

def ph(caption, icon='kettlebell', cls='', extra='', side=''):
    side_html = f'<span>{side}</span>' if side else '<span>Photo to supply</span>'
    return (f'<div class="ph {cls}" role="img" aria-label="Photograph to be supplied: {html.escape(caption.lower())}" {extra}>'
            f'<span class="ph-icon">{ICONS[icon]}</span>'
            f'<span class="ph-cap"><b>{caption}</b>{side_html}</span></div>')

NAV = [
  ('coaching', 'Coaching', None),
  ('coach/', 'Meet Amina', 'coach'),
  ('results/', 'Results', 'results'),
  ('journal/', 'Journal', 'journal'),
  ('faq/', 'FAQ', 'faq'),
  ('contact/', 'Contact', 'contact'),
]
COACHING = [
  ('personal-training/', 'Face to Face Training', 'One to one coaching in the gym', 'pt'),
  ('online-coaching/', 'Online Coaching', 'Structured coaching, wherever you train', 'online'),
  ('group-classes/', 'Group Classes', 'Energy, community and shared progress', 'classes'),
  ('challenges/', 'Fitness Challenges', 'The EVLV 8 Week Challenge', 'challenges'),
]

def head(title, desc, path, P, noindex=False, extra_head='', schema=''):
    canon = SITE + path
    robots = '<meta name="robots" content="noindex, nofollow">' if noindex else '<meta name="robots" content="noindex" data-preview-robots>'
    return f'''<!doctype html>
<html lang="en-AU" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{canon}">
{robots}
<meta name="theme-color" content="#08080A">
<meta property="og:type" content="website">
<meta property="og:site_name" content="EVLV Fitness">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}assets/og-image.png">
<meta property="og:locale" content="en_AU">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{P}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{P}assets/styles.css?v={VERSION}">
{schema}
{extra_head}
</head>'''

def nav(P, active):
    items = []
    for href, label, key in NAV:
        if href == 'coaching':
            cur = active in [c[3] for c in COACHING]
            drop = ''.join(f'<a href="{P}{h}"{" aria-current=\"page\"" if active==k else ""}><strong>{l}</strong><span>{s}</span></a>' for h, l, s, k in COACHING)
            items.append(f'<li class="nav-drop" data-open="false"><button type="button" aria-expanded="false" aria-haspopup="true"{" class=\"is-current\"" if cur else ""}>Coaching {CHEV}</button><div class="drop-panel">{drop}</div></li>')
        else:
            items.append(f'<li><a href="{P}{href}"{" aria-current=\"page\"" if active==key else ""}>{label}</a></li>')
    mm = [(P+'', 'Home', 'home')] + [(P+h, l, k) for h, l, s, k in COACHING] + [(P+h, l, k) for h, l, k in NAV if h != 'coaching']
    mm_html = ''.join(f'<a class="mm-link" href="{h}"' + (' aria-current="page"' if active==k else '') + f'>{l}<small>{i+1:02d}</small></a>' for i, (h, l, k) in enumerate(mm))
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="nav{' solid' if active in ('portal','admin','apply','legal') else ''}">
  <div class="nav-inner">
    <a class="nav-logo" href="{P}" aria-label="EVLV Fitness home">{logo()}</a>
    <nav aria-label="Primary"><ul class="nav-links">{''.join(items)}</ul></nav>
    <div class="nav-cta">
      <a class="portal-link" href="{P}portal/">Client portal</a>
      <a class="btn btn-primary btn-sm" href="{P}start/">Start your journey {ARROW}</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu"><span></span><span></span></button>
    </div>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu" aria-hidden="true">
  <nav aria-label="Mobile">{mm_html}</nav>
  <div class="mm-secondary"><a href="{P}portal/">Client portal</a><a href="{P}book/">Book a consultation</a><a href="https://www.instagram.com/ev0lve.fitness/" rel="noopener" target="_blank">Instagram</a><a href="mailto:amina.evolvefitness@gmail.com">Email Amina</a></div>
  <div class="mm-foot"><a class="btn btn-primary" href="{P}start/">Start your journey {ARROW}</a></div>
</div>'''

def final_cta(P, title_lines=('Your next chapter', 'starts here.'), copy="Wherever you\u2019re starting from, take the first step towards a stronger, more confident you.", btn='Find your coaching programme', href='start/'):
    t = ''.join(f'<span class="reveal-mask"><span>{l}</span></span>' for l in title_lines)
    sec = f'<a class="btn btn-ghost" href="{P}start/">Start your journey</a>' if href.startswith('book/') else f'<a class="btn btn-ghost" href="{P}book/">Book a consultation</a>'
    return f'''<section class="section final-cta" aria-labelledby="fc-title">
  <div class="fc-bg" aria-hidden="true"></div>
  <div class="wrap">
    <span class="eyebrow reveal">Start your journey</span>
    <h2 id="fc-title" class="display-xxl reveal" style="margin-top:28px">{t}</h2>
    <div class="fc-foot">
      <p class="lede reveal d1" style="color:rgba(245,244,242,.86)">{copy}</p>
      <div class="btn-row reveal d2"><a class="btn btn-light" href="{P}{href}">{btn} {ARROW}</a>{sec}</div>
    </div>
  </div>
</section>'''

def footer(P, mobile_cta=True):
    coach = ''.join(f'<li><a href="{P}{h}">{l}</a></li>' for h, l, s, k in COACHING)
    mcta = f'''<div class="mobile-cta" aria-label="Quick actions"><a class="btn btn-primary" href="{P}start/">Start your journey</a><a class="btn btn-ghost" href="{P}contact/" aria-label="Contact Amina">{MAIL}</a></div>''' if mobile_cta else ''
    return f'''<footer class="footer">
  <div class="wrap">
    <div class="footer-top">
      <div>
        <a href="{P}" class="footer-logo" aria-label="EVLV Fitness home" style="display:block">{logo()}</a>
        <p class="muted" style="max-width:34ch">Train with purpose. Transform for life. Personal training, online coaching, group classes and challenges with Amina.</p>
        <div class="btn-row" style="margin-top:22px"><a class="btn btn-ghost btn-sm" href="https://www.instagram.com/ev0lve.fitness/" target="_blank" rel="noopener">{IG.replace('<svg','<svg width="16" height="16"')} @ev0lve.fitness</a></div>
      </div>
      <div><h4>Coaching</h4><ul>{coach}</ul></div>
      <div><h4>EVLV</h4><ul><li><a href="{P}coach/">Meet Amina</a></li><li><a href="{P}results/">Client results</a></li><li><a href="{P}journal/">Resources and journal</a></li><li><a href="{P}faq/">Questions</a></li><li><a href="{P}portal/">Client portal</a></li></ul></div>
      <div><h4>Get in touch</h4><ul><li><a href="{P}start/">Start your journey</a></li><li><a href="{P}book/">Book a consultation</a></li><li><a href="{P}contact/">Contact</a></li><li><a href="mailto:amina.evolvefitness@gmail.com">amina.evolvefitness<br>@gmail.com</a></li></ul></div>
    </div>
    <div class="footer-word" aria-hidden="true">TRANSFORM FOR LIFE</div>
    <div class="footer-bottom">
      <span>&copy; <span data-year>2026</span> EVLV Fitness. All rights reserved.</span>
      <nav aria-label="Legal"><a href="{P}privacy/">Privacy</a><a href="{P}terms/">Terms</a><a href="{P}accessibility/">Accessibility</a></nav>
      <a class="to-top" href="#top">Back to top <i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></i></a>
    </div>
  </div>
</footer>
{mcta}
<div class="preview-bar" role="region" aria-label="Preview build notice"><span class="pb-text">Preview build: marked placeholders are hidden at launch</span><button type="button" data-view-toggle>View as launch</button><button type="button" data-pb-close aria-label="Hide this notice" style="background:transparent;color:var(--ink);padding:8px">&times;</button></div>
<button type="button" class="btn btn-light btn-sm" data-view-preview hidden style="position:fixed;z-index:96;left:14px;bottom:calc(14px + env(safe-area-inset-bottom))">Back to preview view</button>'''

def page(path, title, desc, active, body, P, scripts=(), noindex=False, mobile_cta=True, schema='', body_cls='', with_final=False):
    out = head(title, desc, path, P, noindex=noindex, schema=schema)
    out += f'\n<body id="top" class="{body_cls}">\n' + nav(P, active) + f'\n<main id="main" class="page-fade">\n{body}\n</main>\n' + footer(P, mobile_cta)
    out += f'\n<script src="{P}assets/content.js?v={VERSION}"></script>\n<script src="{P}assets/app.js?v={VERSION}"></script>\n'
    for s in scripts:
        out += f'<script src="{P}assets/{s}?v={VERSION}"></script>\n'
    out += '</body>\n</html>\n'
    return out

def write(base, path, htmltext):
    fp = os.path.join(base, path, 'index.html') if path else os.path.join(base, 'index.html')
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    open(fp, 'w').write(htmltext)

def page_hero(eyebrow, lines, lede, bgword, crumbs=None, extra='', P=''):
    t = ''.join(f'<span class="reveal-mask"><span>{l}</span></span>' for l in lines)
    cr = ''
    if crumbs:
        cr = '<nav class="crumbs reveal" aria-label="Breadcrumb"><a href="' + P + '">Home</a><span aria-hidden="true">/</span><span aria-current="page">' + crumbs + '</span></nav>'
    return f'''<section class="page-hero grain">
  <div class="bg-word" aria-hidden="true">{bgword}</div>
  <div class="wrap">
    {cr}
    <span class="eyebrow reveal">{eyebrow}</span>
    <h1 class="display-xl reveal">{t}</h1>
    <p class="lede reveal d1">{lede}</p>
    {extra}
  </div>
</section>'''

def faq_items(items, prefix):
    out = []
    for i, (q, a) in enumerate(items):
        qid = f'{prefix}-{i}'
        out.append(f'<div class="faq-item"><h3 style="font-size:inherit;letter-spacing:inherit;margin:0"><button class="faq-q" type="button" aria-expanded="false" aria-controls="{qid}">{q}<span class="pm" aria-hidden="true"></span></button></h3><div class="faq-a" id="{qid}" role="region" aria-hidden="true"><div><p>{a}</p></div></div></div>')
    return '<div class="faq-list">' + ''.join(out) + '</div>'
