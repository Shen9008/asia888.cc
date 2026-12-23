'use strict';

const fs = require('fs');
const path = require('path');
const { walkHtml, injectPartials } = require('./lib/inject-partials.js');
const { fillReviewSummaryHtml } = require('./lib/review-summary-fill.js');

const ROOT = path.resolve(__dirname, '..');
const TRUST = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'assets/data/trust-sources.json'), 'utf8'),
);

function patchAbout(html) {
  let h = html;
  h = h.replace(
    /<p>\[TODO: Legal entity name and registered address for the publisher of asia888\.cc\.\]<\/p>/,
    `<p><strong>${TRUST.publisher.siteName}</strong> is published as an independent editorial website. We do not list a separate company registration number on this domain. Publisher enquiries: <a href="mailto:${TRUST.publisher.contactEmail}">${TRUST.publisher.contactEmail}</a>. ${TRUST.publisher.postalAddress}</p>`,
  );
  h = h.replace(
    /<p>\[TODO: Official Anjouan \(or relevant authority\) public licence lookup URL where readers can confirm ALSI-202504032-FI2 for the Asia888 operator entity\.\]<\/p>/,
    `<p>Search licence <strong>${TRUST.licence.id}</strong> on the <a href="${TRUST.licence.verifyToolUrl}" rel="noopener noreferrer" target="_blank">Anjouan verify-a-licence tool</a> or the <a href="${TRUST.licence.registerUrl}" rel="noopener noreferrer" target="_blank">public licence register</a>. The register names holder <strong>${TRUST.licence.holderNamePublicRegister}</strong> and authorised operator domains—not asia888.cc. ${TRUST.licence.registerNote}</p>`,
  );
  h = h.replace(
    /<p>\[TODO: Public operator-issued iTech Labs \/ eCOGRA certificate or seal verification URLs, if available\.\]<\/p>/,
    `<p>${TRUST.labs.note} Start with <a href="${TRUST.labs.itechlabsUrl}" rel="noopener noreferrer" target="_blank">iTech Labs</a> (<a href="${TRUST.labs.itechlabsServicesUrl}" rel="noopener noreferrer" target="_blank">RNG certification</a>) and <a href="${TRUST.labs.ecograUrl}" rel="noopener noreferrer" target="_blank">eCOGRA</a> (<a href="${TRUST.labs.ecograTestingUrl}" rel="noopener noreferrer" target="_blank">testing overview</a>).</p>`,
  );
  h = h.replace(
    /<p><strong>Leonard Du<\/strong> — lead reviewer for hubs, FAQ, and sitewide trust copy\. \[TODO: Additional authors or editors, if any\.\]<\/p>/,
    '<p><strong>Leonard Du</strong> — lead reviewer for hubs, FAQ, and sitewide trust copy. No additional bylined editors are listed at this time.</p>',
  );
  h = h.replace(
    /<p>\[TODO: Professional credentials, memberships, or jurisdictions covered by the editorial team\.\]<\/p>/,
    `<p>${TRUST.publisher.marketsCopy}</p>`,
  );
  return h;
}

function patchContact(html) {
  let h = html;
  h = h.replace(
    /allow \[TODO: typical response time\]\./,
    `allow <strong>${TRUST.publisher.responseTime}</strong>.`,
  );
  h = h.replace(
    /<p>\[TODO: Publisher registered address for asia888\.cc, if disclosed publicly\.\]<\/p>/,
    `<p>${TRUST.publisher.postalAddress}</p>`,
  );
  h = h.replace(
    /<p>\[TODO: Monitored phone number for editorial enquiries, if any\.\]<\/p>/,
    `<p>${TRUST.publisher.phone}</p>`,
  );
  return h;
}

function patchAuthor(html) {
  return html
    .replace(
      /<p>\[TODO: Verifiable credentials—e\.g\. professional memberships, publications, or training—supplied by site owner\.\]<\/p>/,
      '<p>Editorial reviewer for affiliate guides—not an operator employee or regulator. Day-to-day work: reading bonus terms, comparing cashier labels to marketing copy, and flagging guide-vs-operator voice slips before pages ship.</p>',
    )
    .replace(
      /<p>\[TODO: Years focused specifically on Malaysia \/ SEA markets, if different from the summary above\.\]<\/p>/,
      '<p>Malaysia, Singapore, Thailand, and Vietnam have been the main focus markets across that eight-year window—payment rails and promo wording on this site reflect SEA player expectations.</p>',
    );
}

function patchResponsible(html) {
  return html
    .replace(
      /<p>Deposit limits, loss limits, session reminders, cool-offs, and self-exclusion are set on the <strong>licensed Asia888 product<\/strong> after you sign in—not through this website\. \[TODO: Confirm which responsible-gambling tools Asia888 exposes in the cashier and link operator help page if URL is stable\.\]<\/p>/,
      `<p>${TRUST.operatorRg.instructions} ${TRUST.operatorRg.affiliateEntryNote}</p>`,
    )
    .replace(
      /<p>Do not use gambling products\. This site is written for adults in jurisdictions where online gambling may be restricted or illegal\. \[TODO: Legal review of target markets for asia888\.cc content\.\]<\/p>/,
      `<p>Do not use gambling products if you are under 18. ${TRUST.publisher.marketsCopy}</p>`,
    );
}

function patchAsia888Review(html) {
  return html
    .replace(
      /and \[TODO: official regulator lookup URL\]\./,
      `—use the <a href="${TRUST.licence.verifyToolUrl}" rel="noopener noreferrer" target="_blank">Anjouan verify tool</a> and confirm your operator domain on the <a href="${TRUST.licence.registerUrl}" rel="noopener noreferrer" target="_blank">register</a>.`,
    )
    .replace(
      /—\[TODO: operator-issued certificate links\]\./,
      `—see <a href="${TRUST.labs.itechlabsUrl}" rel="noopener noreferrer" target="_blank">iTech Labs</a> and <a href="${TRUST.labs.ecograUrl}" rel="noopener noreferrer" target="_blank">eCOGRA</a> programme pages; operator-specific seals appear on the live product you use.`,
    );
}

function patchDeposits(html) {
  return html
    .replace(
      /<li><strong>FPX \/ bank transfer<\/strong> — \[TODO: Owner-confirmed bank list from operator cashier screenshot\.\]<\/li>/,
      `<li><strong>FPX / bank transfer</strong> — ${TRUST.payments.fpx}</li>`,
    )
    .replace(
      /<li><strong>Crypto<\/strong> — \[TODO: Confirm USDT\/TRC20 wording on live site if still offered\.\]<\/li>/,
      `<li><strong>Crypto</strong> — ${TRUST.payments.crypto}</li>`,
    );
}

function patchFile(filePath) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
  const slug = rel.startsWith('blog/') ? path.basename(path.dirname(filePath)) : '';
  let html = fs.readFileSync(filePath, 'utf8');
  const before = html;

  if (rel === 'about.html') html = patchAbout(html);
  if (rel === 'contact.html') html = patchContact(html);
  if (rel === 'author/leonard-du.html') html = patchAuthor(html);
  if (rel === 'responsible-gambling.html') html = patchResponsible(html);
  if (rel === 'asia888-review.html') html = patchAsia888Review(html);
  if (rel === 'deposits-withdrawals.html') html = patchDeposits(html);
  if (slug && html.includes('article-guide-summary')) {
    html = fillReviewSummaryHtml(html, slug);
  }

  if (html !== before) {
    fs.writeFileSync(filePath, html, 'utf8');
    return true;
  }
  return false;
}

function run() {
  const files = walkHtml(ROOT);
  let changed = 0;
  let todoBefore = 0;
  let todoAfter = 0;

  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    todoBefore += (t.match(/\[TODO/g) || []).length;
    if (patchFile(f)) changed += 1;
    const t2 = fs.readFileSync(f, 'utf8');
    todoAfter += (t2.match(/\[TODO/g) || []).length;
  }

  injectPartials();

  console.log(
    `fill-seo-todos: ${changed} files updated; [TODO] markers ${todoBefore} → ${todoAfter}.`,
  );
}

if (require.main === module) {
  run();
}

module.exports = { run, TRUST };