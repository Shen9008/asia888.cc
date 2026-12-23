'use strict';

const fs = require('fs');
const path = require('path');
const { loadSiteStats, applyStatsToHtml, welcomeBonusLine } = require('./lib/site-stats.js');

const ROOT = path.resolve(__dirname, '..');
const stats = loadSiteStats();
const BONUS = welcomeBonusLine(stats);

const HUB_META = {
  'index.html': {
    title: 'Asia888 Review 2026 | Independent Casino & Sports Guide',
    description:
      'Independent Asia888 review for MY & SEA: 3,000+ games cited, RM20 deposits, welcome bonus terms, licence line. Affiliate links to operator—not the casino.',
  },
  'slots.html': {
    title: 'Asia888 Slots Guide 2026 | 2,600+ Games Explained',
    description:
      'Guide to Asia888 slots: 2,600+ reels, named studios, jackpots. RM20 deposits cited. Last checked Dec 2026—confirm live lobby on operator site.',
  },
  'live-casino.html': {
    title: 'Asia888 Live Casino Guide | 160+ Tables Review',
    description:
      'How Asia888 presents live baccarat, roulette & game shows—160+ tables cited. Independent guide; verify limits and streams on the operator site.',
  },
  'sports.html': {
    title: 'Asia888 Sportsbook Guide | 38+ Sports Markets',
    description:
      'Independent Asia888 sportsbook overview: in-play markets, handicaps, 38+ sports cited. 18+ only—confirm odds and rules on the operator slip.',
  },
  'promotions.html': {
    title: 'Asia888 Bonus Guide | Welcome Offer Terms',
    description:
      'Asia888 welcome bonus as published: 120% to RM3,500 (approx. USD), 30× wagering, 21-day expiry. Guide only—confirm live promo rules before opt-in.',
  },
  'faq.html': {
    title: 'Asia888 FAQ | Login, Deposits & Withdrawals',
    description:
      'Answers about Asia888 login, FPX, e-wallets, RM20 deposits & RM50 withdrawals—as described by the operator. Independent guide; last checked Dec 2026.',
  },
  'about.html': {
    title: 'About asia888.cc | Independent Asia888 Guide',
    description:
      'Who publishes this Asia888 affiliate guide, how Leonard Du reviews pages, licence citations, and how we earn from sponsored operator links.',
  },
  'contact.html': {
    title: 'Contact asia888.cc | Editorial Corrections',
    description:
      'Email the independent Asia888 guide for corrections and disclosure questions—not operator account support, withdrawals, or password resets.',
  },
  'responsible-gambling.html': {
    title: 'Responsible Gambling | asia888.cc Guide',
    description:
      '18+ only. Safer-play reminders and free helplines for readers of our Asia888 guide. No betting system beats the house edge.',
  },
  'terms-conditions.html': {
    title: 'Guide Terms of Use | asia888.cc',
    description:
      'Terms for using this independent Asia888 information site. Operator binding rules remain inside your signed-in Asia888 account.',
  },
  'privacy-policy.html': {
    title: 'Guide Privacy Policy | asia888.cc',
    description:
      'How asia888.cc may handle email or analytics for this guide. Operator account privacy is governed on the live Asia888 product.',
  },
  'asia888-review.html': {
    title: 'Asia888 Review 2026 | Is It Legit? Guide',
    description:
      'Independent Asia888 review and legit checks: Anjouan licence line, verify steps, RM payments, welcome bonus summary. Affiliate guide only.',
  },
  'deposits-withdrawals.html': {
    title: 'Asia888 Deposits & Withdrawals | MYR Guide',
    description:
      'FPX, e-wallets, RM20 deposit and RM50 withdrawal copy as cited for Asia888. Confirm every limit in the live operator cashier.',
  },
  'bonus-wagering.html': {
    title: 'Asia888 Bonus Wagering Guide | 30× Example',
    description:
      'Turnover rules for the cited Asia888 welcome offer—120% to RM3,500, 30×, 21 days. Illustrative math only; confirm live promo text.',
  },
  'author/leonard-du.html': {
    title: 'Leonard Du | Asia888 Guide Reviewer',
    description:
      'Leonard Du reviews Asia888 hub and blog pages on asia888.cc—8+ years covering SEA casino and sportsbook content. Affiliate guide, not operator staff.',
  },
};

function walkHtml() {
  const out = [];
  for (const f of fs.readdirSync(ROOT)) {
    if (f.endsWith('.html')) out.push(path.join(ROOT, f));
  }
  const blogIdx = path.join(ROOT, 'blog/index.html');
  if (fs.existsSync(blogIdx)) out.push(blogIdx);
  const blogRoot = path.join(ROOT, 'blog');
  for (const d of fs.readdirSync(blogRoot, { withFileTypes: true })) {
    if (d.isDirectory()) {
      const idx = path.join(blogRoot, d.name, 'index.html');
      if (fs.existsSync(idx)) out.push(idx);
    }
  }
  const author = path.join(ROOT, 'author');
  for (const f of fs.readdirSync(author)) {
    if (f.endsWith('.html')) out.push(path.join(author, f));
  }
  return out;
}

function removeMetaKeywords(html) {
  return html.replace(/\s*<meta name="keywords"[^>]*>\s*\n?/gi, '');
}

function removeRedundantHreflang(html) {
  return html.replace(/\s*<link rel="alternate" hreflang="(?:en|x-default)"[^>]*>\s*\n?/gi, '');
}

function setTitleDesc(html, title, description) {
  let h = html;
  h = h.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  h = h.replace(
    /<meta name="description"\s+content="[^"]*"\s*>/i,
    `<meta name="description"\n        content="${description}">`,
  );
  return h;
}

function fixHeadTagSpacing(html) {
  return html
    .replace(/"><meta name="robots"/g, '">\n    <meta name="robots"')
    .replace(/"><link rel="preload"/g, '">\n    <link rel="preload"')
    .replace(/"><link rel="canonical"/g, '">\n    <link rel="canonical"')
    .replace(/"><link rel="sitemap"/g, '">\n    <link rel="sitemap"');
}

function unifyStaticByline(html, file) {
  if (file.includes(`${path.sep}blog${path.sep}`) && !file.endsWith(`${path.sep}blog${path.sep}index.html`)) {
    return html;
  }
  const line = `Last reviewed ${stats.lastReviewedDisplay}.`;
  let h = html.replace(
    /Last reviewed(?:\s*:\s*)?(?:September|Sep|Dec|December)?\s*2026[^.<]*/gi,
    line.replace(/\.$/, ''),
  );
  h = h.replace(
    /<p class="page-byline">([\s\S]*?)Last reviewed[\s\S]*?(<\/p>)/i,
    (m, pre, end) => {
      if (pre.includes('Published ')) return m;
      return `<p class="page-byline">${pre.trim()} ${line} <a href="/about#affiliate">Affiliate disclosure</a>.${end}`;
    },
  );
  return h;
}

function patchJsonLdDates(html, file) {
  if (file.includes(`${path.sep}blog${path.sep}`)) return html;
  const iso = stats.lastReviewedIso;
  return html.replace(/"dateModified":\s*"[0-9]{4}-[0-9]{2}-[0-9]{2}"/g, `"dateModified": "${iso}"`);
}

function fixIndexSidebarImages(html) {
  if (!html.includes('seo-aside__pick')) return html;
  let h = html;
  h = h.replace(
    /<a href="\/sports" class="seo-aside__pick">[\s\S]*?<\/a>/i,
    `<a href="/sports" class="seo-aside__pick">
                                    <span class="seo-aside__pick-media"><img src="/assets/img/home/icons/sports.webp"
                                        alt="Sportsbook — football and in-play markets icon" width="48" height="48" loading="lazy" decoding="async"></span>
                                    <span>Sports betting guide</span>
                                </a>`,
  );
  h = h.replace(
    /<a href="\/promotions" class="seo-aside__pick">[\s\S]*?<\/a>/i,
    `<a href="/promotions" class="seo-aside__pick">
                                    <span class="seo-aside__pick-media"><img src="/assets/img/banners/promo.webp"
                                        alt="Asia888 promotions — welcome and reload offers banner" width="220" height="131" loading="lazy" decoding="async"></span>
                                    <span>Promotions guide</span>
                                </a>`,
  );
  return h;
}

function fixIndexJsonLd(html) {
  if (!html.includes('"@type": "WebPage"')) return html;
  let h = html;
  h = h.replace(
    /"name": "Asia888 Casino 2026[^"]*"/,
    `"name": "${HUB_META['index.html'].title.replace(/&amp;/g, '&')}"`,
  );
  h = h.replace(
    /"description": "Join Asia888 today:[^"]+"/,
    `"description": "${HUB_META['index.html'].description}"`,
  );
  return h;
}

function fixTwitterOg(html, relFile) {
  const meta = HUB_META[path.basename(relFile)] || HUB_META[relFile.replace(/\\/g, '/')];
  if (!meta) return html;
  let h = html;
  h = h.replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${meta.title}"`);
  h = h.replace(
    /<meta name="twitter:description" content="[^"]*"/i,
    `<meta name="twitter:description" content="${meta.description}"`,
  );
  if (/<meta property="og:title"/i.test(h)) {
    h = h.replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${meta.title}"`);
  }
  if (/<meta property="og:description"/i.test(h)) {
    h = h.replace(
      /<meta property="og:description"\s+content="[^"]*"/i,
      `<meta property="og:description"\n        content="${meta.description}"`,
    );
  }
  return h;
}

function fixBrand(html) {
  return html
    .replace(/\bAsia88 Player Guide\b/g, 'Asia888 Player Guide')
    .replace(/\bAsia 888\b/g, 'Asia888')
    .replace(/content="[^"]*Asia 888[^"]*"/g, (m) => m.replace(/Asia 888/g, 'Asia888'));
}

function ensureFiguresNote(html, file) {
  if (!/slots\.html|live-casino|sports\.html|promotions\.html|index\.html/.test(file)) return html;
  const note = stats.figuresDisclaimerShort;
  if (html.includes('last checked 22 December 2026')) return html;
  return html.replace(
    /(Figures[\s\S]{0,120}?confirm[^<]*<\/p>)/i,
    `<p>${note}</p>`,
  );
}

function processFile(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const base = path.basename(file);
  const metaKey = rel.includes('author/') ? 'author/leonard-du.html' : base;
  let html = fs.readFileSync(file, 'utf8');
  const before = html;

  html = removeMetaKeywords(html);
  html = removeRedundantHreflang(html);
  html = fixBrand(html);
  html = applyStatsToHtml(html, stats);

  const hub = HUB_META[metaKey];
  if (hub) {
    html = setTitleDesc(html, hub.title, hub.description);
    html = fixTwitterOg(html, metaKey);
  }
  if (base === 'index.html' && !rel.includes('blog/')) {
    html = fixIndexSidebarImages(html);
    html = fixIndexJsonLd(html);
  }
  html = unifyStaticByline(html, file);
  html = patchJsonLdDates(html, file);
  html = ensureFiguresNote(html, rel);
  html = fixHeadTagSpacing(html);

  if (html !== before) fs.writeFileSync(file, html, 'utf8');
  return html !== before;
}

function runPhase3Onpage() {
  const files = walkHtml();
  let n = 0;
  for (const f of files) {
    if (processFile(f)) n += 1;
  }
  console.log(`Phase 3 on-page: ${n}/${files.length} files updated. Bonus line: ${BONUS}`);
  return { updated: n, total: files.length };
}

if (require.main === module) runPhase3Onpage();

module.exports = { runPhase3Onpage };