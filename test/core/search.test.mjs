// Words, roots, dictionary words and several words together. The expected numbers come from the Python scripts in test/reference
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joined, q, scope, shown } from './helpers.mjs';

test('a whole word, a part of a word and a phrase', () => {
  assert.deepEqual(shown(q.search('رحمة')), [34, 34]);
  assert.deepEqual(shown(q.search('رحمة', 'part')), [73, 73]);
  assert.deepEqual(shown(q.search('الصلاة')), [58, 55]);
  assert.deepEqual(shown(q.search('رب العالمين')), [34, 34]);
  assert.equal(shown(q.search('الله'))[0], 2153);
  assert.equal(shown(q.search('الله'), scope({ basmala: true }))[0], 2265);
  assert.equal(shown(q.search('الله'), scope({ juz: 1, place: 'madani' }))[0], 67);
});

test('a root, its letters apart, and its verbs', () => {
  assert.deepEqual(shown(q.search('رحمة', 'root')), [339, 313]);
  assert.deepEqual(shown(q.search('ر ح م')), [339, 313]);
  assert.deepEqual(shown(q.search('ع ل م', 'root', 'auto', 'past')), [60, 57]);
  assert.deepEqual(shown(q.search('ع ل م', 'root', 'auto', 'present')), [334, 294]);
  assert.deepEqual(shown(q.search('ع ل م', 'root', 'auto', 'command')), [31, 30]);
});

test('a way that finds nothing gives way to one that does', () => {
  const none = q.search('زززز');
  assert.deepEqual([none.as, none.whole.n, none.root, none.lemma], ['whole', 0, null, null]);
  assert.equal(q.search('  '), null);
  // A tense that the word never has is dropped, and the word stays
  const noun = q.search('رحمة', 'whole', 'auto', 'past');
  assert.deepEqual([noun.tense, ...shown(noun)], ['', 34, 34]);
});

test('the script of a match never changes with the script on the page', () => {
  for (const text of ['صلوة', 'الصلاة', 'يا أيها']) {
    const x = q.search(text);
    assert.deepEqual(shown(x, scope({ kind: 'uthmani' })), shown(x), text);
  }
});

test('two words in one verse', () => {
  const [prayer, zakat] = ['الصلاة', 'الزكاة'].map(t => q.search(t));
  assert.equal(joined(prayer, ['and', zakat]).n, 24);
  assert.equal(joined(prayer, ['and', q.search('ز ك و')]).n, 25);
  // One word never counts for both
  assert.equal(joined(q.search('رحمة'), ['and', q.search('ر ح م')]).n, 1);
  assert.equal(q.together(prayer, zakat, 'first', 1).n, 24);
  assert.equal(q.together(prayer, zakat, 'second', -1).n, 0);
  const [merciful, forgiving] = ['رحيم', 'غفور'].map(t => q.search(t, 'part'));
  assert.equal(q.together(merciful, forgiving, 'second', 0).n, 71);
  assert.equal(q.together(forgiving, merciful, 'first', 0).n, 71);
});

test('three words need three places', () => {
  const thrice = x => joined(x, ['and', x], ['and', x]).n;
  assert.equal(thrice(q.search('الله')), 106);
  assert.equal(thrice(q.search('ع ل م')), 21);
});

test('one word or another, without a third', () => {
  const d = joined(q.search('ص ل و'), ['or', q.search('ز ك و')], ['not', q.search('أ م ن')]);
  assert.equal(d.n, 91);
  assert.deepEqual(shown(d), [91, 91]);
});

test('what stands with a word is a search for the two', () => {
  const w = q.search('الصلاة'), { verses, rows } = q.company(w, 'root', '', -1, q.WHOLE);
  assert.equal(verses, 55);
  assert.deepEqual(rows.slice(0, 4), [['قوم', 48, 55], ['أله', 31, 53], ['أتي', 27, 29], ['زكو', 25, 26]]);
  for (const [name, n] of rows.slice(0, 12)) assert.equal(joined(w, ['and', q.search([...name].join(' '))]).n, n, name);
});

test('every place in a line, in the order asked for', () => {
  const x = q.search('رحمة'), { hits } = q.collect(x, q.chosen(q.WHOLE), q.WHOLE), src = q.pick(x).level.src;
  const places = rows => rows.map(r => `${r.s.n}:${r.i}:${r.w}`), mushaf = q.concordance(hits, src);
  assert.equal(mushaf.length, 34);
  for (const sort of ['before', 'after']) {
    const rows = q.concordance(hits, src, sort);
    assert.deepEqual(places(rows).sort(), places(mushaf).sort());
    // The nearest word on that side leads, and a verse that has none there comes first
    const next = rows.map(r => { const words = q.load('simple')[r.s.n - 1].parts[r.i].t.split(' ').map(q.bare); return words[sort === 'after' ? r.w[1] : r.w[0] - 1] || ''; });
    assert.deepEqual(next, [...next].sort());
    assert.ok(new Set(next).size > 3);
  }
});

test('the most frequent words and roots have the numbers of their search', () => {
  for (const where of [q.WHOLE, scope({ juz: 30 }), scope({ juz: 1, basmala: true })]) {
    const list = q.chosen(where);
    for (const [name, n] of q.ranking('word', true, list, where).slice(0, 6)) assert.equal(shown(q.search(name, 'whole', 'exact'), where)[0], n, name);
    for (const [name, n] of q.ranking('root', false, list, where).slice(0, 6)) assert.equal(shown(q.search([...name].join(' ')), where)[0], n, name);
  }
});

test('the page of a root has the numbers of its search', () => {
  const d = q.termStats(true, 'رحم', false, q.kindName);
  assert.deepEqual([d.n, d.verses], [339, 313]);
  for (const map of [d.form, d.kind]) assert.equal([...map.values()].reduce((n, x) => n + x), 339);
  assert.equal(d.byPlace[0] + d.byPlace[1], 339);
  assert.equal(q.termStats(true, 'ززز'), null);
  assert.deepEqual(q.termOf(q.search('ر ح م')), { root: true, name: 'رحم' });
});

test('every word has a type, and the two scripts are joined word for word', () => {
  let verbs = 0;
  q.load('simple').forEach((s, n) => s.parts.forEach((p, i) => {
    const words = p.t.split(' ').length, joins = q.links(n, i);
    assert.deepEqual([joins[0][0], joins.at(-1)[1], joins.at(-1)[3]], [0, words, q.load('uthmani')[n].parts[i].t.split(' ').length]);
    if (p.a) for (let w = 0; w < words; w++) { assert.ok(q.kindName(n, i, w)); if (q.verbAt(n, i, w)) verbs++; }
  }));
  assert.equal(verbs, 19356);
});
