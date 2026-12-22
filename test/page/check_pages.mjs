// Reads the pages that pages.mjs makes as a search engine does, without running anything, and compares what is written in them
// with the counts of verify_pages.py. Then it follows every link, and compares the list of pages with the pages. check.mjs runs it
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILES, SITE, SLUGS, pages } from '../../build/pages.mjs';

const LETTERS = 'ابتثجحخدذرزسشصضطظعغفقكلمنهويةىء';
const text = html => html.replace(/<[^>]+>/g, '').replace(/&(lt|gt|quot|amp);/g, (_, x) => ({ lt: '<', gt: '>', quot: '"', amp: '&' })[x]).trim();
const cells = row => [...row.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(c => text(c[1]));
const numbers = t => (t.match(/\d[\d,]*(?:\.\d+)?/g) || []).map(n => +n.replace(/,/g, ''));
const share = x => (x < 10 ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10) + '%', written = n => n.toLocaleString('en-US');
const name = path => path.slice(1) + (path.endsWith('/') ? 'index.html' : '');

// Yields [what, answer]. The answer is 'right', or the first things that are wrong
export function checkPages(root, truth) {
  const made = pages(), home = readFileSync(join(root, 'index.html'), 'utf8'), answers = [];
  const group = (what, run) => { const wrong = []; run((where, got, expected) => { if (JSON.stringify(got) !== JSON.stringify(expected)) wrong.push(`${where}: ${JSON.stringify(got)?.slice(0, 160)} instead of ${JSON.stringify(expected)?.slice(0, 160)}`); }); answers.push([what, wrong.length ? `${wrong.length} wrong, ${wrong.slice(0, 3).join('; ')}` : 'right']); };
  const page = path => made.get(name(path)) || '';
  const rows = (html, id, part = 'tbody') => { const t = html.match(new RegExp(`<table id="${id}">[^]*?<${part}>([^]*?)</${part}>`)); return t ? [...t[1].matchAll(/<tr>(.*?)<\/tr>/g)].map(r => cells(r[1])) : []; };
  const one = (html, pattern) => text(html.match(pattern)?.[1] || ''), lead = html => numbers(one(html, /<p class="lead">([^]*?)<\/p>/)), about = html => numbers(one(html, /<meta name="description" content="([^"]*)"/));
  const { surahs, letters } = truth, sum = key => surahs.reduce((n, s) => n + s[key], 0), whole = LETTERS.split('').map(c => letters[c].all);
  const list = rows(page('/surah/'), 'surahs'), names = list.map(r => r[0]);

  group('pages, the surahs', is => {
    is('the list', list.map(r => r.slice(1)), surahs.map((s, i) => [i + 1, s.verses, s.words, s.simple, s.uthmani, s.roots].map(written).concat(s.medinan ? 'مدنية' : 'مكية')));
    const all = [sum('verses'), sum('words'), sum('simple'), sum('uthmani')];
    is('the sums', rows(page('/surah/'), 'surahs', 'tfoot'), [['القرآن كله', '114', ...all.map(written), written(truth.roots), '']]);
    is('the words over the list', [lead(page('/surah/')), about(page('/surah/'))], [[114, ...all], [114, ...all.slice(0, 3)]]);
    surahs.forEach((s, i) => {
      const at = `/surah/${i + 1}/`, html = page(at), most = Math.max(...LETTERS.split('').map(c => letters[c].per[i][0]));
      is(at + ' name', [...html.matchAll(/<h1>إحصائيات سورة (.*?)<\/h1>/g)].map(m => m[1]), [names[i]]);
      is(at + ' first lines', lead(html), [i + 1, ...s.juz, s.verses, s.words, s.simple, s.uthmani]);
      is(at + ' place', html.includes(`سورة ${names[i]} ${s.medinan ? 'مدنية' : 'مكية'}، `), true);
      is(at + ' description', about(html), [s.verses, s.words, s.simple]);
      is(at + ' facts', [...html.matchAll(/<dd>(.*?)<\/dd>/g)].map(m => m[1]), [s.verses, s.words, s.simple, s.uthmani, s.forms, s.roots, +(s.words / s.verses).toFixed(2), +(s.simple / s.verses).toFixed(2)].map(written));
      is(at + ' roots', rows(html, 'roots'), s.topRoots.map(([x, n]) => [x, written(n)]));
      is(at + ' words', rows(html, 'words'), s.topWords.map(([x, n]) => [x, written(n)]));
      is(at + ' verses', [...html.matchAll(/<h3>[^<]*: الآية (\d+)، وفيها ([^<]*)<\/h3>\n<p class="verse">([^<]*)<\/p>/g)].map(m => [+m[1], numbers(m[2])[0] || ['كلمة واحدة', 'كلمتان'].indexOf(m[2]) + 1, m[3]]), [s.longest, s.shortest]);
      is(at + ' letters', rows(html, 'letters').map(r => [r[0][0], r[1], r[2]]), LETTERS.split('').map(c => [c, written(letters[c].per[i][0]), written(letters[c].per[i][2])]));
      is(at + ' sum of the letters', rows(html, 'letters', 'tfoot').map(r => r.slice(1, 3)), [[written(s.simple), written(s.uthmani)]]);
      is(at + ' bars', [...html.matchAll(/class="bar" style="width:([\d.]+)%"/g)].map(m => +m[1]), LETTERS.split('').map(c => letters[c].per[i][0]).filter(Boolean).map(n => +(n / most * 100).toFixed(1)));
    });
  });
  group('pages, the letters', is => {
    const all = [sum('simple'), sum('uthmani')], order = whole.map(x => x[0]).sort((a, b) => b - a);
    is('the list', rows(page('/letter/'), 'letters').map(r => [r[0][0], ...r.slice(1, 5)]), LETTERS.split('').map((c, i) => [c, written(whole[i][0]), share(whole[i][0] / all[0] * 100), written(whole[i][1]), written(whole[i][2])]));
    is('the sums', rows(page('/letter/'), 'letters', 'tfoot').map(r => r.slice(1, 5)), [[written(all[0]), '', written(sum('verses')), written(all[1])]]);
    is('the words over the list', [lead(page('/letter/')), about(page('/letter/'))], [[...all, order[0], order[1]], all]);
    LETTERS.split('').forEach((c, i) => {
      const at = `/letter/${SLUGS[i]}/`, html = page(at), per = letters[c].per, [n, verses, uthmani] = whole[i], most = Math.max(...per.map(p => p[0])), none = names.filter((_, k) => !per[k][0]);
      is(at + ' first lines', lead(html), [n, verses, parseFloat(share(n / all[0] * 100)), uthmani, 1 + order.filter(x => x > n).length, 31]);
      is(at + ' letter', [one(html, /<b class="sign">(.*?)<\/b>/), about(html)], [c, [n, verses]]);
      is(at + ' surahs', rows(html, 'surahs').map(r => r.slice(0, 5)), per.map((p, k) => [names[k], written(p[0]), share(p[0] / surahs[k].simple * 100), written(p[1]), written(p[2])]));
      is(at + ' sums', rows(html, 'surahs', 'tfoot').map(r => r.slice(1, 5)), [[written(n), share(n / all[0] * 100), written(verses), written(uthmani)]]);
      const said = html.match(/<p>أكثر سورة [^]*?<\/p>/)?.[0] || '', links = [...said.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map(m => m[1]);
      is(at + ' most and none', [links, numbers(text(said))], [[names[per.findIndex(p => p[0] === most)], ...none], [most, ...none.length > 2 ? [none.length] : []]]);
    });
  });
  group('pages, the methodology', is => {
    // The same words in the same order, whatever the marks between them
    const said = t => t.match(/[\p{L}\p{M}\p{N}]+/gu), source = readFileSync(join(root, 'METHODOLOGY.ar.md'), 'utf8').replace(/^<\/?div.*>$/gm, '').replace(/^\d+\. /gm, '').replace(/\]\([^)\s]+\)/g, ' ');
    const html = page('/methodology/').match(/<article>([^]*)<\/article>/)?.[1] || '', got = said(text(html.replace(/<\/?(td|th|li|p|tr|h\d|ul|ol)\b[^>]*>/g, ' '))) || [], expected = said(source), k = expected.findIndex((w, i) => w !== got[i]);
    is('the text' + (k < 0 ? '' : ' at word ' + k), [got.length, got[k]], [expected.length, expected[k]]);
    is('marks left in it', html.replace(/<code[^]*?<\/code>/g, '').match(/\*\*|`|\]\(|^\||^#/m)?.[0], undefined);
  });
  const shown = [...made].filter(([file]) => file.endsWith('.html'));
  group('pages, titles and descriptions', is => {
    const heads = shown.filter(([file]) => file !== '404.html').map(([file, html]) => [file, one(html, /<title>(.*?)<\/title>/), one(html, /<meta name="description" content="([^"]*)"/), html]);
    heads.push(['index.html', one(home, /<title>(.*?)<\/title>/), one(home, /<meta name="description" content="([^"]*)"/), home]);
    for (const k of [1, 2]) is('alike', heads.map(h => h[k]).filter((x, i, a) => a.indexOf(x) !== i), []);
    for (const [file, title, words, html] of heads) {
      if (title.length < 20 || title.length > 65) is(file + ' length of the title', title.length, '20 to 65');
      if (words.length < 70 || words.length > 170) is(file + ' length of the description', words.length, '70 to 170');
      is(file + ' headings', html.slice(0, html.indexOf('</footer>')).match(/<h1[ >]/g)?.length, 1);
      const data = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
      is(file + ' data', data.map(d => d['@type']), [file === 'index.html' ? 'WebSite' : 'BreadcrumbList']);
      if (file === 'index.html') continue;
      const own = SITE + '/' + file.replace(/index\.html$/, '');
      is(file + ' address', [html.match(/rel="canonical" href="(.*?)"/)?.[1], html.match(/property="og:url" content="(.*?)"/)?.[1], data[0].itemListElement.at(-1).item], [own, own, own]);
      if (/undefined|NaN|\bnull\b|\[object/.test(html)) is(file, 'an empty value', 'text');
    }
    // An address that some apps share instead of the one the reader sees, so what they chose is lost
    is('index.html canonical', /rel="canonical"|og:url/.test(home.slice(0, home.indexOf('<style>')).replace(/<!--[^]*?-->/g, '')), false);
    is('404.html', /<meta name="robots" content="noindex">/.test(made.get('404.html')), true);
  });
  group('pages, links and the list of pages', is => {
    const known = new Set(['/', ...shown.filter(([file]) => file !== '404.html').map(([file]) => '/' + file.replace(/index\.html$/, ''))]), next = new Map();
    const words = new Set(['word', 'match', 'surah', 'letter', 'profile']);
    for (const [file, html] of [...shown, ['', home.slice(0, home.indexOf('<script type="text/plain"'))]]) {
      const from = '/' + file.replace(/index\.html$/, ''), to = [];
      for (const [, raw] of html.matchAll(/<a [^>]*?href="([^"]*)"/g)) {
        const url = new URL(text(raw), SITE + from);
        if (url.origin !== SITE) continue;
        if (!known.has(url.pathname) && !FILES.some(f => url.pathname.startsWith('/' + f))) is(from + ' link', raw, 'a page');
        if (url.pathname === '/' && url.hash) for (const k of new URLSearchParams(url.hash.slice(1)).keys()) if (!words.has(k)) is(from + ' link', raw, 'a link that the page reads');
        if (url.pathname === from && url.hash && from !== '/' && !html.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)) is(from + ' link', decodeURIComponent(raw), 'a place in the page');
        to.push(url.pathname);
      }
      for (const [, file] of html.matchAll(/(?:src|href)="\/((?:images|source-font)\/[^"]+)"/g)) if (!existsSync(join(root, file))) is(from + ' file', file, 'a file');
      next.set(from, to);
    }
    const reached = new Set(['/']), queue = ['/'];
    while (queue.length) for (const to of next.get(queue.shift()) || []) if (known.has(to) && !reached.has(to)) { reached.add(to); queue.push(to); }
    // The lists are the way to the pages, even where another page has a link to them
    const children = path => [...known].filter(p => p.startsWith(path) && p !== path), missing = (from, wanted) => wanted.filter(p => !next.get(from)?.includes(p));
    is('not linked from the first page', missing('/', ['/surah/', '/letter/', '/methodology/']), []);
    for (const [path, n] of [['/surah/', 114], ['/letter/', 31]]) is('not linked from ' + path, [children(path).length, missing(path, children(path))], [n, []]);
    is('pages without a way from the first', [...known].filter(p => !reached.has(p)), []);
    is('sitemap', [...made.get('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]).sort(), [...known].map(p => SITE + p).sort());
    is('robots', made.get('robots.txt').includes(`Sitemap: ${SITE}/sitemap.xml`) && !/Disallow: \S/.test(made.get('robots.txt')), true);
    // Google reads the first two megabytes of a page, so the links have to come before the texts
    is('links in the part of index.html that is read', Buffer.byteLength(home.slice(0, home.indexOf('</footer>'))) < 2e6 && home.indexOf('</footer>') > 0, true);
    for (const f of FILES) is(f, existsSync(join(root, f)), true);
  });
  return answers;
}
