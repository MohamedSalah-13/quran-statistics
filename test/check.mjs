// Compares the numbers the page shows with independent counts by the Python scripts: node test/check.mjs
// With --excel it downloads the workbooks and reads them too. With --only=verbs,search it runs these parts of the page alone, see PARTS below
// Needs Python 3 and Chrome, Chromium or Edge. Set BROWSER or PYTHON to a path if they are not found.
// GitHub runs it on every push, see .github/workflows/check.yml
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser, flags, watch } from '../build/browser.mjs';
import { checkOverview, checkTabs, checkViews } from './page/check_overview.mjs';
import { checkSearch } from './page/check_search.mjs';
import { checkVerbs } from './page/check_verbs.mjs';
import { checkExplain } from './page/check_explain.mjs';
import { checkTerm } from './page/check_term.mjs';
import { checkCompany } from './page/check_company.mjs';
import { checkLines } from './page/check_lines.mjs';
import { checkTerms } from './page/check_terms.mjs';
import { checkLemmas } from './page/check_lemmas.mjs';
import { offline, should, wrongFiles } from './page/check_app.mjs';
import { highContrast, seen } from './page/check_contrast.mjs';
import { checkPages } from './page/check_pages.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), windows = process.platform === 'win32';
const PART_NAMES = ['counts', 'verbs', 'windows', 'search', 'overview', 'terms'];
const only = process.argv.find(arg => arg.startsWith('--only='))?.slice(7).split(','), unknown = only?.filter(part => !PART_NAMES.includes(part));
if (unknown?.length) throw new Error(`no part named ${unknown.join(', ')}. The parts are ${PART_NAMES.join(', ')}`);
const results = [];
const compare = (what, got, expected) => {
  const ok = String(got) === String(expected);
  results.push(ok);
  console.log(`${ok ? 'ok    ' : 'FAILED'} ${what}${ok ? '' : `: the page has ${got}, expected ${expected}`}`);
};

// 1. The sources are the files as published, and the page was built from them
const SOURCES = {
  'source-text/quran-simple.txt': 'f3268cfe7a400add8a8024fe23368d66f58cc8baa51773fe94e323625c66344b',
  'source-text/quran-uthmani.txt': 'bf4f57b968d03f4131c070b1e285da9be0e0a108a21c910e872801ca273312c8',
  'source-text/quranic-corpus-morphology-0.4.txt': '910b721a8f04f4334ac5d4c62b19e858f5d720c525bb975f2e750ea2c6bb532d',
  'source-font/ScheherazadeNew-Regular.woff2': 'fd12c322cd8a0033d5c30b0a9fc0432e1d51288cd065f3f04a85a7974f1de3b7',
  'source-font/OFL.txt': '43a9d664d0d2551f5f446bfa9b7c50416e0bf0966ccfb830c7f2356ca9db6328',
};
for (const [name, sum] of Object.entries(SOURCES)) compare(name, createHash('sha256').update(readFileSync(join(root, name))).digest('hex'), sum);
let built = 'up to date';
try { execFileSync(process.execPath, [join(root, 'build/build.mjs'), '--check'], { stdio: 'pipe' }); } catch (e) { built = String(e.stderr).match(/Error: (.*)/)?.[1] || String(e); }
compare('index.html', built, 'up to date');

// 2. The same numbers, counted by Python from the sources alone
const python = (script, ...args) => execFileSync(process.env.PYTHON || (windows ? 'python' : 'python3'), ['-I', join(root, 'test/reference', script), ...args], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
const WORDS = ['رحمة', 'الدنيا', 'الآخرة', 'الله', 'قال', 'الصلاة', 'رب العالمين', 'يا أيها'];
// Two terms in one verse, as verify_pairs.py reads them: a root after root:, its verbs after all: or a tense, its nouns after noun:, the nouns or particles of one spelling after wnoun: or wparticle:, a part of a word after part:,
// a lemma after lemma:, or its words of one sort after lemma. and the sort. After / a person, gender and number, such as present/1P:علم, and w/ before a word of one of them
const PAIRS = ['الصلاة+الزكاة', 'الصلاة+root:زكو', 'root:زكو+root:صلو', 'رحمة+root:رحم', 'root:رحم+رحمة', 'رب العالمين+الله', 'part:كتاب+part:حكم', 'الله+الله', 'يا أيها+root:أمن', 'الله+الرحيم',
  'past:أمن+past:عمل', 'noun:علم+noun:كتب', 'wparticle:ما+wnoun:ما', 'الله+wnoun:من', 'root:علم+all:علم', 'الله+command:قول', 'root:صلو|root:زكو-root:أمن', 'الصلاة+lemma:زَكَوٰة', 'present/1P:علم+الله', 'الله+root/F:قول',
  // With an order after @, then the most words between the two: a word with itself, no word between, the same pair turned round, a word that is two in the simple text
  'part:غفور+part:رحيم@first,0', 'الله+الله@first,3', 'يا أيها+root:أمن@first,1'];
// More of them, for which the verses and the marked words are compared, without going through the filters: the same pair turned round, no verse at all,
// a phrase beside a word of its own, two phrases. Going through the filters takes most of the time of this check
const NEAR = ['الصلاة+الزكاة@first,1', 'الصلاة+الزكاة@second,', 'part:رحيم+part:غفور@second,0', 'part:غفور+part:رحيم@second,0', 'الله+الله@,0', 'رب العالمين+الله@,0', 'رب العالمين+العالمين@,5',
  'الحمد لله+رب العالمين@first,0', 'past:أمن+past:عمل@first,0', 'root:صلو+root:زكو@,2', 'الله+wnoun:من@second,10',
  // More terms, or two joined otherwise: after + a term in the verse too, after | one in place of the first, after - one that is not in the verse.
  // A word three times, a term that is never there, a word that is two in the simple text, two phrases, the roots of two words in place of each other
  'الصلاة+الزكاة-root:حجج', 'رحمة|مغفرة', 'رحمة|مغفرة+الله', 'الصلاة+الزكاة+الله', 'الله+الله+الله', 'الله-الله', 'الصلاة-زززز',
  'يا أيها+root:أمن-الله', 'رب العالمين|الحمد لله', 'part:كتاب-part:حكم', 'root:رحم|root:غفر-part:عذاب+الله',
  // Two lemmas of the same letters in place of each other, and the present tense of a lemma right before a word
  'lemma:مُلْك|lemma:مَلِك-الله', 'lemma.present:قَالَ+الله@first,0',
  // A word of one number in place of the words of a lemma of another, and the verbs of one person right before a word
  'w/D:جنتان|lemma.noun/P:جَنَّة', 'past/1S:قول+الله@first,0'];
const expected = new Map();
const overview = JSON.parse(python('verify_overview.py')[0]);
expected.set('scopes and verse lengths', 580);
expected.set('partial and full vowel searches', 18);
expected.set('profiles and comparisons', 'ok');
expected.set('saved searches and history', 'ok');
expected.set('chart table and reading preferences', 'ok');
expected.set('two open tabs', 'each keeps what the other saved');
const spellings = JSON.parse(python('verify_spellings.py')[0]);
expected.set('ambiguous spellings', 45);
expected.set('spelling controls and links', 'ok');
expected.set('exact Uthmani search', 'each verse is joined once');
expected.set('Arabic and Persian digits', 'ok');
for (const kind of ['simple', 'uthmani']) {
  const lines = python('verify_counts.py', join(root, 'source-text', 'quran-' + kind + '.txt'));
  if (lines.length !== 4) throw new Error('missing letter checks for ' + kind);
  for (const line of lines) {
    const [, key, hash] = line.match(/^([^:]+): (\d+) total/);
    expected.set(kind + ' ' + key, hash);
  }
}
// Keep the ordinary check dependency-free. CI always requests the workbook checks.
const workbooks = process.argv.includes('--excel') ? [
  'word=رحمة&mode=exact', 'word=ر+ح+م&text=uthmani', 'word=الصلاة&and=الزكاة',
  'word=الصلاة&and=الزكاة&andmatch=root', 'letter=ب&surah=1',
  'word=الله&with=الرحيم&withmode=exact&surah=2', 'word=صلوة&mode=uthmani&text=uthmani',
  'word=رحمه&mode=flexible', 'word=مُلْك&mode=marked', 'word=مَلِكِ&mode=vocalized',
  'word=ع+ل+م&verb=past&text=uthmani', 'word=ع+ل+م&verb=present&with=ق+و+ل&text=uthmani', 'word=الله&and=ق+و+ل&andverb=command',
  'word=ع+ل+م&type=noun&text=uthmani', 'word=ما&type=particle&with=من', 'word=علم&verb=past', 'word=ما&type=noun&and=ما&andtype=particle&juz=2',
  'word=غفور&match=part&and=رحيم&andmatch=part&order=first&gap=0', 'word=الله&and=الله&order=second&gap=3&surah=2-3&basmala=1&text=uthmani', 'word=ص+ل+و&and=ز+ك+و&gap=2',
  'word=كتاب&match=lemma&text=uthmani', 'word=قال&match=lemma&verb=present&juz=1', 'word=الصلاة&and=زكاة&andmatch=lemma', 'word=ملك&match=lemma&and=مَلِك&andmatch=lemma&andop=or&and3=الله&and3op=not',
  'word=ع+ل+م&verb=present&person=first&number=plural', 'word=جنة&match=lemma&number=plural&text=uthmani', 'word=هم&number=singular', 'word=ق+و+ل&gender=feminine&and=الله',
  'word=الصلاة&and=الزكاة&and3=ح+ج+ج&and3match=root&and3op=not', 'word=رحمة&and=مغفرة&andop=or&and3=الله&text=uthmani', 'word=ر+ح+م&and=غ+ف+ر&andmatch=root&andop=or&and3=عذاب&and3match=part&and3op=not&and4=الله&juz=2&basmala=1',
  // Four words shown, then five: the widest sheets, with 12 columns and 14
  'word=الله&and=من&and3=في&and4=على', 'word=رحمة&and=مغفرة&andop=or&and3=عذاب&and3op=or&and4=نعمة&and4op=or&and5=الله&text=uthmani',
] : [];
for (const line of python('verify_filters.py')) expected.set('letters, ' + line.split(':')[0], line.match(/: (\d+)/)[1]);
for (const line of python('verify_press.py')) expected.set('root of every pressed word, ' + line.split(':')[0], line.match(/: (\d+)/)[1]);
for (const line of python('verify_top.py')) expected.set('most frequent, ' + line.split(':')[0], line.split(': ')[1]);
const [, perSurah, places] = python('verify_roots.py')[0].match(/surah counts (\d+) \| places (\d+)/);
expected.set('roots, count in each surah', perSurah).set('roots, shaded words in the Uthmani text', places);
for (const line of python('verify_words.py', ...WORDS)) {
  const m = /^(.+): exact whole (\S+) part (\S+) #(\d+)/.exec(line);
  if (m) expected.set(`word ${m[1]}`, m.slice(2).join(' '));
}
for (const line of python('verify_pairs.py', ...PAIRS)) expected.set('together, ' + line.split(': ')[0], line.split(': ')[1]);
for (const line of python('verify_pairs.py', ...NEAR)) expected.set('together, ' + line.split(': ')[0], line.split(': ')[1].replace(/ scopes \d+,/, ''));
{
  const [any, near] = python('verify_pairs.py').map(line => line.match(/: (\d+)/)[1]);
  expected.set('together, every pair of the most frequent roots', any).set('together, every root before every root within 3 words', near);
}
expected.set('together, the order and the distance', 'either order makes any order, and a wider distance loses no verse');
expected.set('together, choosing the order and the distance', 'the same as the link, and gone with the second word');

// The rules written for the readers, and the verbs that the page does not show yet. A change here needs a new version in METHODOLOGY.ar.md
compare('tables of the methodology', python('verify_methodology.py').join(), '73 rows right');
const [verbs, knows, verbPlaces, verbRoots] = python('verify_verbs.py');
compare('verbs in the corpus', verbs, 'verbs: 19356 in 5551 verses | PERF 9150 IMPF 8330 IMPV 1876 PASS 1140');
compare('verbs of the root علم', knows, 'علم: PERF 60 in 57 verses | IMPF 334 in 294 verses | IMPV 31 in 30 verses');
compare('known verbs and their words in both texts', verbPlaces, 'known verbs: 11 of 11 right | places 889833571');
// Nouns, verbs and particles: of every word and every root, then of these words, as verify_classes.py reads them
const SORTED = ['ما', 'وما', 'من', 'ومن', 'إن', 'إلا', 'علم', 'خلق', 'قبل', 'كيف', 'أين', 'لما', 'إذا', 'أم', 'نعم', 'هل', 'مع', 'أنى', 'الله', 'part:علم', 'part:ما', 'part:حب', 'part:من', 'uthmani:ما', 'uthmani:مما', 'uthmani:يأيها', 'uthmani:صلوة'];
const [everyClass, ...rest] = python('verify_classes.py').reverse();
compare('words of each class', rest[rest.length - 1], '77800 words | اسم 41107 | فعل 19352 | حرف 17051 | اسم + حرف 256 | حروف مقطعة 30 | اسم + فعل 4');
expected.set('class of every word', everyClass.match(/word (\d+)/)[1]).set('nouns and particles of every root', everyClass.match(/every root (\d+)/)[1])
  .set('person, gender and number of every root', everyClass.match(/and number (\d+)/)[1]);
for (const line of python('verify_classes.py', ...SORTED)) expected.set('sorted, ' + line.split(': ')[0], line.split(': ')[1]);
// Person, gender and number: of these words, alone, together, and with each sort. Two nouns in one word, a verb and a noun in one word, the vocative
const FEATURED = ['part:علم', 'part:قال', 'part:كان', 'part:جنت', 'هم', 'أنتم', 'ابن', 'بئسما', 'uthmani:يبنؤم', 'part:ما', 'الذين', 'uthmani:يأيها'];
// The same choices as FEATURES in verify_classes.py, in the same order
const FEATURES = '1 2 3 M F S D P MS FS MD FD MP FP 1S 1P 2MS 2FS 2MP 2FP 2D 3MS 3FS 3MP 3FP 3MD 3FD'.split(' ');
for (const line of python('verify_classes.py', '--features', ...FEATURED)) expected.set('by person, gender and number, ' + line.split(': ')[0], line.split(': ')[1]);
// The numbers in the window that explains a result, for these links
const EXPLAINED = ['', 'letter=ا', 'letter=ا&text=uthmani&hamza=apart&juz=30&basmala=1', 'letter=ء&text=uthmani', 'letter=ء&hamza=apart&surah=2-4.7', 'letter=ض&surah=1',
  'word=الله', 'word=الله&basmala=1', 'word=الله&text=uthmani&surah=58', 'word=كتاب&match=part&juz=1', 'word=رب العالمين&basmala=1', 'word=بسم الله الرحمن الرحيم&basmala=1&surah=2', 'word=ما&type=particle&juz=2', 'word=من&type=noun&place=makki',
  'word=ر ح م&basmala=1', 'word=ع م ل&verb=past&place=madani', 'word=علم&verb=past', 'word=الصلاة&and=الزكاة', 'word=الله&and=ق و ل&andverb=command&juz=3', 'word=الله&and=الرحيم&basmala=1',
  'word=الصلاة&and=الزكاة&order=first&gap=1&juz=1', 'word=الله&and=الله&order=second&gap=3&basmala=1', 'word=الله&and=ر ح م&gap=0&basmala=1&place=makki',
  'word=الصلاة&and=الزكاة&and3=ح ج ج&and3match=root&and3op=not&juz=10', 'word=رحمة&and=مغفرة&andop=or&and3=الله&basmala=1', 'word=الصلاة&and=الزكاة&andop=not&place=madani',
  'word=كتاب&match=lemma&surah=2', 'word=قال&match=lemma&verb=present&juz=1', 'word=الصلاة&and=زكاة&andmatch=lemma&basmala=1',
  'word=ع ل م&verb=present&person=first&number=plural', 'word=جنة&match=lemma&number=dual&place=madani', 'word=ابن&person=second', 'word=الله&and=ق و ل&andperson=third&andgender=feminine&juz=3'];
const [rulesVersion, ...behind] = python('verify_explain.py', ...EXPLAINED);
for (const line of behind) { const [link, numbers] = line.split(' => '); expected.set('explained, ' + link.trim(), numbers); }
expected.set('explained shares', 'the same as the line of the result').set('rules in the explanation', 'each result names its own')
  .set('version of the methodology on the page', rulesVersion + ' https://github.com/MohamedSalah-13/quran-statistics/blob/main/METHODOLOGY.ar.md');
// The page of every root and every word
for (const line of python('verify_term.py')) expected.set('pages of every ' + line.split(': ')[0], line.split(': ')[1]);
expected.set('buttons and links of the pages', 'each opens the number it shows');
// What stands with the result in its verses: a word, a root, a phrase, a part of a word, the verbs of a root, the particles of a word, under each filter
const COMPANY = ['word=الصلاة&near=roots', 'word=ر ح م&near=words&side=after&within=0', 'word=رب العالمين&near=words&within=3', 'word=الله&near=words&side=before&within=0&basmala=1',
  'word=الصلاة&near=words', 'word=الله&near=roots&place=madani', 'word=كتاب&match=part&near=roots&side=after&juz=2', 'word=ع ل م&verb=past&near=words&within=5&surah=2-9',
  'word=ما&type=particle&near=roots&side=before&within=1', 'word=الله&near=words&text=uthmani&surah=58'];
for (const line of python('verify_company.py', ...COMPANY)) expected.set('company, ' + line.split(': ')[0], line.split(': ')[1]);
expected.set('company, buttons and links', 'each row opens the two words with its numbers');
// Every place in a line: a word, a phrase, a root with the basmalas, a part of a word, the verbs of a root, the particles of a word, both texts
const LINES = ['word=الصلاة&lines=after', 'word=رب العالمين&lines=before', 'word=ر ح م&juz=30&basmala=1&lines=mushaf', 'word=الله&lines=after',
  'word=يا أيها&text=uthmani&lines=before', 'word=أيها&text=uthmani&surah=2-9&lines=after', 'word=كتاب&match=part&surah=2-9&lines=after',
  'word=ع ل م&verb=past&lines=before', 'word=ما&type=particle&place=madani&lines=after'];
for (const line of python('verify_lines.py', ...LINES)) expected.set('lines, ' + line.split(': ')[0], line.split(': ')[1]);
expected.set('lines, the verse, links and the button', 'each line is a place of the count');
// The lemma of every word, then the lemma that the page chooses for each of these words: one of several lemmas of the letters, the second of two
// of one name, a word of two lemmas, a name that is two words in the simple text, a part of a word, a lemma written with its marks, a pronoun and a phrase
const LEMMAS = ['ملك', 'كتاب', 'الكتاب', 'عاد', 'صالح', 'الله', 'قال', 'مما', 'عما', 'علم', 'رحمة', 'ياسين', 'أيها', 'ستغفر', 'مُلْك', 'صَٰلِح٢', 'هو', 'يا أيها'];
{
  const [totals, sums] = python('verify_lemmas.py');
  expected.set('lemmas, totals', totals).set('lemmas, the lemma of every word', sums.match(/word (\d+)/)[1]).set('lemmas, every lemma in each surah', sums.match(/surah (\d+)/)[1]);
  for (const line of python('verify_lemmas.py', ...LEMMAS)) expected.set('lemmas, ' + line.split(': ')[0], line.split(': ')[1]);
  expected.set('lemmas, buttons and links', 'each way opens its lemma and stays in the link');
}
expected.set('more terms, the verses of each join', 'or, without and in any order agree').set('more terms, typing and links', 'the link, the history and the colours follow each word');
// What the page itself reads from its index of word types
const [everyKind, ...kindNames] = python('verify_kinds.py');
for (const line of kindNames.slice(0, 2)) expected.set('type shown for every word, ' + line.split(':')[0], line.match(/names (\d+)/)[1]);
compare('words of a known type', kindNames[2], 'known words: 25 of 25 right | wider names: 56');
expected.set('type of every word', everyKind).set('page, verbs of the root علم', knows).set('page, place of every verb', verbPlaces.match(/places (\d+)/)[1])
  .set('verbs of every root in each surah', verbRoots.match(/\d+/)[0]).set('verb buttons, links and saved results', 'ok').set('person, gender and number buttons and links', 'ok');

// 3. What the page shows. This runs inside the page; T holds the page's own functions.
// step() tells the check what the page is doing, so a page that stops answering says where it stopped
async function inside(T, WORDS, PAIRS, NEAR, SORTED, FEATURED, FEATURES, step) {
  const $ = id => document.getElementById(id), out = {}, mix = (h, x) => (h * 31 + x) % 1000000007, number = t => +t.replace(/[^\d]/g, '');
  const keys = [...document.querySelectorAll('.key')], places = [...document.querySelectorAll('[data-place]')];
  const go = hash => new Promise(done => { const was = location.href; addEventListener('hashchange', () => done(), { once: true }); location.hash = hash; if (location.href === was) done(); });
  const verses = () => { const t = $('line1').textContent, m = t.match(/في ([\d,]+) آي/); return m ? number(m[1]) : /آية واحدة/.test(t) ? 1 : /آيتين/.test(t) ? 2 : 0; };
  const basmala = on => { if ($('bas').checked !== on) $('bas').click(); };
  for (const kind of ['simple', 'uthmani']) for (const bas of [false, true]) {
    step(`letters, ${kind}${bas ? '+basmala' : ''}`); $(kind).click(); basmala(bas); let h = 0;
    for (let j = 0; j <= 30; j++) {
      $('juz').value = j; $('juz').onchange();
      for (const p of places) { p.click(); for (const x of [...keys.map(k => number(k.title)), verses()]) h = mix(h, x); }
      places[0].click();
    }
    out[`letters, ${kind}${bas ? '+basmala' : ''}`] = h;
  }
  basmala(false); $('simple').click(); $('all').click();

  for (const q of WORDS) {
    step('word ' + q);
    const w = T.search(q), real = (found, s, i) => found[s][i].length * (i || s === 0 || s === 8 ? 1 : 0);
    const sum = r => { let n = 0, v = 0; r.found.forEach((list, s) => list.forEach((x, i) => { const k = real(r.found, s, i); n += k; v += k > 0; })); return n + '/' + v; };
    let h = 0; w.whole.found.forEach((list, s) => { h = mix(h, list.reduce((n, x, i) => n + real(w.whole.found, s, i), 0)); });
    out['word ' + q] = [sum(w.whole), sum(w.part), h].join(' ');
  }

  // Two terms in one verse: the link, every filter, and the colour under each word of each verse
  // The first term is word=, the second and=, then and3= and so on. After + a term is in the verse too, after | it may stand in place of the first, after - it is not in the verse
  const link = pair => {
    const [terms, limit = ','] = pair.split('@'), parts = terms.split(/([+|-])/);
    return parts.filter((_, k) => k % 2 === 0).map((t, k) => {
      const sign = k ? parts[2 * k - 1] : '', name = k === 0 ? 'word' : k === 1 ? 'and' : 'and' + (k + 1);
      // A lemma of one sort is lemma. and the sort, such as lemma.present:قَالَ. After / the person, gender and number, such as present/1P:علم, and w/ for a word of one of them
      const [, kinds = '', text] = /^(?:([\w./]+):)?(.+)$/.exec(t), [kind, feature = ''] = kinds.split('/'), [how, ofLemma] = kind.split('.'), word = /^w(noun|particle)?$/.exec(how);
      const verb = how && !['root', 'part', 'lemma', 'w'].includes(how) || ofLemma, sort = ofLemma || (word ? word[1] : how), match = word ? '' : ofLemma ? 'lemma' : verb ? 'root' : how;
      const features = [...feature].map(c => `&${k ? name : ''}${{ 1: 'person=first', 2: 'person=second', 3: 'person=third', M: 'gender=masculine', F: 'gender=feminine', S: 'number=singular', D: 'number=dual', P: 'number=plural' }[c]}`).join('');
      return `${name}=${text}${match ? `&${k ? name + 'match' : 'match'}=${match}` : ''}${verb ? `&${k ? name : ''}${/noun|particle/.test(sort) ? 'type' : 'verb'}=${sort}` : ''}${features}${{ '|': `&${name}op=or`, '-': `&${name}op=not` }[sign] || ''}`;
    }).join('&') + limit.split(',').map((x, k) => x && `&${k ? 'gap' : 'order'}=${x}`).join('');
  };
  const colours = () => {
    while (!$('more').hidden) $('more').click();
    let h = 0, name = '';
    for (const row of document.querySelectorAll('#ayat > *')) {
      if (row.matches('.surah')) { name = row.firstChild.data; continue; }
      const p = row.querySelector('p'), t = p.firstChild, r = document.createRange(), verse = row.querySelector('b').textContent.replace('البسملة', '0');
      const washes = [...p.querySelectorAll('.wash')].map(e => [e.classList.contains('two') ? 2 : 1, e.getBoundingClientRect()]); let pos = 0;
      t.data.split(' ').forEach((w, i) => {
        r.setStart(t, pos); r.setEnd(t, pos + w.length); pos += w.length + 1;
        const q = [...r.getClientRects()].find(q => q.width >= 1), x = q.left + q.width / 2;
        const k = new Set(washes.filter(([, b]) => b.left < x && x < b.right && Math.abs(b.bottom - q.bottom) < 1).map(([c]) => c));
        if (k.size) for (const v of [T.surahs().find(s => 'سورة ' + s.name === name).n, number(verse), i, [...k].reduce((a, b) => a + b)]) h = mix(h, v);
      });
    }
    return h;
  };
  for (const pair of [...PAIRS, ...NEAR]) {
    const marks = []; let n = 0, scopes = 0, told = '';
    for (const kind of ['simple', 'uthmani']) {
      step(`together, ${pair}, ${kind}`);
      await go('x=0'); await go(`${link(pair)}&basmala=1${kind === 'uthmani' ? '&text=uthmani' : ''}`);
      n = verses(); marks.push(colours());
    }
    $('simple').click();
    if (NEAR.includes(pair)) { out['together, ' + pair] = `${n} verses, words ${marks.join(' ')}`; continue; }
    // Under a filter the numbers beside the surahs add up to the result, and the line below it names the number in the whole Quran
    const beside = () => [...document.querySelectorAll('#list .num:last-child')].map(e => number(e.textContent));
    const add = (x, filter) => {
      scopes = mix(scopes, x); if (!filter) return;
      const all = $('line2').textContent.match(/من ([\d,]+) آي/), sum = beside().reduce((a, b) => a + b);
      if (sum !== x) told ||= `, ${filter} has ${x} but ${sum} beside the surahs`;
      if (x && n > 2 && number(all?.[1] ?? '') !== n) told ||= `, ${filter} says ${$('line2').textContent}`;
    };
    for (const x of beside()) add(x);
    for (let j = 1; j <= 30; j++) { $('juz').value = j; $('juz').onchange(); add(verses(), 'juz ' + j); } $('all').click();
    for (const p of places.slice(1)) { p.click(); for (const j of [0, 1, 30]) { $('juz').value = j; $('juz').onchange(); add(verses(), `juz ${j} ${p.textContent}`); } $('all').click(); }
    out['together, ' + pair] = `${n} verses, scopes ${scopes}, words ${marks.join(' ')}${told}`;
  }
  basmala(false);
  {
    step('together, every pair of the most frequent roots');
    const roots = T.ranking('root', false, T.surahs()).slice(0, 60).map(([name]) => T.search([...name].join(' '), 'root', 'auto', '', '')); let h = 0;
    roots.forEach((x, i) => roots.slice(i + 1).forEach(y => { h = mix(h, T.together(x, y, '', -1).n); }));
    for (const x of roots) h = mix(h, T.together(x, x, '', -1).n);
    out['together, every pair of the most frequent roots'] = h;
    step('together, every root before every root within 3 words'); h = 0;
    for (const x of roots) for (const y of roots) h = mix(h, T.together(x, y, 'first', 3).n);
    out['together, every root before every root within 3 words'] = h;
  }
  // Turning the pair round with its order changes no verse, the two orders make up any order, and a wider distance loses none.
  // A term found in the Uthmani text is measured in the words of the simple text like any other
  {
    step('together, the order and the distance');
    const find = (q, mode = 'auto') => T.search(q, 'whole', mode, '', ''), terms = ['الله', 'ر ح م', 'قال', 'من', 'رب العالمين', 'الذين', 'يا أيها'].map(q => find(q)); let off = '';
    const set = d => { const v = new Set(); d.found.forEach((list, s) => list.forEach((on, i) => { if (on) v.add(s * 1000 + i); })); return v; };
    const same = (a, b) => a.size === b.size && [...a].every(x => b.has(x)), name = x => x.q;
    for (const x of terms) for (const y of terms) {
      let narrower = new Set();
      for (const gap of [0, 1, 2, 3, 4, 5, 10, 20, -1]) {
        const first = set(T.together(x, y, 'first', gap)), second = set(T.together(x, y, 'second', gap)), any = set(T.together(x, y, '', gap));
        if (!same(first, set(T.together(y, x, 'second', gap)))) off ||= `${name(x)} before ${name(y)} within ${gap} is not ${name(y)} after ${name(x)}`;
        if (!same(new Set([...first, ...second]), any)) off ||= `the two orders of ${name(x)} and ${name(y)} within ${gap} have ${first.size} and ${second.size} verses, any order ${any.size}`;
        if (![...narrower].every(v => any.has(v))) off ||= `${name(x)} and ${name(y)} lose a verse at the distance ${gap}`;
        narrower = any;
      }
    }
    for (const gap of [0, 1, 5, -1]) for (const order of ['first', 'second', '']) {
      const simple = set(T.together(find('يا أيها'), find('آمنوا'), order, gap)), uthmani = set(T.together(find('يأيها', 'uthmani'), find('ءامنوا', 'uthmani'), order, gap));
      if (order !== 'second' && gap && !simple.size || !same(simple, uthmani)) off ||= `يا أيها and آمنوا, ${order} within ${gap}: ${simple.size} verses in the simple text, ${uthmani.size} in the Uthmani`;
    }
    out['together, the order and the distance'] = off || 'either order makes any order, and a wider distance loses no verse';
  }
  // Every button of the two rows opens a result with the number written on it
  {
    let off = '';
    for (const scope of ['', '&place=madani&text=uthmani']) for (const id of ['whole', 'part', 'root', 'whole2', 'part2', 'root2']) {
      step(`together, the button ${id}`);
      await go('x=0'); await go('word=رحمة&and=كتاب&andmatch=part' + scope);
      const t = $(id).textContent, n = /آية واحدة/.test(t) ? 1 : /آيتان/.test(t) ? 2 : number(t.split(': ')[1]); $(id).click();
      if (verses() !== n || $(id).getAttribute('aria-pressed') !== 'true') off ||= `${t} opens ${$('line1').textContent}`;
    }
    out['together, the buttons of both words'] = off || 'all open the number they show';
  }
  // The same result by typing, and the first word alone again when the second goes
  {
    step('together, typing the second word');
    const state = () => decodeURIComponent(location.hash) + ' ' + $('line1').textContent, seen = [], see = () => seen.push(state()); let gone = '';
    const type = (id, text) => { $(id).value = text; if (id === 'word') $('ask').onsubmit(new Event('submit')); else $(id).onkeydown(new KeyboardEvent('keydown', { key: 'Enter' })); };
    await go('x=0'); type('word', 'الصلاة'); see(); type('also', 'الزكاة'); see(); $('root2').click(); see(); $('root').click(); see();
    for (const hash of ['word=الصلاة', 'word=الصلاة&and=الزكاة', 'word=الصلاة&and=الزكاة&andmatch=root', 'word=الصلاة&match=root&and=الزكاة&andmatch=root']) { await go('x=0'); await go(hash); const typed = seen.shift(); if (state() !== typed || !typed.startsWith(`#${hash} `)) gone ||= `typing ${hash} shows ${typed}`; }
    const alone = async (what, hash, act) => { await go('x=0'); await go('word=الصلاة&and=الزكاة&andmatch=root'); await act(); const got = state(); await go('x=0'); await go(hash); if (got !== state() || /معًا/.test(got)) gone ||= `${what} leaves ${got}`; };
    await alone('removing the second word', 'word=الصلاة', () => $('alone').click());
    await alone('emptying the second word', 'word=الصلاة', () => type('also', ''));
    await alone('emptying the first word', '', () => type('word', ''));
    await alone('a letter', 'letter=ق', () => keys.find(k => k.lastChild.textContent === 'ق').click());
    await alone('a root of the most frequent list', 'word=ق و ل', () => { if ($('topRoot').getAttribute('aria-pressed') !== 'true') $('topRoot').click(); document.querySelector('.rank[data-name=قول]').click(); });
    out['together, typing the second word'] = gone || 'the same as the link, and the first word alone without it';
    // The two lists under the second word do what their links do, name the two words, and do not outlive the second word
    step('together, choosing the order and the distance'); gone = '';
    const choose = (id, value) => { $(id).value = value; $(id).onchange(); }, pair = 'word=غفور&match=part&and=رحيم&andmatch=part';
    for (const [order, gap, n] of [['second', '0', 1], ['first', '0', 71], ['', '0', 72], ['first', '', 71], ['second', '', 1], ['', '', 72]]) {
      await go('x=0'); await go(pair); choose('order', order); choose('gap', gap); const chosen = state(), hash = pair + (order && '&order=' + order) + (gap && '&gap=' + gap);
      await go('x=0'); await go(hash); if (state() !== chosen || !chosen.startsWith(`#${hash} `) || verses() !== n || $('order').value !== order || $('gap').value !== gap) gone ||= `choosing ${order} ${gap} shows ${chosen}`;
      if ($('nearNote').hidden !== !(order || gap)) gone ||= `the note of ${order} ${gap}`;
    }
    if ([...$('order').options].map(o => o.text).join('|') !== 'بأي ترتيب|«غفور» قبل «رحيم»|«رحيم» قبل «غفور»') gone ||= 'the orders are named ' + [...$('order').options].map(o => o.text);
    await go('x=0'); await go(pair + '&order=second&gap=0'); if (!/^«رحيم» قبل «غفور» مباشرة في آية واحدة$/.test($('line1').textContent) || !/تجمعهما 72 آية/.test($('line2').textContent)) gone ||= 'the result says ' + $('line1').textContent + ' ' + $('line2').textContent;
    for (const remove of [() => $('alone').click(), () => type('also', '')]) {
      await go('x=0'); await go(pair + '&order=second&gap=0'); remove(); type('also', 'رحيم');
      if (/order|gap/.test(location.hash) || $('order').value || $('gap').value || !/«غفور» و«رحيم» معًا/.test($('line1').textContent)) gone ||= 'the order stays after the second word went: ' + state();
    }
    await go('x=0'); await go(pair + '&order=second&gap=0'); type('also', 'الرحيم'); if (!/order=second&gap=0/.test(location.hash)) gone ||= 'the order goes when the second word is only changed: ' + state();
    await go('x=0'); await go('word=الصلاة&and=الزكاة&order=second'); if (verses() || !/تجمعهما 24 آية في القرآن كله، لكن ليس مع قيد الترتيب/.test($('line2').textContent)) gone ||= 'no verse says ' + $('line2').textContent;
    // A link with an order or a distance that the page does not offer, or with no second word, opens without it
    for (const [bad, good] of [['word=الصلاة&and=الزكاة&order=last&gap=7', 'word=الصلاة&and=الزكاة'], ['word=الصلاة&order=first&gap=2', 'word=الصلاة'], ['word=الصلاة&and=الزكاة&gap=-1&order=first', 'word=الصلاة&and=الزكاة&order=first'], ['word=الصلاة&and=الزكاة&gap=٣', 'word=الصلاة&and=الزكاة&gap=3']]) {
      await go('x=0'); await go(bad); const got = $('line1').textContent + $('line2').textContent; const kept = $('order').value + '/' + $('gap').value;
      await go('x=0'); await go(good); if (got !== $('line1').textContent + $('line2').textContent || kept !== $('order').value + '/' + $('gap').value) gone ||= `${bad} opens ${got}`;
    }
    out['together, choosing the order and the distance'] = gone || 'the same as the link, and gone with the second word';
  }

  step('roots'); $('all').click();
  const names = T.roots().names.slice(1).sort(), spaced = name => [...name].join(' ');
  let h = 0, g = 0; $('uthmani').click();
  for (const name of names) {
    const r = T.search(spaced(name)).root, per = []; let v = 0;
    T.surahs().forEach((s, k) => { let n = 0; s.parts.forEach((p, i) => {
      const at = r.found[k][i]; if (!p.a || !at.length) return;
      n += at.length; v++;
      for (const [a, b] of T.wordSpots({ s, p, i, at }, r.level.src)) for (const x of [s.n, p.a, a, b]) g = mix(g, x);
    }); per.push(n); });
    for (const x of [...per, v]) h = mix(h, x);
  }
  out['roots, count in each surah'] = h; out['roots, shaded words in the Uthmani text'] = g;

  for (const kind of ['simple', 'uthmani']) {
    step('root of every pressed word, ' + kind); $(kind).click(); let h = 0;
    const names = T.roots().names, forms = T.spellings().names; let g = 0;
    T.surahs().forEach(s => s.parts.forEach((p, i) => p.t.split(' ').forEach((_, w) => {
      for (const c of T.kindText({ s, i }, w)) g = mix(g, c.charCodeAt(0));
      g = mix(g, 0);
      for (const { root, form } of T.meaning({ s, i }, w)) for (const c of names[root] + ' ' + forms[form]) h = mix(h, c.charCodeAt(0));
      h = mix(h, 0);
    })));
    out['root of every pressed word, ' + kind] = h; out['type shown for every word, ' + kind] = g;
  }
  $('simple').click();

  {
    step('nouns, verbs and particles'); {
      const { kinds, at } = T.morphology(), order = ['noun', 'verb', 'particle', 'letters'], names = { noun: 'اسم', verb: 'فعل', particle: 'حرف', letters: 'حروف مقطعة' }; let h = 0, g = 0;
      at.forEach(list => list.forEach(words => words.forEach(id => {
        for (const c of [...new Set(kinds[id].sorts)].sort((a, b) => names[a] < names[b] ? -1 : 1)) h = mix(h, order.indexOf(c) + 1);
        h = mix(h, 0);
      })));
      const perSurah = r => { let v = 0; const per = T.surahs().map((s, k) => s.parts.reduce((n, p, i) => { const x = p.a ? r.found[k][i].length : 0; v += x > 0; return n + x; }, 0)); return [...per, v]; };
      let k = 0;
      for (const name of T.roots().names.slice(1).sort()) {
        const { root } = T.search([...name].join(' '), 'whole', 'auto', '', '');
        for (const sort of ['noun', 'particle']) for (const n of perSurah(T.only(root, sort))) g = mix(g, n);
        for (const f of '123MFSDP') for (const n of perSurah(T.only(root, '', f))) k = mix(k, n);
      }
      out['class of every word'] = h; out['nouns and particles of every root'] = g; out['person, gender and number of every root'] = k;
      for (const term of FEATURED) {
        const [, how, text] = /^(?:(\w+):)?(.+)$/.exec(term), w = T.search(text, 'whole', how === 'uthmani' ? how : 'exact', '', ''), r = how === 'part' ? w.part : w.whole; let f = 0;
        for (const sort of ['', 'noun', 'all', 'past', 'present', 'command', 'particle']) for (const x of FEATURES) for (const n of perSurah(T.only(r, sort, x))) f = mix(f, n);
        out['by person, gender and number, ' + term] = [...'123MFSDP'].map(x => `${x} ${perSurah(T.only(r, '', x)).slice(0, -1).reduce((a, b) => a + b)}`).join(' ') + ' | ' + f;
      }
      for (const term of SORTED) {
        const [, how, text] = /^(?:(\w+):)?(.+)$/.exec(term), w = T.search(text, 'whole', how === 'uthmani' ? how : 'exact', '', ''), shown = []; let f = 0;
        for (const sort of ['noun', 'all', 'past', 'present', 'command', 'particle']) {
          const per = perSurah(T.only(how === 'part' ? w.part : w.whole, sort)); for (const n of per) f = mix(f, n);
          shown.push(`${sort} ${per.slice(0, -1).reduce((a, b) => a + b)}`);
        }
        out['sorted, ' + term] = `${shown.join(' ')} | ${f}`;
      }
    }
    step('word types and verbs');
    const { kinds, at } = T.morphology(), roots = T.roots(), tenses = ['PERF', 'IMPF', 'IMPV'];
    const written = kinds.map(({ tags, verb: v, features }) => tags.map((t, k) => (t !== 'V' ? t : ['V', v.tense, v.form !== 'I' && v.form, v.passive && 'PASS'].filter(Boolean).join(' ')) + (features[k] ? '/' + features[k] : '')).join('+'));
    const knows = Object.fromEntries(tenses.map(t => [t, [0, 0]])); let h = 0, n = 0, places = 0;
    T.load('simple').forEach((s, k) => s.parts.forEach((p, i) => {
      const seen = new Set();
      at[k][i].forEach((id, w) => {
        n++; for (const c of written[id]) h = mix(h, c.charCodeAt(0)); h = mix(h, 0);
        const v = kinds[id].verb; if (!p.a || !v) return;
        const pair = T.links(k, i).find(x => x[0] <= w && w < x[1]);
        for (const x of [s.n, p.a, w, pair[2], tenses.indexOf(v.tense), +v.passive]) places = mix(places, x);
        if (roots.names[roots.at[k][i][w]] === 'علم') { knows[v.tense][0]++; if (!seen.has(v.tense)) knows[v.tense][1]++; seen.add(v.tense); }
      });
    }));
    out['type of every word'] = `${n} words, types ${h}`; out['page, place of every verb'] = places;
    out['page, verbs of the root علم'] = 'علم: ' + tenses.map(t => `${t} ${knows[t].join(' in ')} verses`).join(' | ');
  }

  const all = T.surahs(), st = T.st;
  for (const [name, kind, tools] of [['roots', 'root', false], ['words', 'word', false], ['with-particles', 'word', true]]) for (const bas of [false, true]) {
    step(`most frequent, ${name}${bas ? '+basmala' : ''}`); st.basmala = bas; let h = 0;
    const add = () => { for (const [w, n] of T.ranking(kind, tools, T.chosen()).slice(0, 50)) for (const x of [...[...w].map(c => c.charCodeAt(0)), n]) h = mix(h, x); };
    add();
    for (const s of all) { st.sel = new Set([s.n]); add(); } st.sel = new Set();
    for (let j = 1; j <= 30; j++) { st.juz = j; add(); } st.juz = 0;
    for (const p of ['makki', 'madani']) { st.place = p; add(); } st.place = '';
    out[`most frequent, ${name}${bas ? '+basmala' : ''}`] = h;
  }

  // Every button of the list must open a result with the number written on it
  let wrong = '';
  for (const [scope, id] of [['', 'topRoot'], ['', 'topWord'], ['surah=12', 'topRoot'], ['juz=30&basmala=1', 'topWord']]) {
    step(`buttons of the most frequent list, ${id} ${scope || 'whole Quran'}`);
    await go('x=1'); await go(scope);
    if ($(id).getAttribute('aria-pressed') !== 'true') $(id).click();
    if ($('topAll').textContent !== 'عرض أقل') $('topAll').click();
    const list = [...document.querySelectorAll('.rank')].map(b => b.dataset.name);
    if (list.length !== 50) wrong ||= `${list.length} buttons in ${id} ${scope}`;
    for (const name of list) {
      const b = [...document.querySelectorAll('.rank')].find(b => b.dataset.name === name), n = number(b.querySelector('small').textContent); b.click();
      const t = $('line1').textContent.split(': ').pop(), got = /^مرة واحدة/.test(t) ? 1 : /^مرتان/.test(t) ? 2 : number(t.split(' في ')[0]);
      if (got !== n || document.querySelector('.rank[aria-pressed=true]')?.dataset.name !== name) wrong ||= `${name} ${n} opens ${$('line1').textContent}`;
    }
  }
  out['buttons of the most frequent list'] = wrong || 'all open the number they show';

  // Press the middle of the words on the screen, follow some of them, and go back
  let missed = '', pressed = 0;
  const shownTimes = t => /^مرة واحدة/.test(t) ? 1 : /^مرتان/.test(t) ? 2 : number(t.split(' في ')[0]);
  const press = (p, w) => {
    const r = document.createRange(), words = p.firstChild.data.split(' '), from = words.slice(0, w).join(' ').length + (w ? 1 : 0);
    r.setStart(p.firstChild, from); r.setEnd(p.firstChild, from + words[w].length);
    const q = [...r.getClientRects()].find(q => q.width >= 1);
    p.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 }));
    return words[w];
  };
  const title = () => document.querySelector('.peek h4')?.textContent;
  for (const scope of ['surah=2&text=uthmani', 'surah=2', 'word=الله&surah=2-4', 'letter=ت&juz=30&basmala=1', 'word=الله&and=رب&andmatch=part&text=uthmani']) {
    step('pressing words, ' + scope);
    await go('x=2'); await go(scope);
    for (const p of document.querySelectorAll('.aya p')) p.firstChild.data.split(' ').forEach((_, w) => {
      const word = press(p, w); pressed++;
      if (title() !== word) missed ||= `${word} in ${scope} shows ${title()}`;
    });
    if (!$('more').hidden) $('more').click();
    const address = location.hash;
    for (let k = 1; k <= 6; k++) {
      const ps = [...document.querySelectorAll('.aya p')], p = ps[Math.floor(ps.length * k / 7)], rows = ps.length;
      scrollTo(0, p.getBoundingClientRect().top + scrollY - 300); const y = scrollY;
      press(p, k % p.firstChild.data.split(' ').length);
      const ways = [...document.querySelectorAll('.peek .way')].filter(x => x.querySelector('.btn')), way = ways[k % ways.length];
      const n = shownTimes(way.querySelector('small').textContent), name = way.querySelector('b').textContent;
      step(`pressing words, ${scope}: open ${name} and go back`);
      way.querySelector('.btn').click();
      const got = shownTimes($('line1').textContent.split(': ').pop());
      if (got !== n || !$('line1').textContent.startsWith(name)) missed ||= `${name} ${n} in ${scope} opens ${$('line1').textContent}`;
      await new Promise(done => { addEventListener('hashchange', () => setTimeout(done, 150), { once: true }); history.back(); });
      if (location.hash !== address || document.querySelectorAll('.aya p').length !== rows || Math.abs(scrollY - y) > 2) missed ||= `back from ${name} in ${scope}: ${location.hash}, ${scrollY} instead of ${y}`;
    }
  }
  // The shade must lie on the letter itself. In a font that draws letters above one another a letter has almost no width of its own
  let loose = '', shades = 0;
  const face = [...document.fonts].map(f => f.family + ' ' + f.status).join(), mark = /\p{M}/u;
  if (!/^"?Scheherazade New"? loaded$/.test(face)) loose = 'font: ' + face;
  for (const c of 'جحخمعهقلر') for (const kind of ['simple', 'uthmani']) {
    step(`shading of the letter ${c}, ${kind}`);
    await go('x=3'); await go(`letter=${c}&surah=2&text=${kind}`);
    for (const p of document.querySelectorAll('.aya p')) {
      const t = p.firstChild.data, em = parseFloat(getComputedStyle(p).fontSize), boxes = [...p.querySelectorAll('.wash')].map(e => e.getBoundingClientRect()), r = document.createRange(); let n = 0;
      for (let i = 0; i < t.length; i++) if (t[i] === c) {
        let j = i + 1; while (j < t.length && mark.test(t[j])) j++;
        r.setStart(p.firstChild, i); r.setEnd(p.firstChild, j); const q = r.getBoundingClientRect(); n++; shades++;
        // Only the tail of ر may run under the next letter, and then the shade follows it
        if (q.width < em * .15 && c !== 'ر') loose ||= `${c} has no place of its own in ${t}`;
        const left = q.width < em * .15 ? q.right - em * .3 : q.left;
        if (!boxes.some(b => Math.abs(b.left - left) < 1 && Math.abs(b.right - q.right) < 1 && Math.abs(b.top - q.top) < 1)) loose ||= `${c} is not under its shade in ${t}`;
      }
      if (n !== boxes.length) loose ||= `${boxes.length} shades for ${n} ${c} in ${t}`;
    }
  }
  out['shading of the letters'] = loose || (shades > 1000 ? 'each letter lies in its own shade' : `only ${shades} letters`);

  // The verses around a verse, compared with the lines of the source text
  let astray = '', opened = 0;
  const source = kind => {
    const all = {};
    for (const line of $('text-' + kind).textContent.split('\n')) {
      const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line); if (!m) continue;
      const list = all[m[1]] ||= [], words = m[3].split(' '), bas = m[2] === '1' && m[1] !== '1' && m[1] !== '9' ? words.splice(0, 4) : null;
      if (bas) list.push('البسملة: ' + bas.join(' ')); list.push(`آية ${m[2]}: ${words.join(' ')}`);
    }
    return all;
  };
  const read = row => row.querySelector('b').textContent + ': ' + row.querySelector('p').firstChild.data;
  // The rows joined to this one, from one end strip to the other
  const group = row => { const g = [row]; for (let e = row; !e.matches('.edge');) g.unshift(e = e.previousElementSibling); for (let e = row; !e.matches('.edge');) g.push(e = e.nextElementSibling); return g; };
  const toggle = row => row.querySelector('button').click();
  for (const scope of ['word=رحمة&text=uthmani', 'letter=ض&surah=2', 'letter=ق&juz=30&basmala=1&text=uthmani', 'surah=108-114', 'word=الصلاة&and=الزكاة&andmatch=root']) {
    step('verses around a verse, ' + scope);
    await go('x=4'); await go(scope);
    const text = source(/uthmani/.test(scope) ? 'uthmani' : 'simple'), rows = [...document.querySelectorAll('.aya')], count = $('line1').textContent;
    let name = '';
    rows.forEach((row, k) => {
      for (let e = row; e && !name; e = e.previousElementSibling) if (e.matches('.surah')) name = e.firstChild.data;
      for (let e = row.previousElementSibling; e && !e.matches('.aya'); e = e.previousElementSibling) if (e.matches('.surah')) name = e.firstChild.data;
      const list = text[T.surahs().find(s => 'سورة ' + s.name === name).n], i = list.indexOf(read(row));
      const fits = (before, after) => {
        const g = group(row), from = Math.max(0, i - before), to = Math.min(list.length - 1, i + after), ends = [g.shift(), g.pop()];
        if (i < 0 || g.map(read).join('\n') !== list.slice(from, to + 1).join('\n')) astray ||= `${name} ${row.querySelector('b').textContent} in ${scope} shows ${g.map(read).join(' / ')}`;
        if (g.some(e => e !== row && e.querySelector('.wash, button'))) astray ||= `a verse around ${read(row)} looks like a result`;
        if (!!ends[0].querySelector('button') !== from > 0 || !!ends[1].querySelector('button') !== to < list.length - 1) astray ||= `the ends around ${read(row)}: ${ends.map(e => e.textContent)}`;
        return ends;
      };
      toggle(row); opened++;
      const [, next] = fits(2, 2); let after = 2, before = 2;
      if (next.querySelector('button')) { next.querySelector('button').click(); after = 7; }
      const [first] = fits(before, after);
      if (first.querySelector('button')) { first.querySelector('button').click(); before = 7; }
      fits(before, after);
      if (k % 5 === 0) for (const e of group(row).filter(e => e.matches('.near'))) {
        const word = press(e.querySelector('p'), 0), s = T.surahs().find(s => 'سورة ' + s.name === name), window = [...document.querySelectorAll('.peek .way b')].map(b => b.textContent).join();
        // The root of the word and the verbs of its tense, then its lemmas, then the word itself
        const at = { s, i: list.indexOf(read(e)) }, meant = T.meaning(at, 0), lemmas = [...new Set(T.covers(at, 0).flatMap(k => T.lemmasAt(s.n - 1, at.i, k)))];
        const right = [...meant.flatMap(({ root, tense }) => [...root ? [`الجذر «${T.roots().names[root]}»`] : [], ...tense ? [`${{ PERF: 'الفعل الماضي', IMPF: 'الفعل المضارع', IMPV: 'فعل الأمر' }[tense]} من الجذر «${T.roots().names[root]}»`] : []]),
          ...lemmas.map(id => `المدخل «${T.lemmas().names[id]}»`), ...meant.map(({ form }) => `كلمة «${T.spellings().names[form]}»`)].join();
        const sort = document.querySelector('.peek .sort').textContent;
        if (title() !== word || window !== right || sort !== `نوعها: ${T.kindText({ s, i: list.indexOf(read(e)) }, 0)}.`) astray ||= `${word} near ${read(row)} shows ${title()} ${window}`;
      }
      scrollTo(0, row.getBoundingClientRect().top + scrollY - 300); const y = row.getBoundingClientRect().top;
      toggle(row);
      if (document.querySelector('.near, .edge, .amid') || Math.abs(row.getBoundingClientRect().top - y) > 1 && scrollY) astray ||= `${read(row)} does not close in its place`;
    });
    if ($('line1').textContent !== count) astray ||= `the count changed to ${$('line1').textContent}`;
    // Follow a word from a verse around a result, and go back to it
    if (!$('more').hidden) $('more').click();
    const all = [...document.querySelectorAll('.aya')], last = all[all.length - 2], address = location.hash; toggle(all[1]); toggle(last);
    const near = group(last).find(e => e.matches('.near')), was = [...document.querySelectorAll('.aya')].map(read).join('\n');
    scrollTo(0, near.getBoundingClientRect().top + scrollY - 300); const y = scrollY;
    step(`verses around a verse, ${scope}: follow a word near ${read(last)} and go back`);
    press(near.querySelector('p'), 0); document.querySelector('.peek .btn').click();
    await new Promise(done => { addEventListener('hashchange', () => setTimeout(done, 150), { once: true }); history.back(); });
    if (location.hash !== address || [...document.querySelectorAll('.aya')].map(read).join('\n') !== was || Math.abs(scrollY - y) > 2) astray ||= `back to the verses around ${read(last)} in ${scope}: ${scrollY} instead of ${y}`;
  }
  out['verses around a verse'] = astray || (opened > 150 ? 'the ones before and after it in the source' : `only ${opened} verses`);

  // What a verse gives to the clipboard and to WhatsApp, compared with the lines of the source text. The real clipboard is left alone
  let spoiled = '', given = 0, copied;
  for (const scope of ['letter=ض&surah=2', 'word=رحمة&text=uthmani', 'letter=ب&juz=30&basmala=1', 'letter=ب&juz=30&basmala=1&text=uthmani', 'word=الله&and=رب&andmatch=part&text=uthmani']) {
    step('copying and sending verses, ' + scope);
    await go('x=5'); await go(scope);
    navigator.clipboard.writeText = async t => { copied = t; };
    const text = source(/uthmani/.test(scope) ? 'uthmani' : 'simple'), rows = [...document.querySelectorAll('.aya')];
    const buttons = rows.map(row => row.querySelectorAll('button')[1]), plain = buttons.map(b => b.textContent).join();
    const places = () => rows.map(row => [row.offsetHeight, row.querySelector('a').offsetLeft]).join(), before = places();
    rows.forEach((row, k) => {
      let e = row; while (!e.matches('.surah')) e = e.previousElementSibling;
      const name = e.firstChild.data, line = text[T.surahs().find(s => 'سورة ' + s.name === name).n].find(l => l === read(row)) ?? 'not in the source: ', cut = line.indexOf(': ');
      const label = line.slice(0, cut), right = `﴿${line.slice(cut + 2)}﴾\n[${label === 'البسملة' ? 'البسملة، أول ' + name : name + ': ' + label.slice(4)}]`;
      copied = ''; buttons[k].click();
      const link = new URL(row.querySelector('a').href), sent = link.origin + link.pathname === 'https://wa.me/' && link.searchParams.get('text');
      if (copied !== right) spoiled ||= `${name} ${label} in ${scope} copies ${copied}`;
      if (sent !== right + '\n\n' + location.origin + '/') spoiled ||= `${name} ${label} in ${scope} sends ${sent}`;
      given++;
    });
    await new Promise(done => setTimeout(done, 50));
    if (buttons.some(b => b.textContent !== 'تم') || !$('copied').textContent) spoiled ||= 'the button does not say that the verse was copied';
    if (places() !== before) spoiled ||= 'the row moves when its verse is copied';
    await new Promise(done => setTimeout(done, 2200));
    if (buttons.map(b => b.textContent).join() !== plain || $('copied').textContent) spoiled ||= 'the button does not return to what it was';
    // A browser that refuses: the verse is selected, to be copied by hand
    navigator.clipboard.writeText = async () => { throw new Error('refused'); };
    buttons[0].click(); await new Promise(done => setTimeout(done, 50));
    if (getSelection().toString().trim() !== rows[0].querySelector('p').firstChild.data || buttons[0].textContent !== 'نسخ') spoiled ||= 'a refused copy does not select the verse';
    getSelection().removeAllRanges(); delete navigator.clipboard.writeText;
  }
  out['copying and sending verses'] = spoiled || (given > 150 ? 'the verse of the source, its surah and number' : `only ${given} verses`);

  out['pressing words in the verses'] = missed || (pressed > 3000 ? 'each shows itself, opens its number and comes back' : `only ${pressed} words`);
  return out;
}
expected.set('together, the buttons of both words', 'all open the number they show');
expected.set('together, typing the second word', 'the same as the link, and the first word alone without it');
expected.set('buttons of the most frequent list', 'all open the number they show');
expected.set('verses around a verse', 'the ones before and after it in the source');
expected.set('copying and sending verses', 'the verse of the source, its surah and number');
expected.set('shading of the letters', 'each letter lies in its own shade');
expected.set('pressing words in the verses', 'each shows itself, opens its number and comes back');

// The installed page
compare('icons and preview picture', wrongFiles(root) || 'right', 'right');
const installed = await offline(root);
for (const [what, value] of Object.entries(should)) compare('installed page, ' + what, installed.error || installed[what], value);
compare('high contrast', await highContrast(root), seen);
// The pages of the surahs and the letters, for search engines
for (const [what, answer] of checkPages(root, JSON.parse(python('verify_pages.py')[0]))) compare(what, answer, 'right');

const page = readFileSync(join(root, 'index.html'), 'utf8'), end = '\n  follow();\n})();';
if (page.split(end).length !== 2) throw new Error('the end of the page code was not found');
// The functions of the page that the checks call. Those that take a scope get the one the reader has chosen
const serve = calls => page.replace(end, () => '\nwindow.T={st,word,summarize:(list,juz,basmala)=>summarize(list,{juz,basmala}),load,readLibrary,follow,countOf:(s,x)=>countOf(s,x,st),LETTERS,search,together,roots,wordSpots,spellings,meaning,morphology,links,suit,pick,only,bare,termStats:(root,name,bas)=>termStats(root,name,bas,kindName),company:(...all)=>company(...all,st),concordance:sort=>concordance(st.hits,result().level.src,sort),label,result,combine,isPair,hits:()=>st.hits,kindText,ranking:(...all)=>ranking(...all,st),chosen:()=>chosen(st),surahs,lemmas,lemmasAt,covers,linked};' + end)
  .replace('</body>', () => `<script>addEventListener('load',async()=>{if(parent!==window)return;let r={},n=0;const step=what=>fetch('/step',{method:'POST',body:JSON.stringify([++n,what]),keepalive:true}).catch(()=>{});step('the page loaded');try{
    ${calls.map(call => `Object.assign(r,await ${call});`).join('\n    ')}
  }catch(e){r={error:e.stack}}fetch('/done',{method:'POST',body:JSON.stringify(r)})})</script></body>`);
const call = (check, ...given) => `(${check})(T,${given.map(x => JSON.stringify(x) + ',').join('')}step)`;
// Each part opens the page in a browser of its own, a few at a time in the order of PART_NAMES, the longest first. A part that fails does not hide the others
const PARTS = {
  counts: [call(inside, WORDS, PAIRS, NEAR, SORTED, FEATURED, FEATURES)],
  verbs: [call(checkVerbs)],
  windows: [call(checkExplain, EXPLAINED), call(checkTerm), call(checkCompany, COMPANY), call(checkLines, LINES)],
  search: [call(checkSearch, spellings, workbooks)],
  overview: [call(checkOverview, overview), call(checkViews), call(checkTabs)],
  terms: [call(checkTerms), call(checkLemmas, LEMMAS)],
};

async function open(part) {
  const served = serve(PARTS[part]), started = Date.now(), profile = mkdtempSync(join(tmpdir(), 'quran-check-'));
  try {
    const answer = await new Promise((done, fail) => {
      const server = http.createServer((q, r) => {
        if (q.method !== 'POST') { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(served); }
        let body = ''; q.setEncoding('utf8').on('data', d => { body += d; }).on('end', () => {
          r.end();
          if (q.url === '/step') return watcher.step(body);
          watcher.done(); stop(); done(JSON.parse(body));
        });
      }).listen(0, '127.0.0.1', () => {
        // Chrome ignores changes of the address that come too fast, about 200 in ten seconds. The check makes more than that, a reader never does
        child = spawn(browser, [...flags, '--disable-ipc-flooding-protection', '--window-size=1280,900', '--user-data-dir=' + profile, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
        watcher.browser(child);
      });
      let child;
      const stop = () => { child?.kill(); server.close(); server.closeAllConnections(); };
      // The longest part takes about five minutes
      const watcher = watch(`the page (${part})`, 12, stop, fail);
    });
    if (answer.error) throw new Error(answer.error);
    console.log(`part ${part}: ${Math.round((Date.now() - started) / 1000)} s`);
    return answer;
  } finally {
    // The browser may still hold its folder for a moment
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* a leftover in the temporary folder does no harm */ }
  }
}
const shown = {}, broken = [], waiting = [...only || PART_NAMES];
await Promise.all(Array.from({ length: Math.min(3, Math.max(1, availableParallelism() - 1)) }, async () => {
  while (waiting.length) { const part = waiting.shift(); try { Object.assign(shown, await open(part)); } catch (e) { broken.push([part, e]); } }
}));

// With --only the numbers of the other parts are not there to compare. What a broken part leaves out fails
let skipped = 0;
for (const [what, value] of expected) if (only && !(what in shown)) skipped++; else compare(what, shown[what], value);
for (const [part, error] of broken) { results.push(false); console.log(`FAILED part ${part}: ${error.stack}`); }
if (workbooks.length && shown.books) {
  compare('Excel downloads', shown.books.length, workbooks.length);
  const folder = mkdtempSync(join(tmpdir(), 'quran-excel-'));
  try {
    const paths = shown.books.map((data, i) => {
      const path = join(folder, 'case-' + (i + 1) + '.xlsx');
      writeFileSync(path, Buffer.from(data, 'base64'));
      return path;
    });
    const reports = python('verify_excel.py', ...paths);
    for (const line of reports) console.log(line);
    compare('verified Excel files', reports.filter(line => line.endsWith(' | ok')).length, workbooks.length);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
const failed = results.filter(ok => !ok).length;
console.log((failed ? `${failed} of ${results.length} checks failed` : `all ${results.length} checks passed`) + (skipped ? `, ${skipped} not run` : ''));
process.exit(failed ? 1 : 0);
