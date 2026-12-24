// The verbs of a root on the page: every root with every tense, then the buttons, the links, the comparison and the saved results
export async function checkVerbs(T, step) {
  const $ = id => document.getElementById(id), out = {}, mix = (h, x) => (h * 31 + x) % 1000000007, tenses = ['all', 'past', 'present', 'command'], sorts = ['noun', ...tenses, 'particle'];
  const go = hash => { history.replaceState(null, '', '#' + hash); T.follow(); };
  const assert = (test, what) => { if (!test) throw new Error(`${what} | ${decodeURIComponent(location.hash)} | ${$('line1').textContent} | ${$('note').textContent}`); };
  const key = (tense, end = '') => document.querySelector(`#sorts${end} [data-tense="${tense}"]`);
  const number = t => /آية واحدة|مرة واحدة/.test(t) ? 1 : /آيتان|آيتين|مرتان/.test(t) ? 2 : +(t.match(/[\d,]+/)?.[0] ?? '0').replace(/,/g, '');
  const line = () => $('line1').textContent, hash = () => decodeURIComponent(location.hash);

  step('verbs of every root'); let h = 0;
  for (const name of T.roots().names.slice(1).sort()) {
    const w = T.search([...name].join(' '));
    for (const tense of tenses) {
      const found = T.suit(w, 'whole', tense).tense === tense ? T.pick(w).found : null; let v = 0;
      T.surahs().forEach((s, k) => { let n = 0; if (found) s.parts.forEach((p, i) => { if (p.a && found[k][i].length) { n += found[k][i].length; v++; } }); h = mix(h, n); });
      h = mix(h, v);
    }
  }
  out['verbs of every root in each surah'] = h;

  // Every button opens the number written on it, alone and beside another word, under a filter and in the other text
  for (const [start, end] of [['word=ع+ل+م', ''], ['word=رحمة&match=root', ''], ['word=الله&and=علم&andmatch=root', '2'], ['word=قول&match=root&and=الله', ''],
    ['word=ما', ''], ['word=علم&match=part', ''], ['word=مما&mode=uthmani', ''], ['word=الله&and=ما', '2'], ['word=من&and=قول&andmatch=root', '']])
    for (const scope of ['', '&surah=2&text=uthmani', '&juz=30&basmala=1']) for (const tense of [...sorts, '']) {
      step(`verb buttons, ${start}${scope} ${tense}`);
      go(start + scope);
      const b = key(tense, end); assert(!$('sorts' + end).hidden, 'no buttons'); if (b.hidden) continue;
      const n = number(b.textContent.split(': ')[1]);
      b.click();
      const t = line().split(': ').pop(), got = /معًا/.test(line()) ? number(line().split(' معًا ')[1] ?? '') : number(t);
      assert(/^لا آية|لم [يت]رد/.test(line()) ? n === 0 : got === n, `${b.textContent} opens another number`);
      assert(key(tense, end).getAttribute('aria-pressed') === 'true', 'the pressed button ' + tense);
      const shown = line(), link = hash(); go('x=1'); go(link.slice(1));
      assert(line() === shown && hash() === link, 'the link of ' + shown);
      assert(!tense || hash().includes((end ? 'and' : '') + (tenses.includes(tense) ? 'verb=' : 'type=') + tense), 'the tense is in the link');
      assert(!/undefined/.test($('words').textContent), 'a form without a name');
    }

  step('verbs, words of one spelling and other rules');
  go('word=ع+ل+م&verb=past');
  assert(line() === 'الفعل الماضي من الجذر «علم»: 60 مرة في 57 آية', 'the past of علم');
  assert($('shapes').textContent === 'أوزان الفعل: المجرد (35)، فعّل (25). المبني للمجهول منها: 3.', $('shapes').textContent);
  go('word=ق+ش+ع+ر&verb=present'); assert($('shapes').textContent.includes('افعللّ'), 'a root of four letters');
  go('word=ر+ح+م&verb=wrong'); assert(T.st.terms[0].tense === '' && !hash().includes('verb') && key('').getAttribute('aria-pressed') === 'true', 'a wrong tense in the link');
  // A root without such a verb shows all its words, and says so
  go('word=أ+ر+ض&verb=past'); assert($('sorts').hidden && $('note').textContent.includes('لم يرد الفعل الماضي من هذا الجذر') && T.word().tense === '', 'a root without verbs');
  // The tense goes with a new way of matching, a result of the lists, and an empty search
  go('word=علم&match=root&verb=past'); $('root').click(); assert(T.st.terms[0].tense === '' && number(line().split(': ')[1]) === 854, 'back to the root');
  go('word=علم&match=root&verb=past&with=قول');
  assert(T.st.rivalWord.tense === 'past' && $('legend').textContent.includes('الفعل الماضي من الجذر «قول»'), 'the compared word follows the tense');
  $('swap').click(); assert(line().startsWith('الفعل الماضي من الجذر «قول»') && hash().includes('verb=past'), 'swapping verbs');
  if ($('topRoot').getAttribute('aria-pressed') !== 'true') $('topRoot').click();
  document.querySelector('.rank[data-name=كون]').click();
  const shown = line() + $('legend').textContent, link = hash(); assert(!link.includes('verb=') && T.st.rivalWord.tense === '', 'a root of the list has all its words');
  go('x=1'); go(link.slice(1)); assert(line() + $('legend').textContent === shown, 'its link');
  go('word=ع+ل+م&verb=past'); $('word').value = ''; $('ask').requestSubmit(); assert(T.st.terms[0].tense === '' && hash() === '', 'an empty search');
  // Emptying the search, or pressing a letter, gives the compared word all its words again, as the link of the next search says
  for (const [what, leave] of [['an empty search', () => { $('word').value = ''; $('ask').requestSubmit(); }], ['a letter', () => document.querySelector('#keys .key').click()]]) {
    go('word=علم&match=root&verb=past&with=قول'); leave();
    $('word').value = 'علم'; $('ask').requestSubmit();
    const shown = line() + $('legend').textContent, link = hash();
    assert(T.word().tense === '' && T.st.rivalWord.tense === '' && !link.includes('verb='), 'the compared word after ' + what);
    go('x=1'); go(link.slice(1)); assert(line() + $('legend').textContent === shown, 'the link after ' + what);
  }
  step('nouns and particles of a word');
  go('word=ما&type=particle'); assert(line() === 'كلمة «ما» حرفًا: 239 مرة في 232 آية', 'the particles of ما');
  go('word=ع+ل+م&type=noun'); assert(line().startsWith('الاسم من الجذر «علم»: 429 مرة') && $('shapes').textContent === '', 'the nouns of علم');
  go('word=علم&verb=past'); assert(line().startsWith('كلمة «علم» فعلًا ماضيًا: 12 مرة') && /المجرد \(\d+\)، فعّل \(\d+\)/.test($('shapes').textContent), 'the past of one spelling ' + $('shapes').textContent);
  // A word of one sort has nothing to choose, and a link that names that sort changes nothing. One that names another says so
  go('word=الرحمن&type=noun'); assert($('sorts').hidden && T.word().tense === '' && $('note').textContent === '' && !line().includes('اسمًا'), 'a word of one sort');
  go('word=الرحمن&verb=past'); assert(T.word().tense === '' && $('note').textContent.includes('لم ترد فعلًا ماضيًا'), 'a word without verbs');
  go('word=ما&verb=noun&type=past'); assert(T.st.terms[0].tense === '' && !/verb|type/.test(hash()), 'sorts under the wrong name');
  go('word=قال+الله&type=noun'); assert($('sorts').hidden && T.word().tense === '' && $('note').textContent === '', 'a phrase has no sort');
  // The choice belongs to its word: another word starts with all its places, and the same word keeps it
  go('word=ما&type=particle&and=من&andtype=noun'); $('ask').requestSubmit(); assert(T.word().tense === 'particle' && T.st.terms[1].x.tense === 'noun', 'the same words again');
  $('also').value = 'إلا'; $('also').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); assert(T.st.terms[1].tense === '' && T.st.terms[0].tense === 'particle', 'another second word');
  $('word').value = 'من'; $('ask').requestSubmit(); assert(T.st.terms[0].tense === '' && !hash().includes('type='), 'another word');
  // Favourites keep the tense
  go('word=ع+ل+م&verb=command'); $('favorite').click();
  assert(T.readLibrary().favorites[0].hash.includes('verb=command') && T.readLibrary().favorites[0].title.includes('فعل الأمر'), 'a saved verb');
  $('favorite').click();
  // The card of a pressed word names its type, and opens the verbs of its root in its tense
  step('verbs from the card of a word');
  const tap = (n, text) => {
    const p = [...document.querySelectorAll('.aya p')][n], words = p.firstChild.data.split(' '), k = words.indexOf(text), from = words.slice(0, k).join(' ').length + (k ? 1 : 0), r = document.createRange();
    r.setStart(p.firstChild, from); r.setEnd(p.firstChild, from + text.length); p.scrollIntoView({ block: 'center' });
    const q = r.getBoundingClientRect(); p.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 }));
    return { sort: document.querySelector('.peek .sort').textContent, ways: [...document.querySelectorAll('.peek .way')] };
  };
  go('word=ع+ل+م&surah=2'); const first = document.querySelector('.aya p').firstChild.data.split(' ').find(w => /^يَعْلَمُونَ$|^تَعْلَمُونَ$|^يَعْلَمُ/.test(w));
  let card = tap(0, first);
  assert(card.sort === `نوعها: فعل مضارع، ثلاثي مجرد، ${{ 'يَعْلَمُونَ': 'للغائب، مذكر، جمع', 'تَعْلَمُونَ': 'للمخاطب، مذكر، جمع' }[first] || 'للغائب، مذكر، مفرد'}.`, card.sort); assert(card.ways.length === 4 && !card.ways[0].querySelector('.btn'), 'the root on the screen');
  const promised = number(card.ways[1].querySelectorAll('small')[0].textContent); card.ways[1].querySelector('.btn').click();
  assert(line().startsWith('الفعل المضارع من الجذر «علم»') && number(line().split(': ')[1]) === promised && T.st.terms[0].tense === 'present' && hash().includes('verb=present'), 'the verbs opened from the card');
  card = tap(0, first); assert(!card.ways[1].querySelector('.btn') && card.ways[0].querySelector('.btn'), 'the verbs on the screen');
  card.ways[0].querySelector('.btn').click(); assert(T.st.terms[0].tense === '' && line().startsWith('الجذر «علم»'), 'the root opened from the card');
  // The row after the root and its verbs is the lemma of the word, and opens all its words
  card = tap(0, first); const lemma = card.ways[2].querySelector('b').textContent, times = number(card.ways[2].querySelectorAll('small')[0].textContent);
  card.ways[2].querySelector('.btn').click();
  assert(lemma === 'المدخل «عَلِمَ»' && line().startsWith(lemma + ':') && number(line().split(': ')[1]) === times && hash().includes('match=lemma'), 'the lemma opened from the card');
  go('');
  out['verb buttons, links and saved results'] = 'ok';

  // Person, gender and number: every button opens the number written on it, alone, after another of them and beside another word, and a second press takes it away
  const NAMES = { 1: 'person=first', 2: 'person=second', 3: 'person=third', M: 'gender=masculine', F: 'gender=feminine', S: 'number=singular', D: 'number=dual', P: 'number=plural' };
  const fkey = (code, end = '') => document.querySelector(`#features${end} [data-code="${code}"]`), open = (code, end) => { const b = fkey(code, end); return !b.hidden && !b.parentNode.hidden && !$('features' + end).hidden && b; };
  const opens = (b, end, what) => {
    const n = number(b.textContent.split(': ')[1]); b.click();
    const got = /معًا/.test(line()) ? number(line().split(' معًا ')[1] ?? '') : number(line().split(': ').pop());
    assert(/^لا آية|لم [يت]رد/.test(line()) ? n === 0 : got === n, `${what}: ${b.textContent} opens another number`);
    assert(fkey(b.dataset.code, end).getAttribute('aria-pressed') === 'true' && hash().includes((end ? 'and' : '') + NAMES[b.dataset.code]), what + ': pressed and in the link');
    const shown = line(), link = hash(); go('x=1'); go(link.slice(1)); assert(line() === shown && hash() === link, what + ': the link of ' + shown);
  };
  for (const [start, end] of [['word=ع+ل+م&verb=present', ''], ['word=ع+ل+م', ''], ['word=جنة&match=lemma', ''], ['word=هم', ''], ['word=الله&and=ق+و+ل&andmatch=root', '2'], ['word=كان&match=part', '']])
    for (const scope of ['', '&surah=2&text=uthmani']) for (const code of '123MFSDP') {
      step(`person, gender and number buttons, ${start}${scope} ${code}`);
      go(start + scope); let b = open(code, end); if (!b) continue;
      opens(b, end, code);
      // Then one of another group, then the first again to take it away
      const group = c => /[123]/.test(c) ? 0 : /[MF]/.test(c) ? 1 : 2, other = [...'123MFSDP'].find(c => group(c) !== group(code) && open(c, end));
      if (other) opens(open(other, end), end, code + other);
      const before = T.st.terms[end ? 1 : 0].x.feature; fkey(code, end).click();
      assert(T.st.terms[end ? 1 : 0].x.feature === before.replace(code, '') && !hash().includes((end ? 'and' : '') + NAMES[code]) && fkey(code, end).getAttribute('aria-pressed') !== 'true', code + ': a second press takes it away');
      assert(!/undefined/.test($('words').textContent), 'a feature without a name');
    }
  step('person, gender and number, other rules');
  go('word=ع+ل+م&verb=present&person=first&number=plural');
  assert(line() === 'الفعل المضارع من الجذر «علم» (للمتكلم، جمع): 14 مرة في 14 آية' && $('note').textContent === '' && $('features').querySelectorAll('.feature-group:not([hidden])').length === 2, 'the present of علم for we');
  go('word=جنة&match=lemma&number=dual'); assert(line() === 'المدخل «جَنَّة» (مثنى): 8 مرات في 7 آيات', 'the dual of a lemma');
  // A choice that the result does not have is left, and the note says so. A phrase has none, and a wrong name in the link is not read
  go('word=ع+ل+م&verb=command&person=first'); assert(T.word().feature === '' && T.st.terms[0].feature === '1' && $('note').textContent.includes('لم يرد فيها ما وسمه المصدر: للمتكلم') && !line().includes('('), 'a choice without places');
  go('word=رب+العالمين&number=plural'); assert($('features').hidden && T.word().feature === '' && $('note').textContent === '', 'a phrase has no person, gender or number');
  go('word=ع+ل+م&person=fourth&number=dual'); assert(T.st.terms[0].feature === 'D' && !hash().includes('person'), 'a wrong name in the link');
  // A sort keeps the choice when its words have it. Another way of matching, another word or an empty search take it away, and the same word keeps it
  go('word=ع+ل+م&person=first'); key('past').click(); assert(T.word().feature === '1' && T.word().tense === 'past' && line().startsWith('الفعل الماضي من الجذر «علم» (للمتكلم)'), 'a sort after the person');
  go('word=علم&match=root&person=first'); $('whole').click(); assert(T.st.terms[0].feature === '' && !hash().includes('person'), 'another way of matching');
  go('word=ع+ل+م&person=first'); $('ask').requestSubmit(); assert(T.word().feature === '1', 'the same word again');
  $('word').value = 'ق ل و'; $('ask').requestSubmit(); assert(T.st.terms[0].feature === '' && !hash().includes('person'), 'another word');
  // The second word has its own, and the compared word follows the first
  go('word=الله&and=ق+و+ل&andperson=third&andgender=feminine'); assert(T.st.terms[1].x.feature === '3F' && T.word().feature === '' && line().includes('الجذر «قول» (للغائب، مؤنث)'), 'the second word');
  $('also').value = 'ع ل م'; $('also').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); assert(T.st.terms[1].feature === '' && !hash().includes('andperson'), 'another second word');
  go('word=ع+ل+م&person=first&with=ق+و+ل'); assert(T.st.rivalWord.feature === '1' && $('legend').textContent.includes('الجذر «قول» (للمتكلم)'), 'the compared word follows');
  // A pressed word of one person opens its root with all its words
  go('word=ع+ل+م&verb=present&person=first'); const we = document.querySelector('.aya p').firstChild.data.split(' ').find(w => /^[نأ]َعْلَمُ/.test(w));
  card = tap(0, we); assert(card.sort.includes('للمتكلم') && card.ways.every(x => x.querySelector('.btn')), 'every row of the card opens, since none is on the screen');
  go('');
  out['person, gender and number buttons and links'] = 'ok';
  return out;
}
