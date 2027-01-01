// Local stand-in for Netlify: same files, same functions, temporary storage.
import http from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { BlobsServer } from '@netlify/blobs/server';
const PORT = Number(process.env.PORT || 8888), dir = process.env.DATA || '.dev/blobs';
mkdirSync(dir, { recursive: true });
const blobs = new BlobsServer({ directory: dir, token: 'dev', port: 0 });
// The stand-in checks and writes in two steps, unlike the real service, so writes are queued here to match it.
const put = blobs.put.bind(blobs); let line = Promise.resolve(); blobs.put = (r) => (line = line.then(() => put(r), () => put(r)));
const { port } = await blobs.start();
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, siteID: 'local', token: 'dev' })).toString('base64');
process.env.SETUP_KEY ||= 'local-setup-key-for-testing-only'; process.env.URL ||= `http://localhost:${PORT}`;
const toml = readFileSync('netlify.toml', 'utf8'), csp = /Content-Security-Policy = "(.*)"/.exec(toml)[1];
const fns = [];
for (const n of ['page', 'request', 'auth', 'admin', 'media', 'feed']) { const m = await import(`../netlify/functions/${n}.mjs`); for (const p of [m.config.path].flat()) fns.push([new RegExp('^' + p.replace(/:\w+/g, '[^/]+') + '$'), m.default, m.config.method]); }
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2', vcf: 'text/vcard', webmanifest: 'application/manifest+json', txt: 'text/plain', xml: 'application/xml' };
http.createServer(async (q, s) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = fns.find((x) => x[0].test(path) && (!x[2] || x[2] === q.method));
  if (f) {
    const parts = []; for await (const c of q) parts.push(c);
    const req = new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: Object.entries(q.headers).filter(([, v]) => typeof v === 'string'), body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(parts) });
    const r = await f[1](req, { ip: q.headers['x-test-ip'] || '127.0.0.1', waitUntil: () => {} });
    s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(Buffer.from(await r.arrayBuffer()));
  }
  let file = 'dist' + path; if (path.includes('..')) file = 'x'; else if (existsSync(file) && statSync(file).isDirectory()) file += '/index.html';
  const ok = existsSync(file); s.writeHead(ok ? 200 : 404, { 'Content-Type': TYPE[(ok ? file : 'x.html').split('.').pop()] || 'application/octet-stream', 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff' }); s.end(readFileSync(ok ? file : 'dist/404.html'));
}).listen(PORT, () => console.log('Ready on ' + PORT));
