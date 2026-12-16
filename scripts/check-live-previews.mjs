// Smoke test: every "Try it live" preview loads under the site's CSP.
// Usage: npx astro build && npx astro preview --port 4322, then node scripts/check-live-previews.mjs
import { chromium } from 'playwright';
const BASE = process.env.BASE ?? 'http://localhost:4322/';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
// Only our own page's errors count; framed client sites log their own.
p.on('console', (m) => m.type() === 'error' && m.location().url.startsWith(BASE) && errs.push(m.text()));
await p.goto(BASE, { waitUntil: 'networkidle' });
const n = await p.locator('[data-live]').count();
for (let i = 0; i < n; i++) {
  const btn = p.locator('[data-live]').nth(i);
  const host = await btn.getAttribute('data-host');
  await btn.click();
  try {
    await p.waitForSelector('[data-live-loading][hidden]', { state: 'attached', timeout: 20000 });
    const frame = p.frames().find((f) => f !== p.mainFrame() && f.url().startsWith('http'));
    const title = frame ? await frame.title() : 'no frame';
    console.log('OK', host, '-', title);
  } catch { console.log('TIMEOUT', host); }
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/live-${i}.png` });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
}
console.log('overflow after close:', JSON.stringify(await p.evaluate(() => document.documentElement.style.overflow)));
console.log('console errors:', errs);
await b.close();
