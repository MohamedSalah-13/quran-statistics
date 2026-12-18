// Packs the type of every word of the simple text, and the tense, form and voice of the verbs, as the Quranic Arabic Corpus tags them.
// A spelling with its vowels nearly always has one type, so each spelling is written once, in the order the spellings first occur.
// The other places follow one by one. src/core/morphology.js reads this back
const MARKS = '#=+< ';
export function kindLines(spelled, kinds) {
  if (spelled.length !== kinds.length) throw new Error('morphology: the words and their types differ in number');
  const count = (map, key) => map.set(key, (map.get(key) || 0) + 1), most = map => [...map].sort((a, b) => b[1] - a[1])[0][0];
  const totals = new Map(), forms = new Map();
  kinds.forEach((kind, i) => {
    count(totals, kind);
    count(forms.get(spelled[i]) || forms.set(spelled[i], new Map()).get(spelled[i]), kind);
  });
  // One sign for each type, the shortest for the most frequent
  const signs = new Map(), usual = new Map([...forms].map(([form, map]) => [form, most(map)]));
  let next = 0x21;
  for (const [kind] of [...totals].sort((a, b) => b[1] - a[1])) {
    while (MARKS.includes(String.fromCharCode(next)) || next > 0x7e && next < 0xa1 || next === 0xad) next++;
    signs.set(kind, String.fromCharCode(next++));
  }
  const others = []; let last = -1;
  kinds.forEach((kind, i) => { if (usual.get(spelled[i]) !== kind) { others.push(signs.get(kind) + (i - last).toString(36)); last = i; } });
  return { types: signs.size, spellings: usual.size, others: others.length,
    lines: [...[...signs].map(([kind, sign]) => sign + ' ' + kind), '= ' + [...usual.values()].map(kind => signs.get(kind)).join(''), '+ ' + others.join(' ')] };
}

// Packs the lemma of every word of the simple text. A spelling with its vowels nearly always has one lemma, so as above each spelling
// is written once and the other places follow. The lemmas come first, the most frequent first, then the pairs that one word joins,
// such as مما. Each word has a key of three base-36 digits: 0 for no lemma, then the lemmas, then the pairs
export function lemmaLines(spelled, named, nameOf) {
  if (spelled.length !== named.length) throw new Error('lemmas: the words and their lemmas differ in number');
  const total = new Map(), add = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  for (const key of named) for (const one of key.split('+')) if (one) add(total, one);
  const lemmas = [...total].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0]), id = new Map(lemmas.map((x, k) => [x, k + 1]));
  const pairs = [...new Set(named.filter(x => x.includes('+')))].sort(), key = new Map([['', 0], ...lemmas.map(x => [x, id.get(x)]), ...pairs.map((x, k) => [x, lemmas.length + 1 + k])]);
  const code = k => k.toString(36).padStart(3, '0');
  if (key.size > 36 ** 3) throw new Error('lemmas: too many for three digits');
  const forms = new Map();
  named.forEach((x, i) => add(forms.get(spelled[i]) || forms.set(spelled[i], new Map()).get(spelled[i]), x));
  const usual = new Map([...forms].map(([form, map]) => [form, [...map].sort((a, b) => b[1] - a[1])[0][0]]));
  const others = []; let last = -1;
  named.forEach((x, i) => { if (usual.get(spelled[i]) !== x) { others.push(code(key.get(x)) + (i - last).toString(36)); last = i; } });
  const names = lemmas.map(nameOf);
  if (new Set(names).size !== names.length || names.some(x => /\s/.test(x))) throw new Error('lemmas: two lemmas with one name, or a name with a space');
  return { lemmas: lemmas.length, pairs: pairs.length, spellings: usual.size, others: others.length,
    lines: ['~ ' + names.join(' '), '& ' + pairs.map(x => x.split('+').map(one => id.get(one).toString(36)).join('.')).join(' '),
      '= ' + [...usual.values()].map(x => code(key.get(x))).join(''), '+ ' + others.join(' ')] };
}
