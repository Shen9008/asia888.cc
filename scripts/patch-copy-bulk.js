'use strict';

const fs = require('fs');
const path = require('path');
const { walkHtml } = require('./lib/inject-partials.js');

const ROOT = path.resolve(__dirname, '..');

const REPLACEMENTS = [
  [/sparta4444@protonmail\.com/g, 'editorial@asia888.cc'],
  [/120% match up to \$800/g, '120% match up to RM3,500 / $800'],
  [/120% up to \$800/g, '120% up to RM3,500 / $800'],
];

let files = walkHtml(ROOT);
let touched = 0;

for (const file of files) {
  let html = fs.readFileSync(file, 'utf8');
  let next = html;
  for (const [re, rep] of REPLACEMENTS) {
    next = next.replace(re, rep);
  }
  if (next !== html) {
    fs.writeFileSync(file, next, 'utf8');
    touched += 1;
  }
}

console.log(`patched ${touched} html files`);