# Placeholders to replace before / after launch

Everything here is visible on the site today with a sensible stand-in. Send me the items and I'll swap them in.

| # | What | Where it shows | Current stand-in | File to change |
| --- | --- | --- | --- | --- |
| 1 | **Company legal details** (full name, address, NIP) | Privacy policy, PL + EN, "Who controls your data" | `[Full company name], [address], NIP [number]` | `src/pages/polityka-prywatnosci.astro`, `src/pages/en/privacy.astro` |
| 3 | **Hasan's LinkedIn URL** | Team section | No LinkedIn link | `src/data/site.ts` → `team.people[0]` (PL and EN) |
| 6 | **Testimonials** | Not shown | Section intentionally omitted (no invented reviews) | ask me to add a section |
| 7 | **Client names on projects** | Projects | Described by type only, per your instruction | `src/data/site.ts` → `work.items` |

## Things I wrote that you should read once
- All Polish and English copy is in `src/data/site.ts`. Check especially the **FAQ answers** and the **"Clear scope" / "50% deposit" terms**: they're promises to customers.
- The privacy policy says unsuccessful enquiries are deleted **within 12 months**. Change the period if your practice differs.
- The contact section says "we reply … usually within one working day". Keep it only if that's realistic.
- The LinkedIn URL you gave is `linkedin.com/company/perfindrecruitments`. The name suggests the recruitment business (perfind.in). If perfind.pl has its own page, send me that link.
