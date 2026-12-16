// Prints title, description, h1 and framing headers for each demo site.
import { chromium } from 'playwright';
const urls = process.argv.slice(2);
const browser = await chromium.launch();
for (const url of urls) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    const res = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    const h = res?.headers() ?? {};
    const info = await page.evaluate(() => ({
      title: document.title,
      desc: document.querySelector('meta[name=description]')?.getAttribute('content'),
      h1: [...document.querySelectorAll('h1,h2')].slice(0, 4).map((e) => e.textContent?.trim().replace(/\s+/g, ' ').slice(0, 120)),
      height: document.documentElement.scrollHeight,
    }));
    console.log(JSON.stringify({ url, status: res?.status(), xfo: h['x-frame-options'], csp: h['content-security-policy'], ...info }));
  } catch (e) { console.log(url, 'ERROR', e.message); }
  await page.close();
}
await browser.close();
