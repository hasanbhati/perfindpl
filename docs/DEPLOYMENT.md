# Deploying perfind.pl on Hostinger

The site runs as a Node.js web app. Astro prerenders the seven HTML pages into `dist/client/`. The server also handles `POST /api/contact/` at request time. Publishing only the static files leaves the form offline. Keep the server bundle outside the public directory.

## hPanel settings

Use **Websites → perfind.pl → Deployments**. The connected GitHub repository is [hasanbhati/perfindpl](https://github.com/hasanbhati/perfindpl), branch `main`.

| Setting | Value |
| --- | --- |
| Root directory | `./` |
| Framework | Astro with a Node.js backend |
| Node.js | 22.x (at least 22.23.4) or 24.x |
| Package manager | npm |
| Build command | `npm run build` |
| Build output | `dist` |
| Entry file | `server.mjs` |
| Start command, if shown | `npm start` |

The build copies `scripts/server.mjs` to `dist/server.mjs`. This entry file loads Astro's standalone handler from `dist/server/entry.mjs`, sets the site's HTTP headers, and listens on the host's `PORT`. Keep the host's assigned port.

See [Hostinger's web app settings](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) and [Astro's Hostinger guide](https://docs.astro.build/en/guides/deploy/hostinger/).

## Contact form

1. Verify the sending domain `perfind.pl` in Resend using its DNS records. Keep existing Google Workspace mail records in place.
2. In Hostinger's **Environment variables**, add `RESEND_API_KEY` with sending access to the verified domain. Keep the key out of Git and client code.
3. Optionally set `CONTACT_FROM` and `CONTACT_TO` before the build. They default to `PerFind website <website@perfind.pl>` and `contact@perfind.pl`.
4. Redeploy after changing variables. Verify delivery to the inbox and that Reply addresses the visitor.

Without a key, the site builds and valid enquiries return HTTP 503 with a fallback email address in the UI. For development, copy `.env.example` to `.env` and run `npm run dev`. For a local production build, pass the key at runtime or run `node --env-file=.env dist/server.mjs`.

## Verification

- Run `npm run verify` locally (type-check, build and smoke test, the same as CI). Check that the CI run for the commit passed on GitHub before deploying.
- After pushing to `main`, check the matching commit in hPanel. Use **Redeploy** if automatic deployment is off.
- Check both home pages, `/sitemap-index.xml`, and a missing URL. A GET request to `/api/contact/` should return 405 with `Allow: POST`. A 404 or HTML homepage here means the backend is missing.
- Review [the launch checklist](LAUNCH-CHECKLIST.md), including the outstanding [company details](PLACEHOLDERS.md).
- To roll back, select the last working deployment in hPanel if available, or revert the change in Git and redeploy.

## Local tools

| Task | Command |
| --- | --- |
| Smoke test the production build | `npm test` (after `npm run build`) |
| Run a preview for the audit scripts | `npm run preview -- --port 4322` |
| Accessibility and page weight | `node scripts/audit.mjs` |
| Check live previews | `node scripts/check-live-previews.mjs` |
| Re-record demo videos | `npm run record` or `npm run record -- <slug>` |
| Re-record the protected Shopify demo | Set `STORE_PASSWORD` in the shell and run `npm run record -- store` |
