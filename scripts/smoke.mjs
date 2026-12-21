// Release smoke test: starts the production build (dist/server.mjs) and checks what browsers
// and search engines actually receive, plus the contact form's failure paths.
// Run `npm run build` first. No email is sent: the server runs without RESEND_API_KEY.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { test, after, before } from 'node:test';

const PORT = 4500 + Math.floor(Math.random() * 400);
const BASE = `http://127.0.0.1:${PORT}`;
const SITE = 'https://www.perfind.pl';
let server;

before(async () => {
  server = spawn(process.execPath, ['dist/server.mjs'], {
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', RESEND_API_KEY: '' },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  for (let i = 0; i < 50; i++) {
    try { await fetch(BASE + '/robots.txt'); return; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  throw new Error('server did not start; run `npm run build` first');
});
after(async () => { server.kill(); await once(server, 'exit'); });

const get = (path) => fetch(BASE + path, { redirect: 'manual' });
const meta = (html, re) => html.match(re)?.[1];
const post = (fields, headers = {}) =>
  fetch(BASE + '/api/contact/', {
    method: 'POST',
    redirect: 'manual',
    // Sent the way Hostinger's HTTPS proxy forwards a visitor's request.
    headers: {
      Accept: 'application/json',
      Origin: SITE,
      'X-Forwarded-Host': 'www.perfind.pl',
      'X-Forwarded-Proto': 'https',
      'X-Forwarded-For': '203.0.113.1',
      ...headers,
    },
    body: new URLSearchParams(fields),
  });
const valid = { lang: 'pl', name: 'Test Osoba', email: 'test@example.com', message: 'Test enquiry, please ignore.' };

test('home pages: indexable, self-canonical, reciprocal hreflang, security headers', async () => {
  for (const [path, lang] of [['/', 'pl'], ['/en/', 'en']]) {
    const res = await get(path);
    assert.equal(res.status, 200, path);
    const html = await res.text();
    assert.equal(meta(html, /<html lang="([^"]+)"/), lang);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `${path}: one h1`);
    assert.ok(meta(html, /<title>([^<]+)<\/title>/), 'title');
    assert.ok(meta(html, /<meta name="description" content="([^"]+)"/), 'description');
    assert.equal(meta(html, /<link rel="canonical" href="([^"]+)"/), SITE + path);
    assert.equal(meta(html, /hreflang="pl" href="([^"]+)"/), SITE + '/');
    assert.equal(meta(html, /hreflang="en" href="([^"]+)"/), SITE + '/en/');
    assert.equal(meta(html, /hreflang="x-default" href="([^"]+)"/), SITE + '/');
    assert.ok(!/name="robots" content="noindex"/.test(html), `${path} must be indexable`);
    assert.match(html, /http-equiv="content-security-policy"/i, 'CSP meta');
    assert.match(res.headers.get('strict-transport-security') ?? '', /max-age=\d{7,}/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(res.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/);
    assert.ok(res.headers.get('permissions-policy'));
  }
});

test('thank-you pages are noindex and left out of the sitemap', async () => {
  for (const path of ['/dziekujemy/', '/en/thank-you/']) {
    const res = await get(path);
    assert.equal(res.status, 200, path);
    assert.match(await res.text(), /name="robots" content="noindex"/, path);
  }
  const sitemap = await (await get('/sitemap-0.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  assert.deepEqual(urls, [SITE + '/', SITE + '/en/']);
  const robots = await (await get('/robots.txt')).text();
  assert.match(robots, /Sitemap: https:\/\/www\.perfind\.pl\/sitemap-index\.xml/);
});

test('missing pages send a real 404 with a way back', async () => {
  const res = await get('/no-such-page/');
  assert.equal(res.status, 404);
  assert.match(await res.text(), /href="\/"/);
});

test('cache policy: hashed assets immutable, HTML revalidated', async () => {
  const html = await (await get('/')).text();
  const asset = html.match(/\/_astro\/[^"']+\.(js|css)/)?.[0];
  assert.ok(asset, 'a hashed asset is referenced');
  assert.match((await get(asset)).headers.get('cache-control') ?? '', /immutable/);
  assert.match((await get('/')).headers.get('cache-control') ?? '', /max-age=0|no-cache/);
});

test('contact endpoint: only POST, never cached', async () => {
  const res = await get('/api/contact/');
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'POST');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('contact form rejects cross-site posts', async () => {
  const res = await post(valid, { Origin: 'https://attacker.example', 'X-Forwarded-For': '203.0.113.2' });
  assert.equal(res.status, 403);
});

test('contact form explains invalid fields and sends nothing', async () => {
  const res = await post({ lang: 'en', name: 'A', email: 'not-an-email', message: 'short' }, { 'X-Forwarded-For': '203.0.113.3' });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.deepEqual(Object.keys(body.errors).sort(), ['email', 'message', 'name']);
});

test('contact form: honeypot submissions get a quiet success', async () => {
  const res = await post({ ...valid, website: 'spam.example' }, { 'X-Forwarded-For': '203.0.113.4' });
  assert.equal(res.status, 200);
});

test('contact form: honest error when email delivery is unavailable', async () => {
  const res = await post(valid, { 'X-Forwarded-For': '203.0.113.5' });
  assert.equal(res.status, 503);
  // Without JavaScript the browser is sent back to the form with an error message.
  const plain = await post(valid, { Accept: 'text/html', 'X-Forwarded-For': '203.0.113.6' });
  assert.equal(plain.status, 303);
  assert.match(plain.headers.get('location') ?? '', /form=error/);
});

test('contact form rate-limits one visitor', async () => {
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await post({ lang: 'pl' }, { 'X-Forwarded-For': '203.0.113.7' })).status);
  assert.deepEqual(codes, [422, 422, 422, 422, 422, 429]);
  // Another visitor is unaffected.
  assert.equal((await post({ lang: 'pl' }, { 'X-Forwarded-For': '203.0.113.8' })).status, 422);
});
