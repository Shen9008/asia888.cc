'use strict';

const fs = require('fs');
const path = require('path');
const { walkHtml } = require('./lib/inject-partials.js');
const { bundleCss } = require('./lib/bundle-css.js');

const ROOT = path.resolve(__dirname, '..');
const OUT_REPORT = path.join(ROOT, 'SEO_PERF_REPORT.md');
const CSS_VERSION = '20261223';
const CSS_HREF = `/css/site.css?v=${CSS_VERSION}`;
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Syne:wght@400;500;600;700;800&display=swap';

const BLOCKING_FONT_RE =
  /<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*<link[^>]+fonts\.googleapis\.com\/css2[^>]+rel="stylesheet"[^>]*>/g;

const ASYNC_FONT_BLOCK = `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" href="${FONT_URL}" as="style">
  <link href="${FONT_URL}" rel="stylesheet" media="print" onload="this.media='all'">
  <noscript><link href="${FONT_URL}" rel="stylesheet"></noscript>`;

function optimizeFonts(html) {
  if (!html.includes('fonts.googleapis.com')) return html;
  if (html.includes('media="print" onload="this.media=\'all\'"')) return html;
  if (!BLOCKING_FONT_RE.test(html)) {
    // reset lastIndex after test
    BLOCKING_FONT_RE.lastIndex = 0;
    return html;
  }
  BLOCKING_FONT_RE.lastIndex = 0;
  return html.replace(BLOCKING_FONT_RE, ASYNC_FONT_BLOCK);
}

function normalizeAssetRefs(html) {
  let next = html.replace(/src="js\//g, 'src="/js/');
  next = next.replace(/href="css\//g, 'href="/css/');
  next = next.replace(/href="\/css\/site\.css\?v=[^"]+"/g, `href="${CSS_HREF}"`);
  return next;
}

function deferBlockingScripts(html) {
  return html.replace(
    /<script(?![^>]*\bdefer\b)(?![^>]*type="application\/ld\+json")([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g,
    '<script$1 src="$2"$3 defer></script>',
  );
}

function auditImages(files) {
  const issues = [];
  const imgRe = /<img[^>]+>/gi;
  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const html = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = imgRe.exec(html)) !== null) {
      const tag = m[0];
      if (!/\balt=/.test(tag)) {
        issues.push({ file: rel, issue: 'missing alt', tag: tag.slice(0, 120) });
      }
      if (/\.(png|jpe?g)"/i.test(tag) && !/logo\.png|favicon/i.test(tag)) {
        issues.push({ file: rel, issue: 'non-webp src (review)', tag: tag.slice(0, 120) });
      }
      if (/loading="lazy"/.test(tag) && /fetchpriority="high"/.test(tag)) {
        issues.push({ file: rel, issue: 'lazy + high priority', tag: tag.slice(0, 120) });
      }
    }
  }
  return issues;
}

function auditAffiliateLinks(files) {
  const bad = [];
  const re = /<a\s[^>]*href="https?:\/\/reffpa\.com[^"]*"[^>]*>/gi;
  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const html = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = re.exec(html)) !== null) {
      const tag = m[0];
      if (!/rel="[^"]*sponsored/.test(tag) || !/nofollow/.test(tag)) {
        bad.push({ file: rel, tag: tag.slice(0, 160) });
      }
      if (!/target="_blank"/.test(tag)) {
        bad.push({ file: rel, issue: 'missing target=_blank', tag: tag.slice(0, 160) });
      }
    }
  }
  return bad;
}

function writePerfReport({ files, imageIssues, affiliateIssues, htmlChanged }) {
  const lines = [
    '# SEO performance audit (Phase 7)',
    '',
    `Generated: ${new Date().toISOString().slice(0, 10)}. **Informational only** — re-run \`node scripts/seo-phase7-perf.js\`.`,
    '',
    '## Build',
    '',
    `- Bundled CSS: \`css/site.css\` (query \`?v=${CSS_VERSION}\`)`,
    `- HTML files patched: **${htmlChanged}** / ${files.length}`,
    '- Google Fonts: non-blocking `media=print` + `onload` pattern',
    '- Scripts: root-relative `/js/*`, `defer` on external script tags',
    '',
    '## Image scan (sample rules)',
    '',
  ];
  if (!imageIssues.length) {
    lines.push('- No missing `alt` or obvious non-WebP content images flagged in this pass.');
  } else {
    lines.push(`| File | Issue | Snippet |`);
    lines.push(`|---|---|---|`);
    for (const row of imageIssues.slice(0, 40)) {
      lines.push(`| ${row.file} | ${row.issue} | ${row.tag.replace(/\|/g, '\\|')} |`);
    }
    if (imageIssues.length > 40) lines.push(`\n_…and ${imageIssues.length - 40} more._`);
  }
  lines.push('', '## Affiliate outbound links (reffpa.com)', '');
  if (!affiliateIssues.length) {
    lines.push('- All sampled affiliate anchors include `sponsored`, `nofollow`, and `target="_blank"`.');
  } else {
    for (const row of affiliateIssues.slice(0, 20)) {
      lines.push(`- **${row.file}**: ${row.issue || 'rel incomplete'} — \`${row.tag}\``);
    }
  }
  lines.push('', '## Manual follow-up', '', '- Run [PageSpeed Insights](https://pagespeed.web.dev/) mobile on `/`, `/slots`, one blog post.', '- Confirm `*.pages.dev` returns `X-Robots-Tag: noindex` after deploy.', '');
  fs.writeFileSync(OUT_REPORT, lines.join('\n'), 'utf8');
}

function runPhase7Perf() {
  bundleCss();
  const files = walkHtml(ROOT);
  let htmlChanged = 0;

  for (const file of files) {
    const before = fs.readFileSync(file, 'utf8');
    let after = before;
    after = optimizeFonts(after);
    after = normalizeAssetRefs(after);
    after = deferBlockingScripts(after);
    if (after !== before) {
      fs.writeFileSync(file, after, 'utf8');
      htmlChanged += 1;
    }
  }

  const imageIssues = auditImages(files);
  const affiliateIssues = auditAffiliateLinks(files);
  writePerfReport({ files, imageIssues, affiliateIssues, htmlChanged });

  console.log(
    `Phase 7 perf: ${htmlChanged}/${files.length} HTML updated; CSS ${CSS_HREF}; ` +
      `image flags ${imageIssues.length}; affiliate flags ${affiliateIssues.length}. Report: SEO_PERF_REPORT.md`,
  );

  return { htmlChanged, imageIssues: imageIssues.length, affiliateIssues: affiliateIssues.length };
}

if (require.main === module) {
  runPhase7Perf();
}

module.exports = { runPhase7Perf, CSS_VERSION, CSS_HREF };