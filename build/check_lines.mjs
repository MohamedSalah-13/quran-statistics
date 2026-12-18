// Every place of the result in a line. This runs inside the page, where T holds the page's own functions
export async function checkLines(T, LINKS, step) {
  const $ = id => document.getElementById(id), out = {}, mix = (h, x) => (h * 31 + x) % 1000000007;
  const go = hash => { history.replaceState(null, '', '#' + hash); T.follow(); }, close = () => $('closeView').click();
  const SORT = { mushaf: '', before: 'before', after: 'after' }, shown = () => [...document.querySelectorAll('#viewBody .lines tbody tr:not(.whole)')];
  let wrong = ''; const assert = (ok, what) => { if (!ok) wrong ||= `${what} | ${decodeURIComponent(location.hash)} | ${$('line1').textContent}`; };
  // Each order of each link as verify_lines.py gives it. The link opens the window in its order, and the lines shown are those places
  const look = (link, sort) => {
    const rows = T.concordance(sort), lines = shown();
    assert($('viewer').open && $('lineSort').value === sort && lines.length === Math.min(50, rows.length), `${link}: the window`);
    assert(rows.length === T.st.sum.total && rows.length === T.hits().reduce((n, h) => n + h.at.length, 0), `${link}: ${rows.length} lines for the count`);
    lines.forEach((tr, k) => {
      const r = rows[k], [where, before, term, after] = [...tr.cells].map(c => c.textContent);
      assert(where === (r.p.a ? r.s.name + ' ' + r.p.a : 'بسملة ' + r.s.name) && term && r.p.t.includes(before + term + after), `${link}: line ${k + 1} ${where} ${term}`);
    });
  };
  for (const link of LINKS) {
    step('lines, ' + link);
    go(link); const sort = SORT[new URLSearchParams(link).get('lines')]; let sums = [];
    for (const [name, s] of Object.entries(SORT)) { let h = 0; for (const r of T.concordance(s)) for (const n of [r.s.n, r.p.a, r.w[0], r.w[1]]) h = mix(h, n); sums.push(name + ' ' + h); }
    out['lines, ' + link] = `${T.concordance('').length} places, ${sums.join(', ')}`;
    look(link, sort);
    for (const s of Object.values(SORT)) if (s !== sort) { $('lineSort').value = s; $('lineSort').onchange(); look(link, s); }
    close();
  }
  // A Uthmani spelling: its places are counted in that text, and the words around them read in the simple one
  step('lines, more lines, the verse, links and the button');
  for (const hash of ['word=صلوة&mode=uthmani&text=uthmani', 'word=الصلوة&mode=uthmani&lines=after']) { go(hash); if (!$('viewer').open) $('lines').click(); look(hash, $('lineSort').value); close(); }
  // More lines, and the whole verse under a line
  go('word=الله&lines=after'); const all = T.concordance('after');
  $('viewBody').querySelector('.lines + button').click();
  assert(shown().length === 100 && shown()[99].cells[2].textContent === all[99].p.t.slice(...T.wordSpots({ ...all[99], at: [all[99].at] }, T.result().level.src)[0]), 'more lines');
  const line = shown()[3], open = line.querySelector('button'); open.click();
  const whole = line.nextElementSibling;
  assert(whole?.classList.contains('whole') && whole.textContent === all[3].p.t && whole.querySelector('mark').textContent === line.cells[2].textContent && open.getAttribute('aria-expanded') === 'true', 'the whole verse');
  open.click(); assert(!line.nextElementSibling?.classList.contains('whole') && open.getAttribute('aria-expanded') === 'false', 'the whole verse hides'); close();
  // The copied link opens the same window
  const copied = []; navigator.clipboard.writeText = async t => { copied.push(t); };
  for (const hash of ['word=الصلاة', 'word=ر ح م&juz=30&text=uthmani&basmala=1']) {
    go(hash); $('lines').click(); $('lineSort').value = 'before'; $('lineSort').onchange();
    const was = $('viewBody').textContent; $('shareView').click(); const link = new URL(copied.pop()).hash.slice(1); close();
    go(''); go(link); assert($('viewer').open && $('viewBody').textContent === was && /lines=before/.test(link), 'the copied link ' + decodeURIComponent(link)); close();
  }
  delete navigator.clipboard.writeText;
  // Only a word, a phrase or a root with places in the scope has the button, and a link opens the window only then
  for (const [hash, on, opens] of [['', false], ['word=الصلاة', true], ['word=الرحيم&basmala=1&surah=108', true], ['word=الرحيم&surah=108', false], ['word=زززز', false],
    ['word=الصلاة&and=الزكاة', false], ['letter=ق&lines=after', false], ['word=الصلاة&and=الزكاة&lines=after', false], ['word=الصلاة&lines=sideways', true],
    ['word=الرحيم&basmala=1&surah=108&lines=before', true, true], ['word=الرحيم&surah=108&lines=before', false]]) {
    go(hash); assert($('lines').hidden === !on && $('viewer').open === !!opens, 'the button for ' + (hash || 'a letter')); if (opens) close();
    if (on) { $('lines').click(); assert($('viewer').open && $('viewTitle').textContent === 'كل موضع في سطر: ' + T.label(T.st.word), 'the button opens ' + hash); close(); }
  }
  go(''); out['lines, the verse, links and the button'] = wrong || 'each line is a place of the count';
  return out;
}
