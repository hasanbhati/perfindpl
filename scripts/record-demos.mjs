// Records a short scroll-through video + poster for each project.
// Usage: node scripts/record-demos.mjs            (all)
//        node scripts/record-demos.mjs linkiac     (one slug)
// The Shopify store demo is password-protected: pass its storefront password as
// STORE_PASSWORD (e.g. $env:STORE_PASSWORD='…'; npm run record -- store). Never commit it.
// Output: public/work/<slug>.mp4 and public/work/<slug>.webp
//
// Frame-by-frame capture: page time is frozen (Playwright clock for JS,
// CDP playback rate 0 for CSS animations), then for every video frame we
// scroll one step, advance time by exactly 1/30 s and take a screenshot.
// Real-time screen recording drops frames on heavy pages, which made the
// scroll stutter; this stays smooth however slowly a site renders.
import { chromium } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PROJECTS = {
  recruitment: 'https://perfind.in/',
  'home-services': 'https://washing-service-production.up.railway.app/',
  'wellness-studio': 'https://yaga-studio-production.up.railway.app/',
  linkiac: 'https://linkiac.eu/',
  ossqual: 'https://ossqual.in/',
  portfolio: 'https://hasanbhati.com/',
  store: 'https://washing-service-dev.myshopify.com/',
  mcko: 'https://mckowroclaw.pl/',
};
// Pages with many background timers (Shopify, Hostinger's site builder) grind to a halt on a frozen clock;
// for those the clock keeps running and only the scroll is stepped per frame.
const REALTIME = new Set(['store', 'mcko']);
const only = process.argv[2];
const OUT = 'public/work';
const TMP = join(OUT, '.tmp');
const W = 1280, H = 800, FPS = 30, STEP = 1000 / FPS;
const HOLD_START = 1.5, SCROLL = 9, HOLD_END = 1.2; // seconds

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// Software GL renders the 3D demo sites reliably, but is very slow on image-heavy
// pages like the Shopify store, which use the default renderer instead.
const softGL = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const plain = await chromium.launch();

for (const [slug, url] of Object.entries(PROJECTS)) {
  if (only && only !== slug) continue;
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  const browser = REALTIME.has(slug) ? plain : softGL;
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const realtime = REALTIME.has(slug);
  if (!realtime) await page.clock.install();
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  // Some sites keep a connection open and never go idle: give them 15 s to settle, then record.
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});

  // Shopify development stores sit behind a storefront password page.
  const pw = page.locator('input[type=password]').first();
  if (page.url().includes('/password') && (await pw.count())) {
    if (!process.env.STORE_PASSWORD) { console.warn(`skipped ${slug}: set STORE_PASSWORD to record it`); await ctx.close(); continue; }
    await pw.fill(process.env.STORE_PASSWORD);
    await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/password'), { timeout: 30000 }), pw.press('Enter')]);
    await page.waitForLoadState('networkidle');
  }

  // Dismiss obvious cookie banners so they don't cover the recording.
  for (const label of [/odrzuć/i, /reject/i, /decline/i, /accept/i, /akceptuj/i, /zgadzam/i, /got it/i, /ok$/i]) {
    const b = page.getByRole('button', { name: label }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); break; }
  }
  if (slug === 'portfolio') await page.keyboard.press('Escape');
  await page.waitForTimeout(2500); // let intro animations finish in real time

  await page.evaluate(() => {
    history.scrollRestoration = 'manual';
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  const target = await page.evaluate(() =>
    Math.min(document.documentElement.scrollHeight - innerHeight, innerHeight * 3.2));

  // Freeze time: JS timers/rAF via the clock, CSS animations via CDP.
  const cdp = await ctx.newCDPSession(page);
  if (!realtime) {
    await page.clock.pauseAt(Date.now() + 1000);
    await cdp.send('Animation.enable');
    await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });
  }

  const frames = Math.round((HOLD_START + SCROLL + HOLD_END) * FPS);
  for (let i = 0; i < frames; i++) {
    const t = Math.min(1, Math.max(0, (i / FPS - HOLD_START) / SCROLL));
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(target * ease(t)));
    // Advance CSS animations by one frame, then JS time by one frame.
    if (realtime) {
      await page.waitForTimeout(STEP);
    } else {
      await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
      await page.waitForTimeout(STEP);
      await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });
      await page.clock.runFor(STEP);
    }
    // Direct CDP capture: page.screenshot() can hang waiting for a frame while time is frozen.
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    writeFileSync(join(TMP, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(data, 'base64'));
  }
  await ctx.close();

  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(TMP, 'f%04d.jpg'),
    '-vf', 'scale=1120:700:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26',
    '-g', String(FPS * 2), '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-an', '-movflags', '+faststart',
    join(OUT, `${slug}.mp4`)]);
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', join(TMP, 'f0010.jpg'),
    '-vf', 'scale=1120:700', '-c:v', 'libwebp', '-quality', '72', join(OUT, `${slug}.webp`)]);
  console.log('recorded', slug, `${frames} frames`);
}
rmSync(TMP, { recursive: true, force: true });
await softGL.close();
await plain.close();
