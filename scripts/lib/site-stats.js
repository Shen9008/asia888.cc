'use strict';

const fs = require('fs');
const path = require('path');

const STATS_PATH = path.join(__dirname, '../../assets/data/site-stats.json');

function loadSiteStats() {
  return JSON.parse(fs.readFileSync(STATS_PATH, 'utf8'));
}

function welcomeBonusLine(stats = loadSiteStats()) {
  return `${stats.welcomeBonusPercent} up to ${stats.welcomeBonusCapRm} (${stats.welcomeBonusUsdApproxLabel})`;
}

function applyStatsToHtml(html, stats = loadSiteStats()) {
  let h = html;
  const bonus = welcomeBonusLine(stats);
  h = h.replace(/120%\s*(?:match\s*)?up to RM3,500\s*\/\s*\$800/gi, bonus);
  h = h.replace(/120%\s*match up to RM3,500\s*\/\s*\$800/gi, bonus);
  const replacements = [
    [/\b3[,.]000\+\s*games/gi, `${stats.gamesTotal} games`],
    [/\b2[,.]600\+\s*(?:slot|reel)/gi, `${stats.slotsCount} slot`],
    [/<strong>2,600\+<\/strong>\s*reel/gi, `<strong>${stats.slotsCount}</strong> reel`],
    [/<strong>3,000\+<\/strong>/g, `<strong>${stats.gamesTotal}</strong>`],
    [/<strong>160\+<\/strong>/g, `<strong>${stats.liveTables}</strong>`],
    [/<strong>38\+<\/strong>/g, `<strong>${stats.sportsCount}</strong>`],
    [/<strong>550\+<\/strong>/g, `<strong>${stats.leaguesCount}</strong>`],
    [/<strong>50\+<\/strong>/g, `<strong>${stats.studiosCount}</strong>`],
    [/\bdeposit from <strong>RM20<\/strong>/gi, `deposit from <strong>${stats.minDeposit}</strong>`],
    [/\b<strong>RM20<\/strong>/g, `<strong>${stats.minDeposit}</strong>`],
    [/\b<strong>RM50<\/strong>/g, `<strong>${stats.minWithdrawal}</strong>`],
  ];
  for (const [re, val] of replacements) {
    h = h.replace(re, val);
  }
  return h;
}

module.exports = { loadSiteStats, welcomeBonusLine, applyStatsToHtml, STATS_PATH };