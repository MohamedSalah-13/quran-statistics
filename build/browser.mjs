// Finds the browser that the check and the pictures use. Set BROWSER to choose another one
import { existsSync } from 'node:fs';
export const browser = [process.env.BROWSER, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!browser) throw new Error('no browser found, set BROWSER to its path');
export const flags = ['--headless=new', '--disable-gpu', '--no-first-run', ...process.env.CI ? ['--no-sandbox'] : []];

// Waits for a page in the browser to answer, and says where it stopped if it does not.
// The page posts [n, what] to /step as it begins each step; give that body to step().
// what names the page in the error, such as 'the page'. stop closes the browser and the server, fail rejects
export function watch(what, minutes, stop, fail) {
  const steps = [], started = Date.now();
  let over = false;
  const seconds = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
  const where = () => {
    if (!steps.length) return 'It never started its checks: the page did not load, or its code failed before the first step.';
    const [last] = steps.slice(-1), before = steps.slice(-6, -1);
    return [`It stopped at: ${last.what}, ${seconds(Date.now() - last.at)} after that step began.`,
      ...before.length ? ['The steps before it, with the time each took:', ...before.map((s, i) => `  ${s.what}: ${seconds((before[i + 1] || last).at - s.at)}`)] : []].join('\n');
  };
  const end = error => { if (over) return; over = true; clearTimeout(limit); stop(); fail(error); };
  const limit = setTimeout(() => end(new Error(`${what} gave no answer in ${minutes} minutes.\n${where()}`)), minutes * 60000);
  return {
    // The reports may arrive out of order, so they are kept in the order the page sent them
    step(body) { const [n, step] = JSON.parse(body); steps.push({ n, what: step, at: Date.now() }); steps.sort((a, b) => a.n - b.n); },
    browser(child) {
      child.on('error', end);
      // A browser that closes by itself will never answer, so there is no need to wait for the limit
      child.on('exit', (code, signal) => end(new Error(`the browser closed by itself (${signal || 'code ' + code}) after ${seconds(Date.now() - started)}, while ${what} was open.\n${where()}`)));
    },
    // The page answered: closing the browser now is expected
    done() { over = true; clearTimeout(limit); },
  };
}
