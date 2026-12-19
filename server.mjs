import { createServer } from 'node:http';

// Use Astro's standalone handler for both the prerendered files and the form.
// Node does not apply the response headers from Cloudflare's _headers file.
process.env.ASTRO_NODE_AUTOSTART = 'disabled';
const { handler } = await import('./dist/server/entry.mjs');

const server = createServer((req, res) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  // Astro embeds the rest of the CSP in each HTML page, including the 404.
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');

  // Astro sets immutable caching on its own hashed /_astro/ assets.
  const path = req.url.split('?', 1)[0];
  if (/^\/fonts\/[\w-]+\.woff2$/.test(path)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  if (/^\/work\/[\w-]+\.(mp4|webp)$/.test(path)) res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  if (/^\/img\/[\w-]+\.(png|webp)$/.test(path)) res.setHeader('Cache-Control', 'public, max-age=604800');
  handler(req, res);
});

server.listen(Number(process.env.PORT ?? 4321), process.env.HOST ?? '0.0.0.0');
