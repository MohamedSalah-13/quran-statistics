// Joins the modules under src/ into the one script of the page, and refuses code that names something nobody declared
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { buildSync, transformSync } from 'esbuild';
const root = fileURLToPath(new URL('..', import.meta.url));

// What JavaScript has everywhere, such as Map and Intl. The code that counts and words the numbers may use nothing else
const LANGUAGE = new Set(vm.runInNewContext('Object.getOwnPropertyNames(globalThis)'));
// What the interface takes from the browser. A new name is added here on purpose, so a mistyped one cannot pass for it
const BROWSER = new Set(['document', 'window', 'location', 'history', 'navigator', 'localStorage', 'addEventListener', 'setTimeout', 'clearTimeout', 'scrollTo', 'scrollBy', 'scrollY', 'innerHeight',
  'matchMedia', 'getSelection', 'getComputedStyle', 'ResizeObserver', 'Option', 'Blob', 'URL', 'URLSearchParams', 'TextEncoder']);
// What the build writes into the script: the page names the version of its counting rules, read from the document itself
const version = readFileSync(root + 'METHODOLOGY.ar.md', 'utf8').match(/^\*\*الإصدار (\d+\.\d+)\*\*/m)?.[1];
if (!version) throw new Error('methodology: version not found');
const WRITTEN = { METHODOLOGY_VERSION: JSON.stringify(version) };
const pure = name => /^src\/(core|state|wording)\//.test(name);

const KEYWORDS = new Set(('async await break case catch class const continue debugger default delete do else enum export extends false finally for from function get if import in instanceof let new null of '
  + 'return set static super switch this throw true try typeof var void while with yield').split(' '));
// The names that a module uses and neither declares nor imports. esbuild puts a definition in place of such a name only, so every word is defined as a marked one and the marks are read back
export function freeNames(code) {
  const words = [...new Set(code.match(/[A-Za-z_$][\w$]*/g))].filter(word => !KEYWORDS.has(word));
  const marked = transformSync(code, { define: Object.fromEntries(words.map(word => [word, 'FREE_NAME_' + word])), logLevel: 'silent' }).code;
  return new Set([...marked.matchAll(/\bFREE_NAME_([\w$]+)/g)].map(m => m[1]));
}
export const undeclared = (name, code) => [...freeNames(code)].filter(word => !LANGUAGE.has(word) && (pure(name) || !BROWSER.has(word) && !(word in WRITTEN)));

// code: the script. modules: the name of each source file in it, with the names of those it imports
export function bundle() {
  const built = buildSync({ absWorkingDir: root, entryPoints: ['src/main.js'], bundle: true, format: 'iife', target: 'esnext', charset: 'utf8', define: WRITTEN, write: false, metafile: true, logLevel: 'silent' });
  if (built.warnings.length) throw new Error(built.warnings.map(w => `${w.location?.file}:${w.location?.line}: ${w.text}`).join('\n'));
  const modules = new Map(Object.entries(built.metafile.inputs).map(([name, { imports }]) => [name, imports.map(i => i.path)]));
  const wrong = [...modules.keys()].flatMap(name => undeclared(name, readFileSync(root + name, 'utf8')).map(word => `${name}: ${word} ${BROWSER.has(word) ? 'belongs to the browser, which only src/ui and src/export may use' : 'is not declared or imported'}`));
  if (wrong.length) throw new Error(wrong.join('\n'));
  return { code: built.outputFiles[0].text, modules };
}
