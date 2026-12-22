// The lemma of every word, the lemma that the page chooses for a written word, and the ways the page offers lemmas.
// This runs inside the page, where T holds the page's own functions. The numbers are compared with test/reference/verify_lemmas.py
export async function checkLemmas(T, TERMS, step) {
  const $ = id => document.getElementById(id), out = {}, mix = (h, x) => (h * 31 + x) % 1000000007, wait = ms => new Promise(done => setTimeout(done, ms));
  const go = hash => { history.replaceState(null, '', '#' + hash); T.follow(); }, hash = () => decodeURIComponent(location.hash.slice(1));
  step('lemmas, the lemma of every word');
  const { names, keys, at } = T.lemmas(), simple = T.load('simple'), per = new Map();
  let h = 0, words = 0, named = 0, two = 0, places = 0;
  simple.forEach((s, k) => s.parts.forEach((p, i) => {
    if (!p.a) return;
    for (const key of at[k][i]) {
      const held = keys[key].map(id => names[id]);
      words++; named += held.length > 0; two += held.length === 2; places += held.length;
      for (const c of held.join('+')) h = mix(h, c.charCodeAt(0));
      h = mix(h, 0);
      for (const name of held) {
        const x = per.get(name) || per.set(name, { surahs: Array(114).fill(0), verses: new Set() }).get(name);
        x.surahs[k]++; x.verses.add(k * 1000 + i);
      }
    }
  }));
  out['lemmas, totals'] = `lemmas ${per.size} | words ${words} | with a lemma ${named} | with two ${two} | places ${places}`;
  out['lemmas, the lemma of every word'] = h;
  let g = 0;
  for (const name of [...per.keys()].sort()) for (const x of [...per.get(name).surahs, per.get(name).verses.size]) g = mix(g, x);
  out['lemmas, every lemma in each surah'] = g;

  // The lemma chosen for each written word, the others offered, and its count in the verses, without the opening basmalas
  for (const q of TERMS) {
    step('lemmas, ' + q);
    const w = T.search(q, 'lemma', 'auto', '', ''), r = w.lemma;
    if (!r) { out['lemmas, ' + q] = 'none'; continue; }
    const surahs = Array(114).fill(0); let verses = 0;
    r.found.forEach((rows, s) => rows.forEach((x, i) => { if (x.length && T.surahs()[s].parts[i].a) { surahs[s] += x.length; verses++; } }));
    out['lemmas, ' + q] = `${r.name} | kin ${r.kin.join('، ')} | ${surahs.reduce((a, b) => a + b)} in ${verses} verses | ${[...surahs, verses].reduce(mix, 0)}`;
  }

  // The buttons: the way of matching, the other lemmas of the letters, typing, the second word and the words after it, each in the link
  step('lemmas, buttons and links');
  let wrong = ''; const assert = (ok, what) => { if (!ok) wrong ||= `${what} | ${hash()} | ${$('line1').textContent}`; };
  $('simple').click(); go('word=ملك&match=lemma');
  const kin = [...$('kin').querySelectorAll('button')].map(b => b.textContent);
  assert($('lemma').getAttribute('aria-pressed') === 'true' && $('line1').textContent.startsWith('المدخل «مُلْك»: 48 مرة') && kin.join() === 'مَلَك,مَلِك', 'the lemma of ملك and the others');
  $('kin').querySelectorAll('button')[1].click();
  assert(hash() === 'word=مَلِك&match=lemma' && $('line1').textContent.startsWith('المدخل «مَلِك»') && $('word').value === 'مَلِك', 'another lemma of the letters');
  // A typed word keeps the way of matching, and the whole word stays a click away
  $('word').value = 'كتاب'; $('word').dispatchEvent(new Event('input')); await wait(400);
  assert($('line1').textContent.startsWith('المدخل «كِتَٰب»: 260 مرة في 236 آية') && hash() === 'word=كتاب&match=lemma', 'typing with the lemma chosen');
  $('whole').click();
  assert($('line1').textContent.startsWith('كلمة «كتاب»') && !/match=/.test(hash()), 'back to the whole word');
  // The second lemma of the same letters and marks is reached by its digit
  go('word=صَٰلِح٢&match=lemma');
  assert($('line1').textContent.startsWith('المدخل «صَٰلِح٢»: 9 مرات في 9 آيات') && $('word').value === 'صَٰلِح٢', 'the second lemma of صالح');
  go('word=الصلاة&and=زكاة'); $('lemma2').click();
  assert(hash() === 'word=الصلاة&and=زكاة&andmatch=lemma' && $('line1').textContent.includes('والمدخل «زَكَوٰة» معًا في 24 آية'), 'the second word by its lemma');
  go('word=الصلاة&and=الزكاة&and3=حج&and3match=lemma');
  assert($('extras').querySelector('select:nth-of-type(2)')?.value === 'lemma' && $('line1').textContent.includes('المدخل «' + T.search('حج', 'lemma', 'auto', '', '').lemma.name + '»'), 'a third word by its lemma');
  // A phrase has no lemma, so the way to it is not offered
  go('word=رب العالمين');
  assert($('lemma').hidden, 'no lemma for a phrase');
  out['lemmas, buttons and links'] = wrong || 'each way opens its lemma and stays in the link';
  go('');
  return out;
}
