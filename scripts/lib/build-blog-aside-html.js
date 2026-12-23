'use strict';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sortPosts(posts) {
  return posts.slice().sort((a, b) => {
    const aHasSync = Boolean(a.synced_at);
    const bHasSync = Boolean(b.synced_at);
    if (aHasSync !== bHasSync) return aHasSync ? -1 : 1;
    if (aHasSync && bHasSync) {
      const tb = new Date(b.synced_at).getTime();
      const ta = new Date(a.synced_at).getTime();
      if (tb !== ta) return tb - ta;
    }
    const pb = new Date(b.published_date || 0).getTime();
    const pa = new Date(a.published_date || 0).getTime();
    if (pb !== pa) return pb - pa;
    return String(b.slug || '').localeCompare(String(a.slug || ''));
  });
}

function formatDate(iso) {
  if (!iso) return { label: '', iso: '' };
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { label: '', iso: '' };
  return {
    iso: String(iso).trim(),
    label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  };
}

function buildRelatedPostsHtml(relatedSlugs, bySlug, opts = {}) {
  let slugs = relatedSlugs || [];
  if (opts.resolveFromSlug && opts.blogs?.length) {
    const { resolveRelatedSlugs } = require('./link-clusters.js');
    slugs = resolveRelatedSlugs(opts.resolveFromSlug, opts.blogs, opts.limit || 3);
  }
  const related = slugs.map((s) => bySlug[s]).filter(Boolean);
  if (!related.length) {
    return {
      listHtml:
        '<p class="blog-related-placeholder">More guides on the <a href="/blog/">blog index</a>.</p>',
      hasList: false,
    };
  }
  const items = related
    .map((p) => {
      const url = `/blog/${encodeURIComponent(p.slug)}/`;
      const ex = escapeHtml((p.excerpt || '').slice(0, 140) + ((p.excerpt || '').length > 140 ? '…' : ''));
      return `<li><a class="blog-related-link" href="${url}"><strong>${escapeHtml(p.title || p.slug)}</strong><span class="blog-related-link__ex">${ex}</span></a></li>`;
    })
    .join('\n              ');
  return {
    listHtml: `<ul class="blog-related-list">\n              ${items}\n            </ul>`,
    hasList: true,
  };
}

function buildSidebarRecentHtml(posts, currentSlug, limit = 3) {
  const sorted = sortPosts(posts).filter((p) => p.slug !== currentSlug).slice(0, limit);
  if (!sorted.length) {
    return '<li class="blog-sidebar-placeholder">More posts soon.</li>';
  }
  return sorted
    .map((p) => {
      const url = `/blog/${encodeURIComponent(p.slug)}/`;
      const { label, iso } = formatDate(p.published_date);
      const timeHtml = label
        ? `<time class="blog-sidebar-link__date" datetime="${escapeHtml(iso)}">${escapeHtml(label)}</time>`
        : '';
      return `<li class="blog-sidebar-item"><a class="blog-sidebar-link" href="${url}"><span class="blog-sidebar-link__title">${escapeHtml(p.title || p.slug)}</span>${timeHtml}</a></li>`;
    })
    .join('\n              ');
}

module.exports = {
  buildRelatedPostsHtml,
  buildSidebarRecentHtml,
  sortPosts,
};