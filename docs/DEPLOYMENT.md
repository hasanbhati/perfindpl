# Deploying perfind.pl

## Vercel or Cloudflare: what the host does, and why Cloudflare

Both would do the same two jobs for this site:

1. **Serve the pages** (HTML, images, videos, fonts) from servers close to each visitor (a CDN).
2. **Run one small piece of server code**: `/api/contact/`, which receives the form and emails it to contact@perfind.pl via Resend. Everything else is static.

| | Cloudflare (Workers) | Vercel |
| --- | --- | --- |
| Free plan allows a business site | **Yes** | **No.** The Hobby plan is non-commercial; an agency site needs Pro (about $20/month per member). |
| Bandwidth for the project videos (~5 MB) | Static files are free and unmetered | Included up to a quota |
| DNS | Free DNS for perfind.pl, managed in the same dashboard | Uses your existing DNS |
| Cookie-free visitor stats | Built in (Web Analytics), free | Vercel Analytics, a paid add-on for business use |
| Spam protection for the form | Rate-limiting rule in the dashboard | Needs code or a paid firewall |
| Preview deploys per Git branch | Yes | Yes (Vercel's are a bit more polished) |

**Recommendation: Cloudflare.** It's €0/month for this site, legally fine for commercial use, and covers DNS, analytics and form-abuse protection in one place. The project is already set up for it (`@astrojs/cloudflare`). Moving to Vercel later means swapping one adapter line.

*Check current pricing pages before signing up; plans change.*

---

## One-time setup (about an hour)

You'll need accounts in **your company's name** (best-practices doc §19: the client, here PerFind, must own them). Turn on two-factor authentication for each.

### 1. Put the code on GitHub
Create a **private** repository (e.g. `perfind-pl`) and push this folder. `.gitignore` already excludes secrets and build output. The brand kit (21 MB), asset guide PDF and best-practices `.docx` are committed too as source material; remove them from the repo if you'd rather keep them local only.

### 2. Move perfind.pl's DNS from Hostinger to Cloudflare (domain stays registered at Hostinger)
1. Cloudflare → **Add a domain** → `perfind.pl` → Free plan. Cloudflare imports the existing records.
2. **Before changing anything, compare the imported list with Hostinger's DNS zone.** Make sure **all Google Workspace records** came across exactly:
   - `MX` records (Google's: `smtp.google.com`, priority 1, or the older `aspmx.l.google.com` set)
   - `TXT` on `perfind.pl` with `v=spf1 include:_spf.google.com ~all`
   - `TXT` on `google._domainkey` (DKIM), if you've enabled it in Google Admin
   - any `google-site-verification` TXT

   If one is missing, email to contact@perfind.pl stops. Add any missing ones by hand.
3. In Hostinger → Domains → perfind.pl → **DNS / Nameservers** → change to the two nameservers Cloudflare shows. Wait until Cloudflare says *Active* (minutes to a few hours).
4. Send a test email to contact@perfind.pl from a personal account and confirm it arrives.

### 3. Create the Worker and connect GitHub
1. Cloudflare → **Workers & Pages → Create → Import a repository** → pick the repo.
2. Build command: `npm run build`. Deploy command: `npx cf deploy --prebuilt`.
3. After the first deploy: Worker → **Settings → Domains & Routes → Add → Custom domain** → `www.perfind.pl`, then also `perfind.pl`.
4. Redirect the bare domain to www: Cloudflare → perfind.pl → **Rules → Redirect Rules → Create** → "Redirect from root to WWW" template → status **301**.

Every push to `main` now deploys automatically. Other branches get preview URLs. Keep those private (Settings → Preview URLs → restrict, or protect them with Cloudflare Access).

### 4. Email delivery for the contact form (Resend)
1. Create an account at resend.com → **Domains → Add** `perfind.pl`, region **EU (Ireland)**.
2. Resend lists DNS records. Add them in Cloudflare DNS (set each to **DNS only**, grey cloud):
   - `TXT resend._domainkey` (DKIM)
   - `MX send` + `TXT send` (bounce handling and SPF on the `send.` subdomain)

   These don't touch Google's records on the root domain, so the two can coexist.
3. Add DMARC if you don't have one: `TXT _dmarc` → `v=DMARC1; p=none; rua=mailto:contact@perfind.pl`. Read the reports for a few weeks before tightening it to `quarantine`.
4. Wait for Resend to show the domain as **Verified**, then **API Keys → Create** with *Sending access* only, limited to perfind.pl.
5. Cloudflare → Worker → **Settings → Variables and Secrets → Add** → type **Secret**, name `RESEND_API_KEY`, paste the key. Redeploy.

The form sends **from** `website@perfind.pl` **to** `contact@perfind.pl`, with **Reply-To** set to the visitor. Pressing Reply in Gmail answers the customer directly. To change the addresses, set `CONTACT_TO` / `CONTACT_FROM` as plain variables in the same screen.

Without the key, the form shows an honest error message pointing people to contact@perfind.pl, and nothing is lost silently.

### 5. Protect the form from abuse
Cloudflare → perfind.pl → **Security → WAF → Rate limiting rules → Create**:
- If URI Path equals `/api/contact/` and method is `POST`
- When rate exceeds **5 requests per 1 minute** per IP → **Block** for 10 minutes.

The form also has a hidden honeypot field and a minimum fill time. Resend's idempotency key stops double-clicks or retries from sending the same enquiry twice.

### 6. Visitor statistics (cookie-free)
Cloudflare → **Analytics & Logs → Web Analytics → Add a site** → perfind.pl → choose **automatic setup** (no code needed when the domain is on Cloudflare). It sets no cookies, so no cookie banner is required. The privacy policy already says this.

### 7. Search Console
1. search.google.com/search-console → **Add property → Domain** → `perfind.pl` → add the TXT record it gives you in Cloudflare DNS.
2. **Sitemaps** → submit `https://www.perfind.pl/sitemap-index.xml`.
3. **URL Inspection** → test `https://www.perfind.pl/` and `https://www.perfind.pl/en/` → *Request indexing*.
4. Optional: create a Google Business Profile for PerFind (service-area business, no public address needed).

---

## Day-to-day

| Task | Command |
| --- | --- |
| Run locally | `npm run dev` → http://localhost:4321 |
| Production build + local preview | `npm run build` then `npx astro preview --port 4322` |
| Accessibility + weight audit (preview must be running) | `node scripts/audit.mjs` |
| Check live previews load (preview must be running) | `node scripts/check-live-previews.mjs` |
| Re-record project videos | `npm run record` (or `npm run record -- <slug>`) |
| Re-record the Shopify store demo (password-protected) | `$env:STORE_PASSWORD='<storefront password>'; npm run record -- store` |
| Type check | `npm run check` |
| Manual deploy (needs `npx cf auth login` once) | `npm run deploy` |

Content (all copy, prices, projects, team) lives in **`src/data/site.ts`**, with Polish and English side by side.

## Rollback
Cloudflare → Worker → **Deployments** → pick the previous version → **Rollback**. This takes seconds. Static files and the form handler roll back together.
