// Checks the verses in the high contrast mode of the system, where the browser replaces the colours of the page.
// The marks over a word become opaque there unless the page says otherwise, and hide the word itself. check.mjs runs it
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { browser, flags, watch } from './browser.mjs';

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
  return 'the words are seen, with a line under each';
}
export const seen = 'the words are seen, with a line under each';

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
