// The counting code of the page for Node.js: the fast tests, and the pages of the surahs and letters. The texts are read from index.html, so build it first
import { readdirSync, readFileSync } from 'node:fs';
import { readFrom } from '../src/core/source.js';
const at = path => new URL('../' + path, import.meta.url);

let page;
readFrom(name => {
  page ??= readFileSync(at('index.html'), 'utf8');
  const text = page.match(new RegExp(`<script type="text/plain" id="text-${name}">([^]*?)</script>`));
  if (!text) throw new Error(`core: the text ${name} is not in index.html`);
  return text[1];
});
// Everything that src/core exports, and the names of its codes and counts, under one name: there is no second list of files to keep
const files = readdirSync(at('src/core')).filter(name => name.endsWith('.js')).map(name => 'core/' + name).concat('wording/numbers.js', 'wording/names.js');
export const core = {};
for (const file of files) for (const [name, value] of Object.entries(await import(at('src/' + file)))) {
  if (name in core) throw new Error(`core: ${name} is exported twice, the second time by ${file}`);
  core[name] = value;
}
