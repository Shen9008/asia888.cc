'use strict';

const fs = require('fs');
const path = require('path');
const { injectInternalLinks } = require('./lib/inject-internal-links.js');
const {
  injectSiteHubLinks,
  injectAuthorityLinks,
  ensureSiteGraphInArticle,
} = require('./lib/site-linking.js');
const { appendClusterSeeAlso, countBlogLinksInHtml } = require('./lib/link-clusters.js');
const {
  buildRelatedPostsHtml,
  buildSidebarRecentHtml,
} = require('./lib/build-blog-aside-html.js');
const { injectPartials } = require('./lib/inject-partials.js');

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
  'contact.html',
  'responsible-gambling.html',
  'asia888-review.html',
  'deposits-withdrawals.html',
  'bonus-wagering.html',
  'author/leonard-du.html',
  'blog/index.html',
];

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

function enrichProse(innerHtml, blogs, slug, relatedSlugs) {
  let html = innerHtml;
  html = injectInternalLinks(html, blogs, slug, {
    relatedSlugs,
    maxLinks: 8,
  });
  html = injectSiteHubLinks(html, { maxHubLinks: 6 });
  html = injectAuthorityLinks(html, { maxAuthorityLinks: 3 });
  html = appendClusterSeeAlso(html, slug, blogs, { minBlogLinks: 2 });
  return html;
}

function patchRelatedAndSidebar(content, slug, blogs) {
  const bySlug = Object.fromEntries(blogs.filter((b) => b.slug).map((b) => [b.slug, b]));
  const { listHtml } = buildRelatedPostsHtml(null, bySlug, {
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
  return next;
}

function patchArticle(filePath, blogs) {
  const before = fs.readFileSync(filePath, 'utf8');
  let content = before;
  const slug = path.basename(path.dirname(filePath));
  const match = content.match(PROSE_REGEX) || content.match(PROSE_REGEX_ALT);
  if (!match) return { status: 'skip', reason: 'no prose' };

  const entry = blogs.find((b) => b.slug === slug);
  const relatedSlugs = new Set(entry?.related_posts || []);
  const enriched = enrichProse(match[1], blogs, slug, relatedSlugs);
  if (enriched !== match[1]) {
    content = content.replace(match[0], match[0].replace(match[1], enriched));
  }

  content = ensureSiteGraphInArticle(content);
  content = patchRelatedAndSidebar(content, slug, blogs);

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

function ensureSiteExplore(filePath) {
  let html = fs.readFileSync(filePath, 'utf8');
  if (html.includes('class="site-explore"') || html.includes(SITE_EXPLORE_MARKER)) {
    return false;
  }
  const insertBefore = '<!--ssr:partial-footer-->';
  if (!html.includes(insertBefore)) return false;
  html = html.replace(
    insertBefore,
    `${SITE_EXPLORE_MARKER}\n    ${SITE_EXPLORE.trim()}\n\n    ${insertBefore}`,
  );
  fs.writeFileSync(filePath, html, 'utf8');
  return true;
}

function runPhase6Crawl() {
  const blogs = loadBlogs();
  const articles = getArticlePaths();

  let articlesUpdated = 0;
  let articlesSkipped = 0;
  let lowLinkBefore = 0;
  let lowLinkAfter = 0;

  for (const p of articles) {
    const slug = path.basename(path.dirname(p));
    const beforeHtml = fs.readFileSync(p, 'utf8');
    const proseMatch = beforeHtml.match(PROSE_REGEX) || beforeHtml.match(PROSE_REGEX_ALT);
    if (proseMatch && countBlogLinksInHtml(proseMatch[1]) < 2) lowLinkBefore += 1;

    const r = patchArticle(p, blogs);
    if (r.status === 'updated') articlesUpdated += 1;
    else articlesSkipped += 1;

    const afterHtml = fs.readFileSync(p, 'utf8');
    const afterMatch = afterHtml.match(PROSE_REGEX) || afterHtml.match(PROSE_REGEX_ALT);
    if (afterMatch && countBlogLinksInHtml(afterMatch[1]) < 2) lowLinkAfter += 1;
  }

  let productsUpdated = 0;
  for (const f of PRODUCT_PAGES) {
    const fp = path.join(ROOT, f);
    if (fs.existsSync(fp) && ensureSiteExplore(fp)) productsUpdated += 1;
  }

  const injected = injectPartials();

  console.log(
    `Phase 6 crawl: ${articlesUpdated} articles updated, ${articlesSkipped} unchanged; ` +
      `${productsUpdated} pages got site-explore; low-link prose ${lowLinkBefore} → ${lowLinkAfter}; partials ${injected.changed} files.`,
  );

  return {
    articlesUpdated,
    articlesSkipped,
    productsUpdated,
    lowLinkBefore,
    lowLinkAfter,
  };
}

if (require.main === module) {
  runPhase6Crawl();
}

module.exports = { runPhase6Crawl };