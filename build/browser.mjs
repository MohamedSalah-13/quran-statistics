// Finds the browser that the check and the pictures use. Set BROWSER to choose another one
import { existsSync } from 'node:fs';
export const browser = [process.env.BROWSER, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!browser) throw new Error('no browser found, set BROWSER to its path');
export const flags = ['--headless=new', '--disable-gpu', '--no-first-run', ...process.env.CI ? ['--no-sandbox'] : []];
