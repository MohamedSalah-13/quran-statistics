// The page of a root or a word. This runs inside the page, where T holds the page's own functions
export async function checkTerm(T, step) {
  const $ = id => document.getElementById(id), out = {}, mix = (h, x) => (h * 31 + x) % 1000000007, number = t => +t.replace(/[^\d]/g, '');
  // Every root and every spelling, in the order of verify_term.py
  for (const root of [true, false]) for (const bas of [false, true]) {
    step(`pages of every ${root ? 'root' : 'word'}${bas ? ', with the basmala' : ''}`);
    const names = [...new Set((root ? T.roots() : T.spellings()).names)].filter(Boolean).sort(); let h = 0;
    for (const name of names) {
      const d = T.termStats(root, name, bas), place = at => { if (!at) return [0, 0, 0]; const s = T.load('simple')[at[0]]; return [s.n, s.parts[at[1]].a, at[2]]; };
      for (const x of [d.n, d.verses, ...place(d.first), ...place(d.last), d.byPlace[0], ...d.sorts.values()]) h = mix(h, x);
      for (const s of [...d.surah.keys()].sort((a, b) => a - b)) { h = mix(h, s); h = mix(h, d.surah.get(s)); }
      for (const map of [d.root, d.form, d.vowel, d.kind]) for (const text of [...map.keys()].sort()) { for (const c of text) h = mix(h, c.charCodeAt(0)); h = mix(h, map.get(text)); }
    }
    out[`pages of every ${root ? 'root' : 'word'}${bas ? '+basmala' : ''}`] = `${names.length} names, ${h}`;
  }

  const go = hash => { history.replaceState(null, '', '#' + hash); T.follow(); }, close = () => $('closeView').click();
  const line = () => $('line1').textContent, body = () => $('viewBody').textContent, times = t => /: مرة واحدة/.test(t) ? 1 : /: مرتان/.test(t) ? 2 : number((t.split(': ')[1] || '').split(' في ')[0]);
  let wrong = '', opened = 0; const assert = (ok, what) => { if (!ok) wrong ||= `${what} | ${decodeURIComponent(location.hash)} | ${line()}`; };
  // Every button of a page opens a result, or another page, with the number written on it. The filters of the search are left behind
  const sections = () => { const all = new Map(); let name = ''; for (const e of $('viewBody').querySelectorAll('h3, .chips')) if (e.matches('h3')) name = e.textContent; else all.set(name, [...(all.get(name) || []), ...e.children]); return all; };
  for (const [hash, title, count] of [['word=ع ل م&juz=30', 'صفحة الجذر «علم»', 854], ['word=علم&type=noun&surah=2', 'صفحة كلمة «علم»', 60], ['word=ما&place=madani', 'صفحة كلمة «ما»', 1013],
    ['word=رحمة&text=uthmani', 'صفحة كلمة «رحمة»', 34], ['word=و س و س', 'صفحة الجذر «وسوس»', 5], ['word=الله&basmala=1', 'صفحة كلمة «الله»', 2265], ['word=ر ح م&basmala=1&text=uthmani', 'صفحة الجذر «رحم»', 563]]) {
    step('buttons of ' + title);
    const open = () => { go(hash); $('about').click(); };
    open(); assert($('viewer').open && $('viewTitle').textContent === title && number($('viewBody').querySelector('.measures dd').textContent) === count, 'the page ' + title);
    const root = title.includes('الجذر');
    for (const [name, buttons] of sections()) for (let k = 0; k < Math.min(buttons.length, 8); k++) {
      open(); const b = sections().get(name)[k], n = number(b.querySelector('b').textContent), what = `${title}: ${name}: ${b.textContent}`; b.click(); opened++;
      if (name.startsWith('كتابات') || name.startsWith('جذر')) assert($('viewer').open && $('viewTitle').textContent === (name.startsWith('جذر') ? 'صفحة الجذر «' : 'صفحة كلمة «') + b.querySelector('span').textContent + '»', what);
      else {
        assert(!$('viewer').open && times(line()) === n, what);
        assert(!T.st.juz && !T.st.place && (name === 'السور' ? T.st.sel.size === 1 : !T.st.sel.size), what + ' keeps a filter');
      }
      close();
    }
    open(); [...$('viewBody').querySelectorAll('.btn')].find(b => /^عرض آيات/.test(b.textContent)).click(); assert(times(line()) === count && !T.st.sel.size && !T.st.juz, title + ': all its verses');
    // The marked word of the first and the last verse
    open(); for (const mark of $('viewBody').querySelectorAll('.sample mark')) if (!root && !hash.includes('uthmani')) assert(T.bare(mark.textContent) === title.match(/«(.+)»/)[1], title + ' marks ' + mark.textContent);
    assert($('viewBody').querySelectorAll('.sample mark').length === 2, title + ': first and last'); close();
  }
  step('links of the pages');
  const copied = []; navigator.clipboard.writeText = async t => { copied.push(t); };
  for (const [hash, title] of [['word=ع ل م&surah=2', 'صفحة الجذر «علم»'], ['word=من&basmala=1&text=uthmani', 'صفحة كلمة «من»']]) {
    go(hash); $('about').click(); $('shareView').click(); const link = new URL(copied.pop()).hash.slice(1), was = body(); close();
    go(''); go(link); assert($('viewer').open && $('viewTitle').textContent === title && body() === was, `the link ${decodeURIComponent(link)}`);
    assert(link.includes('page=1') && !link.includes('surah'), `the link ${decodeURIComponent(link)} is of the whole Quran`); close(); assert(line().includes(title.match(/«.+»/)[0]), 'its verses under it');
  }
  delete navigator.clipboard.writeText;
  // No page for a letter, a phrase, a part of a word, two words, or a word that does not occur
  for (const hash of ['', 'word=رب العالمين', 'word=كتاب&match=part', 'word=الله&and=رب', 'word=زززز', 'word=رب العالمين&page=1', 'page=1']) { go(hash); assert($('about').hidden && !$('viewer').open, 'a page for ' + (hash || 'a letter')); }
  go('word=الرحمن'); assert(!$('about').hidden && !$('viewer').open, 'a page that nobody asked for');
  // A word of one place, from the window of a pressed word
  go('letter=ث&surah=108'); const p = document.querySelector('.aya p'), r = document.createRange(); r.setStart(p.firstChild, p.firstChild.data.lastIndexOf(' ') + 1); r.setEnd(p.firstChild, p.firstChild.data.length);
  const q = r.getBoundingClientRect(); p.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 }));
  const ways = [...document.querySelectorAll('.peek .way .as-text')]; assert(ways.map(b => b.textContent).join() === 'صفحة الجذر,صفحة الكلمة', 'pages in the window of a word');
  ways[1].click(); assert($('viewTitle').textContent === 'صفحة كلمة «الكوثر»' && body().includes('الموضع الوحيد') && !document.querySelector('.peek'), 'the page of الكوثر'); close();
  go(''); out['buttons and links of the pages'] = wrong || (opened > 100 ? 'each opens the number it shows' : `only ${opened} buttons`);
  return out;
}
