// Puts both Tanzil texts, unchanged and with their copyright notices, the root of each word and the font of the verses inside the page: node build/build.mjs
// With --check it changes nothing and only compares index.html with what it would write. It needs esbuild: run npm ci once
import { readFileSync, writeFileSync } from 'node:fs';
import * as texts from '../src/wording/page.js';
import { bundle } from './bundle.mjs';
import { kindLines, lemmaLines } from './morphology.mjs';
import { lemmaName, rootLines } from './roots.mjs';
import { fill } from './template.mjs';
const at = p => new URL('../' + p, import.meta.url);
// Keep the source files readable and ship one offline page. The texts and the styles are put in their places in the template,
// and the script is made of the modules that src/main.js imports. Never expand corpus text.
const source = name => readFileSync(at('src/' + name), 'utf8');
const included = new Set();
let page = fill(source('template.html'), texts).replace(/^\/\*include ([a-z0-9/-]+\.css)\*\/$/gm, (_, name) => {
  if (included.has(name)) throw new Error('duplicate include: ' + name);
  included.add(name);
  const body = source(name);
  if (/<\/style\b/i.test(body)) throw new Error('unexpected closing tag in ' + name);
  return body.replace(/\n$/, '');
});
if (page.includes('/*include ')) throw new Error('invalid source include');
const { code } = bundle(), script = page.split('/*SCRIPT*/');
if (/<\/script\b|<!--/i.test(code)) throw new Error('script: the code would break out of its tag');
if (script.length !== 2) throw new Error('script: placeholder must occur exactly once');
page = script.join(code.trimEnd());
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
const { lines, tags, words, tools, spelled, types, named } = rootLines(corpus, readFileSync(at('source-text/quran-simple.txt'), 'utf8'));
if (lines.length !== 1642 || tags !== 49968 || words !== 77800) throw new Error(`roots: found ${lines.length} roots on ${tags} of ${words} words`);
// The first block of the file is the copyright notice of the corpus, which must stay with anything derived from it
const notice = corpus.slice(0, corpus.indexOf('\n\n'));
if (!notice.includes('Copyright (C) 2011 Kais Dukes')) throw new Error('roots: copyright notice not found');
const place = page.split('/*ROOTS*/');
if (place.length !== 2) throw new Error('roots: placeholder must occur exactly once');
page = place.join(notice + '\n#  Only the root of each word is kept here, matched to the words of the simple text above.\n#  The line that starts with * lists the spellings that are particles or pronouns.\n* ' + tools.join(' ') + '\n' + lines.join('\n') + '\n');
const kinds = kindLines(spelled, types), kindPlace = page.split('/*KINDS*/');
if (types.length !== 77800 || types.filter(x => x.startsWith('V ')).length !== 19356) throw new Error('morphology: expected 19356 verbs in 77800 words');
if (kindPlace.length !== 2) throw new Error('morphology: placeholder must occur exactly once');
page = kindPlace.join('#  From the Quranic Arabic Corpus, morphology version 0.4. Its copyright notice is above the roots, and covers these lines too.\n#  The type of each word of the simple text, with the person, gender and number where the corpus tags them: a sign for each type,\n#  the type of each spelling, and the places that differ from it.\n' + kinds.lines.join('\n') + '\n');
const lemmas = lemmaLines(spelled, named, lemmaName), lemmaPlace = page.split('/*LEMMAS*/');
if (lemmas.lemmas !== 4832 || named.filter(Boolean).length !== 74127) throw new Error(`lemmas: found ${lemmas.lemmas} lemmas on ${named.filter(Boolean).length} words`);
if (lemmaPlace.length !== 2) throw new Error('lemmas: placeholder must occur exactly once');
page = lemmaPlace.join('#  From the Quranic Arabic Corpus, morphology version 0.4. Its copyright notice is above the roots, and covers these lines too.\n#  The lemma of each word of the simple text: the lemmas, the pairs that one word joins, the lemma of each spelling, and the places that differ from it.\n' + lemmas.lines.join('\n') + '\n');
// The publisher's own font file. Its licence reserves the name, so it must not be converted or cut down
const font = readFileSync(at('source-font/ScheherazadeNew-Regular.woff2')), face = page.split('/*QURAN_FONT*/');
if (font.toString('latin1', 0, 4) !== 'wOF2') throw new Error('font: not a WOFF2 file');
if (face.length !== 2) throw new Error('font: placeholder must occur exactly once');
page = face.join(font.toString('base64'));
if (process.argv.includes('--check')) {
  if (readFileSync(at('index.html'), 'utf8') !== page) throw new Error('index.html is out of date: run node build/build.mjs');
  console.log('index.html matches its sources');
  process.exit();
}
writeFileSync(at('index.html'), page);
console.log(`word types: ${kinds.types}, spellings: ${kinds.spellings}, other places: ${kinds.others}`);
console.log(`lemmas: ${lemmas.lemmas}, pairs: ${lemmas.pairs}, spellings: ${lemmas.spellings}, other places: ${lemmas.others}`);
console.log(`index.html written: ${Math.round(Buffer.byteLength(page) / 1024)} KB`);
