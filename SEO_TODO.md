# SEO owner follow-ups (asia888.cc)

Placeholders and approvals tracked across SEO phases. Do not treat bracketed items as verified facts.

## Legal & markets

- [ ] **Legal review of target markets** — confirm which jurisdictions this guide may address (MY, SG, AU, etc.) before expanding regional claims.
- [ ] **Publisher legal entity name and registered address** for asia888.cc (`/about`, `/contact`).

## Licence & certification verification URLs

- [ ] **Official Anjouan (or relevant authority) licence lookup URL** to confirm operator licence **ALSI-202504032-FI2** (`/about#verify-licence`).
- [ ] **Operator-specific iTech Labs certificate / verification page** for Asia888 games (`/about#verify-certificates`).
- [ ] **Operator-specific eCOGRA seal or certificate page** for Asia888 (`/about#verify-certificates`).

## Contact & editorial

- [ ] **Typical editorial response time** (`/contact`).
- [ ] **Monitored phone number** for guide editorial enquiries, if any (`/contact`).
- [ ] **Additional authors/editors** and verifiable credentials for Leonard Du or team (`/about#team`, `/author/leonard-du`).

## Site-wide stats (`assets/data/site-stats.json`)

- [ ] **Owner confirm** lobby counts (3,000+ total / 2,600+ slots / 160+ live / 38+ sports / 550+ leagues / 50+ studios), RM20 & RM50 cashier minima, and welcome bonus caps match the live operator cashier.
- [ ] **USD approximate** conversion date and amount for RM3,500 cap—update `welcomeBonusUsdApproxLabel` when operator FX changes.

## Operator product (guide must not invent)

- [ ] **Stable URL for Asia888 responsible-gambling / self-exclusion help** in operator cashier (`/responsible-gambling`).

## Phase 5 content (implemented — verify after deploy)

- [x] **301 redirects** (see `_redirects`) from 3 near-duplicate posts to pillar URLs; duplicate HTML kept with `noindex` + merge notice.
- [x] **Pillar guides:** `/asia888-review`, `/deposits-withdrawals`, `/bonus-wagering` (outlines + TODOs).
- [x] **Slot/game reviews:** summary table + TODO blocks injected on `*review*` / `slot-breakdown` posts.
- [x] **Strategy posts:** house-edge caveat injected on matched slugs.
- [ ] **Translate** top pages (MY/ZH) — owner confirmation required.
- [ ] Fill **[TODO]** rows in review summary tables (provider links, pros/cons, testing notes).
- [ ] **Mega888 / PG Soft series** provider hub merges — not executed (audit: keep/rewrite only).

## Phase 6 — internal links & crawlability (implemented)

- [x] **Topic clusters** — `assets/data/link-clusters-phase6.json` + `see also` fallbacks for thin in-prose links.
- [x] **Site graph** on all blog posts (pillars + trust hubs); **related posts** enriched from clusters.
- [x] **Preview host** `*.pages.dev` — `X-Robots-Tag: noindex, nofollow` via `functions/_middleware.js` (verify after deploy).
- [x] Footer sitemap + hub phrase links to `/asia888-review`, `/deposits-withdrawals`, `/bonus-wagering`.

## Phase 7 — performance & validation (implemented)

- [x] **`SEO_CHECKLIST.md`** — post-deploy validation steps.
- [x] **`scripts/seo-phase7-perf.js`** — async Google Fonts, `/js` path normalisation, CSS cache bump, `SEO_PERF_REPORT.md`.
- [x] **`_headers`** cache hints for `/css/*`, `/js/*`, `/assets/*`.
- [ ] Owner **sign-off row** in `SEO_CHECKLIST.md` after first production checklist run.