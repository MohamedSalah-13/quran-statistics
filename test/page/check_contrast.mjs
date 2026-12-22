// Checks the page in the high contrast mode of the system, where the browser replaces its colours.
// The marks over a word become opaque there unless the page says otherwise, and hide the word itself.
// The bars, the pressed buttons and the search box are seen by their background alone, and the browser takes it away. check.mjs runs it
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { browser, flags, watch } from '../../build/browser.mjs';

// Runs in the page: a letter, a word, two words in one verse, a word that matches both, and a phrase with one word that matches both
async function driver() {
  let n = 0;
  const step = what => fetch('/step', { method: 'POST', body: JSON.stringify([++n, what]), keepalive: true }).catch(() => {});
  // The switch that turns the mode on may do nothing on some systems. The rules written for the mode are then used without it
  if (!matchMedia('(forced-colors:active)').matches) for (const sheet of document.styleSheets) for (const rule of sheet.cssRules)
    if (/forced-colors/.test(rule.media?.mediaText)) rule.media.mediaText = 'all';
  const go = hash => new Promise(done => { addEventListener('hashchange', () => setTimeout(done, 50), { once: true }); location.hash = hash; });
  await document.fonts.ready;
  for (const [hash, should] of [['letter=ق', 'solid'], ['word=رحمة', 'solid'], ['word=الصلاة&and=الزكاة', 'double second,solid'], ['word=الرحمن&and=ر+ح+م&surah=1', 'double second,solid,solid both'], ['word=الله&and=سبيل+الله&surah=2', 'double second,solid,solid both']]) {
    step('high contrast, ' + hash);
    await go(hash);
    const marks = [...document.querySelectorAll('#ayat .tint')], lines = new Set();
    if (!marks.length) return 'no marks in ' + hash;
    for (const mark of marks) {
      const c = getComputedStyle(mark);
      if (!/^rgba\(.*, 0\)$/.test(c.backgroundColor) || c.mixBlendMode !== 'normal') return `the mark hides the word in ${hash}: ${c.backgroundColor}, ${c.mixBlendMode}`;
      if (parseFloat(c.borderBottomWidth) < 3) return 'no line under the word in ' + hash;
      // The line lies below the place of the word and behind the text. In front of it, it hides the marks under a word, as in نوحٍ, and over the next line.
      // The browser puts a plate behind every text in this mode, and a line behind the text is seen only without it
      if (c.zIndex !== '-1' || getComputedStyle(mark.parentNode).forcedColorAdjust !== 'none') return `the line is not behind the text in ${hash}`;
      if (mark.clientHeight + 1 < parseFloat(mark.style.height)) return `the line covers the foot of the word in ${hash}`;
      lines.add(c.borderBottomStyle + (mark.classList.contains('both') ? ' both' : mark.classList.contains('two') ? ' second' : ''));
    }
    if ([...lines].sort().join() !== should) return `the lines in ${hash} are ${[...lines]} instead of ${should}`;
  }
  // The colours of the system, as the browser gives them
  const probe = document.body.appendChild(document.createElement('i')), system = {};
  probe.style.forcedColorAdjust = 'none';
  for (const name of ['Canvas', 'CanvasText', 'Highlight', 'HighlightText']) { probe.style.color = name; system[name] = getComputedStyle(probe).color; }
  probe.remove();
  const bad = [];
  const is = (what, element, property, name) => { const colour = element && getComputedStyle(element)[property]; if (colour !== system[name]) bad.push(`${what} is ${colour} instead of ${name}`); };
  const button = (what, b) => {
    const on = b.getAttribute('aria-pressed') === 'true';
    if (on) { is(what + ', pressed', b, 'backgroundColor', 'Highlight'); is('the text of ' + what + ', pressed', b.querySelector('b') || b, 'color', 'HighlightText'); is('the ring of ' + what + ', pressed', b, 'outlineColor', 'CanvasText'); }
    else if (getComputedStyle(b).backgroundColor === system.Highlight) bad.push(what + ' looks pressed');
    return on;
  };
  const bars = (what, list, bar) => {
    if (!list.length) bad.push('no ' + what);
    for (const b of list) {
      const name = `${what} ${b.querySelector('b').textContent}`;
      is('the bar of ' + name, b.querySelector(bar), 'backgroundColor', button(name, b) ? 'HighlightText' : 'CanvasText');
      // The plate that the browser puts behind a letter covers the foot of its bar, and the whole of a short one
      if (getComputedStyle(b.querySelector('b')).forcedColorAdjust !== 'none') bad.push('a plate behind ' + name);
    }
    return list.filter(b => b.getAttribute('aria-pressed') === 'true').length;
  };
  const all = selector => [...document.querySelectorAll(selector)];
  step('high contrast, the bars, the pressed buttons and the fields');
  await go('letter=ق&with=ك&surah=2-20');
  if (bars('letter', all('.key'), 'span') !== 1) bad.push('not one pressed letter');
  const buttons = all('.btn[aria-pressed]');
  if (buttons.filter(b => button(b.textContent.trim(), b)).length < 3) bad.push('few pressed buttons');
  // A field without an edge is an empty place in this mode. The button of the search box shares the edge of its field
  const edge = (what, element, ...sides) => {
    const c = getComputedStyle(element);
    for (const side of sides) if (parseFloat(c[`border${side}Width`]) < 1 || c[`border${side}Style`] === 'none' || [system.Canvas, 'rgba(0, 0, 0, 0)'].includes(c[`border${side}Color`])) bad.push(`no edge at the ${side.toLowerCase()} of ${what}`);
  };
  const fields = all('input:not([type=checkbox],[type=radio]),select').filter(e => e.checkVisibility());
  if (!fields.some(e => e.id === 'word')) bad.push('no search box');
  for (const field of fields) edge('the field ' + field.id, field, 'Top', 'Right', 'Bottom', 'Left');
  edge('the search button', document.querySelector('#ask button'), 'Top', 'Bottom', 'Left');
  // The chart: the two sides and their key, the columns outside the chosen surahs, and what is written in it
  const swatches = all('#legend i'), columns = all('#svg path');
  is('the key of the first', swatches[0], 'backgroundColor', 'CanvasText');
  is('the key of the second', swatches[1], 'backgroundColor', 'Highlight');
  // A column outside them has the colour of its own side, half way or more to the page. The grey of the system is near the colour of the text in some themes
  const parts = colour => colour.match(/[\d.]+/g).slice(0, 3).map(n => colour.startsWith('color(') ? n * 255 : +n), page = parts(system.Canvas);
  for (const [side, name] of [['--bar', 'CanvasText'], ['--bar2', 'Highlight']]) {
    const [chosen, other] = [side, side + '-off'].map(v => columns.find(c => c.getAttribute('style').includes(`(${v})`)));
    is('a chosen column of ' + side, chosen, 'fill', name);
    const fill = other && getComputedStyle(other).fill, faded = fill && parts(system[name]).map((from, k) => [page[k] - from, parts(fill)[k] - from]).filter(([all]) => Math.abs(all) > 20).map(([all, some]) => some / all);
    if (!faded || Math.min(...faded) < .5 || Math.max(...faded) > .8 || Math.max(...faded) - Math.min(...faded) > .05) bad.push(`a column of ${side} outside the chosen surahs is ${fill}`);
  }
  for (const text of all('#svg text')) is('the text of the chart', text, 'fill', 'CanvasText');
  // The sign beside a count, before the buttons of a word and in the key is the line under that word
  const line = (selector, pseudo) => { const e = document.querySelector(selector), c = e && getComputedStyle(e, pseudo); return c ? `${c.borderBottomWidth} ${c.borderBottomStyle} ${c.borderBottomColor}, top ${c.borderTopWidth}` : 'missing'; };
  const same = (what, ...signs) => { const lines = signs.map(s => line(...s)); if (new Set(lines).size > 1 || lines[0] === 'missing') bad.push(`the signs of ${what} differ: ${lines.join(' / ')}`); return lines[0]; };
  await go('word=الرحمن&and=ر+ح+م&surah=1');
  const first = same('the first word', ['#ayat .tint:not(.two)'], ['#marks .hue:not(.two)'], ['.each span:not(.two) i'], ['#ways', '::before']);
  const second = same('the second word', ['#ayat .tint.two:not(.both)'], ['#marks .hue.two'], ['.each .two i'], ['#ways2', '::before']);
  if (first === second) bad.push('both words have one sign');
  await go('word=الجنة&and=النار&andop=or&surah=2');
  same('a word or another', ['#ayat .tint'], ['#ways', '::before'], ['#ways2', '::before']);
  await go('word=' + document.querySelector('.rank b').textContent + '&match=root');
  if (bars('root', all('.rank'), 'i') !== 1) bad.push('not one pressed root');
  if (bad.length) return [...new Set(bad)].slice(0, 6).join('; ');
  return 'the words, the bars, the pressed buttons and the fields are seen';
}
export const seen = 'the words, the bars, the pressed buttons and the fields are seen';

export async function highContrast(root) {
  const page = readFileSync(join(root, 'index.html'), 'utf8')
    .replace('</body>', () => `<script>addEventListener('load',()=>(${driver})().catch(e=>e.stack).then(answer=>fetch('/done',{method:'POST',body:JSON.stringify(answer)})))</script></body>`);
  const profile = mkdtempSync(join(tmpdir(), 'quran-check-'));
  const answer = await new Promise((done, fail) => {
    let child;
    const server = http.createServer((q, r) => {
      if (q.method !== 'POST') { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(page); }
      let body = ''; q.setEncoding('utf8').on('data', d => { body += d; }).on('end', () => {
        r.end();
        if (q.url === '/step') return watcher.step(body);
        watcher.done(); stop(); done(JSON.parse(body));
      });
    }).listen(0, '127.0.0.1', () => {
      child = spawn(browser, [...flags, '--force-high-contrast', '--window-size=1280,900', '--user-data-dir=' + profile, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
      watcher.browser(child);
    });
    const stop = () => { child?.kill(); server.close(); server.closeAllConnections(); };
    const watcher = watch('the page in high contrast', 2, stop, fail);
  });
  // The browser may still hold its folder for a moment
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* a leftover in the temporary folder does no harm */ }
  return answer;
}
