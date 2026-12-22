// More terms in one verse, or two joined by «أو» or «بدون». This runs inside the page, where T holds the page's own functions
export async function checkTerms(T, step) {
  const $ = id => document.getElementById(id), out = {}, wait = ms => new Promise(done => setTimeout(done, ms));
  const go = hash => { history.replaceState(null, '', '#' + hash); T.follow(); }, hash = () => decodeURIComponent(location.hash.slice(1));
  let wrong = ''; const assert = (ok, what) => { if (!ok) wrong ||= `${what} | ${hash()} | ${$('line1').textContent}`; };
  // The sets of verses agree with each other: two roots never share a word, so with one in place of the other the verses are those of either,
  // without the other they are those of the first less those of both, and the order of the terms joined by و changes nothing
  step('more terms, the verses of each join');
  const named = new Map(), roots = T.ranking('root', false, T.surahs()).slice(0, 14).map(([name]) => { const x = T.search([...name].join(' ')); named.set(x, name); return x; });
  const verses = d => { const out = new Set(); d.found.forEach((rows, s) => rows.forEach((x, i) => { if (x && T.surahs()[s].parts[i].a) out.add(s * 1000 + i); })); return out; };
  const of = x => verses(T.combine([{ x, op: '' }, { x, op: 'or' }]));
  const join = (...terms) => verses(T.combine(terms.map(([x, op], k) => ({ x, op: k ? op : '' }))));
  let tried = 0;
  for (const [k, x] of roots.entries()) for (const y of roots.slice(k + 1, k + 4)) {
    const a = of(x), b = of(y), both = join([x], [y, 'and']), either = join([x], [y, 'or']), without = join([x], [y, 'not']), z = roots[(k + 7) % roots.length];
    assert(either.size === a.size + b.size - both.size && [...both].every(v => a.has(v) && b.has(v)), `${named.get(x)} or ${named.get(y)}`);
    assert(without.size === a.size - both.size && [...without].every(v => a.has(v) && !b.has(v)), `${named.get(x)} without ${named.get(y)}`);
    const three = join([x], [y, 'and'], [z, 'and']);
    assert([join([y], [z, 'and'], [x, 'and']), join([z], [x, 'and'], [y, 'and'])].every(other => other.size === three.size && [...other].every(v => three.has(v))), `${named.get(x)}, ${named.get(y)} and ${named.get(z)} in any order`);
    const none = join([x], [y, 'and'], [z, 'not']);
    assert(none.size === both.size - three.size && [...none].every(v => both.has(v) && !three.has(v)), `${named.get(x)} and ${named.get(y)} without ${named.get(z)}`);
    tried++;
  }
  // A word three times needs three places of it, and one without itself is nowhere
  const allah = T.search('الله'), times = n => { let k = 0; T.pick(allah).found.forEach((rows, s) => rows.forEach((x, i) => { if (x.length >= n && T.surahs()[s].parts[i].a) k++; })); return k; };
  assert(join([allah], [allah, 'and'], [allah, 'and']).size === times(3) && join([allah], [allah, 'and']).size === times(2) && join([allah], [allah, 'not']).size === 0, 'a word with itself');
  out['more terms, the verses of each join'] = wrong || (tried >= 30 ? 'or, without and in any order agree' : `only ${tried} tried`);

  // Typing: a third word drops the order and the distance, its join and its way of matching go into the link and the history, and the link opens the same
  step('more terms, typing and links');
  wrong = '';
  const type = async (box, text) => { box.focus(); box.value = text; box.dispatchEvent(new Event('input')); await wait(400); };
  const change = (select, value) => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })); };
  const rows = () => [...document.querySelectorAll('#extras .extra')];
  // An earlier check may have paused the history: turn it on here, and back as it was at the end
  const remember = on => {
    if (T.readLibrary().remember === on) return;
    document.querySelector('[data-view="saved"]').click(); [...document.querySelectorAll('#viewBody button')].find(b => b.textContent === 'سجل البحث').click();
    $('remember').click(); $('closeView').click();
  }, kept = T.readLibrary().remember;
  remember(true);
  go(''); await type($('word'), 'الصلاة'); await type($('also'), 'الزكاة'); change($('order'), 'first');
  assert(!$('between').hidden && hash() === 'word=الصلاة&and=الزكاة&order=first', 'two words keep the order');
  $('addTerm').click();
  assert(rows().length === 1 && document.activeElement === rows()[0].querySelector('input') && hash() === 'word=الصلاة&and=الزكاة&order=first', 'an empty third word changes nothing');
  await type(rows()[0].querySelector('input'), 'الحج');
  assert($('between').hidden && hash() === 'word=الصلاة&and=الزكاة&and3=الحج' && /لا آية/.test($('line1').textContent), 'a third word drops the order');
  const [op, how] = rows()[0].querySelectorAll('select');
  change(op, 'not'); change(how, 'root');
  assert(hash() === 'word=الصلاة&and=الزكاة&and3=الحج&and3op=not&and3match=root' && $('line1').textContent === '«الصلاة» و«الزكاة» معًا، بدون الجذر «حجج» في 24 آية', 'the join and the way of the third word');
  assert(decodeURIComponent(T.readLibrary().history[0].hash).endsWith(hash()), 'the history keeps the third word');
  change($('join'), 'or');
  assert(hash() === 'word=الصلاة&and=الزكاة&andop=or&and3=الحج&and3op=not&and3match=root' && $('words').classList.contains('join-or') && decodeURIComponent(T.readLibrary().history[0].hash).endsWith(hash()), 'the join of the second word');
  $('addTerm').click(); await type(rows()[1].querySelector('input'), 'زززز');
  assert(rows()[1].querySelector('.note').textContent === '«زززز» لم ترد في القرآن الكريم.' && /^لا آية/.test($('line1').textContent), 'a word that is not there');
  // Adding a word, or removing another, while the last letters still wait keeps them, and applies them at once
  rows()[1].querySelector('input').focus(); rows()[1].querySelector('input').value = 'الله'; rows()[1].querySelector('input').dispatchEvent(new Event('input'));
  $('addTerm').click();
  assert(rows()[1].querySelector('input').value === 'الله' && hash().includes('&and4=الله') && $('addTerm').hidden && rows().length === 3, 'five words at most, and a word typed just before');
  rows()[1].querySelector('input').value = 'زززز'; rows()[1].querySelector('input').dispatchEvent(new Event('input'));
  rows()[2].querySelector('button').click(); await wait(400);
  assert(rows().length === 2 && rows()[1].querySelector('input').value === 'زززز' && hash().includes('&and4=زززز'), 'removing a word while another waits');
  $('addTerm').click(); rows()[1].querySelector('button').click();
  assert(rows().length === 2 && rows()[0].querySelector('input').value === 'الحج' && rows()[1].querySelector('input').value === '' && !$('addTerm').hidden, 'removing a word keeps the others');
  const was = hash(), title = $('line1').textContent;
  go(''); go(was);
  assert(hash() === was && $('line1').textContent === title && rows().length === 1 && $('join').value === 'or' && [...rows()[0].querySelectorAll('select,input')].map(x => x.value).join() === 'not,الحج,root', 'the link opens the same');
  go(was + '&and4=الله&and5=زززز&and5op=sideways&and6=الحج&order=first');
  assert(hash() === was + '&and4=الله&and5=زززز' && rows().length === 3, 'a link with too much');
  $('alone').click();
  assert(hash() === 'word=الصلاة' && !rows().length && $('join').value === 'and', 'removing the second word removes the rest');
  // The colours: the first word and those in its place in one, the words with it in the other, and nothing for a word that is not there
  go('word=رحمة&and=مغفرة&andop=or&and3=الله&and4=عذاب&and4op=not');
  const key = [...document.querySelectorAll('#marks li')].map(li => [li.textContent, li.querySelector('.hue')?.classList.contains('two')]);
  assert(JSON.stringify(key) === JSON.stringify([['«رحمة» أو «مغفرة»', false], ['«الله»', true]]), 'the colour key ' + JSON.stringify(key));
  const counts = [...document.querySelectorAll('#ayat .each')].map(e => [...e.children].map(c => c.title + (c.classList.contains('two') ? '2' : '1')).join());
  assert(counts.length && counts.every(c => /«الله»2$/.test(c) && /^«(رحمة|مغفرة)»1/.test(c) && !c.includes('عذاب')), 'the counts beside each verse');
  // The gender chosen for the first word says nothing about the third: every «الناس» is masculine in the corpus
  for (const gender of ['masculine', 'feminine']) {
    go(`word=ق+و+ل&gender=${gender}&and=الله&and3=الناس`);
    assert(hash().includes('gender=' + gender) && rows()[0].querySelector('.note').textContent === '', `the note of the third word: ${rows()[0].querySelector('.note').textContent}`);
  }
  out['more terms, typing and links'] = wrong || 'the link, the history and the colours follow each word';
  go(''); remember(kept);
  return out;
}
