"""Build the Hala site: python3 hala/_source/build.py  (writes into hala/)"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from content import *
import pages_main as pm
import pages_more as px

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

PAGES = {
    '': pm.home(),
    'atelier/': pm.atelier(),
    'services/': pm.services(),
    'portfolio/': px.portfolio(),
    'experience/': px.experience(),
    'journal/': px.journal(),
    'inquire/': px.inquire(),
    'brand/': px.brand(),
    'privacy/': px.legal('privacy'),
    'terms/': px.legal('terms'),
    'accessibility/': px.legal('accessibility'),
    'portal/': px.app_shell('portal/', 'Bridal Portal | Hala', 'portal', 'portal.js', 'Private bridal client portal.'),
    'admin/': px.app_shell('admin/', 'Studio Dashboard | Hala', 'admin', 'admin.js', 'Hala studio dashboard.'),
}
for s in SERVICES:
    PAGES[f'services/{s["slug"]}/'] = pm.service_detail(s)
for c in COLLECTIONS:
    PAGES[f'portfolio/{c["slug"]}/'] = px.collection(c)
for a in ARTICLES:
    PAGES[f'journal/{a["slug"]}/'] = px.article(a)

for path, text in PAGES.items():
    write(OUT, path, text)
write(OUT, '404.html', px.not_found())

# favicon: the H monogram in espresso on ivory
x0, y0, x1, y1 = G['H']['b']
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
open(os.path.join(OUT, 'assets', 'favicon.svg'), 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{cx-430:.0f} {cy-430:.0f} 860 860"><rect x="{cx-430:.0f}" y="{cy-430:.0f}" width="860" height="860" rx="140" fill="#332A25"/>'
    f'<path fill="#E9DCC9" d="{G["H"]["d"]}" transform="translate({cx:.0f} {cy:.0f}) scale(.82) translate({-cx:.0f} {-cy:.0f})"/></svg>')

# sitemap and robots (portal/admin excluded)
pub = [p for p in PAGES if p not in ('portal/', 'admin/', 'brand/')]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
    f'  <url><loc>{SITE}{p}</loc><priority>{"1.0" if p == "" else "0.8" if p.count("/") == 1 else "0.6"}</priority></url>\n' for p in pub) + '</urlset>\n'
open(os.path.join(OUT, 'sitemap.xml'), 'w').write(sm)
open(os.path.join(OUT, 'robots.txt'), 'w').write(f'# Move to the domain root at launch.\nUser-agent: *\nDisallow: /hala/portal/\nDisallow: /hala/admin/\nSitemap: {SITE}sitemap.xml\n')
print('built', len(PAGES) + 1, 'pages')
