// What stands with the result in its verses. This runs inside the page, where T holds the page's own functions
export async function checkCompany(T, LINKS, step) {
  const $ = id => document.getElementById(id), out = {}, mix = (h, x) => (h * 31 + x) % 1000000007;
  const go = hash => { history.replaceState(null, '', '#' + hash); T.follow(); }, close = () => $('closeView').click();
  const choices = q => ({ unit: q.get('near') === 'roots' ? 'root' : 'word', order: { after: 'first', before: 'second' }[q.get('side')] || '', gap: q.has('within') ? +q.get('within') : -1 });
  let wrong = '', opened = 0; const assert = (ok, what) => { if (!ok) wrong ||= `${what} | ${decodeURIComponent(location.hash)} | ${$('line1').textContent}`; };
  // Every row of each link, in the order of verify_company.py. The link opens the window with its choices
  for (const link of LINKS) {
    step('company, ' + link);
    go(link); const q = new URLSearchParams(link), { unit, order, gap } = choices(q), { verses, rows } = T.company(T.word(), unit, order, gap); let h = 0;
    for (const [name, v, n] of rows) { for (const c of name) h = mix(h, c.codePointAt(0)); h = mix(h, v); h = mix(h, n); }
    out['company, ' + link] = `${verses} verses, ${rows.length} rows, ${h}`;
    assert($('viewer').open && $('viewTitle').textContent === 'ما يجتمع مع ' + T.label(T.word()) && $('nearUnit').value === unit && $('nearSide').value === order && $('nearGap').value === (gap < 0 ? '' : String(gap)), 'the window of the link');
    const shown = [...document.querySelectorAll('#viewBody .terms tbody tr')].map(r => [...r.cells].map(c => c.textContent).join(' '));
    const tools = unit === 'word' && !$('nearTools').checked ? T.roots().tools : new Set();
    assert(shown.join('|') === rows.filter(([x]) => !tools.has(x)).slice(0, 30).map(([x, v, n]) => `${x} ${v.toLocaleString('en')} ${n.toLocaleString('en')}`).join('|'), 'the rows shown');
  }
  // The first rows open the two words with the numbers on them, keeping the scope
  for (const link of LINKS.slice(0, 4)) {
    step('company, the rows of ' + link);
    const q = new URLSearchParams(link), { order, gap } = choices(q);
    for (let k = 0; k < 3; k++) {
      go(link); $('nearTools').checked = true; $('nearTools').onchange();
      const row = document.querySelectorAll('#viewBody .terms tbody tr')[k]; if (!row) break;
      const [name, v, n] = [...row.cells].map(c => c.textContent), scope = [T.st.juz, T.st.place, [...T.st.sel].join()];
      row.querySelector('button').click(); opened++;
      const hits = T.hits().filter(h => h.p.a), places = hits.reduce((x, h) => x + h.to.length, 0);
      assert(!$('viewer').open && T.st.terms[1].x && hits.length === +v.replace(/,/g, '') && places === +n.replace(/,/g, '') && T.st.order === order && T.st.gap === gap, `${link}: ${name} ${v} ${n} opens ${hits.length} ${places}`);
      assert(String([T.st.juz, T.st.place, [...T.st.sel].join()]) === String(scope) && new URLSearchParams(location.hash.slice(1)).get('and') === (T.st.terms[1].how === 'root' ? [...name].join(' ') : name), `${link}: ${name} keeps the scope and the link`);
    }
  }
  // The copied link opens the same window
  step('company, links and the button');
  const copied = []; navigator.clipboard.writeText = async t => { copied.push(t); };
  for (const hash of ['word=الصلاة', 'word=ر ح م&juz=30&text=uthmani']) {
    go(hash); $('company').click(); $('nearUnit').value = 'word'; $('nearSide').value = 'first'; $('nearGap').value = '2'; $('nearTools').checked = true; $('nearUnit').onchange();
    const was = $('viewBody').textContent; $('shareView').click(); const link = new URL(copied.pop()).hash.slice(1); close();
    go(''); go(link); assert($('viewer').open && $('viewBody').textContent === was && /near=words&side=after&within=2&tools=1/.test(link), 'the copied link ' + decodeURIComponent(link)); close();
  }
  delete navigator.clipboard.writeText;
  // Only a word, a phrase or a root with verses in the scope has the button, and a link opens the window only then
  for (const [hash, on] of [['', false], ['word=الصلاة', true], ['word=ر ح م&verb=past', true], ['word=الصلاة&and=الزكاة', false], ['word=زززز', false], ['word=الصلاة&surah=1', false], ['word=الرحيم&basmala=1&surah=108', false], ['letter=ق&near=roots', false], ['word=الصلاة&and=الزكاة&near=roots', false]]) {
    go(hash); assert($('company').hidden === !on && !$('viewer').open, 'the button for ' + (hash || 'a letter'));
    if (on) { $('company').click(); assert($('viewer').open && $('viewTitle').textContent === $('company').textContent, 'the button opens ' + hash); close(); }
  }
  go(''); out['company, buttons and links'] = wrong || (opened >= 10 ? 'each row opens the two words with its numbers' : `only ${opened} rows`);
  return out;
}
