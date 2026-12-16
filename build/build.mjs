// Puts both Tanzil texts, unchanged and with their copyright notices, and the root of each word inside the page: node build/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { rootLines } from './roots.mjs';
const at = p => new URL('../' + p, import.meta.url);
let page = readFileSync(at('build/template.html'), 'utf8');
for (const kind of ['simple', 'uthmani']) {
  const text = readFileSync(at(`source-text/quran-${kind}.txt`), 'utf8');
  if (/<\/script|<!--/i.test(text)) throw new Error(`${kind}: the text would break out of its script tag`);
  const verses = text.split('\n').filter(l => /^\d+\|\d+\|./.test(l)).length;
  if (verses !== 6236) throw new Error(`${kind}: expected 6236 verses, found ${verses}`);
  const parts = page.split(`/*${kind.toUpperCase()}_TEXT*/`);
  if (parts.length !== 2) throw new Error(`${kind}: placeholder must occur exactly once`);
  page = parts.join(text);
  if (!page.includes(text)) throw new Error(`${kind}: text was altered`);
}
const corpus = readFileSync(at('source-text/quranic-corpus-morphology-0.4.txt'), 'utf8');
const { lines, tags, words } = rootLines(corpus, readFileSync(at('source-text/quran-simple.txt'), 'utf8'));
if (lines.length !== 1642 || tags !== 49968 || words !== 77800) throw new Error(`roots: found ${lines.length} roots on ${tags} of ${words} words`);
// The first block of the file is the copyright notice of the corpus, which must stay with anything derived from it
const notice = corpus.slice(0, corpus.indexOf('\n\n'));
if (!notice.includes('Copyright (C) 2011 Kais Dukes')) throw new Error('roots: copyright notice not found');
const place = page.split('/*ROOTS*/');
if (place.length !== 2) throw new Error('roots: placeholder must occur exactly once');
page = place.join(notice + '\n#  Only the root of each word is kept here, matched to the words of the simple text above.\n' + lines.join('\n') + '\n');
writeFileSync(at('index.html'), page);
console.log(`index.html written: ${Math.round(Buffer.byteLength(page) / 1024)} KB`);
