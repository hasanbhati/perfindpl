# perfind.pl: release record

Based on §20 of *Web Development Best Practices Reference 2026*. Mark items only after testing; link evidence.

Site and domain: www.perfind.pl · Version: ______ · Release owner: Hasan Bhati · Date: ______

## Already verified in development (15 Dec 2026)
- [x] Primary task (send an enquiry) and failure paths: invalid fields → inline errors, focus moves to the first error; provider down → honest error + email fallback; works without JavaScript (303 → thank-you page); honeypot; duplicate-submit protection (idempotency key).
- [x] axe WCAG 2.2 AA scan: **0 violations** on all 4 page types (home PL/EN, thank-you, 404).
- [x] Keyboard: skip link, visible 3 px focus ring, mobile menu (focus in, Escape closes, focus returns), live-preview dialog (Escape closes, focus returns, page scroll restored).
- [x] Reduced motion: no entrance movement, hero renders one still frame, no autoplay video, no scroll-linked animation. Every recording has a pause button (WCAG 2.2.2).
- [x] 375 px viewport: no horizontal scroll; layout checked at 375, 1024 and 1440 px.
- [x] Speed budget: the 3D hero (about 150 KB gzipped) starts loading straight away so the glass can assemble on first view. It never loads with Save-Data or without WebGL2, and a plain headline shows if it is slow. LCP element is text. Hero poster image ≤ 150 KB. Fonts subset to Latin + Polish, `font-display: swap`.
- [x] Security headers: CSP (hashed scripts, `frame-src` limited to the demo sites), `frame-ancestors 'none'`, HSTS (without `includeSubDomains` until every subdomain serves HTTPS), nosniff, Referrer-Policy, Permissions-Policy. No secrets in the client bundle. `/api/` responses are `no-store`.
- [x] Contact form: origin check (cross-site posts get 403), rate limit (5 per visitor per 10 minutes, 40 per hour site-wide), visitor details kept out of logs (errors log a reference ID).
- [x] Automated release checks: `npm test` (`scripts/smoke.mjs`) runs against the production build: status codes, headers, canonicals, hreflang, sitemap, noindex, cache policy and the form's failure paths. GitHub Actions runs check → build → test on every push. Dependabot proposes updates.
- [x] SEO: unique titles/descriptions, canonical, reciprocal hreflang (pl/en/x-default), sitemap, robots.txt, `noindex` on thank-you pages, real HTTP 404, Open Graph image 1200×630, JSON-LD (ProfessionalService + FAQPage).
- [x] Privacy: no cookies, no third-party requests on page load. External sites load only after "Try it live" is clicked.

## Before public release
- [ ] Restore the privacy policy (removed for now, see `docs/PLACEHOLDERS.md` #1) with the company's legal details, and link it from the form and footer. The form collects personal data.
- [ ] Read through all copy and prices in `src/data/site.ts`.
- [ ] Resend domain verified; `RESEND_API_KEY` secret set; **send a real test enquiry and reply to it** from Gmail.
- [ ] On the live host, confirm the rate limit sees real visitor addresses: six quick invalid posts from one phone should end in an error message, while a second device still works.
- [ ] Test on a real iPhone (Safari) and Android phone (Chrome): hero, video playback, menu, form with the keyboard open.
- [ ] Test with NVDA (Windows) or VoiceOver: headings, form errors, success message.

## On the live domain
- [ ] `http://perfind.pl`, `https://perfind.pl` and `http://www.perfind.pl` all 301 to `https://www.perfind.pl/`.
- [ ] `curl.exe -sI https://www.perfind.pl/` shows the security headers.
- [ ] Email to contact@perfind.pl still arrives (Google MX intact).
- [ ] Search Console: Domain property verified, sitemap submitted, both home pages inspected.
- [ ] Check enquiries and Hostinger runtime logs in the first 24 hours. Review Search Console coverage in the first week.

Decision: ☐ Release ☐ Hold · Approver: ______ · Exceptions: ______
