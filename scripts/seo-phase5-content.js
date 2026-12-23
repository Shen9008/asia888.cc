'use strict';

const fs = require('fs');
const path = require('path');
const { loadSiteStats } = require('./lib/site-stats.js');

const ROOT = path.resolve(__dirname, '..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/content-phase5.json'), 'utf8'));
const SITE = 'https://asia888.cc';
const stats = loadSiteStats();

function walkBlogHtml() {
  const out = [];
  const blogRoot = path.join(ROOT, 'blog');
  for (const d of fs.readdirSync(blogRoot, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const idx = path.join(blogRoot, d.name, 'index.html');
    if (fs.existsSync(idx)) out.push({ slug: d.name, file: idx });
  }
  return out;
}

function mergeNotice(canonicalSlug, title) {
  const url = `${SITE}/blog/${canonicalSlug}/`;
  return `<aside class="article-merge-notice" role="note">
    <p><strong>Updated guide location:</strong> This article is consolidated into our pillar guide <a href="${url}">${title || 'main guide'}</a>. The URL here is redirected for visitors; use the pillar page for the latest outline.</p>
  </aside>`;
}

function applyMergeNoindex(html, slug) {
  const canonicalSlug = CFG.mergeCanonical[slug];
  if (!canonicalSlug) return html;
  let h = html;
  h = h.replace(/<meta name="robots" content="[^"]*"/i, '<meta name="robots" content="noindex, follow"');
  if (!h.includes('article-merge-notice')) {
    h = h.replace(
      /<div class="article-prose blog-prose">\s*/i,
      `<div class="article-prose blog-prose">\n            ${mergeNotice(canonicalSlug)}\n            `,
    );
  }
  return h;
}

function reviewSummaryBlock(title) {
  return `<div class="article-guide-summary" role="region" aria-label="Review summary">
              <p class="article-guide-summary__lede"><strong>Summary:</strong> Independent overview of <em>${title.replace(/"/g, '')}</em> as offered on platforms such as Asia888—we describe features from public game info, not operator-exclusive testing unless noted below.</p>
              <table class="article-guide-summary__table">
                <caption class="visually-hidden">Key facts (confirm in-game)</caption>
                <tbody>
                  <tr><th scope="row">Provider docs</th><td>[TODO: Link to official game rules / paytable source.]</td></tr>
                  <tr><th scope="row">RTP / max win</th><td>Confirm in the in-game help file—do not rely on third-party lists alone.</td></tr>
                  <tr><th scope="row">Volatility</th><td>See provider labelling in the game lobby.</td></tr>
                  <tr><th scope="row">Last checked</th><td>${stats.lastCheckedDisplay}</td></tr>
                </tbody>
              </table>
              <h2>Pros and cons</h2>
              <p>[TODO: Editor pros/cons bullets tied to visible game mechanics.]</p>
              <h2>How it plays</h2>
              <p>[TODO: Short mechanics summary from provider documentation.]</p>
              <h2>What we tested</h2>
              <p>[TODO: Describe real play-testing on Asia888 or mark as desk research only.]</p>
              <h2>FAQ</h2>
              <p>[TODO: 2–3 FAQs from on-page headings below.]</p>
            </div>`;
}

function injectReviewSummary(html, slug) {
  if (!new RegExp(CFG.reviewSlugRe, 'i').test(slug)) return html;
  if (html.includes('article-guide-summary')) return html;
  const title =
    (html.match(/<h1[^>]*id="blog-article-title"[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || slug;
  const clean = title.replace(/<[^>]+>/g, '').trim();
  const block = reviewSummaryBlock(clean);
  if (html.includes('class="blog-toc"')) {
    return html.replace(/(\s*<nav class="blog-toc")/i, `\n            ${block}\n$1`);
  }
  return html.replace(
    /<div class="article-prose blog-prose">\s*/i,
    `<div class="article-prose blog-prose">\n            ${block}\n            `,
  );
}

function strategyCaveat() {
  return `<p class="article-strategy-caveat"><strong>House edge reminder:</strong> No staking plan, progression, or pattern removes the operator’s mathematical edge over time. Bet for entertainment, use limits, and read <a href="/responsible-gambling">safer gambling resources</a>.</p>`;
}

function injectStrategyCaveat(html, slug) {
  if (!new RegExp(CFG.strategySlugRe, 'i').test(slug)) return html;
  if (html.includes('article-strategy-caveat')) return html;
  return html.replace(
    /<div class="article-prose blog-prose">\s*/i,
    `<div class="article-prose blog-prose">\n            ${strategyCaveat()}\n            `,
  );
}

function withdrawalPillarBlock() {
  return `<div class="article-guide-summary" role="region" aria-label="Withdrawal delays guide">
              <p class="article-guide-summary__lede"><strong>Pillar guide:</strong> Why Asia888 and other operators may delay withdrawals, and practical steps players take on the live cashier—not through this website.</p>
              <table class="article-guide-summary__table">
                <tbody>
                  <tr><th scope="row">Typical min withdrawal (guide)</th><td>${stats.minWithdrawal} — confirm signed-in cashier.</td></tr>
                  <tr><th scope="row">Processing time</th><td>Marketing often cites ~24h after verification; banks and reviews add delay.</td></tr>
                  <tr><th scope="row">Related</th><td><a href="/deposits-withdrawals">Deposits &amp; withdrawals guide</a> · <a href="/faq">FAQ</a></td></tr>
                  <tr><th scope="row">Last checked</th><td>${stats.lastCheckedDisplay}</td></tr>
                </tbody>
              </table>
              <p>Consolidated from overlapping posts: <em>common reasons for delays</em> (now redirected here).</p>
            </div>`;
}

function enhanceWithdrawalPillar(html, slug) {
  if (slug !== CFG.pillars.withdrawalDelays) return html;
  if (html.includes('Pillar guide:')) return html;
  return html.replace(
    /<div class="article-prose blog-prose">\s*/i,
    `<div class="article-prose blog-prose">\n            ${withdrawalPillarBlock()}\n            `,
  );
}

function enhanceFifaHub(html, slug) {
  if (slug !== CFG.pillars.fifaHub) return html;
  if (html.includes('fifa-pillar-hub')) return html;
  const nav = `<nav class="fifa-pillar-hub" aria-label="World Cup guide cluster">
              <h2>World Cup betting guides on this site</h2>
              <ul>
                <li><a href="/blog/a-beginners-guide-to-following-the-fifa-world-cup-like-an-expert/">Beginner’s World Cup guide</a></li>
                <li><a href="/blog/understanding-expected-goals-xg-in-fifa-world-cup-matches/">xG explainer</a></li>
                <li><a href="/blog/the-smart-bettors-world-cup-checklist-what-to-analyse-before-every-match/">Pre-match checklist</a></li>
                <li><a href="/blog/winning-the-live-market-a-tactical-guide-to-fifa-world-cup-in-play-betting/">In-play tactical guide</a></li>
                <li><a href="/sports">Sportsbook hub</a></li>
              </ul>
            </nav>`;
  return html.replace(
    /<div class="article-prose blog-prose">\s*/i,
    `<div class="article-prose blog-prose">\n            ${nav}\n            `,
  );
}

function runPhase5Content() {
  const posts = walkBlogHtml();
  let n = 0;
  for (const { slug, file } of posts) {
    const before = fs.readFileSync(file, 'utf8');
    let html = before;
    html = applyMergeNoindex(html, slug);
    html = enhanceWithdrawalPillar(html, slug);
    html = enhanceFifaHub(html, slug);
    html = injectReviewSummary(html, slug);
    html = injectStrategyCaveat(html, slug);
    if (html !== before) {
      fs.writeFileSync(file, html, 'utf8');
      n += 1;
    }
  }
  console.log(`Phase 5 content: ${n} blog files updated.`);
  return { updated: n };
}

if (require.main === module) runPhase5Content();

module.exports = { runPhase5Content, CFG };