# SEO program summary — asia888.cc (Phases 1–7)

**Site role:** Independent **affiliate guide** (not the licensed operator). **Canonical:** `https://asia888.cc`. **Stack:** Static HTML, Cloudflare Pages, Node build scripts, Strapi → `assets/data/blogs.json`.

## Commits by phase (local `main`)

| Phase | Focus | Key artifacts |
|------:|--------|----------------|
| 1 | Read-only audit | `SEO_AUDIT.md`, `scripts/seo-phase1-audit.js` |
| 2 | Trust & positioning | Trust banner, `/about`, `/contact`, RG, bylines, `SEO_TODO.md` |
| 3 | On-page consistency | `assets/data/site-stats.json`, meta/URL fixes, sitemap lastmod |
| 4 | Structured data | `scripts/lib/schema-jsonld.js`, Review schema removed on homepage |
| 5 | Content & pillars | `/asia888-review`, `/deposits-withdrawals`, `/bonus-wagering`, merges + review blocks |
| 6 | Internal links & crawl | `link-clusters-phase6.json`, `seo-phase6-crawl.js`, preview `noindex` middleware |
| 7 | Performance & checklist | `seo-phase7-perf.js`, `SEO_CHECKLIST.md`, `SEO_PERF_REPORT.md` |

**Deploy chain:** `npm run seo:apply` (or `npm run deploy` which runs it before Wrangler).

## Blocked on owner input (see `SEO_TODO.md`)

- Legal review of target markets (MY / SG / AU copy).
- Publisher legal entity name and registered address.
- Official **licence lookup** and **iTech Labs / eCOGRA** verification URLs for the operator.
- Operator **self-exclusion / RG** deep link in cashier.
- Filling `[TODO]` cells in review summary tables; optional **MY/ZH translations**.
- Confirm `site-stats.json` figures against live operator cashier.

## Ten highest-impact next steps

1. Complete licence and certificate **verification links** on `/about` (YMYL trust).
2. Owner sign-off on **site-stats.json** and bonus copy vs cashier.
3. Run **`SEO_CHECKLIST.md`** after next production deploy; fix any Rich Results errors.
4. PageSpeed mobile on `/` and `/slots`; address any new LCP regression.
5. Search Console: monitor **merged** URLs dropping from index; confirm 301s to pillars.
6. Expand **author credentials** on `/author/leonard-du` when verifiable bios exist.
7. Original **screenshots** for pillar guides where `[TODO]` notes ask for operator UI captures.
8. Monthly **full crawl** + `audit:links` after bulk blog sync from Strapi.
9. Brand impersonation monitoring (`site:` queries + manual brand search).
10. Optional: Mega888 / PG Soft **provider hub** merges flagged in Phase 1 audit (not executed).