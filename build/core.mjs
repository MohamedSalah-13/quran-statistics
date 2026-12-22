// Runs the counting code of the page without a page, for the fast tests and for the pages of the surahs and letters.
// The files and their order come from src/template.html, so there is no second list to keep
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
// The code under src/core, and the names of counts, which read nothing from the page either
const files = [...read('src/template.html').matchAll(/^\/\*include ((?:core\/|wording\/numbers)[a-z/-]*\.js)\*\/$/gm)].map(m => m[1]);
if (files.length < 2) throw new Error('core: no files found in the template');

// names: the functions and values to give back. If the code reaches for the page or its state, it stops with an error that names what it wanted
export function core(names) {
  const page = read('index.html');
  const readText = name => {
    const text = page.match(new RegExp(`<script type="text/plain" id="text-${name}">([^]*?)</script>`));
    if (!text) throw new Error(`core: the text ${name} is not in index.html`);
    return text[1];
  };
  const absent = ['document', 'window', 'location', 'navigator', 'localStorage'];
  return new Function('readText', ...absent, `'use strict';\n${files.map(name => read('src/' + name)).join('\n')}\nreturn {${names}};`)(readText);
}
export const coreFiles = files;
