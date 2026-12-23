# SEO performance audit (Phase 7)

Generated: 2026-12-23. **Informational only** — re-run `node scripts/seo-phase7-perf.js`.

## Build

- Bundled CSS: `css/site.css` (query `?v=20261223`)
- HTML files patched: **210** / 210
- Google Fonts: non-blocking `media=print` + `onload` pattern
- Scripts: root-relative `/js/*`, `defer` on external script tags

## Image scan (sample rules)

- No missing `alt` or obvious non-WebP content images flagged in this pass.

## Affiliate outbound links (reffpa.com)

- All sampled affiliate anchors include `sponsored`, `nofollow`, and `target="_blank"`.

## Manual follow-up

- Run [PageSpeed Insights](https://pagespeed.web.dev/) mobile on `/`, `/slots`, one blog post.
- Confirm `*.pages.dev` returns `X-Robots-Tag: noindex` after deploy.
