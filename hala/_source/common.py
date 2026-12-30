import os, json, html, math, random

HERE = os.path.dirname(__file__)
BASE = '/hala/'                                   # change to '/' on Hala's own domain
SITE = 'https://qamar-sites.netlify.app/hala/'    # canonical root; change at launch
VERSION = '8'
IG_HANDLE = 'halaveildesigner'
IG_URL = 'https://www.instagram.com/halaveildesigner/'

G = json.load(open(os.path.join(HERE, 'glyphs.json')))
esc = html.escape

# ---------------------------------------------------------------- brand marks
def signature(cls='sig', label='Hala'):
    x0, y0, x1, y1 = G['sig']['b']
    pad = 30
    vb = f'{x0-pad} {y0-pad} {x1-x0+2*pad} {y1-y0+2*pad}'
    aria = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg class="{cls}" viewBox="{vb}" {aria}><path fill="currentColor" d="{G["sig"]["d"]}"/></svg>'

def monogram(cls='mono', ring=True, label=''):
    x0, y0, x1, y1 = G['H']['b']
    cx, cy = (x0+x1)/2, (y0+y1)/2
    r = 520
    aria = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    ring_svg = f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{r}" fill="none" stroke="currentColor" stroke-width="9"/>' if ring else ''
    vb = f'{cx-r-20:.0f} {cy-r-20:.0f} {2*r+40} {2*r+40}'
    return f'<svg class="{cls}" viewBox="{vb}" {aria}>{ring_svg}<path fill="currentColor" d="{G["H"]["d"]}" transform="translate(0 0)"/></svg>'

def emblem(cls='emblem', uid='e'):
    x0, y0, x1, y1 = G['H']['b']
    cx, cy = (x0+x1)/2, (y0+y1)/2
    s = 0.42
    tx, ty = 500 - cx*s, 500 - cy*s
    return (f'<svg class="{cls}" viewBox="0 0 1000 1000" aria-hidden="true">'
            f'<defs><path id="{uid}-c" d="M500,500 m-380,0 a380,380 0 1,1 760,0 a380,380 0 1,1 -760,0"/></defs>'
            f'<circle cx="500" cy="500" r="470" fill="none" stroke="currentColor" stroke-width="3"/>'
            f'<circle cx="500" cy="500" r="300" fill="none" stroke="currentColor" stroke-width="2"/>'
            f'<text font-family="Manrope, sans-serif" font-size="54" letter-spacing="22" fill="currentColor">'
            f'<textPath href="#{uid}-c">HALA ✦ BRIDAL VEIL &amp; STYLING ATELIER ✦ </textPath></text>'
            f'<path fill="currentColor" d="{G["H"]["d"]}" transform="translate({tx:.1f} {ty:.1f}) scale({s})"/></svg>')

def wordmark_serif(cls='wm-serif'):
    return f'<span class="{cls}" aria-label="Hala">H A L A</span>'

# ---------------------------------------------------------------- icons
ARROW = '<svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>'
CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>'
IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r=".8" fill="currentColor"/></svg>'
CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>'

# ---------------------------------------------------------------- fabric art
def _fold_set(seed, n=7, w=800, h=1000, apex=None, spread=1.0):
    rnd = random.Random(seed)
    ax, ay = apex or (w*0.5, -h*0.05)
    paths = []
    for i in range(n):
        t = i/(n-1)
        bx = w*(0.5 + (t-0.5)*1.25*spread) + rnd.uniform(-20, 20)
        by = h*1.04
        c1x = ax + (bx-ax)*0.15 + rnd.uniform(-60, 60)
        c1y = ay + h*0.35
        c2x = bx + rnd.uniform(-90, 90)
        c2y = by - h*0.38
        paths.append((ax, ay, c1x, c1y, c2x, c2y, bx, by))
    return paths

def fold_symbol(sid, seed, w=800, h=1000, n=9, apex=None, spread=1.0):
    """An abstract drape of fabric: pleats from a crown point, light strokes."""
    folds = _fold_set(seed, n, w, h, apex, spread)
    out = []
    for i in range(len(folds)-1):
        a = folds[i]; b = folds[i+1]
        d = (f'M{a[0]:.0f},{a[1]:.0f} C{a[2]:.0f},{a[3]:.0f} {a[4]:.0f},{a[5]:.0f} {a[6]:.0f},{a[7]:.0f} '
             f'L{b[6]:.0f},{b[7]:.0f} C{b[4]:.0f},{b[5]:.0f} {b[2]:.0f},{b[3]:.0f} {b[0]:.0f},{b[1]:.0f}Z')
        op = 0.10 + 0.16*((i*7) % 5)/4
        out.append(f'<path d="{d}" fill="currentColor" fill-opacity="{op:.2f}"/>')
    for f in folds:
        out.append(f'<path d="M{f[0]:.0f},{f[1]:.0f} C{f[2]:.0f},{f[3]:.0f} {f[4]:.0f},{f[5]:.0f} {f[6]:.0f},{f[7]:.0f}" fill="none" stroke="currentColor" stroke-opacity=".38" stroke-width="1.1" vector-effect="non-scaling-stroke"/>')
    return f'<symbol id="{sid}" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">{"".join(out)}</symbol>'

SYMBOLS = ''.join([
    fold_symbol('f1', 11), fold_symbol('f2', 23, n=11, spread=1.4),
    fold_symbol('f3', 37, apex=(240, -60)), fold_symbol('f4', 41, apex=(560, -40), n=8),
    fold_symbol('f5', 53, n=13, spread=1.8), fold_symbol('f6', 67, apex=(400, 200), n=9, spread=.9),
])

def symbols_block():
    return f'<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>{SYMBOLS}</defs></svg>'

def ph(shot, fold='f1', cls='', tag='Photograph to come', ratio=None, attrs=''):
    """Placeholder image: clearly marked, never a real bride."""
    style = f' style="aspect-ratio:{ratio}"' if ratio else ''
    return (f'<figure class="ph {cls}"{style} {attrs}>'
            f'<svg class="ph-art" aria-hidden="true"><use href="#{fold}"/></svg>'
            f'<figcaption class="ph-cap"><span class="ph-tag">{tag}</span><span class="ph-shot">{shot}</span></figcaption>'
            f'<span class="sr-only">Placeholder: {esc(shot)}. Hala\'s photograph will go here.</span></figure>')

def veil_hero_svg():
    """Signature hero art: layered tulle that sways, with a scalloped lace hem."""
    W, H = 1600, 1000
    ax, ay = 1000, -120
    rnd = random.Random(7)
    layers = []
    for L, (n, spread, op, dur) in enumerate([(15, 1.7, .55, 14), (12, 1.3, .5, 11), (9, .95, .55, 9)]):
        folds = []
        for i in range(n):
            t = i/(n-1)
            bx = ax + (t-0.5)*W*spread*0.62 + rnd.uniform(-18, 18)
            by = H + 40 - math.sin(t*math.pi)*(-30) + L*10
            folds.append((bx, by, ax + (bx-ax)*.12 + rnd.uniform(-40, 40), ay + 380, bx + rnd.uniform(-110, 110), by - 360))
        parts = []
        for i in range(n-1):
            a, b = folds[i], folds[i+1]
            # scalloped hem between bottoms
            sc = ''
            steps = 4
            for k in range(1, steps+1):
                x = a[0] + (b[0]-a[0])*k/steps
                y = a[1] + (b[1]-a[1])*k/steps
                mx = a[0] + (b[0]-a[0])*(k-.5)/steps
                my = a[1] + (b[1]-a[1])*(k-.5)/steps + 14
                sc += f' Q{mx:.0f},{my:.0f} {x:.0f},{y:.0f}'
            d = (f'M{ax},{ay} C{a[2]:.0f},{a[3]:.0f} {a[4]:.0f},{a[5]:.0f} {a[0]:.0f},{a[1]:.0f}{sc} '
                 f'C{b[4]:.0f},{b[5]:.0f} {b[2]:.0f},{b[3]:.0f} {ax},{ay}Z')
            o = op*(0.45 + 0.55*((i*5+L) % 4)/3)
            fill = 'url(#shade)' if (i + L) % 3 == 1 else 'url(#tulle)'
            parts.append(f'<path d="{d}" fill="{fill}" fill-opacity="{o:.2f}"/>')
        for f in folds:
            parts.append(f'<path d="M{ax},{ay} C{f[2]:.0f},{f[3]:.0f} {f[4]:.0f},{f[5]:.0f} {f[0]:.0f},{f[1]:.0f}" fill="none" stroke="#A99A8B" stroke-opacity=".28" stroke-width="1"/>')
        layers.append(f'<g class="sway sway{L}" style="transform-origin:{ax}px {ay}px;animation-duration:{dur}s">{"".join(parts)}</g>')
    return (f'<svg class="veil-art" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
            f'<defs><linearGradient id="tulle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#FBF7F1"/><stop offset="1" stop-color="#EDE3D6"/></linearGradient>'
            f'<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3ECE3"/><stop offset=".6" stop-color="#E6D9C8"/><stop offset="1" stop-color="#D9C8B2"/></linearGradient><radialGradient id="glow" cx=".62" cy=".2" r=".8"><stop offset="0" stop-color="#FFFDF9"/><stop offset=".55" stop-color="#F3ECE2"/><stop offset="1" stop-color="#E6DACB"/></radialGradient></defs>'
            f'<rect width="{W}" height="{H}" fill="url(#glow)"/>{"".join(layers)}</svg>')

# ---------------------------------------------------------------- navigation
NAV_L = [('atelier/', 'The Atelier'), ('services/', 'Bridal Services'), ('portfolio/', 'Portfolio')]
NAV_R = [('experience/', 'The Experience'), ('journal/', 'Bridal Journal')]

def head(title, desc, path, schema='', noindex=True, og_type='website', extra=''):
    canon = SITE + path
    robots = '<meta name="robots" content="noindex, nofollow">' if noindex else ''
    schema_html = f'<script type="application/ld+json">{schema}</script>' if schema else ''
    return f'''<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">
{robots}
<meta name="theme-color" content="#FAF8F4">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Hala Bridal Veil &amp; Styling Atelier">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}assets/og-image.png">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{BASE}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{BASE}assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Manrope:wght@300;400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{BASE}assets/styles.css?v={VERSION}">
<script>document.documentElement.classList.add('js')</script>
{schema_html}
{extra}
</head>
'''

def header(active=''):
    def link(p, label):
        cur = ' aria-current="page"' if active and p.startswith(active) else ''
        return f'<a class="nl" href="{BASE}{p}"{cur}>{label}</a>'
    menu_links = NAV_L + NAV_R + [('inquire/', 'Inquire')]
    mlinks = ''.join(f'<li><a href="{BASE}{p}"><span class="mi-n">{i+1:02d}</span><span class="mi-t">{l}</span></a></li>' for i, (p, l) in enumerate(menu_links))
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="nav" data-nav>
  <div class="nav-in">
    <nav class="nav-side nav-l" aria-label="Primary">{''.join(link(p, l) for p, l in NAV_L)}</nav>
    <a class="nav-brand" href="{BASE}" aria-label="Hala home">{signature('nav-sig', '')}<span class="nav-sub">Bridal Veil &amp; Styling Atelier</span></a>
    <nav class="nav-side nav-r" aria-label="Secondary">{''.join(link(p, l) for p, l in NAV_R)}<a class="btn btn-pill magnetic" href="{BASE}inquire/"><span>Inquire</span></a></nav>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mmenu" data-menu-open><span>Menu</span><i></i><i></i></button>
  </div>
</header>
<div class="mmenu" id="mmenu" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="mm-top"><a class="nav-brand" href="{BASE}" aria-label="Hala home">{signature('nav-sig', '')}</a><button class="mm-close" type="button" data-menu-close aria-label="Close menu">{CLOSE}</button></div>
  <div class="mm-body">
    <ul class="mm-list">{mlinks}</ul>
    <div class="mm-aside">{ph('Veil in motion, detail', 'f3', 'mm-ph', ratio='4/5')}</div>
  </div>
  <div class="mm-foot"><span>Washington DC · Maryland · Virginia · Beyond</span><a href="{IG_URL}" rel="noopener" target="_blank">{IG} @{IG_HANDLE}</a></div>
</div>
'''

def footer():
    cols = [
        ('Explore', [('services/', 'Bridal Services'), ('portfolio/', 'Portfolio'), ('atelier/', 'The Atelier'), ('experience/', 'The Experience'), ('journal/', 'Bridal Journal'), ('inquire/', 'Inquire')]),
        ('Clients', [('portal/', 'Client Portal'), ('inquire/', 'Check your date'), ('brand/', 'Brand system')]),
        ('Policies', [('privacy/', 'Privacy Policy'), ('terms/', 'Terms'), ('accessibility/', 'Accessibility')]),
    ]
    colhtml = ''.join(f'<div class="fcol"><h2 class="label">{t}</h2><ul>' + ''.join(f'<li><a href="{BASE}{p}">{l}</a></li>' for p, l in links) + '</ul></div>' for t, links in cols)
    return f'''<footer class="foot">
  <div class="wrap">
    <div class="foot-top">
      <div class="foot-brand">{signature('foot-sig', 'Hala')}<p class="foot-statement">Thoughtfully styled. <em>Timelessly remembered.</em></p></div>
      <div class="foot-cols">{colhtml}</div>
    </div>
    <div class="foot-mid">
      <a class="foot-ig" href="{IG_URL}" target="_blank" rel="noopener">{IG}<span>@{IG_HANDLE}</span></a>
      <span class="foot-loc">Washington DC · Maryland · Virginia &amp; Beyond</span>
      <a class="foot-cta" href="{BASE}inquire/">Inquire about your date {ARROW}</a>
    </div>
    <div class="foot-base"><span>© <span data-year>2027</span> Hala Bridal Veil &amp; Styling Atelier</span><button type="button" class="totop" data-top>Back to top <span class="totop-c">{ARROW}</span></button></div>
  </div>
</footer>
<a class="sticky-cta" href="{BASE}inquire/" data-sticky-cta>Inquire about your date {ARROW}</a>
'''

PREVIEW_BAR = '''<div class="preview-note" role="note" data-preview-note><span><b>Preview</b> Imagery, services and copy are placeholders until Hala confirms them.</span><button type="button" data-preview-close aria-label="Hide preview note">Hide</button></div>'''

def loader():
    return f'''<div class="loader" data-loader aria-hidden="true">
  <div class="loader-in">{signature('loader-sig', '')}<span class="loader-rule"></span><span class="loader-tag">Elegance, in every fold.</span></div>
  <button type="button" class="loader-skip" data-loader-skip tabindex="-1">Skip</button>
</div>'''

def page(title, desc, path, body, active='', schema='', body_cls='', with_loader=False, og_type='website', scripts=''):
    return (head(title, desc, path, schema, og_type=og_type) +
            f'<body class="{body_cls}">\n' + symbols_block() + (loader() if with_loader else '') + header(active) +
            f'<main id="main">{body}</main>' + footer() + PREVIEW_BAR +
            f'<script src="{BASE}assets/config.js?v={VERSION}"></script>'
            f'<script src="{BASE}assets/app.js?v={VERSION}" defer></script>{scripts}\n</body>\n</html>\n')

def write(out, path, text):
    p = os.path.join(out, path, 'index.html') if not path.endswith('.html') else os.path.join(out, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w').write(text)

def eyebrow(t, cls=''):
    return f'<p class="eyebrow {cls}">{t}</p>'

def split_words(text):
    """Wrap words for a staggered reveal."""
    out = []
    i = 0
    for line in text.split('|'):
        ital = line.startswith('*')
        line = line.lstrip('*')
        ws = []
        for w in line.split(' '):
            if not w:
                continue
            ws.append(f'<span class="w"><span style="--i:{i}">{w}</span></span>')
            i += 1
        joined = ' '.join(ws)
        out.append(f'<em>{joined}</em>' if ital else joined)
    return '<br>'.join(out)
