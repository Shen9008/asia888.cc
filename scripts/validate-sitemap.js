'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const files = ['sitemap.xml', 'sitemaps/pages.xml', 'sitemaps/blog.xml'];

for (const rel of files) {
  const file = path.join(root, rel);
  const xml = fs.readFileSync(file, 'utf8');
  if (xml.includes('<!--')) {
    console.error(`FAIL ${rel}: contains XML comments (invalid in strict sitemaps)`);
    process.exitCode = 1;
  }
  if (!xml.trimEnd().endsWith('>')) {
    console.error(`FAIL ${rel}: malformed ending`);
    process.exitCode = 1;
  }
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log(`${rel}: ${locs.length} URLs`);
}