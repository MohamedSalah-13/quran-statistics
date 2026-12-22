// Checks the installed page: its icons and preview picture, and that it opens without a connection yet never holds back a new version
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { browser, flags, watch } from '../../build/browser.mjs';

// What is wrong with the files that phones and messaging apps read, or '' if nothing is
export function wrongFiles(root) {
  const page = readFileSync(join(root, 'index.html'), 'utf8'), head = page.slice(0, page.indexOf('<style>'));
  const attribute = (pattern, name) => { const tag = head.match(/<(?:meta|link)[^>]*>/g).find(t => t.includes(pattern)); return tag && new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1]; };
  const size = file => { if (!existsSync(join(root, file))) return 'missing'; const b = readFileSync(join(root, file)); return b.toString('latin1', 1, 4) === 'PNG' ? `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` : 'not a PNG'; };
  const wrong = [], same = (what, is, should) => { if (is !== should) wrong.push(`${what}: ${is} instead of ${should}`); };

  const manifest = JSON.parse(readFileSync(join(root, attribute('rel="manifest"', 'href')), 'utf8'));
  for (const i of manifest.icons) same(i.src, size(i.src), i.sizes);
  for (const need of ['192x192', '512x512']) if (!manifest.icons.some(i => i.sizes === need && !i.purpose)) wrong.push(`no ${need} icon`);
  if (!manifest.icons.some(i => i.purpose === 'maskable')) wrong.push('no icon for Android to cut');
  // The title is written for search engines. The name is what the page calls itself, in the three places that say it
  for (const [what, name] of [['heading', /<h1>(.*?)<\/h1>/.exec(page)?.[1]], ['shared title', attribute('property="og:title"', 'content')], ['name of the site', JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(head)?.[1] || '{}').name]]) same(what, name, manifest.name);
  same('apple icon', size(attribute('rel="apple-touch-icon"', 'href')), '180x180');
  same('tab icon', size(attribute('rel="icon"', 'href')), attribute('rel="icon"', 'sizes'));

  const site = `https://${readFileSync(join(root, 'CNAME'), 'utf8').trim()}/`, picture = attribute('property="og:image"', 'content');
  if (!picture.startsWith(site)) wrong.push(`the preview picture is not on ${site}`);
  else {
    const file = picture.slice(site.length);
    same('preview picture', size(file), ['width', 'height'].map(d => attribute(`"og:image:${d}"`, 'content')).join('x'));
    // WhatsApp leaves out heavy pictures
    if (existsSync(join(root, file)) && readFileSync(join(root, file)).length > 300000) wrong.push('the preview picture is too heavy');
  }
  return wrong.join(', ');
}

// Runs in a page beside the real one, which it opens in a frame: the site is up, down, up with a new version, silent, then failing
async function driver() {
  const wait = ms => new Promise(done => setTimeout(done, ms)), tell = state => fetch('/state', { method: 'POST', body: state });
  // Tells the check what the driver is doing, so a driver that stops answering says where it stopped
  let n = 0;
  const step = what => fetch('/step', { method: 'POST', body: JSON.stringify([++n, what]), keepalive: true }).catch(() => {});
  const frame = document.body.appendChild(document.createElement('iframe'));
  const open = async (address = '/') => {
    const t = performance.now();
    await Promise.race([new Promise(done => { frame.onload = done; frame.src = address + '?n=' + t; }), wait(15000)]);
    let d; try { d = frame.contentDocument; } catch { /* the browser's own error page */ }
    return { title: d?.title ?? 'no page', verses: d?.querySelectorAll('.aya').length ?? 0, seconds: (performance.now() - t) / 1000 };
  };
  step('open the page with a connection');
  const out = {}, first = await open(), name = first.title;
  if (!first.verses) return { error: 'the page did not open' };
  step('wait for the worker to be ready');
  await navigator.serviceWorker.ready;
  step('wait for the worker to take the page');
  for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await wait(100);
  if (!navigator.serviceWorker.controller) return { error: 'the worker did not start' };
  const line = r => `${r.title === name ? 'the page' : r.title}${r.verses ? '' : ' without verses'}`;

  step('no connection');
  await tell('down');
  out['no connection'] = line(await open()) + ', ' + line(await open('/index.html'));
  step('a new version');
  await tell('new');
  out['a new version'] = line(await open());
  step('no connection after it');
  await tell('down');
  out['no connection after it'] = line(await open());
  // A page cut half way never finishes loading
  step('half a page');
  await tell('half');
  await Promise.race([open(), wait(2000)]);
  step('no connection after half a page');
  await tell('down');
  out['no connection after half a page'] = line(await open());
  step('no answer');
  await tell('silent');
  const slow = await open();
  out['no answer'] = line(slow) + (slow.seconds < 8 ? '' : ` after ${Math.round(slow.seconds)} seconds`);
  step('a failing server');
  await tell('failing');
  out['a failing server'] = line(await open());
  step('another file');
  await tell('new');
  const other = await fetch('/other');
  out['another file'] = `${other.status} ${await other.text()}`;
  step('another page');
  await open('/other');
  out['another page'] = frame.contentDocument.body.textContent;
  step('another page with no connection');
  await tell('down');
  out['another page with no connection'] = line(await open('/other'));
  return out;
}
export const should = {
  'no connection': 'the page, the page', 'a new version': 'new version', 'no connection after it': 'new version', 'no connection after half a page': 'new version',
  'no answer': 'new version', 'a failing server': 'new version', 'another file': '404 nothing here', 'another page': 'nothing here', 'another page with no connection': 'no page without verses',
};

export async function offline(root) {
  const page = readFileSync(join(root, 'index.html'), 'utf8'), types = { png: 'image/png', js: 'text/javascript', webmanifest: 'application/manifest+json' };
  const changed = page.replace(/<title>.*?<\/title>/, '<title>new version</title>');
  const profile = mkdtempSync(join(tmpdir(), 'quran-check-'));
  let state = 'up', child;
  const shown = await new Promise((done, fail) => {
    const server = http.createServer((q, r) => {
      const path = new URL(q.url, 'http://x').pathname, html = text => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); r.end(text); };
      if (q.method === 'POST') {
        let body = ''; q.setEncoding('utf8').on('data', d => { body += d; }).on('end', () => {
          r.end();
          if (path === '/state') state = body;
          else if (path === '/step') watcher.step(body);
          else { watcher.done(); stop(); done(JSON.parse(body)); }
        });
        return;
      }
      if (path === '/driver') return html(`<!DOCTYPE html><body><script>(${driver})().catch(e=>({error:e.stack})).then(o=>fetch('/done',{method:'POST',body:JSON.stringify(o)}))</script>`);
      if (state === 'down') return q.socket.destroy();
      if (state === 'silent') return;
      if (state === 'failing') { r.writeHead(503); return r.end('failing'); }
      if (path === '/' || path === '/index.html') {
        if (state !== 'half') return html(state === 'new' ? changed : page);
        r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': Buffer.byteLength(page) });
        return r.write(page.slice(0, page.length >> 1), () => q.socket.destroy());
      }
      const file = join(root, path), type = types[path.split('.').pop()];
      if (type && existsSync(file)) { r.writeHead(200, { 'content-type': type }); return r.end(readFileSync(file)); }
      r.writeHead(404, { 'content-type': 'text/plain' }); r.end('nothing here');
    }).listen(0, '127.0.0.1', () => {
      child = spawn(browser, [...flags, '--window-size=1280,900', '--user-data-dir=' + profile, `http://127.0.0.1:${server.address().port}/driver`], { stdio: 'ignore' });
      watcher.browser(child);
    });
    const stop = () => { child?.kill(); server.close(); server.closeAllConnections(); };
    const watcher = watch('the installed page', 2, stop, fail);
  });
  // The browser may still hold its folder for a moment
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* a leftover in the temporary folder does no harm */ }
  return shown;
}
