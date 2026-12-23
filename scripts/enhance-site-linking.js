'use strict';

const fs = require('fs');
const path = require('path');
const { injectInternalLinks } = require('./lib/inject-internal-links.js');
const {
  injectSiteHubLinks,
  injectAuthorityLinks,
  ensureSiteGraphInArticle,
} = require('./lib/site-linking.js');
const {
  buildRelatedPostsHtml,
  buildSidebarRecentHtml,
} = require('./lib/build-blog-aside-html.js');
const { appendClusterSeeAlso } = require('./lib/link-clusters.js');

const ROOT = path.resolve(__dirname, '..');
const BLOG_DIR = path.join(ROOT, 'blog');
const BLOGS_JSON = path.join(ROOT, 'assets/data/blogs.json');
const SITE_EXPLORE = fs.readFileSync(path.join(ROOT, 'partials/site-explore.html'), 'utf8');
const SITE_EXPLORE_MARKER = '<!-- site-explore -->';

const PROSE_REGEX =
  /<div class="article-prose(?: [^"]*)?">\s*([\s\S]*?)\s*<\/div>\s*\n\s*<!-- CTA Block -->/;
const PROSE_REGEX_ALT =
  /<div class="article-prose(?: [^"]*)?">\s*([\s\S]*?)\s*<\/div>\s*\n\s*<section class="[^"]*\bblog-inline-cta\b[^"]*"/;

const PRODUCT_PAGES = [
  'index.html',
  'slots.html',
  'live-casino.html',
  'sports.html',
  'promotions.html',
  'faq.html',
  'about.html',
  'author/leonard-du.html',
];

const STRIP_BLOG_ANCHOR_RE =
  /<a href="\/blog\/[^"]+\/"[^>]*>([^<]+)<\/a>/g;
const STRIP_HUB_RE =
  /<a href="\/(?:slots|live-casino|sports|promotions|faq|about|author\/leonard-du|blog\/)"[^>]*>([^<]+)<\/a>/gi;

function loadBlogs() {
  return JSON.parse(fs.readFileSync(BLOGS_JSON, 'utf8'));
}

function getArticlePaths() {
  return fs
    .readdirSync(BLOG_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => path.join(BLOG_DIR, e.name, 'index.html'))
    .filter((p) => fs.existsSync(p));
}

function countBlogLinks(html) {
  const re = /href="\/blog\/([^/"]+)\//g;
  let n = 0;
  while (re.exec(html) !== null) n += 1;
  return n;
}

function appendRelatedSeeAlso(html, relatedSlugs, bySlug) {
  if (countBlogLinks(html) >= 2) return html;
  const items = (relatedSlugs || [])
    .map((s) => bySlug[s])
    .filter(Boolean)
    .slice(0, 3);
  if (!items.length) return html;
  const links = items
    .map((p) => `<a href="/blog/${p.slug}/">${p.title || p.slug}</a>`)
    .join(', ');
  return `${html.trim()}\n<p class="article-see-also"><strong>See also on this guide:</strong> ${links}.</p>`;
}

function enrichProse(innerHtml, blogs, slug, relatedSlugs, force) {
  let html = innerHtml;
  if (force) {
    html = html.replace(STRIP_BLOG_ANCHOR_RE, '$1').replace(STRIP_HUB_RE, '$1');
    html = html.replace(
      /<a href="https?:\/\/[^"]+"[^>]*target="_blank"[^>]*>([^<]+)<\/a>/gi,
      '$1',
    );
  }
  html = injectInternalLinks(html, blogs, slug, {
    relatedSlugs,
    maxLinks: 8,
  });
  html = injectSiteHubLinks(html, { maxHubLinks: 5 });
  html = injectAuthorityLinks(html, { maxAuthorityLinks: 3 });
  html = appendClusterSeeAlso(html, slug, blogs, { minBlogLinks: 2 });
  const bySlug = Object.fromEntries(blogs.filter((b) => b.slug).map((b) => [b.slug, b]));
  html = appendRelatedSeeAlso(html, [...relatedSlugs], bySlug);
  return html;
}

function patchRelatedAndSidebar(content, slug, blogs) {
  const bySlug = Object.fromEntries(blogs.filter((b) => b.slug).map((b) => [b.slug, b]));
  const entry = bySlug[slug] || {};
  const { listHtml, hasList } = buildRelatedPostsHtml(entry.related_posts || [], bySlug, {
    resolveFromSlug: slug,
    blogs,
    limit: 3,
  });

  let next = content;
  const relatedSectionRe =
    /<section class="article-related blog-related"[\s\S]*?<\/section>/;
  const relatedReplacement = `<section class="article-related blog-related" id="related-posts" aria-label="Related posts">
            <h2 class="section__title blog-related__title">Related posts</h2>
            ${listHtml}
          </section>`;
  if (relatedSectionRe.test(next)) {
    next = next.replace(relatedSectionRe, relatedReplacement);
  }

  const sidebarRe = /<ul class="blog-sidebar-list" id="sidebar-posts">[\s\S]*?<\/ul>/;
  const sidebarHtml = buildSidebarRecentHtml(blogs, slug, 3);
  next = next.replace(
    sidebarRe,
    `<ul class="blog-sidebar-list" id="sidebar-posts">\n              ${sidebarHtml}\n            </ul>`,
  );

  if (hasList) {
    // JS can still refresh; crawlers see static list first.
  }
  return next;
}

function patchArticle(filePath, blogs, force) {
  const before = fs.readFileSync(filePath, 'utf8');
  let content = before;
  const slug = path.basename(path.dirname(filePath));
  const match = content.match(PROSE_REGEX) || content.match(PROSE_REGEX_ALT);
  if (!match) return { status: 'skip', reason: 'no prose' };

  const entry = blogs.find((b) => b.slug === slug);
  const relatedSlugs = new Set(entry?.related_posts || []);
  const enriched = enrichProse(match[1], blogs, slug, relatedSlugs, force);
  if (enriched !== match[1]) {
    content = content.replace(match[0], match[0].replace(match[1], enriched));
  }

  content = ensureSiteGraphInArticle(content);
  content = patchRelatedAndSidebar(content, slug, blogs);

  // Linkify inline CTA chips when still spans only
  content = content.replace(
    /<span class="blog-inline-cta__accent-chip">Slots<\/span>/g,
    '<a class="blog-inline-cta__accent-chip" href="/slots">Slots</a>',
  );
  content = content.replace(
    /<span class="blog-inline-cta__accent-chip">Live casino<\/span>/g,
    '<a class="blog-inline-cta__accent-chip" href="/live-casino">Live casino</a>',
  );
  content = content.replace(
    /<span class="blog-inline-cta__accent-chip">Sports<\/span>/g,
    '<a class="blog-inline-cta__accent-chip" href="/sports">Sports</a>',
  );

  if (content === before) return { status: 'skip' };
  fs.writeFileSync(filePath, content, 'utf8');
  return { status: 'updated' };
}

function patchProductPage(filename) {
  const filePath = path.join(ROOT, filename);
  if (!fs.existsSync(filePath)) return { status: 'skip' };
  let html = fs.readFileSync(filePath, 'utf8');
  if (html.includes('class="site-explore"') || html.includes(SITE_EXPLORE_MARKER)) {
    return { status: 'skip' };
  }
  const insertBefore = '<!--ssr:partial-footer-->';
  if (!html.includes(insertBefore)) return { status: 'skip' };
  html = html.replace(
    insertBefore,
    `${SITE_EXPLORE_MARKER}\n    ${SITE_EXPLORE.trim()}\n\n    ${insertBefore}`,
  );
  fs.writeFileSync(filePath, html, 'utf8');
  return { status: 'updated' };
}

function run() {
  const force = process.argv.includes('--force');
  const blogs = loadBlogs();
  const articles = getArticlePaths();

  let articlesUpdated = 0;
  let articlesSkipped = 0;
  for (const p of articles) {
    const r = patchArticle(p, blogs, force);
    if (r.status === 'updated') articlesUpdated += 1;
    else articlesSkipped += 1;
  }

  let productsUpdated = 0;
  for (const f of PRODUCT_PAGES) {
    const r = patchProductPage(f);
    if (r.status === 'updated') productsUpdated += 1;
  }

  console.log(
    `Enhanced linking: ${articlesUpdated} updated, ${articlesSkipped} unchanged of ${articles.length} articles; ${productsUpdated} product/trust pages${force ? ' (force)' : ''}.`,
  );
}

run();