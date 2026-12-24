// The terms of a search: one model for the first, the second and those after them, and how they are written in a link
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { q } from './helpers.mjs';
import { fit, HOW, lookUp, MOST, newTerm, putTerms, readTerms, write } from '../../src/state/terms.js';
import { st, termsNow } from '../../src/state/state.js';

const read = link => { const params = new URLSearchParams(link); return readTerms(k => params.get(k) || ''); };
const link = terms => { const params = new URLSearchParams(); putTerms(terms, (k, v) => { if (v) params.set(k, v); }); return decodeURIComponent(params).replaceAll('+', ' '); };

test('a link opens the same terms and is written back letter by letter', () => {
  // Favourites and the history compare the text of the link, so the order of its keys may not change
  for (const text of ['word=رحمة', 'word=ر ح م&match=root', 'word=صلوة&mode=uthmani', 'word=ع ل م&verb=past', 'word=ما&match=part&mode=exact&type=particle',
    'word=ع ل م&verb=present&person=first&gender=masculine&number=plural', 'word=الصلاة&and=الزكاة', 'word=الله&and=ق و ل&andmatch=root&andmode=exact&andverb=command&andperson=second&andnumber=plural&andop=not',
    'word=رحمة&and=مغفرة&andop=or&and3=الله', 'word=الصلاة&and=الزكاة&and3=حج&and3op=not&and3match=root&and4=في&and5=على&and5op=or&and5match=part'])
    assert.equal(link(read(text)), text);
});

test('what each part of a link means', () => {
  const [a, b, c] = read('word=علم&match=root&mode=exact&verb=past&person=third&number=plural&and=ما&andop=or&andtype=noun&and3=حج&and3match=lemma&and3op=not');
  assert.deepEqual(a, newTerm({ op: '', q: 'علم', how: 'root', mode: 'exact', tense: 'past', feature: '3P' }));
  assert.deepEqual(b, newTerm({ op: 'or', q: 'ما', tense: 'noun' }));
  assert.deepEqual(c, newTerm({ op: 'not', q: 'حج', how: 'lemma' }));
});

test('what is wrong in a link is left out', () => {
  assert.equal(link(read('word=رحمة&match=other&mode=other&verb=noun&type=past&person=fourth&and=الله&andop=sideways&andmatch=')), 'word=رحمة&and=الله');
  for (const text of ['', 'word=', 'word=abc&match=root', 'and=الله&and3=من', 'match=root&verb=past']) assert.deepEqual(read(text), []);
  // Nothing after the second word without it, but a gap after it is closed
  assert.equal(link(read('word=رحمة&andop=or&and3=الله')), 'word=رحمة');
  assert.equal(link(read('word=رحمة&and=الله&and4=من&and4op=not&and6=في')), 'word=رحمة&and=الله&and3=من&and3op=not');
  assert.equal(read('word=ا&and=ب&and3=ت&and4=ث&and5=ج&and6=ح').length, MOST);
});

test('every term takes the same choices', () => {
  const names = ['', 'and', 'and3', 'and4', 'and5'], [first, ...rest] = names.map(p => `${p || 'word'}=علم&${p}match=root&${p}verb=past&${p}person=third`);
  const terms = read([first, ...rest].join('&'));
  assert.equal(terms.length, MOST);
  for (const t of terms) assert.deepEqual({ ...t, op: '' }, { ...terms[0], op: '' });
  assert.deepEqual(read(link(terms)), terms);
  for (const t of terms) { lookUp(t); assert.equal(q.pick(t.x).n, q.pick(q.search('علم', 'root', 'auto', 'past', '3')).n); }
});

test('the sort of a word is left when another is typed, and its way of matching stays', () => {
  const t = newTerm({ how: 'root' });
  write(t, 'علم'); t.tense = 'past'; t.feature = '1'; fit(t);
  assert.deepEqual([t.x.as, t.x.tense, t.x.feature], ['root', 'past', '1']);
  write(t, ' علم! '); assert.deepEqual([t.q, t.tense, t.feature, t.x.tense], ['علم', 'past', '1', 'past']);
  write(t, 'رحمة'); assert.deepEqual([t.q, t.how, t.tense, t.feature, t.x.as, t.x.tense], ['رحمة', 'root', '', '', 'root', '']);
  assert.equal(write(t, '...'), null); assert.deepEqual([t.q, t.x, t.how], ['', null, 'root']);
  // The compared word follows the choices of the first
  for (const how of HOW) assert.equal(fit(newTerm({ how }), q.search('كتاب')).as, how);
  assert.equal(fit(newTerm()), null);
});

test('the terms that are searched for now', () => {
  const before = st.terms, typed = (text, op = 'and') => { const t = newTerm({ op }); write(t, text); return t; };
  try {
    st.terms = [typed('', ''), typed('الله')]; assert.deepEqual(termsNow(), []);
    st.terms = [typed('الله', ''), typed('')]; assert.deepEqual(termsNow(), [st.terms[0]]);
    // The boxes after the second are under it: they wait, and come back with it
    st.terms = [typed('الله', ''), typed(''), typed('من', 'not')]; assert.deepEqual(termsNow(), [st.terms[0]]);
    write(st.terms[1], 'رحمة'); assert.deepEqual(termsNow(), st.terms);
    st.terms.splice(2, 0, newTerm()); assert.deepEqual(termsNow().map(t => t.q), ['الله', 'رحمة', 'من']);
  } finally { st.terms = before; }
});
