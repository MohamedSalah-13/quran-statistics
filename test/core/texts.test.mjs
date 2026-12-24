// The texts of the interface are in src/wording alone, so another language needs no change in the files that show them
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { test } from 'node:test';
import { transformSync } from 'esbuild';
import { bundle } from '../../build/bundle.mjs';
import { fill } from '../../build/template.mjs';
import { q } from './helpers.mjs';

const { modules } = bundle(), read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
const template = read('src/template.html');
// The code without its comments. Sets of letters in a pattern, such as [أإآ], are rules and not texts
const bareCode = code => transformSync(code, { charset: 'utf8', minifyWhitespace: true }).code.replace(/\[[^\]'"`]*\]/g, '');
// Two Arabic letters together, one with a space beside it as in « و», or an Arabic comma or question mark
const text = /[ء-ي][ً-ْ]*[ء-ي]|[ء-ي] | [ء-ي]|[،؛؟]/;
const hasText = code => text.test(bareCode(code));
// Letters that a rule names together: what the shade of a letter does under ر ز و, and the names of the surahs and letters
const RULES = { 'src/ui/highlights.js': "'رزوؤ'", 'src/core/text.js': /(?<=NAMES=|LETTERS=)'[^']*'|(?<=JOINED=|SPLIT=)\{[^}]*\}/g };

test('no text is written outside src/wording', () => {
  for (const name of modules.keys()) if (!name.startsWith('src/wording/')) {
    const code = RULES[name] ? read(name).replaceAll(RULES[name], "''") : read(name);
    if (RULES[name]) assert.notEqual(code, read(name), `${name} no longer has the letters that this test leaves out`);
    assert.ok(!hasText(code), `${name} has a text: ${bareCode(code).match(new RegExp(`.{0,40}(${text.source}).{0,40}`))?.[0]}`);
  }
  assert.doesNotMatch(template.replace(/<!--[^]*?-->/g, ''), /[\u0600-\u06ff]/);
});

test('what counts as a text', () => {
  for (const code of ["f('السور')", "f(a+' و'+b)", "f(a+'، '+b)", 'f(`آية ${n}`)', "f(['مكية'])", "f('لا؟')"]) assert.ok(hasText(code), code);
  for (const code of ["f('ء')", '/* السور */ f()', "t.replace(/[أإآ]/g,'ا')", '/^([ء-ي]{3,4}) /.test(x)']) assert.ok(!hasText(code), code);
});

test('every text is used', async () => {
  for (const name of modules.keys()) if (name.startsWith('src/wording/')) {
    const file = posix.basename(name), users = [...modules].filter(([, imports]) => imports.includes(name)).map(([user]) => read(user));
    const code = read(name).replace(/^export \{[^}]*\} from .*$/gm, '').replace(/\/\*[^]*?\*\//g, '');
    for (const text of Object.keys(await import(new URL('../../' + name, import.meta.url)))) {
      const taken = new RegExp(`\\btexts\\.${text}\\b|^(?:import|export) \\{[^}]*\\b${text}\\b[^}]*\\} from '[^']*/${file}'`, 'm');
      const used = users.some(user => taken.test(user)) || code.match(new RegExp(`\\b${text}\\b`, 'g'))?.length > 1 || file === 'page.js' && template.includes(`{{${text}}}`);
      assert.ok(used, `${name}: nothing uses ${text}`);
    }
  }
});

test('every code of the counting has its names', () => {
  for (const mode of q.MODES) assert.ok(q.MODE_NAMES[mode], mode);
  for (const sort of q.SORTS.keys()) for (const kind of ['name', 'as', 'button']) assert.ok(q.SORT_NAMES[sort]?.[kind], `${sort}: ${kind}`);
  for (const { key, values } of q.FEATURES) {
    assert.ok(q.FEATURE_GROUPS[key], key);
    for (const { code } of values) assert.ok(q.FEATURE_NAMES[code]?.name && q.FEATURE_NAMES[code].button, code);
  }
  for (const s of q.load('simple')) assert.ok(q.PLACE_NAMES[q.placeOf(s.n)], s.name);
  // Every type of a word, with its form if it is a verb, and with the person, gender and number
  q.load('simple').forEach((s, n) => s.parts.forEach((p, i) => p.t.split(' ').forEach((_, w) => assert.doesNotMatch(q.kindName(n, i, w, true), /undefined/, `${n} ${i} ${w}`))));
});

test('the template takes its texts by name', () => {
  assert.equal(fill('<ul>\n  <li>{{a}}</li>\n</ul>{{b}}', { a: ['x $&', 'y'], b: 'z' }), '<ul>\n  <li>x $&</li>\n  <li>y</li>\n</ul>z');
  assert.throws(() => fill('<p>{{missing}}</p>', {}), /no text named missing/);
  assert.throws(() => fill('<p>{{a}</p>', { a: 'x' }), /not complete/);
  assert.throws(() => fill('<li>{{a}}{{b}}</li>', { a: ['x'], b: 'y' }), /a line of its own/);
});
