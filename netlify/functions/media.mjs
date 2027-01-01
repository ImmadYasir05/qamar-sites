import { files } from '../../src/lib/core.mjs';
export default async (req) => {
  const m = /^\/media\/([\w-]{16})(\/s)?$/.exec(new URL(req.url).pathname);
  const b = m && await files().getWithMetadata(m[1] + (m[2] ? '/s' : '/l'), { type: 'arrayBuffer' });
  if (!b) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(b.data, { headers: {
    'Content-Type': b.metadata.type === 'image/webp' ? 'image/webp' : 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'",
    'Cache-Control': 'public, max-age=86400', 'Netlify-CDN-Cache-Control': 'public, durable, max-age=31536000', 'Netlify-Cache-Tag': 'photo-' + m[1]
  } });
};
export const config = { path: ['/media/:id', '/media/:id/s'], method: 'GET' };
