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
