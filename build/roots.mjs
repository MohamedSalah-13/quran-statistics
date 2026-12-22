// Gives every word of the Tanzil simple text its root from the Quranic Arabic Corpus, which follows the Uthmani spelling.
// The words of the two must agree letter for letter in every verse, apart from the cases listed here, or the build stops.
const ARABIC = Object.fromEntries([...`'>&<}AbptvjHxd*rzs$SDTZEgfqklmnhwYy{`].map((c, i) => [c, 'ءأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىيا'[i]]));
const arabic = t => [...t].map(c => ARABIC[c] || '').join('');
// The lemma keeps its marks, so the whole Buckwalter table of the corpus is needed. The corpus numbers a second lemma of the same
// letters and marks, such as the prophet صالح beside the adjective: the number is written after it in Arabic digits
const MARKED = Object.fromEntries([...`'|>&<}AbptvjHxd*rzs$SDTZEg_fqklmnhwYyFNKaui~o^#\`{:@"[;,.!-+%]`].map((c, i) =>
  [c, String.fromCharCode([0x621, 0x622, 0x623, 0x624, 0x625, 0x626, ...Array.from({ length: 20 }, (_, k) => 0x627 + k), 0x640, ...Array.from({ length: 20 }, (_, k) => 0x641 + k),
    0x670, 0x671, 0x6dc, 0x6df, 0x6e0, 0x6e2, 0x6e3, 0x6e5, 0x6e6, 0x6e8, 0x6ea, 0x6eb, 0x6ec, 0x6ed][i])]));
export const lemmaName = key => [...key].map(c => /\d/.test(c) ? String.fromCharCode(0x660 + +c) : MARKED[c] ?? (() => { throw new Error('lemma: unknown letter ' + c + ' in ' + key); })()).join('').normalize('NFC');
// In the roots themselves the corpus writes the hamza as A: Alh is أله
const rootName = r => arabic(r).replace(/ا/g, 'أ');
// Letters that are written alike in both spellings: no alif, waw, yaa or hamza
const frame = t => t.replace(/ة/g, 'ت').replace(/[^ب-غف-هت]/g, '');
const letters = t => t.replace(/\p{M}|ـ/gu, '');
// Two words here, one word in the Uthmani text: the call يا, and four other phrases
const joinsNext = (w, i) => /^و?يا$/.test(w[i]) || w[i] === 'ها' && w[i + 1] === 'أنتم' || w[i] === 'وأن' && w[i + 1] === 'لو' || w[i] === 'ابن' && w[i - 1] === 'يا';
// Words whose fixed letters do differ between the spellings
const DIFFER = new Map([['الليل', 'اليل'], ['والليل', 'واليل'], ['بالليل', 'باليل'], ['وبالليل', 'وباليل'], ['ويبسط', 'ويبصط'], ['بسطة', 'بصطة'], ['ننجي', 'نجى'],
  ['اللاتي', 'التى'], ['واللاتي', 'والتى'], ['اللائي', 'الى'], ['واللائي', 'والى'], ['واللذان', 'والذان'], ['اللذين', 'الذين'], ['وأن لو', 'وألو']]);
// Nouns without a root that work as particles. The other nouns without a root are mostly names, such as موسى
const TOOL_NOUNS = new Set(['أيها', 'أيتها', 'أى', 'ذو', 'ذا', 'كأين', 'كم', 'رب', 'هيهات']);

// Conditionals and questions hold nouns and particles together, so the lemma tells them apart: these are the particles. مع is a noun,
// though five places tag it as a preposition. The rule is in METHODOLOGY.ar.md, and test/reference/verify_classes.py applies it on its own
const PARTICLES = { COND: ['<in', '<iyn', '<im~aA', '<il~am', 'law', 'lawolaA^', '>am~aA'], INTG: ['hal'] };
const isNoun = (tag, lemma) => tag in PARTICLES ? !PARTICLES[tag].includes(lemma) : tag === 'P' && /^maE/.test(lemma);

// The type of a word is the tag of its stem, and for a verb its tense, its form after the first and its voice: V PERF IV PASS.
// :N marks a noun whose tag does not say so. After / come the person, gender and number where the corpus tags them, as in V PERF/3MS
// or N/FP. Many nouns have a gender and no number, such as M; the build adds nothing that the corpus leaves out
const FEATURES = /^[123]?[MF]?[SDP]?$/;
function kindOf(tag, about, lemma) {
  const kind = tag !== 'V' ? tag + (isNoun(tag, lemma) ? ':N' : '') : ['V', ...about.filter(x => /^(PERF|IMPF|IMPV)$/.test(x)), ...about.filter(x => /^\([IVX]+\)$/.test(x)).map(x => x.slice(1, -1)), ...about.filter(x => x === 'PASS')].join(' ');
  const features = about.filter(x => x && FEATURES.test(x));
  if (features.length > 1) throw new Error('morphology: two sets of person, gender and number in ' + about.join('|'));
  return kind + (features.length ? '/' + features[0] : '');
}

export function rootLines(corpus, simple) {
  const verses = new Map();
  for (const line of corpus.split('\n')) {
    const m = /^\((\d+):(\d+):(\d+):\d+\)\t([^\t]*)\t([^\t]*)\t(.+)$/.exec(line);
    if (!m) continue;
    const key = m[1] + ':' + m[2], words = verses.get(key) || verses.set(key, []).get(key), word = words[m[3] - 1] ||= { text: '', roots: [], kinds: [], lemmas: [], called: false, noun: false };
    word.text += arabic(m[4]);
    for (const [, r] of m[6].matchAll(/ROOT:([^|]+)/g)) word.roots.push(rootName(r));
    const about = m[6].split('|'), lemma = /LEM:([^|]+)/.exec(m[6]);
    // Every stem has a lemma, apart from the pronouns and the separate letters. Prefixes and suffixes have none
    if (about.includes('STEM')) { word.kinds.push(kindOf(m[5], about, lemma ? lemma[1] : '')); word.lemmas.push(lemma ? lemma[1] : ''); }
    else if (m[5] === 'VOC' && about.includes('PREFIX')) word.called = true;
    if (/^(PN|N|ADJ)$/.test(m[5]) && !(lemma && TOOL_NOUNS.has(arabic(lemma[1])))) word.noun = true;
  }
  const places = new Map(), forms = new Map(), spelled = [], types = [], named = [];
  let serial = 0, tags = 0, seen = 0;
  for (const line of simple.split('\n')) {
    const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line);
    if (!m) continue;
    const key = m[1] + ':' + m[2], opening = m[2] === '1' && m[1] !== '1' && m[1] !== '9';
    const written = m[3].split(' ').slice(opening ? 4 : 0), mine = written.map(letters), words = verses.get(key);
    if (!words) throw new Error(key + ': missing from the corpus');
    let i = 0;
    for (const { text, roots, kinds, lemmas, called, noun } of words) {
      let end = i + 1;
      while (joinsNext(mine, end - 1)) end++;
      // The corpus keeps بعد and ما as one word in three verses
      if (text === 'بعدما' && mine[i] === 'بعد') end++;
      if (text === 'إلياسين' && mine[i] === 'إل') end++;
      const here = mine.slice(i, end), a = frame(here.join('')), b = frame(text);
      if (a !== b && DIFFER.get(here.join(' ')) !== text) throw new Error(`${key}: ${here.join(' ')} is not ${text}`);
      const at = text === 'بعدما' ? i : end - roots.length;
      if (roots.length > 1 && roots.length >= here.length) throw new Error(`${key}: ${text} has too many roots`);
      roots.forEach((r, k) => { (places.get(r) || places.set(r, []).get(r)).push(serial + at + k); tags++; });
      // A word counts as a particle or pronoun when it has no root and is not a name; a called name is the last of its group
      here.forEach((form, k) => {
        const rooted = i + k >= at && i + k < at + roots.length, name = noun && !roots.length && (k === here.length - 1 || text === 'إلياسين');
        const f = forms.get(form) || forms.set(form, [0, 0]).get(form);
        f[0]++; f[1] += rooted || name ? 1 : 0;
      });
      // One word may join several stems, such as مما. When it is several words here, each takes its own: the call يا, then the stems
      const parts = called ? ['VOC', ...kinds] : kinds, each = here.length === 1 ? [kinds.join('+')] : text === 'إلياسين' ? here.map(() => kinds[0]) : parts;
      if (each.length !== here.length || !kinds.length) throw new Error(`${key}: no type for each word of ${here.join(' ')}`);
      spelled.push(...written.slice(i, end)); types.push(...each);
      // The lemmas follow the stems in the same way, and the call يا has none. إل ياسين is one name, given to its last word as its root would be
      named.push(...here.length === 1 ? [lemmas.filter(Boolean).join('+')] : text === 'إلياسين' ? ['', lemmas[0]] : called ? ['', ...lemmas] : lemmas);
      i = end;
    }
    if (i !== mine.length) throw new Error(`${key}: ${mine.length} words here, ${i} in the corpus`);
    serial += mine.length; seen++;
  }
  if (seen !== 6236 || verses.size !== 6236) throw new Error('expected 6236 verses in both files');
  // One line for each root: the serial number of each of its words, as the difference from the one before, in base 36
  const lines = [...places].sort(([a], [b]) => a < b ? -1 : 1).map(([r, list]) => r + ' ' + list.map((n, k) => (n - (k ? list[k - 1] : -1)).toString(36)).join(' '));
  // Spellings that are particles or pronouns in most of their places
  const tools = [...forms].filter(([, [all, real]]) => real * 2 < all).map(x => x[0]).sort();
  if (named.length !== serial) throw new Error('lemmas: not one for each word');
  return { lines, tags, words: serial, tools, spelled, types, named };
}
