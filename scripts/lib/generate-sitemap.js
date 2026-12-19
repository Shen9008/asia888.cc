'use strict';

require('./load-env.js');

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const SITEMAP_INDEX = path.join(ROOT, 'sitemap.xml');
const SITEMAPS_DIR = path.join(ROOT, 'sitemaps');
const PAGES_SITEMAP = path.join(SITEMAPS_DIR, 'pages.xml');
const BLOG_SITEMAP = path.join(SITEMAPS_DIR, 'blog.xml');
const BLOGS_JSON_PATH = path.join(ROOT, 'assets/data/blogs.json');

const SITE = (process.env.SITE_BASE_URL || 'https://asia888.cc').replace(/\/$/, '');
const TODAY = new Date().toISOString().slice(0, 10);

const STATIC_PAGES = [
  { loc: `${SITE}/`, changefreq: 'weekly', priority: '1', lastmod: TODAY },
  { loc: `${SITE}/slots`, changefreq: 'weekly', priority: '0.9', lastmod: TODAY },
  { loc: `${SITE}/live-casino`, changefreq: 'weekly', priority: '0.9', lastmod: TODAY },
  { loc: `${SITE}/sports`, changefreq: 'weekly', priority: '0.9', lastmod: TODAY },
  { loc: `${SITE}/promotions`, changefreq: 'weekly', priority: '0.85', lastmod: TODAY },
  { loc: `${SITE}/faq`, changefreq: 'monthly', priority: '0.8', lastmod: TODAY },
  { loc: `${SITE}/about`, changefreq: 'monthly', priority: '0.7', lastmod: TODAY },
  { loc: `${SITE}/author/leonard-du`, changefreq: 'monthly', priority: '0.6', lastmod: TODAY },
  { loc: `${SITE}/terms-conditions`, changefreq: 'yearly', priority: '0.4', lastmod: TODAY },
  { loc: `${SITE}/privacy-policy`, changefreq: 'yearly', priority: '0.4', lastmod: TODAY },
  { loc: `${SITE}/blog/`, changefreq: 'weekly', priority: '0.75', lastmod: TODAY },
];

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
    const d = b.published_date || b.synced_at?.slice(0, 10) || '';
    if (d && d > latest) latest = d.slice(0, 10);
  }
  return latest;
}

/**
 * Writes sitemap index + pages.xml + blog.xml (valid sitemap XML, no comments inside urlset).
 */
function generateSitemap(opts = {}) {
  const blogsPath = opts.blogsPath || BLOGS_JSON_PATH;
  let blogs = [];
  const raw = fs.readFileSync(blogsPath, 'utf8');
  blogs = JSON.parse(raw);
  if (!Array.isArray(blogs)) blogs = [];

  const base = blogBaseUrl();
  const blogEntries = blogs.map((b) => ({
    loc: `${base}${b.slug}/`,
    lastmod: (b.published_date || b.synced_at?.slice(0, 10) || '2025-01-01').slice(0, 10),
    changefreq: 'monthly',
    priority: '0.7',
  }));

  fs.mkdirSync(SITEMAPS_DIR, { recursive: true });
  fs.writeFileSync(PAGES_SITEMAP, renderUrlset(STATIC_PAGES), 'utf8');
  fs.writeFileSync(BLOG_SITEMAP, renderUrlset(blogEntries), 'utf8');

  const index = renderIndex({
    pages: TODAY,
    blog: latestBlogDate(blogs),
  });
  fs.writeFileSync(SITEMAP_INDEX, index, 'utf8');

  return { index: SITEMAP_INDEX, pages: PAGES_SITEMAP, blog: BLOG_SITEMAP, urlCount: STATIC_PAGES.length + blogEntries.length };
}

module.exports = { generateSitemap };