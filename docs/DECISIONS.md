# Architecture decisions

Short record of how perfind.pl is built and when to revisit it (§2 of the Web Development Best Practices Reference 2026).

| Area | Decision | Trade-off | Revisit when |
| --- | --- | --- | --- |
| Rendering | Astro prerenders every page to static HTML. Only `POST /api/contact/` runs on the server. | Content changes need a rebuild and redeploy. | Staff need to edit content without a developer, or pages become personalised. |
| Hosting | Hostinger Node.js web app, deployed from `main` on GitHub. `dist/server.mjs` wraps Astro's handler and sets HTTP headers. | One Node process: the form's rate limit is in memory and resets on restart. | Traffic needs several processes. Move the rate limit to a shared store or the host's firewall. |
| Content | All copy, prices and contact details live in `src/data/site.ts` (PL + EN). | Editing needs a code change. | A non-developer owns the copy. Move it to a headless CMS with preview. |
| Form | Server-side validation, honeypot, origin check, idempotency key, rate limit (5 per visitor per 10 min, 40 per hour site-wide), sent through Resend. No database. | If Resend is down the visitor sees an error and the email address. Nothing is queued. | Enquiries become business-critical. Add a durable queue or store before replying "sent". |
| Identity | None. There are no accounts or admin area. | — | Any login, client portal or CMS is added. Apply §8 of the reference. |
| Privacy | No cookies, analytics or third-party requests on page load. Demo sites load only after "Try it live" is clicked. | No traffic data. | Analytics are added. Add a consent banner first (§9). |
| Hero | Three.js glass scene starts loading immediately, with a plain-HTML headline fallback (no WebGL2, data saver, a slow load or a script failure). | About 150 KB of extra compressed JavaScript at first load. | Field data shows a slow LCP or INP on mobile. |
| Caching | Hashed `/_astro/` assets and fonts are immutable. HTML revalidates on every visit. `/api/` is `no-store`. | — | A CDN is put in front. Re-check that HTML still revalidates. |

Rollback: redeploy the previous commit in hPanel, or revert in Git and push. The site has no database, so rolling back the code restores the site.
