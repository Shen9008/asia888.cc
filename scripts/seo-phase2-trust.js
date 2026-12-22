'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TRUST_TOP = fs.readFileSync(path.join(ROOT, 'partials/trust-top.html'), 'utf8').trim();
const ARTICLE_RG = fs.readFileSync(path.join(ROOT, 'partials/article-rg-notice.html'), 'utf8').trim();
const BLOGS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/blogs.json'), 'utf8'));
const blogMeta = new Map(BLOGS.map((b) => [b.slug, b]));

const AFFILIATE_REL = 'rel="sponsored nofollow noopener noreferrer"';

function walkHtml() {
  const out = [];
  for (const f of fs.readdirSync(ROOT)) {
    if (f.endsWith('.html')) out.push(path.join(ROOT, f));
  }
  const blogIndex = path.join(ROOT, 'blog/index.html');
  if (fs.existsSync(blogIndex)) out.push(blogIndex);
  const blogRoot = path.join(ROOT, 'blog');
  if (fs.existsSync(blogRoot)) {
    for (const d of fs.readdirSync(blogRoot, { withFileTypes: true })) {
      if (d.isDirectory()) {
        const idx = path.join(blogRoot, d.name, 'index.html');
        if (fs.existsSync(idx)) out.push(idx);
      }
    }
  }
  const author = path.join(ROOT, 'author');
  if (fs.existsSync(author)) {
    for (const f of fs.readdirSync(author)) {
      if (f.endsWith('.html')) out.push(path.join(author, f));
    }
  }
  const tpl = path.join(ROOT, 'scripts/templates/article.template.html');
  if (fs.existsSync(tpl)) out.push(tpl);
  return out;
}

function formatDisplayDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function buildBlogByline(slug) {
  const b = blogMeta.get(slug);
  const pub = b ? formatDisplayDate(b.published_date) : '[TODO: publish date]';
  const rev = b ? formatDisplayDate(b.cms_updated_at || b.synced_at) : 'December 2026';
  return `<p class="page-byline">Published ${pub} · Reviewed by <a href="/author/leonard-du">Leonard Du</a>, Senior Casino Specialist · Last updated ${rev}. <a href="/about#affiliate">Affiliate disclosure</a>.</p>`;
}

function fixAffiliateRel(html) {
  return html.replace(/rel="[^"]*"/gi, (m) => {
    if (!/sponsored|reffpa/i.test(m) && !/href="https:\/\/reffpa/.test(html.slice(Math.max(0, html.indexOf(m) - 120), html.indexOf(m) + 20))) {
      return m;
    }
    return AFFILIATE_REL;
  });
}

function fixReffpaRel(html) {
  return html.replace(/<a\b([^>]*href="https:\/\/reffpa[^"]*"[^>]*)>/gi, (full, attrs) => {
    let a = attrs;
    if (/rel="/i.test(a)) {
      a = a.replace(/rel="[^"]*"/i, AFFILIATE_REL);
    } else {
      a += ` ${AFFILIATE_REL}`;
    }
    return `<a${a}>`;
  });
}

function globalReplacements(html) {
  let h = html;
  h = h.replace(/Independent Asia88 Player Guide/g, 'Independent Asia888 Player Guide');
  h = h.replace(/<code>rel="sponsored"<\/code>/g, '<code>rel="sponsored nofollow"</code>');
  h = h.replace(
    /<p class="footer__desc"><strong>Asia888<\/strong> at <strong>asia888.cc<\/strong> is a one-wallet online casino and sportsbook/g,
    '<p class="footer__desc">Independent player guide to <strong>Asia888</strong>—the one-wallet online casino and sportsbook',
  );
  h = h.replace(/rel="noopener noreferrer sponsored"/gi, AFFILIATE_REL);
  h = h.replace(/rel="noopener noreferrer sponsored nofollow"/gi, AFFILIATE_REL);
  h = h.replace(/rel="sponsored noopener noreferrer"/gi, AFFILIATE_REL);
  return h;
}

function injectTrustTop(html) {
  if (html.includes('class="trust-top"') || /404\.html/.test(html) || !/reffpa\.com/i.test(html)) return html;
  return html.replace(/(<main id="main-content">)\s*/i, `$1\n        ${TRUST_TOP}\n        `);
}

function injectArticleRg(html, file) {
  if (!file.includes('blog') || !file.endsWith('index.html')) return html;
  if (html.includes('article-rg-notice')) return html;
  if (!html.includes('class="page-byline"')) return html;
  return html.replace(/(<p class="page-byline">[\s\S]*?<\/p>)/i, `$1\n          ${ARTICLE_RG}`);
}

function updateBlogByline(html, file) {
  const m = file.replace(/\\/g, '/').match(/blog\/([^/]+)\/index\.html$/);
  if (!m) return html;
  const line = buildBlogByline(m[1]);
  return html.replace(/<p class="page-byline">[\s\S]*?<\/p>/i, line);
}

function termsPrivacyGuideVoice(html) {
  if (!/terms-conditions|privacy-policy/.test(html)) return html;
  let h = html;
  h = h.replace(
    /<p class="page-hero__subtitle">How to use <strong>Asia888<\/strong> at[\s\S]*?<\/p>/i,
    '<p class="page-hero__subtitle">How to use <strong>this independent guide</strong> at <strong>asia888.cc</strong>—and where to find the <strong>operator\'s</strong> binding terms on the live Asia888 product.</p>',
  );
  h = h.replace(
    /<p class="page-hero__subtitle">How <strong>Asia888<\/strong> at <strong>asia888.cc<\/strong> handles[\s\S]*?<\/p>/i,
    '<p class="page-hero__subtitle">How <strong>this guide</strong> describes privacy practices for the <strong>Asia888 operator</strong> we review—confirm the in-account policy on the live site.</p>',
  );
  h = h.replace(/Asia888 may void bets, remove winnings, or close accounts/g, 'The operator may void bets, remove winnings, or close accounts');
  h = h.replace(/Asia888 may request ID/g, 'The operator may request ID');
  h = h.replace(/We may void bets/g, 'The operator may void bets');
  h = h.replace(/Information we may collect/g, 'Information the operator may collect');
  h = h.replace(/How we use your information/g, 'How the operator may use your information');
  h = h.replace(/We use this data/g, 'The operator uses this data');
  h = h.replace(/our products/g, 'operator products');
  h = h.replace(/our <a href="\/privacy-policy">privacy policy<\/a>/g, 'the operator privacy policy (see live account)');
  return h;
}

function homepageGuideFraming(html) {
  if (!html.includes('hero__title-line">Casino &amp; Sports')) return html;
  let h = html;
  h = h.replace(
    /<span class="hero__title-line hero__title-line--accent">One Wallet<\/span>\s*<span class="hero__title-line">Casino &amp; Sports<\/span>/,
    '<span class="hero__title-line hero__title-line--accent">Player guide</span>\n                        <span class="hero__title-line">Casino &amp; sports review</span>',
  );
  h = h.replace(
    /<p class="hero__subtitle"><strong>Asia888<\/strong> at <strong>asia888.cc<\/strong> brings/,
    '<p class="hero__subtitle">Our <strong>Asia888 review</strong> covers how the operator presents <strong>asia888.cc</strong> to SEA players: it brings',
  );
  return h;
}

function processFile(file) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  html = globalReplacements(html);
  html = fixReffpaRel(html);
  html = termsPrivacyGuideVoice(html);
  html = homepageGuideFraming(html);
  html = updateBlogByline(html, file);
  html = injectTrustTop(html);
  html = injectArticleRg(html, file);
  if (html !== before) fs.writeFileSync(file, html, 'utf8');
  return html !== before;
}

function main() {
  const files = walkHtml();
  let changed = 0;
  for (const f of files) {
    if (processFile(f)) changed += 1;
  }
  console.log(`Phase 2 trust pass: ${changed} files updated (${files.length} scanned).`);
}

main();