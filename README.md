# perfind.pl

PerFind's agency website uses Astro 7, a Three.js hero and a Node.js contact form. The Polish (`/`) and English (`/en/`) pages are prerendered.

Use Node.js 22.23.4 or newer (`.nvmrc` pins 24 for development and CI). See the [Hostinger deployment guide](docs/DEPLOYMENT.md) for the application settings.

```
npm install
npm run dev            # http://localhost:4321
npm run build          # dist/client and dist/server
npm start              # serve the production build on PORT (default 4321)
npm test               # smoke test against the production build (run after build)
npm run verify         # check + build + test, as CI does
```

| Where | What |
| --- | --- |
| `src/data/site.ts` | **All copy, prices, projects, team, contact details (PL + EN)** |
| `src/components/` | Page sections (Hero, Services, Work, Process, Team, Faq, Contact) |
| `src/scripts/hero-scene.ts` | Glass hero: shattered slab that assembles on load and glues together on scroll (WebGL, plain fallback) |
| `src/pages/api/contact.ts` | Form handler → Resend email |
| `src/styles/global.css` | Brand tokens (from the PerFind Rise kit), type, buttons |
| `public/work/` | Project recordings + posters (`npm run record` regenerates) |
| `scripts/` | Release smoke test, demo recorder, live-preview check, accessibility/weight audit |
| `docs/` | Architecture decisions, deployment, live-preview setup, placeholders, launch checklist |

For local form testing with `npm run dev`, copy `.env.example` to `.env`. Never commit the key.
Brand source: `PerFind_Rise_Brand_Kit/` (guidelines in `01-Guide`). Fonts: Geist (SIL OFL, `public/fonts/OFL.txt`).
