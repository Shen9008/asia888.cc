'use strict';

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '../../assets/data/link-clusters-phase6.json');

let cached;
function loadClusterConfig() {
  if (cached) return cached;
  try {
    cached = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch {
    cached = { clusters: [] };
  }
  return cached;
}

function pickCluster(slug, config = loadClusterConfig()) {
  const clusters = config.clusters || [];
  for (const c of clusters) {
    if (c.id === 'general') continue;
    if (c.slugRe && new RegExp(c.slugRe, 'i').test(slug)) return c;
  }
  return clusters.find((c) => c.id === 'general') || null;
}

function countBlogLinksInHtml(html) {
  const m = html.match(/href="\/blog\/[^"]+\//g);
  return m ? m.length : 0;
}

function titleForSlug(slug, bySlug) {
  const p = bySlug[slug];
  return p?.title || slug.replace(/-/g, ' ');
}

/**
 * Appends editorial “see also” when prose has fewer than minBlogLinks cross-post links.
 */
function appendClusterSeeAlso(html, slug, blogs, opts = {}) {
  const minBlogLinks = opts.minBlogLinks ?? 2;
  if (countBlogLinksInHtml(html) >= minBlogLinks) return html;
  if (html.includes('article-see-also')) return html;

  const cluster = pickCluster(slug);
  if (!cluster) return html;

  const bySlug = Object.fromEntries((blogs || []).filter((b) => b.slug).map((b) => [b.slug, b]));
  const links = [];
  const seen = new Set([slug]);

  function addBlog(s) {
    if (!s || seen.has(s) || !bySlug[s]) return;
    seen.add(s);
    links.push(`<a href="/blog/${s}/">${titleForSlug(s, bySlug)}</a>`);
  }

  if (cluster.pillarBlog) addBlog(cluster.pillarBlog);
  for (const s of cluster.featuredSlugs || []) {
    if (links.length >= 3) break;
    addBlog(s);
  }

  if (cluster.guideHref && cluster.guideLabel) {
    links.push(`<a href="${cluster.guideHref}">${cluster.guideLabel}</a>`);
  }

  if (links.length === 0) return html;

  return `${html.trim()}\n<p class="article-see-also"><strong>Related guides on asia888.cc:</strong> ${links.slice(0, 4).join(', ')}.</p>`;
}

function resolveRelatedSlugs(slug, blogs, limit = 3) {
  const bySlug = Object.fromEntries((blogs || []).filter((b) => b.slug).map((b) => [b.slug, b]));
  const entry = bySlug[slug] || {};
  const out = [];
  const seen = new Set([slug]);

  function push(s) {
    if (!s || seen.has(s) || !bySlug[s]) return;
    seen.add(s);
    out.push(s);
  }

  for (const s of entry.related_posts || []) push(s);

  const cluster = pickCluster(slug);
  if (cluster) {
    push(cluster.pillarBlog);
    for (const s of cluster.featuredSlugs || []) {
      if (out.length >= limit) break;
      push(s);
    }
  }

  if (out.length < limit) {
    const fk = String(entry.focus_keyword || '').toLowerCase();
    if (fk.length > 4) {
      for (const b of blogs) {
        if (out.length >= limit) break;
        if (!b.slug || b.slug === slug) continue;
        const other = String(b.focus_keyword || '').toLowerCase();
        if (other && (other.includes(fk) || fk.includes(other))) push(b.slug);
      }
    }
  }

  return out.slice(0, limit);
}

module.exports = {
  loadClusterConfig,
  pickCluster,
  appendClusterSeeAlso,
  resolveRelatedSlugs,
  countBlogLinksInHtml,
};