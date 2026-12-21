# Letting perfind.pl show your sites live

The **Try it live** button on perfind.pl opens each project inside a frame (an `<iframe>`). Browsers only allow that if the framed site says so. Each site sends a security header that answers one question: *"Which websites may show me inside a frame?"*

Today (checked 15 Dec 2026):

| Site | Can perfind.pl frame it now? | What's blocking it |
| --- | --- | --- |
| perfind.in | ✅ Yes | nothing (but see "Recommended" below) |
| yaga-studio-production.up.railway.app | ✅ Yes | nothing |
| ossqual.in | ✅ Yes | nothing |
| hasanbhati.com | ✅ Yes | nothing |
| washing-service-production.up.railway.app | ❌ No | `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'` |
| linkiac.eu | ❌ No | `X-Frame-Options: DENY` |
| mckowroclaw.pl | ❌ No | CSP `frame-ancestors` allows only Hostinger's site builder (checked 21 Dec 2026). Changing it needs Hostinger support or a move off the builder. |

Blocked sites still show their video on perfind.pl and an **Open website** button. The **Try it live** button appears only for sites marked `embeddable: true` in `src/data/site.ts`.

## The goal for every site

Each site should allow **itself and perfind.pl**, and nobody else. Add this response header:

```
Content-Security-Policy: frame-ancestors 'self' https://www.perfind.pl https://perfind.pl
```

…and **remove** any `X-Frame-Options` header. `X-Frame-Options` can't list another site, so it would keep blocking. Modern browsers use `frame-ancestors` instead.

If a site already sends a `Content-Security-Policy` header, don't add a second one. Edit the existing one: replace its `frame-ancestors ...;` part (or add one at the end).

> **Recommended for perfind.in, ossqual.in and hasanbhati.com too.** They currently allow *any* website to frame them, which exposes them to "clickjacking" (a hostile page overlaying invisible buttons). Adding the header above fixes that and still lets perfind.pl show them.

## How to change the header, by how the site is built

Find the stack each site uses and follow that section. After any change, redeploy the site.

### A. Express (Node) with `helmet`

This is the most likely setup for the Railway demos, because their headers look like helmet's defaults.

```js
app.use(
  helmet({
    frameguard: false, // stops sending X-Frame-Options
    contentSecurityPolicy: {
      directives: {
        // keep the directives you already have, and set:
        'frame-ancestors': ["'self'", 'https://www.perfind.pl', 'https://perfind.pl'],
      },
    },
  }),
);
```

### B. Express without helmet, or any Node server

Search the code for `X-Frame-Options` and `frame-ancestors` and change them as follows:

```js
res.removeHeader('X-Frame-Options');
// in the existing CSP string, use:
// frame-ancestors 'self' https://www.perfind.pl https://perfind.pl
```

### C. Next.js (`next.config.js`)

```js
async headers() {
  return [{
    source: '/:path*',
    headers: [
      { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://www.perfind.pl https://perfind.pl" },
    ],
  }];
},
```

Delete any `X-Frame-Options` entry in the same file. Also check `middleware.ts`, which sometimes sets it.

### D. Vercel (`vercel.json`) or Netlify / Cloudflare Pages (`_headers` file)

```
/*
  Content-Security-Policy: frame-ancestors 'self' https://www.perfind.pl https://perfind.pl
```

### E. Nginx

```nginx
# remove:  add_header X-Frame-Options ...;
add_header Content-Security-Policy "frame-ancestors 'self' https://www.perfind.pl https://perfind.pl" always;
```

### F. Hostinger shared hosting / Apache (`.htaccess`)

```apache
<IfModule mod_headers.c>
  Header always unset X-Frame-Options
  Header always set Content-Security-Policy "frame-ancestors 'self' https://www.perfind.pl https://perfind.pl"
</IfModule>
```

## Check that it worked

1. Open PowerShell and run (replace the URL):

   ```powershell
   curl.exe -sI https://linkiac.eu/ | Select-String -Pattern "frame"
   ```

   You should see `frame-ancestors 'self' https://www.perfind.pl https://perfind.pl` and **no** `x-frame-options` line.
2. In this repo, open `src/data/site.ts` and set `embeddable: true` for that project.
3. Run `npm run build`, then `npx astro preview --port 4322`, then `node scripts/check-live-previews.mjs`. Every project should print `OK`.
4. Deploy perfind.pl.

## Notes

- **linkiac.eu and ossqual.in:** you asked to show only the landing pages. The live preview opens the landing page, but a visitor *can* click **Log in** inside the frame, just as on the real site. Most auth providers block sign-in inside frames anyway. If you'd rather not allow it at all, leave those two at `embeddable: false`; they'll keep the video and the **Open website** button.
- **If you change a demo's address** (for example to a `perfind.pl` subdomain, see below), update `url` in `src/data/site.ts` and the `DEMO_ORIGINS` list in `astro.config.mjs`. perfind.pl's own CSP only allows framing the addresses in that list.
- **Re-recording videos** after a site changes: `npm run record` (all) or `npm run record -- linkiac` (one). Files go to `public/work/`.

## Optional: nicer demo addresses (`demo-laundry.perfind.pl` etc.)

It takes about **15–20 minutes per demo**, plus up to an hour for DNS and the certificate to propagate. No code changes are needed in the demos.

1. Railway → the demo service → **Settings → Networking → Custom Domain** → enter e.g. `laundry.demo.perfind.pl`. Railway shows a **CNAME** target.
2. In the DNS for perfind.pl, add a `CNAME` record from `laundry.demo` to that target. If using a DNS proxy, set it to **DNS only** unless Railway says otherwise.
3. Wait until Railway shows the domain as active (it issues HTTPS automatically).
4. Update `url`/`host` in `src/data/site.ts`, add the new origin to `DEMO_ORIGINS` in `astro.config.mjs`, run `npm run record -- home-services`, and deploy.

Worth doing before you show demos to prospects. `*.up.railway.app` looks temporary, and a `perfind.pl` subdomain shows the demo is yours.
