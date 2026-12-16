// Puts both Tanzil texts, unchanged and with their copyright notices, inside the page: node build/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL('../' + p, import.meta.url);
let page = readFileSync(at('build/template.html'), 'utf8');
for (const kind of ['simple', 'uthmani']) {
  const text = readFileSync(at(`source-text/quran-${kind}.txt`), 'utf8');
  if (/<\/script|<!--/i.test(text)) throw new Error(`${kind}: the text would break out of its script tag`);
  const verses = text.split('\n').filter(l => /^\d+\|\d+\|./.test(l)).length;
  if (verses !== 6236) throw new Error(`${kind}: expected 6236 verses, found ${verses}`);
  const parts = page.split(`/*${kind.toUpperCase()}_TEXT*/`);
  if (parts.length !== 2) throw new Error(`${kind}: placeholder must occur exactly once`);
  page = parts.join(text);
  if (!page.includes(text)) throw new Error(`${kind}: text was altered`);
}
writeFileSync(at('index.html'), page);
console.log(`index.html written: ${Math.round(Buffer.byteLength(page) / 1024)} KB`);
