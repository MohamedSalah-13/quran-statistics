// Totals of letters, words and roots. The expected numbers come from the Python scripts in test/reference, not from this code
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { letter, q, scope, shown } from './helpers.mjs';

test('the whole book', () => {
  const simple = q.summarize(q.load('simple'), q.WHOLE), uthmani = q.summarize(q.load('uthmani'), q.WHOLE);
  assert.deepEqual([q.load('simple').length, simple.verses, simple.words], [114, 6236, 77800]);
  assert.deepEqual([simple.letters, uthmani.letters], [330709, 326159]);
  assert.deepEqual([simple.word.size, simple.root.size], [14868, 1642]);
  assert.equal([...simple.root.values()].reduce((n, x) => n + x, 0), 49968);
  assert.equal(q.vocabulary(simple.word, 'once').length, 8708);
  assert.equal(q.vocabulary(simple.root, 'twice').length, 197);
});

test('a letter in the whole book, by script, hamza and basmala', () => {
  const uthmani = change => scope({ kind: 'uthmani', ...change });
  assert.deepEqual(shown(letter('ب'), uthmani()), [11491, 4607]);
  assert.deepEqual(shown(letter('ا'), uthmani()), [52655, 6124]);
  assert.deepEqual(shown(letter('ا'), uthmani({ hamza: false })), [38667, 5993]);
  assert.deepEqual(shown(letter('ى'), uthmani()), [2913, 2096]);
  assert.deepEqual(shown(letter('ي'), uthmani()), [22833, 5630]);
  // The opening basmalas add to the total, never to the verses
  assert.deepEqual(shown(letter('ا'), uthmani({ basmala: true })), [52991, 6124]);
  assert.deepEqual(shown(letter('ا'), uthmani({ hamza: false, basmala: true })), [39003, 5993]);
});

test('a letter in a juz and a place of revelation', () => {
  assert.deepEqual(shown(letter('ب'), scope({ juz: 1 })), [395, 129]);
  assert.deepEqual(shown(letter('ب'), scope({ place: 'makki' })), [7092, 3208]);
  assert.deepEqual(shown(letter('ب'), scope({ place: 'madani', juz: 1 })), [391, 125]);
  assert.deepEqual(shown(letter('ب'), scope({ juz: 30, kind: 'uthmani', basmala: true })), [406, 248]);
});

test('the parts of a scope add up to the whole', () => {
  for (const kind of ['simple', 'uthmani']) for (const basmala of [false, true]) {
    const total = change => { const s = scope({ kind, basmala, ...change }); return q.chosen(s).reduce((n, x) => n + q.size(x, s), 0); };
    const whole = total(), juz = Array.from({ length: 30 }, (_, i) => total({ juz: i + 1 }));
    assert.equal(juz.reduce((n, x) => n + x), whole);
    assert.equal(total({ place: 'makki' }) + total({ place: 'madani' }), whole);
    for (const hamza of [true, false]) {
      const s = scope({ kind, basmala, hamza }), letters = q.LETTERS.reduce((n, l) => n + q.chosen(s).reduce((k, x) => k + q.count(x, q.formsOf(l, s), s), 0), 0);
      // With the hamza kept apart its forms count under it alone, so the letters still share out the text
      assert.equal(letters, whole, `${kind}, hamza ${hamza}, basmala ${basmala}`);
    }
  }
});

test('chosen surahs stay inside the juz and the place', () => {
  assert.deepEqual(q.chosen(scope({ sel: new Set([1, 2, 114]), juz: 1 })).map(s => s.n), [1, 2]);
  assert.deepEqual(q.chosen(scope({ sel: new Set([1, 2]), place: 'madani' })).map(s => s.n), [2]);
  assert.equal(q.chosen(scope({ place: 'madani' })).length, 28);
});

test('the scope is the only thing that changes a count', () => {
  // The same call before and after others in another scope: nothing is kept from one to the next
  const before = shown(letter('ا')), scoped = scope({ juz: 5, kind: 'uthmani', hamza: false, basmala: true });
  const other = shown(letter('ا'), scoped);
  assert.deepEqual(shown(letter('ا')), before);
  assert.deepEqual(shown(letter('ا'), scoped), other);
  const list = q.chosen(q.WHOLE), first = q.scopeStats(list, q.WHOLE).letters;
  assert.notEqual(q.scopeStats(list, scope({ basmala: true })).letters, first);
  assert.equal(q.scopeStats(list, q.WHOLE).letters, first);
  assert.notEqual(q.allStats(scope({ kind: 'uthmani' })).letters, q.allStats(q.WHOLE).letters);
});
