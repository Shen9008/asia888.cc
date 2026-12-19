'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const files = ['sitemap.xml', 'sitemap-index.xml', 'sitemaps/pages.xml', 'sitemaps/blog.xml'];

for (const rel of files) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  const xml = fs.readFileSync(file, 'utf8');
  if (xml.charCodeAt(0) === 0xfeff) {
    console.error(`FAIL ${rel}: UTF-8 BOM present`);
    process.exitCode = 1;
  }
  if (xml.includes('<!--')) {
    console.error(`FAIL ${rel}: XML comments inside sitemap`);
    process.exitCode = 1;
  }
  if (rel === 'sitemap.xml' && !xml.includes('<urlset')) {
    console.error('FAIL sitemap.xml: must be a urlset for GSC (not index-only)');
    process.exitCode = 1;
  }
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log(`${rel}: ${locs.length} <loc> entries`);
}