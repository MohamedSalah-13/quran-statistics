// Puts the texts of src/wording/page.js in the places that src/template.html names between double braces.
// A list repeats its line of the template for each of its items. A name without a text stops the build
export function fill(template, texts) {
  const text = name => {
    if (!Object.hasOwn(texts, name)) throw new Error(`template: there is no text named ${name}`);
    return texts[name];
  };
  const page = template.replace(/^.*\{\{.*$/gm, line => {
    const names = [...line.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]), list = names.find(name => Array.isArray(text(name)));
    if (list && names.length > 1) throw new Error(`template: the list ${list} needs a line of its own`);
    const filled = value => line.replace(/\{\{(\w+)\}\}/g, (_, name) => value ?? text(name));
    return list ? text(list).map(filled).join('\n') : filled();
  });
  if (/\{\{|\}\}/.test(page)) throw new Error('template: a name between double braces is not complete');
  return page;
}
