'use strict';

require('./load-env.js');

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const SITEMAP_MAIN = path.join(ROOT, 'sitemap.xml');
const SITEMAP_INDEX = path.join(ROOT, 'sitemap-index.xml');
const SITEMAPS_DIR = path.join(ROOT, 'sitemaps');
const PAGES_SITEMAP = path.join(SITEMAPS_DIR, 'pages.xml');
const BLOG_SITEMAP = path.join(SITEMAPS_DIR, 'blog.xml');
const BLOGS_JSON_PATH = path.join(ROOT, 'assets/data/blogs.json');
const STATS_PATH = path.join(ROOT, 'assets/data/site-stats.json');
const PHASE5_PATH = path.join(ROOT, 'assets/data/content-phase5.json');

function mergedSlugExclusions() {
  try {
    const cfg = JSON.parse(fs.readFileSync(PHASE5_PATH, 'utf8'));
    return new Set(Object.keys(cfg.mergeCanonical || {}));
  } catch {
    return new Set();
  }
}

const SITE = (process.env.SITE_BASE_URL || 'https://asia888.cc').replace(/\/$/, '');

function loadStatsLastmod() {
  try {
    return JSON.parse(fs.readFileSync(STATS_PATH, 'utf8')).lastReviewedIso;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function fileLastmod(relativeHtml) {
  const p = path.join(ROOT, relativeHtml);
  if (fs.existsSync(p)) {
    return fs.statSync(p).mtime.toISOString().slice(0, 10);
  }
  return loadStatsLastmod();
}

function buildStaticPages() {
  const fallback = loadStatsLastmod();
  const rows = [
    { loc: `${SITE}/`, file: 'index.html', changefreq: 'weekly', priority: '1' },
    { loc: `${SITE}/slots`, file: 'slots.html', changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE}/live-casino`, file: 'live-casino.html', changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE}/sports`, file: 'sports.html', changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE}/promotions`, file: 'promotions.html', changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE}/faq`, file: 'faq.html', changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE}/about`, file: 'about.html', changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE}/contact`, file: 'contact.html', changefreq: 'yearly', priority: '0.5' },
    { loc: `${SITE}/responsible-gambling`, file: 'responsible-gambling.html', changefreq: 'yearly', priority: '0.55' },
    { loc: `${SITE}/asia888-review`, file: 'asia888-review.html', changefreq: 'monthly', priority: '0.85' },
    { loc: `${SITE}/deposits-withdrawals`, file: 'deposits-withdrawals.html', changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE}/bonus-wagering`, file: 'bonus-wagering.html', changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE}/author/leonard-du`, file: 'author/leonard-du.html', changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE}/terms-conditions`, file: 'terms-conditions.html', changefreq: 'yearly', priority: '0.4' },
    { loc: `${SITE}/privacy-policy`, file: 'privacy-policy.html', changefreq: 'yearly', priority: '0.4' },
    { loc: `${SITE}/blog/`, file: 'blog/index.html', changefreq: 'weekly', priority: '0.75' },
  ];
  return rows.map((r) => ({
    loc: r.loc,
    changefreq: r.changefreq,
    priority: r.priority,
    lastmod: fileLastmod(r.file) || fallback,
  }));
}

function blogBaseUrl() {
  const origin = new URL(`${SITE}/`);
  let seg = String(process.env.BLOG_BASE_PATH != null ? process.env.BLOG_BASE_PATH : 'blog').trim();
  seg = seg.replace(/^\/+|\/+$/g, '');
  if (!seg) seg = 'blog';
  return new URL(`${seg}/`, origin).href;
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderUrlset(entries) {
  const body = entries
    .map(
      (e) => `  <url>
    <loc>${escapeXml(e.loc)}</loc>
    <lastmod>${escapeXml(e.lastmod)}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

function renderIndex(lastmods) {
  const items = [
    { loc: `${SITE}/sitemaps/pages.xml`, lastmod: lastmods.pages },
    { loc: `${SITE}/sitemaps/blog.xml`, lastmod: lastmods.blog },
  ]
    .map(
      (s) => `  <sitemap>
    <loc>${escapeXml(s.loc)}</loc>
    <lastmod>${escapeXml(s.lastmod)}</lastmod>
  </sitemap>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</sitemapindex>
`;
}

function latestBlogDate(blogs) {
  let latest = '2025-01-01';
  for (const b of blogs) {
    const d = (b.published_date || b.synced_at?.slice(0, 10) || '').slice(0, 10);
    if (d && d > latest) latest = d;
  }
  return latest;
}

/**
 * Writes:
 * - sitemap.xml — single urlset (primary for GSC; robots.txt points here)
 * - sitemap-index.xml + sitemaps/*.xml — optional split copies
 */
function generateSitemap(opts = {}) {
  const blogsPath = opts.blogsPath || BLOGS_JSON_PATH;
  const raw = fs.readFileSync(blogsPath, 'utf8');
  let blogs = JSON.parse(raw);
  if (!Array.isArray(blogs)) blogs = [];

  const base = blogBaseUrl();
  const excludeSlugs = mergedSlugExclusions();
  const blogEntries = blogs
    .filter((b) => b && b.slug && !excludeSlugs.has(b.slug))
    .map((b) => ({
      loc: `${base}${b.slug}/`,
      lastmod: (b.published_date || b.synced_at?.slice(0, 10) || '2025-01-01').slice(0, 10),
      changefreq: 'monthly',
      priority: '0.7',
    }));

  const STATIC_PAGES = buildStaticPages();
  const allEntries = [...STATIC_PAGES, ...blogEntries];

  fs.mkdirSync(SITEMAPS_DIR, { recursive: true });
  const mainXml = renderUrlset(allEntries);
  fs.writeFileSync(SITEMAP_MAIN, mainXml, 'utf8');
  fs.writeFileSync(PAGES_SITEMAP, renderUrlset(STATIC_PAGES), 'utf8');
  fs.writeFileSync(BLOG_SITEMAP, renderUrlset(blogEntries), 'utf8');
  fs.writeFileSync(
    SITEMAP_INDEX,
    renderIndex({ pages: loadStatsLastmod(), blog: latestBlogDate(blogs) }),
    'utf8',
  );

  return {
    main: SITEMAP_MAIN,
    urlCount: allEntries.length,
    blogCount: blogEntries.length,
  };
}

module.exports = { generateSitemap };