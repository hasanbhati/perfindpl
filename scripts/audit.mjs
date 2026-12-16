// Accessibility (axe, WCAG 2.2 AA), reduced-motion and load-weight checks.
// Usage: npx astro build && npx astro preview --port 4322, then node scripts/audit.mjs
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const BASE = process.env.BASE ?? 'http://localhost:4322';
const pages = ['/', '/en/', '/polityka-prywatnosci/', '/en/privacy/', '/dziekujemy/', '/nope/'];
const b = await chromium.launch();

for (const path of pages) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const res = await p.goto(BASE + path, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('in')));
  await p.waitForTimeout(500);
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  console.log(`${path} [${res.status()}] axe violations: ${r.violations.length}`);
  for (const v of r.violations) console.log(`  - ${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0].target.join(' ')} — ${v.nodes[0].failureSummary?.split('\n')[1] ?? ''}`);
  await ctx.close();
}

// Load weight + LCP on the home page (desktop, no throttling: a sanity check, not field data)
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
let bytes = 0, js = 0;
p.on('response', async (r) => {
  const len = Number(r.headers()['content-length'] ?? 0) || (await r.body().catch(() => Buffer.alloc(0))).length;
  if (!r.url().startsWith(BASE)) return;
  bytes += len;
  if (r.url().endsWith('.js')) js += len;
});
await p.goto(BASE + '/', { waitUntil: 'load' });
const lcp = await p.evaluate(() => new Promise((ok) => new PerformanceObserver((l) => { const e = l.getEntries().at(-1); ok({ t: Math.round(e.startTime), el: e.element?.tagName + '.' + e.element?.className }); }).observe({ type: 'largest-contentful-paint', buffered: true })));
console.log('initial load:', Math.round(bytes / 1024), 'KB (uncompressed),', 'JS', Math.round(js / 1024), 'KB; LCP', lcp);
await p.waitForTimeout(4000);
console.log('after idle (3D loaded):', Math.round(bytes / 1024), 'KB, JS', Math.round(js / 1024), 'KB');
await b.close();
