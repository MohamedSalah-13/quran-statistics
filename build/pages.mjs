// Makes the folder that is published: the page itself, and a small page for each surah and each letter that search engines can read.
// Everything after # in a link never reaches them, so they see the whole of index.html as one page: node build/pages.mjs
// The folder _site is made anew each time, and Git ignores it. GitHub makes it when it publishes
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('..', import.meta.url)), read = name => readFileSync(join(root, name), 'utf8');
export const SITE = 'https://quran.hamzasoftware.com', CODE = 'https://github.com/MohamedSalah-13/quran-statistics';
const NAME = 'حروف القرآن الكريم وكلماته';
// What is published beside the pages. The rest of the repository stays on GitHub
export const FILES = ['index.html', 'sw.js', 'manifest.webmanifest', 'CNAME', 'LICENSE', 'images', 'source-font'];
// The name of each letter in its address, in the order of LETTERS
export const SLUGS = 'alif ba ta tha jim hah kha dal dhal ra zay sin shin sad dad tah zah ayn ghayn fa qaf kaf lam mim nun ha waw ya ta-marbuta alif-maqsura hamza'.split(' ');

// The counting code of the page, run without a page. The boxes it reads are as they are when the page opens
function counting() {
  const boxes = { ham: { checked: true }, bas: { checked: false }, 'text-simple': { textContent: read('source-text/quran-simple.txt') }, 'text-uthmani': { textContent: read('source-text/quran-uthmani.txt') } };
  const roots = read('index.html').match(/<script type="text\/plain" id="text-roots">([^]*?)<\/script>/);
  if (!roots) throw new Error('pages: the roots are not in index.html');
  boxes['text-roots'] = { textContent: roots[1] };
  const document = { getElementById: id => boxes[id] ||= {} }, matchMedia = () => ({ matches: false });
  const code = ['core/text', 'core/alignment', 'core/search', 'core/roots', 'core/statistics', 'core/overview', 'ui/ranking'].map(name => read(`src/${name}.js`)).join('\n');
  return vm.runInNewContext(`'use strict';${code}\n;({LETTERS,MADANI,JUZ,load,roots,summarize,ranking,count,size,versesOf,formsOf,nameOf,pct,say,times,verses,ayahs})`, { document, matchMedia, setTimeout, clearTimeout }, { filename: 'counting' });
}

const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const number = n => n.toLocaleString('en-US');
const plural = new Intl.PluralRules('ar');
// A count with its noun: one, two, a few, 11 to 99, and the hundreds
const noun = (n, one, two, few, many, other) => ({ one, two }[plural.select(n)] || number(n) + ' ' + ({ few, many }[plural.select(n)] || other));
const letters = n => noun(n, 'حرف واحد', 'حرفان', 'أحرف', 'حرفًا', 'حرف'), roots = n => noun(n, 'جذر واحد', 'جذران', 'جذور', 'جذرًا', 'جذر'), words = n => noun(n, 'كلمة واحدة', 'كلمتان', 'كلمات', 'كلمة', 'كلمة');
const inPage = query => '/#' + new URLSearchParams(query);
const link = (to, text) => `<a href="${escape(to)}">${escape(text)}</a>`;

// Colours come from the page itself. It chooses the dark ones by code, and these pages have none
function style() {
  const colours = read('src/styles/colors.css'), dark = colours.match(/:root\[data-theme="dark"\]\{([^}]*)\}/), light = colours.match(/:root\{([^}]*)\}/);
  if (!dark || !light) throw new Error('pages: the colours are not found');
  return `:root{${light[1]}}@media (prefers-color-scheme:dark){:root{${dark[1]}}}\n${read('src/pages/pages.css')}`.replace(/\/\*[^]*?\*\/\s*/g, '').replace(/\n\s*/g, '\n').trim();
}

const TOP = [['/', 'البحث والإحصاء'], ['/surah/', 'السور'], ['/letter/', 'الحروف'], ['/methodology/', 'منهجية العد']];
// trail: the pages above this one, each [address, name]
function layout(css, { path, title, about, trail = [], name, body }) {
  const steps = [['/', 'الرئيسية'], ...trail, [path, name]], data = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: steps.map(([to, what], i) => ({ '@type': 'ListItem', position: i + 1, name: what, item: SITE + to })) };
  const lost = path === '/404.html';
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
${lost ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${escape(about)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="article">
<meta property="og:locale" content="ar_AR">
<meta property="og:site_name" content="${NAME}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(about)}">
<meta property="og:image" content="${SITE}/images/preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`}
<link rel="icon" type="image/png" sizes="192x192" href="/images/icon-192.png">
<link rel="apple-touch-icon" href="/images/icon-180.png">
<meta name="theme-color" content="#17254f" media="(prefers-color-scheme:light)">
<meta name="theme-color" content="#0a1024" media="(prefers-color-scheme:dark)">
<style>
${css}
</style>
</head>
<body>
<header class="band"><div class="wrap"><a class="home" href="/">${NAME}</a><nav aria-label="أقسام الموقع">${TOP.map(([to, what]) => `<a href="${to}"${to === path ? ' aria-current="page"' : ''}>${what}</a>`).join('')}</nav></div></header>
<main class="wrap">
${lost ? '' : `<nav class="trail" aria-label="مكان الصفحة"><ol>${steps.map(([to, what], i) => `<li>${i < steps.length - 1 ? link(to, what) : `<span aria-current="page">${escape(what)}</span>`}</li>`).join('')}</ol></nav>
`}${body.trim()}
</main>
<footer><div class="wrap">
<p>الأعداد دون البسملات الافتتاحية، والهمزة فيها مضمومة إلى حرفها. القواعد كلها في ${link('/methodology/', 'منهجية العد')}.</p>
<p>نص القرآن الكريم من ${link('https://tanzil.net', 'مشروع تنزيل (Tanzil)')}، بنسختيه الإملائية والعثمانية 1.1، بترخيص ${link('https://creativecommons.org/licenses/by/3.0/', 'Creative Commons Attribution 3.0')}. وجذور الكلمات من ${link('http://corpus.quran.com', 'Quranic Arabic Corpus')}، الإصدار 0.4، برخصة ${link('https://www.gnu.org/licenses/gpl.html', 'GNU GPL')}.</p>
<p>كود الموقع منشور على ${link(CODE, 'GitHub')} برخصة ${link('https://www.gnu.org/licenses/gpl-3.0.html', 'GNU GPL')}، الإصدار 3 أو أحدث.</p>
</div></footer>
</body>
</html>
`;
}

// rows: lists of cells, each a text or [text, HTML]. The first cell of a row names it. A column of numbers is marked with #, and one of bars with |
function table(id, caption, heads, rows, total) {
  const kind = head => ({ '#': ' class="num"', '|': ' class="chart"' })[head[0]] || '';
  const cell = (x, i, tag = i ? 'td' : 'th') => `<${tag}${tag === 'th' && !i ? ' scope="row"' : ''}${kind(heads[i])}>${typeof x === 'number' ? number(x) : Array.isArray(x) ? x[1] : escape(x)}</${tag}>`;
  const line = row => `<tr>${row.map((x, i) => cell(x, i)).join('')}</tr>`;
  return `<div class="scroll"><table id="${id}"><caption>${escape(caption)}</caption>
<thead><tr>${heads.map(h => `<th scope="col"${kind(h)}>${escape(h.replace(/^[#|]/, ''))}</th>`).join('')}</tr></thead>
<tbody>
${rows.map(line).join('\n')}
</tbody>${total ? `\n<tfoot>${line(total)}</tfoot>` : ''}
</table></div>`;
}
const facts = rows => `<dl class="facts">${rows.map(([what, n]) => `<div><dt>${what}</dt><dd>${typeof n === 'number' ? number(n) : n}</dd></div>`).join('')}</dl>`;

// Only what METHODOLOGY.ar.md uses. A line of any other kind stops the build instead of being shown as it is written
export function article(text) {
  const slug = t => t.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim().replace(/ /g, '-');
  const target = to => to === SITE + '/' ? '/' : /^(https?:|#)/.test(to) ? to : `${CODE}/blob/main/${to}`;
  const inline = t => t.split(/(`[^`]+`)/).map((part, i) => i % 2 ? `<code dir="auto">${escape(part.slice(1, -1))}</code>`
    : escape(part).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, what, to) => `<a href="${target(to)}">${what}</a>`).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')).join('');
  const out = [], lines = text.split('\n').filter(l => !/^<\/?div\b[^>]*>$/.test(l));
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], block = test => { const from = i; while (i + 1 < lines.length && test.test(lines[i + 1])) i++; return lines.slice(from, i + 1); };
    let m;
    if (!line.trim()) continue;
    if (m = /^(#{1,3}) (.+)$/.exec(line)) out.push(`<h${m[1].length} id="${slug(m[2])}">${inline(m[2])}</h${m[1].length}>`);
    else if (line[0] === '|') {
      const [head, rule, ...rows] = block(/^\|/).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
      if (!rule?.every(c => /^:?-+:?$/.test(c)) || rows.some(r => r.length !== head.length)) throw new Error('pages: a table of the methodology is not read: ' + line);
      out.push(`<div class="scroll"><table><thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>\n${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`);
    } else if (/^(- |\d+\. )/.test(line)) {
      // An item may hold a list of its own, and after an empty line one more paragraph
      const tag = line[0] === '-' ? 'ul' : 'ol', items = [], own = tag === 'ul' ? /^- (.+)$/ : /^\d+\. (.+)$/;
      for (; i < lines.length; i++) {
        const l = lines[i];
        if (m = own.exec(l)) items.push({ text: m[1], inner: [], more: [] });
        else if (m = /^ +- (.+)$/.exec(l)) items.at(-1).inner.push(m[1]);
        else if (m = /^ +([^ -].*)$/.exec(l)) items.at(-1).more.push(m[1]);
        else if (l.trim() || !/^ +[^ -]/.test(lines[i + 1] || '')) break;
      }
      i--;
      out.push(`<${tag}>\n${items.map(x => `<li>${inline(x.text)}${x.inner.length ? `<ul>${x.inner.map(y => `<li>${inline(y)}</li>`).join('')}</ul>` : ''}${x.more.map(y => `<p>${inline(y)}</p>`).join('')}</li>`).join('\n')}\n</${tag}>`);
    } else if (/^> /.test(line)) out.push(`<blockquote><p>${block(/^> /).map(l => inline(l.slice(2))).join(' ')}</p></blockquote>`);
    else if (/^[\p{L}\p{N}*«[(`]/u.test(line)) out.push(`<p>${inline(line)}</p>`);
    else throw new Error('pages: a line of the methodology is not read: ' + line);
  }
  return out.join('\n');
}

// Every page and file that is made here, by its path in the folder
export function pages() {
  const q = counting(), css = style(), simple = q.load('simple'), uthmani = q.load('uthmani'), out = new Map(), index = [];
  const page = p => { const file = p.path.endsWith('/') ? p.path.slice(1) + 'index.html' : p.path.slice(1); if (out.has(file)) throw new Error('pages: twice ' + file); out.set(file, layout(css, p)); if (p.path !== '/404.html') index.push(p.path); };
  const all = { words: 0, letters: 0, uthmani: 0, verses: 0 };
  const surahs = simple.map((s, i) => {
    const d = q.summarize([s], 0, false), one = { n: s.n, name: s.name, path: `/surah/${s.n}/`, d, place: q.MADANI.has(s.n) ? 'مدنية' : 'مكية', verses: d.verses, words: d.words, letters: d.letters, uthmani: q.size(uthmani[i]) };
    for (const k of Object.keys(all)) all[k] += one[k];
    return one;
  });
  const signs = q.LETTERS.map((l, i) => {
    const forms = q.formsOf(l), per = simple.map((s, k) => ({ n: q.count(s, forms), u: q.count(uthmani[k], forms), verses: q.versesOf(s, l) })), sum = k => per.reduce((n, x) => n + x[k], 0);
    const name = q.nameOf(l), hamza = l.c === 'ء';
    return { c: l.c, forms, name, full: hamza ? name : 'حرف ' + name, came: hamza ? 'وردت' : 'ورد', its: hamza ? 'ها' : 'ه', path: `/letter/${SLUGS[i]}/`, per, n: sum('n'), u: sum('u'), verses: sum('verses') };
  });
  if (SLUGS.length !== signs.length) throw new Error('pages: a letter has no address');
  const bar = (n, most) => ['', n ? `<i class="bar" style="width:${(n / most * 100).toFixed(1)}%"></i>` : ''];

  page({ path: '/surah/', name: 'السور', title: 'عدد آيات وكلمات وحروف كل سورة في القرآن الكريم', about: `جدول سور القرآن الكريم الـ114: عدد الآيات والكلمات والحروف والجذور في كل سورة، ومكان نزولها. المجموع ${number(all.verses)} آية و${number(all.words)} كلمة و${number(all.letters)} حرفًا.`, body: `
<h1>عدد آيات وكلمات وحروف كل سورة في القرآن الكريم</h1>
<p class="lead">في القرآن الكريم 114 سورة، فيها ${q.ayahs(all.verses)} و${words(all.words)}. وعدد الحروف ${number(all.letters)} بالرسم الإملائي و${number(all.uthmani)} بالرسم العثماني. اضغط على اسم السورة لترى حروفها وأكثر كلماتها وجذورها ورودًا.</p>
${table('surahs', 'سور القرآن الكريم وأعدادها', ['السورة', '#رقمها', '#الآيات', '#الكلمات', '#الحروف بالإملائي', '#الحروف بالعثماني', '#الجذور المختلفة', 'النزول'], surahs.map(s => [['', link(s.path, s.name)], s.n, s.verses, s.words, s.letters, s.uthmani, s.d.root.size, s.place]), ['القرآن كله', 114, all.verses, all.words, all.letters, all.uthmani, q.summarize(simple, 0, false).root.size, ''])}
<p>المكي والمدني على التقسيم المشهور في المصاحف، وفي بعض السور خلاف.</p>` });

  surahs.forEach((s, i) => {
    const { d } = s, juz = q.JUZ.slice(0, 30).map((from, k) => [k + 1, from, q.JUZ[k + 1]]).filter(([, from, to]) => simple[i].parts.some(p => p.a && p.o >= from && p.o < to)).map(x => x[0]);
    const where = (juz.length === 1 ? 'في الجزء ' : juz.length === 2 ? 'في الجزأين ' : 'في الأجزاء ') + juz.join(' و'), few = kind => q.ranking(kind, false, [simple[i]]).slice(0, 10);
    const most = Math.max(...signs.map(l => l.per[i].n)), verse = (what, row) => `<h3>${what}: الآية ${row.p.a}، وفيها ${words(row.words)}</h3>\n<p class="verse">${escape(row.p.t)}</p>`;
    const near = [surahs[i - 1], surahs[i + 1]];
    page({ path: s.path, name: s.name, trail: [['/surah/', 'السور']], title: `سورة ${s.name}: عدد الآيات والكلمات والحروف`, about: `عدد آيات سورة ${s.name} ${number(s.verses)}، وكلماتها ${number(s.words)}، وحروفها ${number(s.letters)} بالرسم الإملائي. وفيها عدد كل حرف، وأكثر الكلمات والجذور ورودًا، وأطول آية وأقصرها.`, body: `
<h1>إحصائيات سورة ${s.name}</h1>
<p class="lead">سورة ${s.name} ${s.place}، وترتيبها في المصحف ${s.n}، وتقع ${where}. فيها ${q.ayahs(s.verses)} و${words(s.words)} و${letters(s.letters)} بالرسم الإملائي، و${number(s.uthmani)} بالرسم العثماني.</p>
${facts([['الآيات', s.verses], ['الكلمات', s.words], ['الحروف بالإملائي', s.letters], ['الحروف بالعثماني', s.uthmani], ['الكلمات المختلفة', d.word.size], ['الجذور المختلفة', d.root.size], ['متوسط الكلمات للآية', +(d.verseWords / d.verses).toFixed(2)], ['متوسط الحروف للآية', +(d.verseLetters / d.verses).toFixed(2)]])}
<p class="go">${link(inPage({ letter: 'ا', surah: s.n }), 'ابحث داخل السورة')}${link(inPage({ profile: s.n }), 'كل إحصائيات السورة')}</p>
<h2>أكثر الجذور والكلمات ورودًا في سورة ${s.name}</h2>
<div class="pair">
${table('roots', 'الجذور', ['الجذر', '#المرات'], few('root').map(([name, n]) => [['', link(inPage({ word: [...name].join(' '), match: 'root', surah: s.n }), name)], n]))}
${table('words', 'الكلمات، دون الأدوات والضمائر', ['الكلمة', '#المرات'], few('word').map(([name, n]) => [['', link(inPage({ word: name, surah: s.n }), name)], n]))}
</div>
<h2>أطول آية وأقصر آية</h2>
${verse('الأطول بالكلمات', d.maxwords)}
${verse('الأقصر بالكلمات', d.minwords)}
<h2>عدد كل حرف في سورة ${s.name}</h2>
${table('letters', 'الحروف في السورة، بالرسمين', ['الحرف', '#الإملائي', '#العثماني', '|بالنسبة إلى أكثرها'], signs.map(l => [['', link(l.path, `${l.c} ${l.name}`)], l.per[i].n, l.per[i].u, bar(l.per[i].n, most)]), ['المجموع', s.letters, s.uthmani, ''])}
<nav class="near" aria-label="السورة السابقة والتالية">${near.map((x, k) => x ? `<a href="${x.path}" rel="${k ? 'next' : 'prev'}">${k ? 'السورة التالية' : 'السورة السابقة'}: ${x.name}</a>` : '').join('')}</nav>` });
  });

  const order = [...signs].sort((a, b) => b.n - a.n), rank = l => 1 + signs.filter(x => x.n > l.n).length;
  page({ path: '/letter/', name: 'الحروف', title: 'عدد حروف القرآن الكريم: كل حرف وكم مرة ورد', about: `عدد حروف القرآن الكريم ${number(all.letters)} بالرسم الإملائي و${number(all.uthmani)} بالرسم العثماني، دون البسملات الافتتاحية. جدول بعدد كل حرف من الألف إلى الهمزة ونسبته وعدد آياته.`, body: `
<h1>عدد حروف القرآن الكريم</h1>
<p class="lead">عدد حروف القرآن الكريم ${number(all.letters)} بالرسم الإملائي و${number(all.uthmani)} بالرسم العثماني. أكثرها ورودًا ${order[0].full}، ${q.times(order[0].n)} في الإملائي، ثم ${order[1].full}، ${q.times(order[1].n)}.</p>
${table('letters', 'الحروف في القرآن الكريم كله', ['الحرف', '#الإملائي', '#نسبته', '#الآيات', '#العثماني', '|بالنسبة إلى أكثرها'], signs.map(l => [['', link(l.path, `${l.c} ${l.name}`)], l.n, q.pct(l.n / all.letters * 100), l.verses, l.u, bar(l.n, order[0].n)]), ['المجموع', all.letters, '', all.verses, all.uthmani, ''])}
<h2>لماذا تختلف أعداد الحروف من مصدر إلى آخر؟</h2>
<p>العدد يتبع رسم النص وقاعدة العد. هنا يُحسب الحرف المشدد حرفًا واحدًا، ولا تُحسب الحركات ولا الألف الخنجرية، وتُضم الهمزة إلى الحرف الذي كُتبت عليه. ولا تدخل البسملة إلا في سورة الفاتحة. والتفصيل في ${link('/methodology/', 'منهجية العد')}.</p>` });

  signs.forEach((l, i) => {
    const none = surahs.filter((_, k) => !l.per[k].n), first = surahs.map((s, k) => [s, l.per[k].n]).sort((a, b) => b[1] - a[1])[0], near = [signs[i - 1], signs[i + 1]];
    const joined = l.forms.length > 1 ? `<p>يدخل في هذا العدد ${[...l.forms].slice(1).join(' و')}، لأن الهمزة تُضم إلى الحرف الذي كُتبت عليه.</p>` : l.c === 'ء' ? '<p>هذا عدد الهمزة المكتوبة وحدها على السطر. أما المكتوبة على ألف أو واو أو ياء فتُحسب مع حرفها.</p>' : '';
    page({ path: l.path, name: l.name, trail: [['/letter/', 'الحروف']], title: `${l.full} (${l.c}) في القرآن الكريم: كم مرة ورد${l.c === 'ء' ? 'ت' : ''}؟`, about: `${l.came} ${l.full} (${l.c}) في القرآن الكريم ${q.times(l.n)} بالرسم الإملائي، في ${q.verses(l.verses)}. جدول بعدد${l.its} ونسبت${l.its} في كل سورة، والسور التي لم ${l.c === 'ء' ? 'ترد' : 'يرد'} فيها.`, body: `
<h1>${l.full} في القرآن الكريم</h1>
<p class="lead">${l.came} ${l.full} <b class="sign">${l.c}</b> في القرآن الكريم ${q.times(l.n)} بالرسم الإملائي، في ${q.verses(l.verses)}، أي ${q.pct(l.n / all.letters * 100)} من الحروف. وعدد${l.its} بالرسم العثماني ${number(l.u)}. وترتيب${l.its} بين الحروف من حيث الكثرة ${rank(l)} من ${signs.length}.</p>
${joined}
<p>أكثر سورة ${l.came} فيها سورة ${link(first[0].path, first[0].name)}: ${q.times(first[1])}. ${none.length ? `و${l.c === 'ء' ? 'لم ترد' : 'لم يرد'} في ${noun(none.length, 'سورة واحدة', 'سورتين', 'سور', 'سورة', 'سورة')}: ${none.map(s => link(s.path, s.name)).join('، ')}.` : `و${l.came} في كل السور.`}</p>
<p class="go">${link(inPage({ letter: l.c }), 'اعرض الآيات والحرف مظلل فيها')}</p>
<h2>عدد${l.its} في كل سورة</h2>
${table('surahs', `${l.full} في السور`, ['السورة', '#الإملائي', '#من حروفها', '#الآيات', '#العثماني', '|بالنسبة إلى أكثرها'], surahs.map((s, k) => [['', link(s.path, s.name)], l.per[k].n, q.pct(l.per[k].n / s.letters * 100), l.per[k].verses, l.per[k].u, bar(l.per[k].n, first[1])]), ['القرآن كله', l.n, q.pct(l.n / all.letters * 100), l.verses, l.u, ''])}
<nav class="near" aria-label="الحرف السابق والتالي">${near.map((x, k) => x ? `<a href="${x.path}" rel="${k ? 'next' : 'prev'}">${k ? 'التالي' : 'السابق'}: ${x.full}</a>` : '').join('')}</nav>` });
  });

  page({ path: '/methodology/', name: 'منهجية العد', title: 'كيف تُعد حروف القرآن الكريم وكلماته؟ منهجية العد', about: 'قواعد عد الآيات والكلمات والحروف والجذور في القرآن الكريم، ومصادر النص، ولماذا قد يختلف رقمان صحيحان للسؤال نفسه. كل رقم في الجداول يعيد فحص مستقل حسابه.', body: `<article>\n${article(read('METHODOLOGY.ar.md'))}\n</article>` });
  page({ path: '/404.html', name: 'الصفحة غير موجودة', title: 'الصفحة غير موجودة', body: `
<h1>الصفحة غير موجودة</h1>
<p class="lead">ربما كُتب الرابط بشكل غير صحيح، أو نُقلت الصفحة.</p>
<p class="go">${link('/', 'ابحث عن كلمة أو حرف')}${link('/surah/', 'إحصائيات السور')}${link('/letter/', 'عدد الحروف')}</p>` });

  out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...index].map(path => `<url><loc>${SITE}${path}</loc></url>`).join('\n')}\n</urlset>\n`);
  out.set('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const to = join(root, '_site'), made = pages();
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to);
  for (const name of FILES) cpSync(join(root, name), join(to, name), { recursive: true });
  for (const [name, text] of made) { mkdirSync(dirname(join(to, name)), { recursive: true }); writeFileSync(join(to, name), text); }
  console.log(`_site written: ${made.size} files made, ${Math.round([...made.values()].reduce((n, t) => n + Buffer.byteLength(t), 0) / 1024)} KB`);
}
