'use strict';

const SITE_HUB_RULES = [
  {
    href: '/promotions',
    title: 'Asia888 promotions and welcome bonus terms',
    phrases: [
      'welcome bonus',
      'welcome offer',
      'deposit bonus',
      'reload bonus',
      'cashback',
      'free spins',
      'turnover requirement',
      'wagering requirement',
    ],
  },
  {
    href: '/slots',
    title: 'Asia888 slots lobby',
    phrases: [
      'Asia888 slots',
      'online slots',
      'slot games',
      'Megaways',
      'progressive jackpot',
      'high-volatility slots',
      'low-volatility slots',
    ],
  },
  {
    href: '/live-casino',
    title: 'Asia888 live casino tables',
    phrases: [
      'live casino',
      'live dealer',
      'live baccarat',
      'live blackjack',
      'live roulette',
      'speed baccarat',
      'game show',
    ],
  },
  {
    href: '/sports',
    title: 'Asia888 sportsbook',
    phrases: [
      'sports betting',
      'sportsbook',
      'Asian handicap',
      'in-play betting',
      'live betting',
      'esports betting',
      'football betting',
    ],
  },
  {
    href: '/asia888-review',
    title: 'Asia888 review — licence, safety & affiliate disclosure',
    phrases: [
      'Asia888 review',
      'is Asia888 legit',
      'Asia888 platform',
      'trust Asia888',
    ],
  },
  {
    href: '/deposits-withdrawals',
    title: 'Deposits & withdrawals on Asia888',
    phrases: [
      'fast withdrawal',
      'withdrawal delay',
      'deposit methods',
      'FPX deposit',
    ],
  },
  {
    href: '/bonus-wagering',
    title: 'Bonus wagering requirements explained',
    phrases: [
      'wagering requirement',
      'turnover requirement',
      'bonus wagering',
      '30× wagering',
    ],
  },
  {
    href: '/responsible-gambling',
    title: 'Responsible gambling tools and helplines',
    phrases: ['responsible gambling page', 'self-exclusion tools'],
  },
  {
    href: '/faq',
    title: 'Asia888 FAQ — login, deposits, withdrawals',
    phrases: [
      'Asia888 login',
      'Asia888 account',
      'minimum deposit',
      'withdrawal',
      'FPX',
      'e-wallet',
      'RM20',
      'verification',
    ],
  },
  {
    href: '/about',
    title: 'About asia888.cc — affiliate and editorial disclosure',
    phrases: ['independent guide', 'affiliate disclosure', 'asia888.cc'],
  },
  {
    href: '/author/leonard-du',
    title: 'Leonard Du — Senior Casino Specialist',
    phrases: ['Leonard Du', 'Senior Casino Specialist'],
  },
  {
    href: '/blog/',
    title: 'Asia888 blog — guides for Malaysia and SEA players',
    phrases: ['Southeast Asia', 'Malaysian players', 'online casino players'],
  },
];

const AUTHORITY_RULES = [
  {
    href: 'https://en.wikipedia.org/wiki/Asian_handicap',
    title: 'Wikipedia — Asian handicap',
    phrases: ['Asian handicap'],
  },
  {
    href: 'https://www.gamblingcommission.gov.uk/public-and-players/guide/return-to-player-how-much-gaming-machines-payout',
    title: 'UK Gambling Commission — RTP guide',
    phrases: ['return to player', 'RTP'],
  },
  {
    href: 'https://www.itechlabs.com/',
    title: 'iTechLabs — RNG testing',
    phrases: ['random number generator', 'RNG testing', 'iTechLabs'],
  },
  {
    href: 'https://ecogra.org/',
    title: 'eCOGRA — fair gaming',
    phrases: ['eCOGRA', 'fair gaming'],
  },
  {
    href: 'https://www.gamblingtherapy.org/en',
    title: 'Gambling Therapy — free support',
    phrases: ['responsible gambling', 'play responsibly', 'gambling addiction'],
  },
  {
    href: 'https://www.befrienders.org.my/',
    title: 'Befrienders Malaysia',
    phrases: ['Befrienders Malaysia', 'Malaysia helpline'],
  },
  {
    href: 'https://developer.mozilla.org/en-US/docs/Glossary/TLS',
    title: 'MDN — TLS encryption',
    phrases: ['TLS encryption', 'encrypted connection'],
  },
];

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isInsideAnchor(textBeforeMatch) {
  const lastOpen = Math.max(textBeforeMatch.lastIndexOf('<a '), textBeforeMatch.lastIndexOf('<a>'));
  const lastClose = textBeforeMatch.lastIndexOf('</a>');
  if (lastOpen === -1) return false;
  return lastClose === -1 || lastOpen > lastClose;
}

function isInsideHeading(textBeforeMatch) {
  const tags = ['<h1', '<h2', '<h3', '<h4', '<h5', '<h6'];
  const closeTags = ['</h1>', '</h2>', '</h3>', '</h4>', '</h5>', '</h6>'];
  const lastOpen = Math.max(...tags.map((t) => textBeforeMatch.lastIndexOf(t)));
  const lastClose = Math.max(...closeTags.map((t) => textBeforeMatch.lastIndexOf(t)));
  if (lastOpen === -1) return false;
  return lastClose === -1 || lastOpen > lastClose;
}

/**
 * @param {string} html
 * @param {{ href: string, phrases: string[], title?: string, external?: boolean }[]} rules
 * @param {{ maxTotal?: number, maxPerHref?: number }} opts
 */
function injectPhraseLinks(html, rules, opts = {}) {
  const maxTotal = opts.maxTotal ?? 8;
  const maxPerHref = opts.maxPerHref ?? 1;
  if (!html) return html;

  const counts = { total: 0, byHref: {} };
  const existing = /href="([^"]+)"/g;
  let m;
  while ((m = existing.exec(html)) !== null) {
    counts.byHref[m[1]] = maxPerHref;
  }

  const entries = [];
  for (const rule of rules) {
    for (const phrase of rule.phrases) {
      if (phrase.trim().length < 4) continue;
      entries.push({ phrase: phrase.trim(), rule });
    }
  }
  entries.sort((a, b) => b.phrase.length - a.phrase.length);

  let result = html;
  for (const { phrase, rule } of entries) {
    if (counts.total >= maxTotal) break;
    if ((counts.byHref[rule.href] || 0) >= maxPerHref) continue;

    const re = new RegExp(escapeRegex(phrase), 'i');
    let replaced = false;
    result = result.replace(re, (match, offset, fullString) => {
      if (replaced) return match;
      const before = fullString.substring(0, offset);
      if (isInsideAnchor(before) || isInsideHeading(before)) return match;
      if (counts.total >= maxTotal) return match;
      if ((counts.byHref[rule.href] || 0) >= maxPerHref) return match;

      replaced = true;
      counts.total += 1;
      counts.byHref[rule.href] = (counts.byHref[rule.href] || 0) + 1;
      const title = rule.title ? ` title="${rule.title.replace(/"/g, '&quot;')}"` : '';
      if (rule.external) {
        return `<a href="${rule.href}"${title} target="_blank" rel="noopener noreferrer">${match}</a>`;
      }
      return `<a href="${rule.href}"${title}>${match}</a>`;
    });
  }
  return result;
}

function injectSiteHubLinks(html, opts = {}) {
  return injectPhraseLinks(html, SITE_HUB_RULES, {
    maxTotal: opts.maxHubLinks ?? 6,
    maxPerHref: 1,
  });
}

function injectAuthorityLinks(html, opts = {}) {
  const rules = AUTHORITY_RULES.map((r) => ({ ...r, external: true }));
  return injectPhraseLinks(html, rules, {
    maxTotal: opts.maxAuthorityLinks ?? 3,
    maxPerHref: 1,
  });
}

function buildSiteGraphBlock() {
  return `
          <section class="site-graph" aria-label="Asia888 guides and editorial trust">
            <h2 class="site-graph__title">Explore Asia888 on this site</h2>
            <ul class="site-graph__list">
              <li><a href="/asia888-review">Asia888 review</a></li>
              <li><a href="/deposits-withdrawals">Payments guide</a></li>
              <li><a href="/bonus-wagering">Bonus wagering</a></li>
              <li><a href="/slots">Slots &amp; jackpots</a></li>
              <li><a href="/live-casino">Live casino tables</a></li>
              <li><a href="/sports">Sports &amp; esports betting</a></li>
              <li><a href="/promotions">Bonuses &amp; promotions</a></li>
              <li><a href="/faq">FAQ — login, FPX &amp; withdrawals</a></li>
              <li><a href="/blog/">Blog guides</a></li>
              <li><a href="/about">About &amp; affiliate disclosure</a></li>
              <li><a href="/responsible-gambling">Responsible gambling</a></li>
              <li><a href="/author/leonard-du">Reviewer — Leonard Du</a></li>
            </ul>
            <p class="site-graph__sources">Independent context: <a href="https://www.itechlabs.com/" target="_blank" rel="noopener noreferrer">iTechLabs</a> · <a href="https://ecogra.org/" target="_blank" rel="noopener noreferrer">eCOGRA</a> · <a href="https://www.gamblingtherapy.org/en" target="_blank" rel="noopener noreferrer">Gambling Therapy</a></p>
          </section>`;
}

const SITE_GRAPH_MARKER = '<!-- site-graph -->';

const SITE_GRAPH_SECTION_RE =
  /<!-- site-graph -->\s*<section class="site-graph"[\s\S]*?<\/section>/;

function ensureSiteGraphInArticle(html) {
  const block = `${SITE_GRAPH_MARKER}\n          ${buildSiteGraphBlock().trim()}`;
  if (SITE_GRAPH_SECTION_RE.test(html)) {
    return html.replace(SITE_GRAPH_SECTION_RE, block);
  }
  if (html.includes('class="site-graph"')) {
    return html.replace(
      /<section class="site-graph"[\s\S]*?<\/section>/,
      buildSiteGraphBlock().trim(),
    );
  }
  const anchor = '<section class="article-related blog-related"';
  if (html.includes(anchor)) {
    return html.replace(anchor, `${block}\n\n          ${anchor}`);
  }
  return html;
}

module.exports = {
  SITE_HUB_RULES,
  AUTHORITY_RULES,
  injectPhraseLinks,
  injectSiteHubLinks,
  injectAuthorityLinks,
  buildSiteGraphBlock,
  ensureSiteGraphInArticle,
  SITE_GRAPH_MARKER,
};