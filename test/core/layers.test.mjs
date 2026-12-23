// The order of the source: src/core counts and knows nothing of the page, src/state holds what the reader chose,
// src/wording names it in Arabic, and src/ui and src/export show it. A file imports only from its own layer and those before it
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { test } from 'node:test';
import { bundle, freeNames, undeclared } from '../../build/bundle.mjs';

const { code, modules } = bundle(), src = new URL('../../src/', import.meta.url);
const LAYERS = ['core', 'state', 'wording', 'ui', 'main.js'], layer = name => LAYERS.indexOf(name.split('/')[1].replace('export', 'ui'));

test('every source file is in the page', () => {
  const files = readdirSync(src, { recursive: true }).map(name => 'src/' + name.replaceAll('\\', '/')).filter(name => name.endsWith('.js'));
  assert.deepEqual([...modules.keys()].sort(), files.sort());
  const template = readFileSync(new URL('template.html', src), 'utf8');
  for (const name of readdirSync(new URL('styles/', src))) assert.equal(template.split(`/*include styles/${name}*/`).length, 2, name);
});

test('a file imports only from its layer and those before it', () => {
  for (const [name, imports] of modules) {
    assert.notEqual(layer(name), -1, `${name} is in no layer`);
    for (const other of imports) assert.ok(layer(other) <= layer(name), `${name} imports ${other}`);
  }
});

test('the layers under the interface have no circles', () => {
  // Files of the interface may import each other, because they call each other only after main.js has loaded them all
  const done = new Set();
  const visit = (name, path) => {
    assert.ok(!path.includes(name), [...path.slice(path.indexOf(name)), name].map(n => posix.basename(n)).join(' → '));
    if (done.has(name)) return;
    for (const other of modules.get(name)) if (layer(other) < layer('src/ui')) visit(other, [...path, name]);
    done.add(name);
  };
  for (const name of modules.keys()) if (layer(name) < layer('src/ui')) visit(name, []);
});

test('a name that nobody declared stops the build', () => {
  assert.deepEqual([...freeNames("import {a} from './a.js'; const b = a, c = {b, d: 1}; export function f(g) { return g.h + b + c.i + missing + 'text' }")], ['missing']);
  assert.deepEqual(undeclared('src/ui/a.js', 'export const f = () => document.title + new Map().size + fmtt(1)'), ['fmtt']);
  // The browser is for the interface. Code that counts gets what it needs as arguments
  for (const name of ['core', 'state', 'wording']) assert.deepEqual(undeclared(`src/${name}/a.js`, 'export const f = () => document.title + new Map().size'), ['document']);
});

test('the choices of the reader are read from the state, not from the boxes', () => {
  for (const name of modules.keys()) if (!/^src\/ui\/(controls|links)\.js$/.test(name)) assert.doesNotMatch(readFileSync(new URL('../' + name, src), 'utf8'), /\$\('(ham|bas)'\)/, name);
});

test('the page has the script of these sources', () => {
  assert.ok(readFileSync(new URL('../index.html', src), 'utf8').includes(code.trimEnd()), 'index.html is out of date: run node build/build.mjs');
});
