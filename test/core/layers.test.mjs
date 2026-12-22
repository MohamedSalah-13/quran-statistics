// The order of the source: src/core counts and knows nothing of the page, src/state holds what the reader chose,
// src/wording names it in Arabic, and src/ui and src/export show it. A file uses only what comes before it
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { coreFiles } from '../../build/core.mjs';

const src = new URL('../../src/', import.meta.url), read = name => readFileSync(new URL(name, src), 'utf8');
const included = [...read('template.html').matchAll(/^\/\*include (.+)\*\/$/gm)].map(m => m[1]);
// The code alone: what a comment or a text says is not a use
const code = name => read(name).replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");

test('every source file is in the page once', () => {
  const files = readdirSync(src, { recursive: true }).map(name => name.replaceAll('\\', '/')).filter(name => /\.(js|css)$/.test(name) && name !== 'pages/pages.css');
  assert.deepEqual([...included].sort(), files.sort());
});

test('the layers follow each other', () => {
  const layers = ['styles', 'core', 'ui/dom.js', 'state', 'wording', 'ui', 'export'], at = included.map(name => layers.indexOf(name === 'ui/dom.js' ? name : name.split('/')[0]));
  assert.ok(!at.includes(-1), 'a folder that is not in the list of layers');
  // The export stands among the interface files, as its button does
  const order = at.map(n => Math.min(n, 5));
  assert.deepEqual(order, [...order].sort());
});

test('the core does not know the page', () => {
  assert.ok(coreFiles.length > 10);
  for (const name of coreFiles) {
    const found = code(name).match(/\$\(|\b(?:st|el|document|window|location|navigator|localStorage)\b/);
    assert.equal(found?.[0], undefined, `${name} uses ${found?.[0]}`);
  }
});

test('the choices of the reader are read from the state, not from the boxes', () => {
  for (const name of included.filter(name => name.endsWith('.js') && !/^ui\/(controls|links)\.js$/.test(name))) assert.doesNotMatch(read(name), /\$\('(ham|bas)'\)/, name);
  for (const name of included.filter(name => /^(state|wording)\//.test(name))) assert.doesNotMatch(code(name), /\$\(|\bdocument\b/, name);
});
