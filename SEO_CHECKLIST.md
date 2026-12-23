# Post-deploy SEO validation — asia888.cc

Use this after each production deploy (`npm run deploy` or Cloudflare Pages promotion). Tick items and note dates in your runbook.

## 1. Crawl & index

- [ ] **Google Search Console** — property `https://asia888.cc/` verified.
- [ ] Submit **sitemap**: `https://asia888.cc/sitemap.xml` (expect ~205 URLs; merged duplicates excluded).
- [ ] **URL Inspection** — spot-check:
  - [ ] `https://asia888.cc/`
  - [ ] `https://asia888.cc/asia888-review`
  - [ ] `https://asia888.cc/deposits-withdrawals`
  - [ ] `https://asia888.cc/bonus-wagering`
  - [ ] One indexable blog post (trailing slash)
  - [ ] One **noindex** merged duplicate (should show `noindex, follow` only, not in sitemap)
- [ ] **`site:asia888.cc`** — no unexpected `pages.dev` URLs; homepage and hubs appear.
- [ ] **Preview host** — open any `*.asia888-cc.pages.dev` URL → response headers include `X-Robots-Tag: noindex, nofollow` (`functions/_middleware.js`).

## 2. Rich results & structured data

- [ ] [Google Rich Results Test](https://search.google.com/test/rich-results) on homepage (Organization, WebSite, FAQPage — no Review schema).
- [ ] Rich Results Test on one blog post (Article + BreadcrumbList; author = Person / Leonard Du).
- [ ] FAQ rich result on `/faq` matches **visible** FAQ copy.

## 3. Performance (mobile)

- [ ] [PageSpeed Insights](https://pagespeed.web.dev/) mobile — record LCP, CLS, INP for `/` and `/slots`.
- [ ] Hero image preloads (`home-main-visual.webp` on homepage; banner webp on hubs).
- [ ] No counter showing `0 /7` for live chat in **view-source** (stats should read final values).
- [ ] Fonts load without long render block (async font pattern in Phase 7).

## 4. On-page acceptance (quick grep / spot)

- [ ] No `meta name="keywords"` on indexable pages.
- [ ] Affiliate CTAs use `rel="sponsored nofollow noopener noreferrer"` (and `target="_blank"`).
- [ ] **Trust top** disclosure visible above the fold on homepage and a blog post.
- [ ] Product URLs extensionless (`/slots` not `/slots.html`); blog posts use **trailing slash**.
- [ ] Canonical matches live URL convention on 3 random pages.

## 5. Full crawl (monthly)

- [ ] Run Screaming Frog, Sitebulb, or SEOmator — fix new 404s and redirect chains.
- [ ] Compare crawlable URL count to `sitemap.xml` url count.
- [ ] Re-run `npm run audit:links` — zero posts with 0 in-prose blog links.

## 6. YMYL & brand monitoring (monthly)

- [ ] Review `/SEO_TODO.md` — resolve or update `[TODO]` placeholders (licence lookup URLs, publisher address, etc.).
- [ ] **Brand search** — `asia888`, `asia888.cc`, `Asia888 casino` — note impersonation or stale listings.
- [ ] Confirm stats still match `assets/data/site-stats.json` against operator cashier (bonus caps, RM minima).

## 7. Repo commands (pre-deploy)

```bash
npm run seo:apply    # partials, on-page, schema, content, crawl, perf, sitemap
npm run audit:links
node scripts/seo-phase1-audit.js   # optional inventory refresh → SEO_AUDIT.md
```

## Sign-off

| Role | Name | Date | Notes |
|------|------|------|-------|
| Owner | | | Legal/markets, licence verification URLs |
| Editor | | | Copy & `[TODO]` facts |
| Dev | | | Deploy + checklist complete |