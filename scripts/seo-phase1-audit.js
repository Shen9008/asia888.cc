'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'SEO_AUDIT.md');
const SITE = 'https://asia888.cc';

function walkPages() {
  const out = [];
  const rootHtml = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
  for (const f of rootHtml) out.push(path.join(ROOT, f));
  const authorDir = path.join(ROOT, 'author');
  if (fs.existsSync(authorDir)) {
    for (const f of fs.readdirSync(authorDir).filter((x) => x.endsWith('.html'))) {
      out.push(path.join(authorDir, f));
    }
  }
  const blogDir = path.join(ROOT, 'blog');
  if (fs.existsSync(blogDir)) {
    for (const d of fs.readdirSync(blogDir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const idx = path.join(blogDir, d.name, 'index.html');
      if (fs.existsSync(idx)) out.push(idx);
    }
  }
  return out;
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstMatch(html, re) {
  const m = html.match(re);
  return m ? m[1].trim().replace(/\s+/g, ' ') : '';
}

function urlForFile(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  if (rel === 'index.html') return `${SITE}/`;
  if (rel.endsWith('/index.html')) return `${SITE}/${rel.replace(/\/index\.html$/, '/')}`;
  return `${SITE}/${rel.replace(/\.html$/, '')}`;
}

function parsePage(file) {
  const html = fs.readFileSync(file, 'utf8');
  const main = html.match(/<main[\s\S]*?<\/main>/i);
  const bodyForWords = main ? main[0] : html;
  const text = stripTags(bodyForWords);
  const words = text ? text.split(/\s+/).length : 0;
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripTags(m[1]));
  const h2Count = (html.match(/<h2\b/gi) || []).length;
  const schemaTypes = [];
  for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(block[1]);
      const graph = j['@graph'] || [j];
      for (const node of graph) {
        if (node['@type']) {
          const t = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
          schemaTypes.push(...t);
        }
      }
    } catch {
      schemaTypes.push('INVALID_JSON');
    }
  }
  const internalLinks = new Set();
  for (const m of html.matchAll(/href="(\/[^"#?]*)/gi)) internalLinks.add(m[1]);
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
  let imgCount = imgs.length;
  let imgMissingAlt = 0;
  let imgEmptyAlt = 0;
  for (const tag of imgs.map((m) => m[0])) {
    const alt = tag.match(/\balt="([^"]*)"/i);
    if (!alt) imgMissingAlt += 1;
    else if (!alt[1].trim()) imgEmptyAlt += 1;
  }
  return {
    file: path.relative(ROOT, file).replace(/\\/g, '/'),
    url: urlForFile(file),
    title: firstMatch(html, /<title>([\s\S]*?)<\/title>/i).replace(/&amp;/g, '&'),
    metaDesc: firstMatch(html, /<meta name="description"\s+content="([^"]*)"/i),
    keywords: /<meta name="keywords"/i.test(html) ? 'yes' : 'no',
    h1: h1s.join(' | ') || '(none)',
    h2Count,
    words,
    canonical: firstMatch(html, /<link rel="canonical" href="([^"]+)"/i),
    robots: firstMatch(html, /<meta name="robots" content="([^"]+)"/i) || '(none)',
    schema: [...new Set(schemaTypes)].join(', ') || '(none)',
    byline: /page-byline|Leonard Du/i.test(html) && /Reviewed by/i.test(html) ? 'yes' : 'no',
    lastUpdated: (html.match(/Last reviewed[^<]{0,40}/i) || html.match(/dateModified["\s:]+([0-9-]+)/i) || [''])[0].slice(0, 60),
    internalOut: internalLinks.size,
    imgCount,
    imgAltIssues: imgMissingAlt + imgEmptyAlt,
    hasAffiliate: /reffpa\.com/i.test(html),
    affiliateRel: /rel="[^"]*sponsored/i.test(html) ? 'sponsored present' : 'check rel',
  };
}

function clusterBlog(slug, title) {
  const s = `${slug} ${title}`.toLowerCase();
  if (/fifa|world cup|world-cup|knockout-football|xg-|handicap|football-betting|tactical-trends|defensive-discipline|stalemate|underdog|clean-sheet|midfielder|fan-bases|bookmaker|opening-bell|group-stage|1x2/.test(s)) {
    return 'football-world-cup';
  }
  if (/nba|basketball|lakers|celtics|playoffs|draft|three-point/.test(s)) return 'nba-basketball';
  if (/review|mega888|megaways|gates-of|bonanza|sweet-bonanza|mahjong|pg-soft|slot|rtp|volatility|jackpot|reel|spin|great88|jin-qian|steam-tower|silent-run|lucky-neko|sugar-rush|cascading/.test(s)) {
    return 'slot-reviews-features';
  }
  if (/live casino|live-casino|baccarat|blackjack|roulette|dealer|game-show|sic bo|dragon tiger|zero-frame|latency-live/.test(s)) {
    return 'live-casino';
  }
  if (/sportsbook|sports-betting|esports|in-play|odds|acc[au]|parlay|handicap/.test(s)) return 'sports-betting';
  if (/asia888|login|withdraw|deposit|bankroll|bonus|welcome|promotion|vip|cashback|wallet|e-wallet|fpx|malaysia|sea|southeast/.test(s)) {
    return 'asia888-guides';
  }
  return 'general-gaming';
}

function recommendAction(cluster, words, slug, allSlugs) {
  const dupWithdrawal = /withdrawal.*delays?|withdrawals?-may-take|withdrawals?-get-delayed/.test(slug);
  const dupFootballHabits = /football-betting-habits|football-betting-behaviors/.test(slug);
  if (dupWithdrawal && slug !== 'why-casino-withdrawals-get-delayed-and-how-to-fix-them') return 'merge';
  if (dupFootballHabits && slug !== 'football-betting-behaviors-commonly-practiced-by-experienced-sportsbook-users') return 'merge';
  if (words < 400 && cluster !== 'slot-reviews-features') return 'rewrite';
  if (words < 250) return 'noindex';
  if (/^the-countries-with-the-most-passionate/.test(slug) && cluster === 'football-world-cup') return 'keep';
  return 'keep';
}

function main() {
  const pages = walkPages().filter((f) => !f.includes('partials') && !f.includes('templates'));
  const rows = pages.map(parsePage);
  const urlSet = new Set(rows.map((r) => r.url));
  const pathToUrl = new Map(rows.map((r) => {
    let p = r.url.replace(SITE, '') || '/';
    if (!p.endsWith('/') && r.file.startsWith('blog/')) p += '/';
    return [p, r.url];
  }));
  const inCount = new Map(rows.map((r) => [r.url, 0]));
  for (const r of rows) {
    const html = fs.readFileSync(path.join(ROOT, r.file.replace(/\//g, path.sep)), 'utf8');
    for (const m of html.matchAll(/href="(\/[^"#?]*)/gi)) {
      let p = m[1];
      const target = pathToUrl.get(p) || pathToUrl.get(p + '/') || pathToUrl.get(p.replace(/\/$/, ''));
      if (target && target !== r.url) inCount.set(target, (inCount.get(target) || 0) + 1);
    }
  }
  for (const r of rows) r.internalIn = inCount.get(r.url) || 0;

  const blogsPath = path.join(ROOT, 'assets/data/blogs.json');
  const blogs = JSON.parse(fs.readFileSync(blogsPath, 'utf8'));
  const blogSlugs = blogs.map((b) => b.slug);

  const titleMap = new Map();
  const descMap = new Map();
  const h1Map = new Map();
  for (const r of rows) {
    if (r.title) {
      if (!titleMap.has(r.title)) titleMap.set(r.title, []);
      titleMap.get(r.title).push(r.url);
    }
    if (r.metaDesc) {
      const d = r.metaDesc.slice(0, 80);
      if (!descMap.has(r.metaDesc)) descMap.set(r.metaDesc, []);
      descMap.get(r.metaDesc).push(r.url);
    }
    if (r.h1) {
      if (!h1Map.has(r.h1)) h1Map.set(r.h1, []);
      h1Map.get(r.h1).push(r.url);
    }
  }

  const dupTitles = [...titleMap.entries()].filter(([, u]) => u.length > 1);
  const dupDescs = [...descMap.entries()].filter(([, u]) => u.length > 1);
  const dupH1s = [...h1Map.entries()].filter(([, u]) => u.length > 1);

  const thin = rows.filter((r) => r.words < 600 && !r.file.includes('404'));
  const noByline = rows.filter((r) => r.file.startsWith('blog/') && r.byline === 'no');
  const imgIssues = rows.filter((r) => r.imgAltIssues > 0);
  const blogNoBodyImg = rows.filter((r) => r.file.startsWith('blog/') && r.imgCount === 0);
  const reviewSchema = rows.filter((r) => /Review/.test(r.schema));

  const clusters = {};
  for (const b of blogs) {
    const c = clusterBlog(b.slug, b.title || '');
    if (!clusters[c]) clusters[c] = [];
    const words = rows.find((r) => r.file === `blog/${b.slug}/index.html`)?.words || 0;
    const action = recommendAction(c, words, b.slug, blogSlugs);
    clusters[c].push({ slug: b.slug, title: b.title, words, action });
  }

  const redirects = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8');
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const locCount = (sitemap.match(/<loc>/g) || []).length;

  let md = `# SEO Audit — asia888.cc (Phase 1)\n\n`;
  md += `Generated: ${new Date().toISOString().slice(0, 10)}. **No content was modified.** Awaiting owner go-ahead for Phase 2+.\n\n`;
  md += `## Stack snapshot (pre-change)\n\n`;
  md += `- **Stack:** Static HTML on Cloudflare Pages; baked \`partials/header.html\` + \`partials/footer.html\`; \`css/site.css\`; Node scripts (\`apply-seo-fixes.js\`, \`generate-sitemap.js\`, Strapi \`content-sync\`).\n`;
  md += `- **Canonical host:** \`https://asia888.cc\` (extensionless product URLs via \`_redirects\`; blog uses trailing slash).\n`;
  md += `- **Deploy:** \`npm run deploy\` → Wrangler project \`asia888-cc\`; preview URLs \`*.asia888-cc.pages.dev\` mirror production with **no** \`noindex\` / host-specific \`_headers\` rule in repo.\n`;
  md += `- **Sitemap:** \`sitemap.xml\` urlset with **${locCount}** URLs; \`robots.txt\` allows all and points to sitemap.\n`;
  md += `- **Pages scanned:** ${rows.length} HTML files (root, author, blog posts, \`blog/index.html\`, \`404.html\`).\n\n`;

  md += `## URL convention notes\n\n`;
  md += `| Pattern | Example | In sitemap/canonical |\n|---|---|---|\n`;
  md += `| Homepage | \`/\` | yes |\n`;
  md += `| Hubs | \`/slots\`, \`/faq\` (no trailing slash) | yes |\n`;
  md += `| Blog post | \`/blog/{slug}/\` (trailing slash) | yes |\n`;
  md += `| Legacy \`.html\` | \`/slots.html\` | 301 → extensionless (\`_redirects\`) |\n\n`;

  md += `## Deployment / duplicate-host risk\n\n`;
  md += `- **\`*.asia888-cc.pages.dev\`:** Same files as production; \`_headers\` does not set \`X-Robots-Tag: noindex\` on preview host → **likely indexable duplicate** unless blocked in Cloudflare dashboard.\n`;
  md += `- **Recommendation (Phase 6, pending approval):** noindex preview host or 301 to \`asia888.cc\`.\n\n`;

  md += `## Summary flags\n\n`;
  md += `| Issue | Count |\n|---|---:|\n`;
  md += `| Duplicate titles | ${dupTitles.length} groups |\n`;
  md += `| Duplicate meta descriptions (exact) | ${dupDescs.length} groups |\n`;
  md += `| Duplicate H1 text | ${dupH1s.length} groups |\n`;
  md += `| Pages &lt; 600 words (main content) | ${thin.length} |\n`;
  md += `| Blog posts without visible byline | ${noByline.length} |\n`;
  md += `| Pages with missing/empty img alt | ${imgIssues.length} |\n`;
  md += `| Pages with \`meta keywords\` | ${rows.filter((r) => r.keywords === 'yes').length} |\n`;
  md += `| Blog posts with no in-page \`&lt;img\` | ${blogNoBodyImg.length} |\n`;
  md += `| Pages with \`Review\` JSON-LD (YMYL check) | ${reviewSchema.length} |\n\n`;
  if (thin.length) {
    md += `**Pages under 600 words (main):** ${thin.map((r) => `${r.url} (${r.words})`).join('; ')}.\n\n`;
  }
  if (blogNoBodyImg.length) {
    const blogSlug = (r) => r.file.replace('blog/', '').replace('/index.html', '');
    md += `**Blog posts without body images:** Most posts rely on OG/hero metadata only; ${blogNoBodyImg.length} articles have zero \`<img>\` in HTML (examples: ${blogNoBodyImg.slice(0, 8).map(blogSlug).join(', ')}…).\n\n`;
  }
  if (reviewSchema.length) {
    md += `**Review schema:** ${reviewSchema.map((r) => r.url).join(', ')} — confirm visible user reviews exist before keeping (Phase 4).\n\n`;
  }
  md += `**Internal link counts:** \"Links in\" includes global header/footer nav repeated on every page; use for relative prominence, not editorial links only.\n\n`;

  md += `## Conflicting claims to reconcile (Phase 3)\n\n`;
  md += `Manual spot-check + grep flags (verify against single source of truth in Phase 3):\n\n`;
  md += `- **Game counts:** \`3,000+\`, \`2,600+\` slots, \`160+\` live tables, \`38+\` sports, \`550+\` leagues — vary by page/template.\n`;
  md += `- **Payments:** RM20 min deposit / RM50 withdrawal stated on homepage and FAQ; confirm operator cashier.\n`;
  md += `- **Welcome bonus:** \`120% up to RM3,500 / $800\`, \`30×\`, \`21-day\` — promotions vs homepage vs JSON-LD FAQ.\n`;
  md += `- **Dates:** mix of **Sep 2026**, **Dec 2026**, title year **2026**, JSON-LD \`dateModified\` values differ per page.\n`;
  md += `- **Brand:** footer copyright uses **\"Asia88 Player Guide\"** (Asia88 vs Asia888); grep hits across site.\n`;
  md += `- **Positioning:** some legal/body copy still operator voice (\"our terms\", licence \"we\" hold) — see \`terms-conditions.html\`, older blog paragraphs.\n`;
  md += `- **Affiliate rel:** many CTAs use \`sponsored\` but not always \`nofollow\` — audit affiliate \`rel\` in Phase 2.\n`;
  md += `- **Known image/alt mismatches (homepage \`seo-aside__pick\`):** \`/sports\` pick reuses \`speed-baccarat.webp\` (live baccarat art) with alt \"sportsbook — in-play markets\"; \`/promotions\` pick reuses \`starburst.webp\` (slot art) with alt \"promotions — welcome and reload offers\". Primary game cards above use matching alts; sidebar picks do not match file content.\n\n`;

  if (dupTitles.length) {
    md += `### Duplicate titles\n\n`;
    for (const [t, urls] of dupTitles.slice(0, 15)) {
      md += `- **${t}** → ${urls.join(', ')}\n`;
    }
    md += `\n`;
  }

  md += `## Per-page inventory\n\n`;
  md += `| URL | Title (trunc.) | Meta desc (trunc.) | H1 | H2 | Words | Canonical | Robots | Schema | Byline | Last reviewed hint | Links in | Links out |\n`;
  md += `|---|---|---|---|---:|---:|---|---|---|---|---|---:|---:|\n`;
  for (const r of rows.sort((a, b) => a.url.localeCompare(b.url))) {
    const esc = (s) => String(s || '').replace(/\|/g, '\\|').slice(0, 55);
    md += `| ${r.url} | ${esc(r.title)} | ${esc(r.metaDesc)} | ${esc(r.h1)} | ${r.h2Count} | ${r.words} | ${esc(r.canonical)} | ${esc(r.robots)} | ${esc(r.schema)} | ${r.byline} | ${esc(r.lastUpdated)} | ${r.internalIn} | ${r.internalOut} |\n`;
  }

  md += `\n## Blog cluster plan (action = recommendation only — not executed)\n\n`;
  for (const [cluster, items] of Object.entries(clusters).sort()) {
    const counts = items.reduce((a, i) => { a[i.action] = (a[i.action] || 0) + 1; return a; }, {});
    md += `### ${cluster} (${items.length} posts; keep ${counts.keep || 0}, rewrite ${counts.rewrite || 0}, merge ${counts.merge || 0}, noindex ${counts.noindex || 0})\n\n`;
    md += `| Slug | Words | Suggested action |\n|---|---:|---|\n`;
    for (const i of items.sort((a, b) => a.slug.localeCompare(b.slug))) {
      md += `| ${i.slug} | ${i.words} | **${i.action}** |\n`;
    }
    md += `\n`;
  }

  md += `## Near-duplicate pairs (manual review)\n\n`;
  md += `- \`common-reasons-casino-withdrawal-requests-sometimes-face-delays\` vs \`common-reasons-casino-withdrawals-may-take-longer-than-expected\` vs \`why-casino-withdrawals-get-delayed-and-how-to-fix-them\` → **merge** candidate.\n`;
  md += `- \`football-betting-behaviors-commonly-practiced-by-experienced-sportsbook-users\` vs \`football-betting-habits-that-experienced-sportsbook-users-often-practice\` → **merge** candidate.\n`;
  md += `- Multiple FIFA World Cup / xG / tactical explainer posts → consider **pillar** + supporting posts (Phase 5).\n`;
  md += `- Multiple Mega888 / PG Soft single-title reviews → **keep** with rewrite or merge series into provider hubs.\n\n`;

  md += `## Phase 1 exit criteria met\n\n`;
  md += `- Inventory and flags documented; blog clusters assigned suggested actions only.\n`;
  md += `- **Stop here.** Owner go-ahead required before Phase 2 trust/positioning edits.\n`;

  fs.writeFileSync(OUT, md, 'utf8');
  console.log(`Wrote ${OUT} (${rows.length} pages, ${blogs.length} blog slugs)`);
}

main();