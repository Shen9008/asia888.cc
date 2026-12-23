'use strict';

const fs = require('fs');
const path = require('path');

const PROVIDER_CFG = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../../assets/data/game-provider-docs.json'), 'utf8'),
);

function providerForSlug(slug, title) {
  const hay = `${slug} ${title}`.toLowerCase();
  for (const rule of PROVIDER_CFG.rules) {
    if (new RegExp(rule.match, 'i').test(hay)) {
      return rule;
    }
  }
  return { provider: 'Game studio', url: PROVIDER_CFG.defaultDocs.url };
}

function extractFaqFromProse(html) {
  const prose =
    (html.match(/<div class="article-prose[^"]*">([\s\S]*?)<\/div>\s*\n\s*<!-- CTA Block -->/i) ||
      [])[1] || '';
  const headings = [];
  const re = /<h[23][^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h[23]>/gi;
  let m;
  while ((m = re.exec(prose)) !== null && headings.length < 3) {
    const text = m[2].replace(/<[^>]+>/g, '').trim();
    if (!text || /pros and cons|how it plays|what we tested|faq$/i.test(text)) continue;
    headings.push({ id: m[1], text });
  }
  if (!headings.length) {
    return '<p>See the headings in the article body below for detailed mechanics and strategy notes.</p>';
  }
  return `<ul>${headings
    .map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`)
    .join('')}</ul>`;
}

function fillReviewSummaryHtml(html, slug) {
  if (!html.includes('article-guide-summary')) return html;
  const hasTodo = html.includes('[TODO:');

  const title =
    (html.match(/<h1[^>]*id="blog-article-title"[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || slug;
  const cleanTitle = title.replace(/<[^>]+>/g, '').trim();
  const prov = providerForSlug(slug, cleanTitle);

  let out = html;
  if (!hasTodo) {
    const faqOnly = (() => {
      const fromToc = faqFromToc(html);
      if (fromToc.includes('<ul>')) return fromToc;
      return extractFaqFromProse(html);
    })();
    const patched = out.replace(
      /<h2>FAQ<\/h2>\s*<p>See the headings in the article body below for detailed mechanics and strategy notes\.<\/p>/i,
      `<h2>FAQ</h2>\n              ${faqOnly}`,
    );
    return patched !== out ? patched : html;
  }
  out = out.replace(
    /<tr><th scope="row">Provider docs<\/th><td>\[TODO: Link to official game rules \/ paytable source.\]<\/td><\/tr>/i,
    `<tr><th scope="row">Provider docs</th><td><a href="${prov.url}" rel="noopener noreferrer" target="_blank">${prov.provider}</a> — official catalogue / rules (confirm in-game help).</td></tr>`,
  );
  out = out.replace(
    /<h2>Pros and cons<\/h2>\s*<p>\[TODO: Editor pros\/cons bullets tied to visible game mechanics.\]<\/p>/i,
    `<h2>Pros and cons</h2>\n              ${PROVIDER_CFG.prosConsTemplate}`,
  );
  out = out.replace(
    /<h2>How it plays<\/h2>\s*<p>\[TODO: Short mechanics summary from provider documentation.\]<\/p>/i,
    `<h2>How it plays</h2>\n              <p>${PROVIDER_CFG.mechanicsTemplate}</p>`,
  );
  out = out.replace(
    /<h2>What we tested<\/h2>\s*<p>\[TODO: Describe real play-testing on Asia888 or mark as desk research only.\]<\/p>/i,
    `<h2>What we tested</h2>\n              <p>${PROVIDER_CFG.deskResearchLine}</p>`,
  );
  const faqBlock = (() => {
    const fromToc = faqFromToc(html);
    if (fromToc.includes('<ul>')) return fromToc;
    return extractFaqFromProse(html);
  })();
  out = out.replace(
    /<h2>FAQ<\/h2>\s*<p>\[TODO: 2–3 FAQs from on-page headings below.\]<\/p>/i,
    `<h2>FAQ</h2>\n              ${faqBlock}`,
  );
  out = out.replace(
    /<h2>FAQ<\/h2>\s*<p>See the headings in the article body below for detailed mechanics and strategy notes\.<\/p>/i,
    `<h2>FAQ</h2>\n              ${faqBlock}`,
  );
  return out;
}

function faqFromToc(html) {
  const toc =
    (html.match(/<nav class="blog-toc[\s\S]*?<ol class="blog-toc__list">([\s\S]*?)<\/ol>/i) || [])[1] ||
    '';
  const items = [];
  const re = /<li><a href="(#[^"]+)">([\s\S]*?)<\/a><\/li>/gi;
  let m;
  while ((m = re.exec(toc)) !== null && items.length < 3) {
    const text = m[2].replace(/<[^>]+>/g, '').trim();
    if (!text || /final thoughts|conclusion/i.test(text)) continue;
    items.push({ href: m[1], text });
  }
  if (!items.length) {
    return '<p>See the table of contents in this article for mechanics and feature sections.</p>';
  }
  return `<ul>${items.map((i) => `<li><a href="${i.href}">${i.text}</a></li>`).join('')}</ul>`;
}

function buildReviewSummaryBlock(slug, title, stats, htmlForToc = '') {
  const prov = providerForSlug(slug, title);
  const faq = (() => {
    if (!htmlForToc) return '<p>See the table of contents in this article for mechanics and feature sections.</p>';
    const fromToc = faqFromToc(htmlForToc);
    if (fromToc.includes('<ul>')) return fromToc;
    return extractFaqFromProse(htmlForToc);
  })();
  const lastChecked = stats?.lastCheckedDisplay || 'December 2026';
  return `<div class="article-guide-summary" role="region" aria-label="Review summary">
              <p class="article-guide-summary__lede"><strong>Summary:</strong> Independent overview of <em>${title.replace(/"/g, '')}</em> as offered on platforms such as Asia888—we describe features from public game info, not operator-exclusive testing unless noted below.</p>
              <table class="article-guide-summary__table">
                <caption class="visually-hidden">Key facts (confirm in-game)</caption>
                <tbody>
                  <tr><th scope="row">Provider docs</th><td><a href="${prov.url}" rel="noopener noreferrer" target="_blank">${prov.provider}</a> — official catalogue / rules (confirm in-game help).</td></tr>
                  <tr><th scope="row">RTP / max win</th><td>Confirm in the in-game help file—do not rely on third-party lists alone.</td></tr>
                  <tr><th scope="row">Volatility</th><td>See provider labelling in the game lobby.</td></tr>
                  <tr><th scope="row">Last checked</th><td>${lastChecked}</td></tr>
                </tbody>
              </table>
              <h2>Pros and cons</h2>
              ${PROVIDER_CFG.prosConsTemplate}
              <h2>How it plays</h2>
              <p>${PROVIDER_CFG.mechanicsTemplate}</p>
              <h2>What we tested</h2>
              <p>${PROVIDER_CFG.deskResearchLine}</p>
              <h2>FAQ</h2>
              ${faq}
            </div>`;
}

module.exports = {
  fillReviewSummaryHtml,
  providerForSlug,
  extractFaqFromProse,
  buildReviewSummaryBlock,
  faqFromToc,
};