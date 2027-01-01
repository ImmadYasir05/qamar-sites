// Builds the public files into dist/ and the page template used by the server.
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const V = (...f) => createHash('sha256').update(Buffer.concat(f.map((x) => readFileSync(x)))).digest('hex').slice(0, 10);
const origin = (process.env.URL || 'http://localhost:8888').replace(/\/$/, '').replace(/^http:\/\/(?!localhost)/, 'https://');
const put = (from, to, v) => writeFileSync(to, readFileSync(from, 'utf8').replaceAll('%V%', v).replaceAll('%ORIGIN%', origin));
rmSync('dist', { recursive: true, force: true });
for (const d of ['dist/fonts', 'dist/card', 'dist/portal', 'src/generated']) mkdirSync(d, { recursive: true });
cpSync('public', 'dist', { recursive: true });
for (const [f, list] of [['cormorant-garamond', ['300-normal', '300-italic', '400-normal', '400-italic', '500-normal']], ['jost', ['300-normal', '400-normal', '500-normal']]])
  for (const s of list) cpSync(`node_modules/@fontsource/${f}/files/${f}-latin-${s}.woff2`, `dist/fonts/${f}-${s}.woff2`);
for (const f of ['site.css', 'site.js', 'edit.js', 'edit.css', 'photo-tools.js']) cpSync('src/site/' + f, 'dist/' + f);
const page = readFileSync('src/site/index.html', 'utf8').replaceAll('%V%', V('src/site/site.css', 'src/site/site.js', 'src/site/edit.js', 'src/site/edit.css', 'src/site/photo-tools.js'));
writeFileSync('src/generated/page.mjs', 'export default ' + JSON.stringify(page) + ';\n');
for (const f of ['card.js', 'drape.jpg', 'paper.jpg', 'events-by-m-and-h.vcf', 'share.jpg']) cpSync('src/card/' + f, 'dist/card/' + f);
put('src/card/index.html', 'dist/card/index.html', V('src/card/card.js'));
for (const f of ['portal.css', 'portal.js', 'app.webmanifest']) cpSync('src/portal/' + f, 'dist/portal/' + f);
put('src/portal/index.html', 'dist/portal/index.html', V('src/portal/portal.css', 'src/portal/portal.js', 'src/site/photo-tools.js'));
writeFileSync('dist/robots.txt', `User-agent: *\nDisallow: /portal/\nDisallow: /calendar/\nSitemap: ${origin}/sitemap.xml\n`);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url><url><loc>${origin}/card/</loc></url></urlset>\n`);
writeFileSync('dist/404.html', '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0c0a;color:#efe8dc;font:20px Georgia,serif;text-align:center"><p>This page isn\'t here.<br><br><a href="/" style="color:#e3cc9a">Go to Events by M and H</a></p></body></html>');
console.log('Built for', origin);
