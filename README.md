# perfind.pl

PerFind's agency website. Astro 7 (static pages + one Cloudflare Worker route for the contact form), Three.js hero, Polish (`/`) and English (`/en/`).

```
npm install
npm run dev            # http://localhost:4321
npm run build          # production build into .cloudflare/output
```

| Where | What |
| --- | --- |
| `src/data/site.ts` | **All copy, prices, projects, team, contact details (PL + EN)** |
| `src/components/` | Page sections (Hero, Services, Work, Process, Team, Faq, Contact) |
| `src/scripts/hero-scene.ts` | 3D ribbons + liquid cursor reveal (WebGL, lazy-loaded) |
| `src/pages/api/contact.ts` | Form handler → Resend email |
| `src/styles/global.css` | Brand tokens (from the PerFind Rise kit), type, buttons |
| `public/work/` | Project recordings + posters (`npm run record` regenerates) |
| `scripts/` | Demo recorder, live-preview smoke test, accessibility/weight audit |
| `docs/` | Deployment, live-preview setup for the demo sites, placeholders, launch checklist |

Secrets: copy `.dev.vars.example` to `.dev.vars` for local form testing. Never commit it.
Brand source: `PerFind_Rise_Brand_Kit/` (guidelines in `01-Guide`). Fonts: Geist (SIL OFL, `public/fonts/OFL.txt`).
