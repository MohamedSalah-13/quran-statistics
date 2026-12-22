// Runs in the built page. Each collision comes from a separate count of both Tanzil files.
export async function checkSearch(T, cases, exports, step) {
  const $ = id => document.getElementById(id);
  const go = hash => {
    history.replaceState(null, '', '#' + hash);
    T.follow();
  };
  const assert = (test, what) => {
    if (!test) throw new Error(what + ' | ' + decodeURIComponent(location.hash) + ' | ' + $('line1').textContent);
  };
  const choose = (id, mode) => {
    $(id).value = mode;
    $(id).dispatchEvent(new Event('change'));
    assert($(id).value === mode, id + ' lost ' + mode);
  };
  const output = {};
  step('letter distributions with joined and separate hamzas');
  for (const kind of ['simple', 'uthmani']) for (const ham of ['joined', 'split']) for (const bas of [false, true]) {
    go('text=' + kind + '&hamza=' + (ham === 'split' ? 'apart' : '') + '&basmala=' + Number(bas));
    let h = 0;
    for (const l of T.LETTERS) for (const s of T.surahs()) h = (h * 31 + T.countOf(s, l)) % 1000000007;
    output[kind + ' ' + ham + (bas ? '+basmala' : '')] = h;
  }
  step('Uthmani spellings competing with folded simple spellings');
  for (const [q, n, f] of cases) {
    const auto = T.search(q), flexible = T.search(q, 'whole', 'flexible');
    assert(auto.whole.level.src === 'uthmani' && auto.whole.n === n && auto.alternative?.n === f &&
      flexible.whole.n === f && T.search(q, 'whole', 'exact').whole.n === 0, 'spelling ' + q);
  }
  output['ambiguous spellings'] = cases.length;
  step('manual spelling, alternatives, filtering and links');
  go('word=صلوة');
  const verse = (s, a) => document.querySelector('.surah')?.firstChild.data === 'سورة ' + s &&
    document.querySelector('.aya b')?.textContent === 'آية ' + a;
  assert(verse('النور', 58) && T.st.word.root.name === 'صلو' && $('whole').textContent.endsWith(' 2'), 'Uthmani match');
  $('uthmani').click();
  assert(document.querySelectorAll('.aya .wash').length === 2, 'two shaded words');
  $('note').querySelector('button').click();
  assert(verse('الحاقة', 31) && T.st.word.root.name === 'صلي' && location.hash.includes('mode=flexible'), 'alternative');
  choose('mode', 'exact');
  assert($('excel').disabled && !$('words').hidden && !$('ayat').childElementCount, 'strict zero');
  choose('mode', 'uthmani');
  assert(verse('النور', 58), 'manual Uthmani');
  go('word=صلوٰة&mode=invalid');
  assert($('mode').value === 'auto' && verse('النور', 58), 'dagger alif');
  go('word=إيمان&mode=exact');
  assert($('excel').disabled && !$('part').disabled, 'strict whole word should not use partial matches');
  $('part').click();
  assert(!$('excel').disabled && T.st.word.as === 'part', 'explicit partial match');
  go('word=رحمة&mode=exact&with=رحمه&withmode=flexible');
  assert(T.st.word.whole.n === 34 && T.st.rivalWord.whole.n === 35, 'independent comparison');
  $('swap').click();
  assert($('mode').value === 'flexible' && $('withMode').value === 'exact', 'swapping spelling modes');
  go(location.hash.slice(1));
  assert(T.st.word.whole.n === 35 && T.st.rivalWord.whole.n === 34, 'comparison link');
  go('word=الفجر&and=صلوة&mode=exact&andmode=uthmani');
  assert(verse('النور', 58) && $('mode2').value === 'uthmani', 'mixed spelling pair');
  choose('mode2', 'flexible');
  assert($('excel').disabled && location.hash.includes('andmode=flexible'), 'second term mode');
  $('alone').click();
  assert($('mode2').value === 'auto' && !location.hash.includes('andmode'), 'second term reset');
  go('word=يومنون');
  assert(T.st.word.whole.n === 86 && $('note').textContent.includes('المرنة'), 'folded hamza');
  go('word=ر+ح+م&mode=exact');
  assert(T.st.word.as === 'root' && T.st.word.root.name === 'رحم', 'explicit spaced root');
  output['spelling controls and links'] = 'ok';

  // The roots and the lemmas of an exact Uthmani search need the words of each verse joined between the two texts. That is slow,
  // so it is kept: worked out again on every search, a common word stops the page for seconds. The numbers would be the same
  step('exact Uthmani search');
  T.linked.clear();
  const spots = T.search('من', 'whole', 'uthmani').whole.found.flat().filter(x => x.length).length;
  assert(spots > 2000 && T.linked.size === spots, `kept verses ${T.linked.size} of ${spots}`);
  output['exact Uthmani search'] = 'each verse is joined once';

  step('Arabic and Persian digits');
  go('');
  for (const q of ['١١٤', '۱۱۴', '114', '1١۴']) {
    $('find').value = q;
    $('find').dispatchEvent(new Event('input'));
    const rows = document.querySelectorAll('#list li:not([hidden])');
    assert(rows.length === 1 && rows[0].textContent.includes('الناس'), 'surah search ' + q);
  }
  $('find').value = '';
  go('surah=١۱۲-١١٤&juz=٣٠&basmala=١');
  assert([...T.st.sel].join() === '112,113,114' && $('juz').value === '30' && $('bas').checked &&
    location.hash.includes('surah=112-114&juz=30&basmala=1'), 'normalized link');
  output['Arabic and Persian digits'] = 'ok';

  // Capture the actual download button's Blob without saving anything to the user's Downloads.
  const books = [];
  for (const hash of exports) {
    step('Excel ' + hash);
    go(hash);
    let url;
    const original = HTMLAnchorElement.prototype.click;
    try {
      HTMLAnchorElement.prototype.click = function () { if (this.download.endsWith('.xlsx')) url = this.href; };
      $('excel').click();
    } finally { HTMLAnchorElement.prototype.click = original; }
    assert(url?.startsWith('blob:'), 'missing workbook');
    const blob = await (await fetch(url)).blob();
    URL.revokeObjectURL(url);
    books.push(await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result.split(',')[1]);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    }));
  }
  go('');
  return { ...output, books };
}
