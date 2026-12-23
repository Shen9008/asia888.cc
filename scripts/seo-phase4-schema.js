'use strict';

const fs = require('fs');
const path = require('path');
const { buildGraphForFile, injectJsonLd } = require('./lib/schema-jsonld.js');

const ROOT = path.resolve(__dirname, '..');

function walkHtml() {
  const out = [];
  for (const f of fs.readdirSync(ROOT)) {
    if (f.endsWith('.html')) out.push(path.join(ROOT, f));
  }
  const blogIdx = path.join(ROOT, 'blog/index.html');
  if (fs.existsSync(blogIdx)) out.push(blogIdx);
  for (const d of fs.readdirSync(path.join(ROOT, 'blog'), { withFileTypes: true })) {
    if (d.isDirectory()) {
      const idx = path.join(ROOT, 'blog', d.name, 'index.html');
      if (fs.existsSync(idx)) out.push(idx);
    }
  }
  const author = path.join(ROOT, 'author');
  if (fs.existsSync(author)) {
    for (const f of fs.readdirSync(author)) {
      if (f.endsWith('.html')) out.push(path.join(author, f));
    }
  }
  return out;
}

function runPhase4Schema() {
  const files = walkHtml();
  let updated = 0;
  let skipped = 0;
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    const graph = buildGraphForFile(file, html);
    if (!graph) {
      skipped += 1;
      continue;
    }
    const next = injectJsonLd(html, graph);
    if (next !== html) {
      fs.writeFileSync(file, next, 'utf8');
      updated += 1;
    }
  }
  console.log(`Phase 4 schema: ${updated} files updated, ${skipped} skipped (${files.length} scanned).`);
  return { updated, skipped, total: files.length };
}

if (require.main === module) runPhase4Schema();

module.exports = { runPhase4Schema };