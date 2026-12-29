import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from home import home
import pages as pg
from start import start

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__),'..')

def app_page(path, title, desc, rid, script):
    P = '../'
    h = head(title, desc, path, P, noindex=True)
    ph_tpl = ph('Amina on the training floor', 'person', '')
    return h + f'''
<body class="app-page">
<a class="skip" href="#main">Skip to content</a>
<template id="logo-tpl">{logo()}</template>
<template id="ph-tpl">{ph_tpl}</template>
<div id="{rid}"><noscript><p style="padding:40px">This area needs JavaScript enabled.</p></noscript></div>
<div class="preview-bar" role="region" aria-label="Preview build notice"><span class="pb-text">Preview build: demo data only</span><button type="button" data-view-toggle>View as launch</button></div>
<button type="button" class="btn btn-light btn-sm" data-view-preview hidden style="position:fixed;z-index:96;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom))">Back to preview view</button>
<script src="{P}assets/content.js?v={VERSION}"></script>
<script src="{P}assets/app.js?v={VERSION}"></script>
<script src="{P}assets/{script}?v={VERSION}"></script>
</body>
</html>
'''

PAGES = {
  '': home(''),
  'coach/': pg.coach(),
  'personal-training/': pg.pt(),
  'online-coaching/': pg.online(),
  'group-classes/': pg.classes(),
  'challenges/': pg.challenges(),
  'results/': pg.results(),
  'journal/': pg.journal(),
  'journal/the-evlv-method/': pg.article(),
  'faq/': pg.faq(),
  'start/': start(),
  'book/': pg.book(),
  'contact/': pg.contact(),
  'privacy/': pg.legal('privacy'),
  'terms/': pg.legal('terms'),
  'accessibility/': pg.legal('accessibility'),
  'portal/': app_page('portal/', 'Client Portal | EVLV Fitness', 'The EVLV Fitness client portal.', 'portal', 'portal.js'),
  'admin/': app_page('admin/', 'Coach Dashboard | EVLV Fitness', 'EVLV Fitness coach dashboard.', 'admin', 'admin.js'),
}
for path, htmltext in PAGES.items():
    write(OUT, path, htmltext)

# 404
nf = page('404.html', 'Page not found | EVLV Fitness', 'This page could not be found.', '', page_hero('404', ['Lost your', '<span class="accent">way?</span>'], 'This page does not exist. Head back home, or start your journey.', '404', None, '<div class="btn-row reveal d2" style="margin-top:32px"><a class="btn btn-primary" href="/evlv-fitness/">Back to home ' + ARROW + '</a></div>', '/evlv-fitness/'), '/evlv-fitness/')
open(os.path.join(OUT, '404.html'), 'w').write(nf)

# sitemap and robots
pub = [p for p in PAGES if p not in ('portal/', 'admin/')]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITE}{p}</loc><changefreq>monthly</changefreq><priority>{"1.0" if p=="" else "0.7"}</priority></url>\n' for p in pub) + '</urlset>\n'
open(os.path.join(OUT, 'sitemap.xml'), 'w').write(sm)
open(os.path.join(OUT, 'robots.txt'), 'w').write(f'# Move this file to the domain root at launch.\nUser-agent: *\nDisallow: /portal/\nDisallow: /admin/\nSitemap: {SITE}sitemap.xml\n')
print('built', len(PAGES), 'pages')
