'use strict';

require('./load-env.js');

const fs = require('fs');
const path = require('path');
const { normalizePost, validatePost } = require('./normalize-post.js');
const { injectInternalLinks } = require('./inject-internal-links.js');
const { injectSiteHubLinks, injectAuthorityLinks } = require('./site-linking.js');
const { buildRelatedPostsHtml, buildSidebarRecentHtml } = require('./build-blog-aside-html.js');
const { injectInto } = require('./inject-partials.js');
const { buildArticleGraph, injectJsonLd, parseMeta } = require('./schema-jsonld.js');

const ROOT = path.resolve(__dirname, '../..');
const TEMPLATE_PATH = path.join(ROOT, 'scripts/templates/article.template.html');
const BLOG_DIR = path.join(ROOT, 'blog');
const ARTICLE_RG = fs.readFileSync(path.join(ROOT, 'partials/article-rg-notice.html'), 'utf8').trim();

function formatDisplayDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function buildBlogByline(normalized) {
  const pub = formatDisplayDate(normalized.published_date) || '[TODO: publish date]';
  const rev =
    formatDisplayDate(normalized.updated_date_iso || normalized.cms_updated_at || normalized.synced_at) ||
    'December 2026';
  return `<p class="page-byline">Published ${pub} · Reviewed by <a href="/author/leonard-du">Leonard Du</a>, Senior Casino Specialist · Last updated ${rev}. <a href="/about#affiliate">Affiliate disclosure</a>.</p>`;
}

/**
 * Builds TOC HTML from toc_json.
 * @param {Array} tocJson - [{ id, text }] or [{ anchor, label }] or strings
 * @returns {string} HTML ol list
 */
function buildTocHtml(tocJson) {
  if (!Array.isArray(tocJson) || tocJson.length === 0) {
    return '';
  }

  const items = tocJson.map((item) => {
    if (typeof item === 'string') {
      const id = item.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      return `<li><a href="#${id}">${item}</a></li>`;
    }
    const id = item.id || item.anchor || '';
    const text = item.text || item.label || item.title || '';
    if (!id || !text) return '';
    return `<li><a href="#${id}">${escapeHtml(text)}</a></li>`;
  }).filter(Boolean);

  if (items.length === 0) return '';

  return `
            <nav class="blog-toc feature-card" aria-labelledby="blog-toc-heading">
              <h2 id="blog-toc-heading" class="blog-toc__title">Table of Contents</h2>
              <ol class="blog-toc__list">
                ${items.join('\n                ')}
              </ol>
            </nav>

            `;
}

function escapeHtml(s) {
  if (typeof s !== 'string') return '';
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Ensures content is HTML. Strapi rich text may be blocks - convert if needed.
 * @param {string|object|object[]} content
 * @returns {string}
 */
function ensureHtml(content) {
  if (!content) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((block) => richTextBlockToHtml(block)).join('\n');
  }
  return String(content);
}

function richTextBlockToHtml(block) {
  if (!block || typeof block !== 'object') return '';
  const type = block.type || block.nodeType;
  const text = block.text || block.children?.map((c) => c.text || c.value || '').join('') || '';
  const escaped = escapeHtml(text);
  if (type === 'paragraph' || type === 'p') return `<p>${escaped}</p>`;
  if (type === 'heading') {
    const level = block.level || 2;
    const id = (block.id || text).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    return `<h${level} id="${id}">${escaped}</h${level}>`;
  }
  if (type === 'list') {
    const tag = block.format === 'ordered' ? 'ol' : 'ul';
    const items = (block.children || []).map((c) => `<li>${escapeHtml(c.text || '')}</li>`).join('');
    return `<${tag}>${items}</${tag}>`;
  }
  return `<p>${escaped}</p>`;
}

/**
 * Builds FAQ schema script tag from FAQ data, or empty string.
 * @param {Array} faqItems - [{ question, answer }]
 * @returns {string}
 */
function buildFaqSchemaScript(faqItems) {
  if (!Array.isArray(faqItems) || faqItems.length === 0) {
    return '';
  }
  const mainEntity = faqItems.map((item) => ({
    '@type': 'Question',
    name: item.question || item.name || '',
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer || item.text || '',
    },
  })).filter((q) => q.name && q.acceptedAnswer.text);

  if (mainEntity.length === 0) return '';

  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity,
  }, null, 2);

  return `  <!-- Schema Markup: FAQPage -->
  <script type="application/ld+json">
  ${json}
  </script>
`;
}

/**
 * Renders article HTML and writes to blog/{slug}/index.html
 * @param {object} normalized - Normalized post from normalizePost()
 * @param {object} [opts] - Options
 * @param {string} [opts.templatePath] - Override template path
 * @param {Array} [opts.blogs] - All posts for internal link injection
 * @param {Array} [opts.faqItems] - FAQ items for schema
 * @returns {string} Written file path
 */
function renderArticle(normalized, opts = {}) {
  validatePost(normalized);

  const templatePath = opts.templatePath || TEMPLATE_PATH;
  let template = fs.readFileSync(templatePath, 'utf8');

  const siteOrigin = String(process.env.SITE_BASE_URL || 'https://asia888.cc').replace(/\/$/, '');
  let blogPathRaw = String(process.env.BLOG_BASE_PATH != null ? process.env.BLOG_BASE_PATH : '/blog').trim();
  if (!blogPathRaw.startsWith('/')) blogPathRaw = `/${blogPathRaw}`;
  const blogPath = blogPathRaw.replace(/\/+$/, '') + '/';
  const baseUrl = `${siteOrigin}${blogPath}${normalized.slug}/`;
  const shareTitle = encodeURIComponent(normalized.title);
  const ogImage = `${siteOrigin}/assets/img/home/home-main-visual.webp`;

  const tocHtml = buildTocHtml(normalized.toc_json || []);
  const articleBodyRaw = ensureHtml(normalized.content || '');
  let articleBody = articleBodyRaw;
  if (opts.blogs?.length) {
    articleBody = injectInternalLinks(articleBody, opts.blogs, normalized.slug, {
      relatedSlugs: new Set(normalized.related_posts || []),
      maxLinks: 8,
    });
    articleBody = injectSiteHubLinks(articleBody, { maxHubLinks: 5 });
    articleBody = injectAuthorityLinks(articleBody, { maxAuthorityLinks: 3 });
  }
  const faqScript = buildFaqSchemaScript(opts.faqItems || normalized.faq || []);

  const keywords = normalized.focus_keyword || normalized.title;

  const replacements = {
    '{{META_TITLE}}': normalized.meta_title || normalized.title,
    '{{META_DESCRIPTION}}': normalized.meta_description || normalized.excerpt || '',
    '{{KEYWORDS}}': keywords,
    '{{SLUG}}': normalized.slug,
    '{{TITLE}}': normalized.title,
    '{{CATEGORY}}': normalized.category || 'Informational',
    '{{PUBLISHED_DATE_ISO}}': normalized.published_date || '',
    '{{PUBLISHED_DATE_FORMATTED}}': normalized.published_date_formatted || '',
    '{{UPDATED_DATE_ISO}}': normalized.updated_date_iso || normalized.published_date || '',
    '{{READING_TIME}}': normalized.reading_time || '5 min read',
    '{{EXCERPT}}': normalized.excerpt || '',
    '{{PLACEHOLDER_GRADIENT}}':
      normalized.placeholder_gradient ||
      'linear-gradient(135deg, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.05) 55%, #0a0a0a 100%)',
    '{{FOCUS_KEYWORD}}': normalized.focus_keyword || normalized.title,
    '{{TOC_HTML}}': tocHtml,
    '{{ARTICLE_BODY}}': articleBody,
    '{{SHARE_URL}}': baseUrl,
    '{{SHARE_URL_ENCODED}}': encodeURIComponent(baseUrl),
    '{{SHARE_TITLE}}': shareTitle,
    '{{SITE_ORIGIN}}': siteOrigin,
    '{{CANONICAL_URL}}': baseUrl,
    '{{OG_IMAGE_URL}}': ogImage,
    '{{FAQ_SCHEMA_SCRIPT}}': faqScript,
    '{{RELATED_POST_SLUGS}}': (normalized.related_posts || []).join(','),
    '{{BLOG_BYLINE}}': buildBlogByline(normalized),
  };

  for (const [token, value] of Object.entries(replacements)) {
    template = template.split(token).join(value);
  }

  template = template.replace(
    /<!--ssr:partial-article-rg-->[\s\S]*?<!--\/ssr:partial-article-rg-->/,
    `<!--ssr:partial-article-rg-->\n          ${ARTICLE_RG}\n          <!--/ssr:partial-article-rg-->`,
  );

  const outDir = path.join(BLOG_DIR, normalized.slug);
  const outPath = path.join(outDir, 'index.html');
  fs.mkdirSync(outDir, { recursive: true });
  const header = fs.readFileSync(path.join(ROOT, 'partials/header.html'), 'utf8');
  const footer = fs.readFileSync(path.join(ROOT, 'partials/footer.html'), 'utf8');
  let finalHtml = injectInto(template, header, footer);
  finalHtml = injectJsonLd(finalHtml, buildArticleGraph(finalHtml, parseMeta(finalHtml)));
  fs.writeFileSync(outPath, finalHtml, 'utf8');

  return outPath;
}

module.exports = { renderArticle, buildTocHtml, ensureHtml, buildFaqSchemaScript };
