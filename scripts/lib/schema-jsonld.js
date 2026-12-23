'use strict';

const fs = require('fs');
const path = require('path');
const { loadSiteStats } = require('./site-stats.js');

const SITE = (process.env.SITE_BASE_URL || 'https://asia888.cc').replace(/\/$/, '');

function stripTags(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseMeta(html) {
  const title = stripTags((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const desc = (html.match(/<meta name="description"\s+content="([^"]*)"/i) || [])[1] || '';
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/i) || [])[1] || SITE;
  return { title, description: desc, canonical, url: canonical };
}

function logoNode() {
  return {
    '@type': 'ImageObject',
    '@id': `${SITE}/#logo`,
    url: `${SITE}/assets/icons/logo.png`,
    contentUrl: `${SITE}/assets/icons/logo.png`,
    caption: 'asia888.cc',
  };
}

function guideOrganization() {
  return {
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: 'asia888.cc — Asia888 Player Guide',
    alternateName: ['Asia888 Player Guide', 'asia888.cc'],
    url: `${SITE}/`,
    logo: { '@id': `${SITE}/#logo` },
    description:
      'Independent affiliate information site reviewing how the Asia888 operator presents casino, live dealer, and sportsbook products in Malaysia and Southeast Asia. Not the licensed operator.',
  };
}

function personLeonard() {
  return {
    '@type': 'Person',
    '@id': `${SITE}/#reviewer-leonard-du`,
    name: 'Leonard Du',
    url: `${SITE}/author/leonard-du`,
    jobTitle: 'Senior Casino Specialist & Reviewer',
    description:
      'Leonard Du is a senior casino specialist with over 8 years of experience reviewing online gambling platforms and game content across Southeast Asia.',
    worksFor: { '@id': `${SITE}/#organization` },
  };
}

function websiteNode() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    name: 'asia888.cc',
    alternateName: 'Asia888 Player Guide',
    url: `${SITE}/`,
    publisher: { '@id': `${SITE}/#organization` },
    inLanguage: 'en-MY',
  };
}

function breadcrumbList(pageUrl, crumbs) {
  const id = `${pageUrl}${pageUrl.endsWith('/') ? '' : ''}#breadcrumb`.replace('/#', '#');
  const baseId = pageUrl.includes('#') ? pageUrl.split('#')[0] : pageUrl;
  return {
    '@type': 'BreadcrumbList',
    '@id': `${baseId}#breadcrumb`,
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.item,
    })),
  };
}

function faqEntities(pairs) {
  return pairs.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  }));
}

function extractHomeFaq(html) {
  const pairs = [];
  const re = /<article class="home-faq__item">[\s\S]*?<h3>([\s\S]*?)<\/h3>[\s\S]*?<p>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(html))) {
    pairs.push({ question: stripTags(m[1]), answer: stripTags(m[2]) });
  }
  return pairs;
}

function extractFaqPagePairs(html) {
  const chunk =
    (html.match(/class="faq-list"[\s\S]*?<\/div>\s*<\/div>\s*<\/article>/i) || [])[0] || '';
  const pairs = [];
  const re = /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(chunk))) {
    const q = stripTags(m[1]);
    if (!q) continue;
    pairs.push({ question: q, answer: stripTags(m[2]) });
  }
  return pairs;
}

function webPageNode({ url, name, description, dateModified, author = true }) {
  const node = {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    isPartOf: { '@id': `${SITE}/#website` },
    publisher: { '@id': `${SITE}/#organization` },
    inLanguage: 'en-MY',
    dateModified,
  };
  if (author) node.author = { '@id': `${SITE}/#reviewer-leonard-du` };
  return node;
}

function buildHomeGraph(html, meta, dateModified) {
  const faqPairs = extractHomeFaq(html);
  const graph = [
    logoNode(),
    guideOrganization(),
    personLeonard(),
    websiteNode(),
    webPageNode({
      url: `${SITE}/`,
      name: meta.title,
      description: meta.description,
      dateModified,
    }),
    breadcrumbList(`${SITE}/`, [{ name: 'Home', item: `${SITE}/` }]),
  ];
  if (faqPairs.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${SITE}/#faq`,
      mainEntity: faqEntities(faqPairs),
    });
  }
  return graph;
}

function buildFaqPageGraph(html, meta, dateModified) {
  const faqPairs = extractFaqPagePairs(html);
  return [
    logoNode(),
    guideOrganization(),
    personLeonard(),
    websiteNode(),
    {
      '@type': 'FAQPage',
      '@id': `${meta.canonical}#webpage`,
      url: meta.canonical,
      name: meta.title,
      description: meta.description,
      isPartOf: { '@id': `${SITE}/#website` },
      publisher: { '@id': `${SITE}/#organization` },
      author: { '@id': `${SITE}/#reviewer-leonard-du` },
      inLanguage: 'en-MY',
      dateModified,
      mainEntity: faqEntities(faqPairs),
    },
    breadcrumbList(meta.canonical, [
      { name: 'Home', item: `${SITE}/` },
      { name: 'FAQ', item: meta.canonical },
    ]),
  ];
}

function buildHubGraph(meta, dateModified, breadcrumbLabel) {
  return [
    logoNode(),
    guideOrganization(),
    personLeonard(),
    websiteNode(),
    webPageNode({
      url: meta.canonical,
      name: meta.title,
      description: meta.description,
      dateModified,
    }),
    breadcrumbList(meta.canonical, [
      { name: 'Home', item: `${SITE}/` },
      { name: breadcrumbLabel, item: meta.canonical },
    ]),
  ];
}

function buildAboutGraph(meta, dateModified) {
  return [
    logoNode(),
    guideOrganization(),
    personLeonard(),
    websiteNode(),
    {
      '@type': 'AboutPage',
      '@id': `${meta.canonical}#webpage`,
      url: meta.canonical,
      name: meta.title,
      description: meta.description,
      isPartOf: { '@id': `${SITE}/#website` },
      publisher: { '@id': `${SITE}/#organization` },
      author: { '@id': `${SITE}/#reviewer-leonard-du` },
      inLanguage: 'en-MY',
      dateModified,
    },
    breadcrumbList(meta.canonical, [
      { name: 'Home', item: `${SITE}/` },
      { name: 'About', item: meta.canonical },
    ]),
  ];
}

function buildAuthorGraph(meta, dateModified) {
  return [
    logoNode(),
    guideOrganization(),
    {
      '@type': 'Person',
      '@id': `${SITE}/#reviewer-leonard-du`,
      name: 'Leonard Du',
      url: `${SITE}/author/leonard-du`,
      jobTitle: 'Senior Casino Specialist & Reviewer',
      description:
        'Leonard Du is a senior casino specialist with over 8 years of experience reviewing online gambling platforms and game content across Southeast Asia.',
      worksFor: { '@id': `${SITE}/#organization` },
    },
    websiteNode(),
    {
      '@type': 'ProfilePage',
      '@id': `${meta.canonical}#webpage`,
      url: meta.canonical,
      name: meta.title,
      description: meta.description,
      mainEntity: { '@id': `${SITE}/#reviewer-leonard-du` },
      isPartOf: { '@id': `${SITE}/#website` },
      inLanguage: 'en-MY',
      dateModified,
    },
    breadcrumbList(meta.canonical, [
      { name: 'Home', item: `${SITE}/` },
      { name: 'About', item: `${SITE}/about` },
      { name: 'Leonard Du', item: meta.canonical },
    ]),
  ];
}

function extractArticleFields(html, meta) {
  let datePublished = '';
  let dateModified = '';
  const art = html.match(/<script type="application\/ld\+json">([\s\S]*?"@type":\s*"Article"[\s\S]*?)<\/script>/i);
  if (art) {
    try {
      const j = JSON.parse(art[1]);
      datePublished = j.datePublished || '';
      dateModified = j.dateModified || j.datePublished || '';
    } catch {
      /* fall through */
    }
  }
  const bylinePub = (html.match(/Published\s+([^·<]+?)\s*·/i) || [])[1]?.trim();
  const bylineUpd = (html.match(/Last updated\s+([^.<]+?)\./i) || [])[1]?.trim();
  if (!datePublished && bylinePub) datePublished = bylinePub;
  if (!dateModified && bylineUpd) dateModified = bylineUpd;
  if (!datePublished) datePublished = loadSiteStats().lastReviewedIso;
  if (!dateModified) dateModified = datePublished;
  const isoPub = /^\d{4}-\d{2}-\d{2}$/.test(datePublished)
    ? datePublished
    : normalizeDisplayToIso(datePublished);
  const isoMod = /^\d{4}-\d{2}-\d{2}$/.test(dateModified)
    ? dateModified
    : normalizeDisplayToIso(dateModified) || isoPub;
  const headline =
    stripTags((html.match(/<h1[^>]*id="blog-article-title"[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || meta.title);
  return {
    headline,
    description: meta.description,
    datePublished: isoPub,
    dateModified: isoMod,
    url: meta.canonical,
  };
}

function normalizeDisplayToIso(display) {
  if (!display || display.includes('TODO')) return loadSiteStats().lastReviewedIso;
  const d = new Date(`${display} 12:00:00 UTC`);
  if (Number.isNaN(d.getTime())) return loadSiteStats().lastReviewedIso;
  return d.toISOString().slice(0, 10);
}

function buildArticleGraph(html, meta) {
  const fields = extractArticleFields(html, meta);
  return [
    logoNode(),
    guideOrganization(),
    personLeonard(),
    {
      '@type': 'Article',
      '@id': `${fields.url}#article`,
      headline: fields.headline,
      description: fields.description,
      datePublished: fields.datePublished,
      dateModified: fields.dateModified,
      author: { '@id': `${SITE}/#reviewer-leonard-du` },
      publisher: {
        '@type': 'Organization',
        name: 'asia888.cc — Asia888 Player Guide',
        url: `${SITE}/`,
        logo: { '@type': 'ImageObject', url: `${SITE}/assets/icons/logo.png` },
      },
      mainEntityOfPage: { '@type': 'WebPage', '@id': fields.url },
      inLanguage: 'en-MY',
    },
    breadcrumbList(fields.url, [
      { name: 'Home', item: `${SITE}/` },
      { name: 'Blog', item: `${SITE}/blog/` },
      { name: fields.headline.slice(0, 80), item: fields.url },
    ]),
  ];
}

function serializeGraph(graph) {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 4);
}

function injectJsonLd(html, graph) {
  let next = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');
  const block = `\n    <script type="application/ld+json">\n${serializeGraph(graph)}\n    </script>`;
  if (/<link rel="stylesheet" href="\/css\/site.css/i.test(next)) {
    return next.replace(/(<link rel="stylesheet" href="\/css\/site.css[^"]*">)/i, `$1${block}`);
  }
  return next.replace(/<\/head>/i, `${block}\n</head>`);
}

const HUB_BREADCRUMB = {
  'slots.html': 'Slots guide',
  'live-casino.html': 'Live casino guide',
  'sports.html': 'Sportsbook guide',
  'promotions.html': 'Promotions guide',
  'faq.html': 'FAQ',
  'contact.html': 'Contact',
  'responsible-gambling.html': 'Responsible gambling',
  'terms-conditions.html': 'Guide terms',
  'privacy-policy.html': 'Privacy policy',
  'blog/index.html': 'Blog',
  'asia888-review.html': 'Asia888 review',
  'deposits-withdrawals.html': 'Deposits & withdrawals',
  'bonus-wagering.html': 'Bonus wagering',
};

function fileLastmodIso(filePath) {
  if (fs.existsSync(filePath)) {
    return fs.statSync(filePath).mtime.toISOString().slice(0, 10);
  }
  return loadSiteStats().lastReviewedIso;
}

function buildGraphForFile(filePath, html) {
  const rel = path.relative(path.join(__dirname, '../..'), filePath).replace(/\\/g, '/');
  const base = path.basename(filePath);
  const meta = parseMeta(html);
  const dateModified = fileLastmodIso(filePath);

  if (rel === 'index.html') return buildHomeGraph(html, meta, dateModified);
  if (rel === '404.html') return null;
  if (rel === 'about.html') return buildAboutGraph(meta, dateModified);
  if (rel === 'author/leonard-du.html') return buildAuthorGraph(meta, dateModified);
  if (rel === 'faq.html') return buildFaqPageGraph(html, meta, dateModified);
  if (rel.startsWith('blog/') && rel.endsWith('/index.html') && rel !== 'blog/index.html') {
    return buildArticleGraph(html, meta);
  }
  const crumb = HUB_BREADCRUMB[rel];
  if (crumb) return buildHubGraph(meta, dateModified, crumb);
  return null;
}

module.exports = {
  SITE,
  parseMeta,
  buildGraphForFile,
  injectJsonLd,
  serializeGraph,
  guideOrganization,
  buildArticleGraph,
  extractHomeFaq,
};