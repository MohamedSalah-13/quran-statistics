// The counting code for the fast tests, without a page or a browser
import { core } from '../../build/core.mjs';
export const q = core('NAMES,MADANI,JUZ,LETTERS,MODES,SORTS,WHOLE,load,links,roots,lemmas,spellings,bare,search,suit,pick,only,sortable,isVerse,together,combine,count,size,fits,chosen,formsOf,letterName,countOf,versesOf,sizeOf,collect,tables,summarize,scopeStats,allStats,vocabulary,ranking,company,concordance,termStats,termOf,placesOf,wordsByPlace,kindName,verbAt,fmt,pct,times,verses,ayahs');
// The scope of the page as it opens, with what differs
export const scope = change => ({ ...q.WHOLE, ...change });
export const letter = c => q.LETTERS.find(l => l.c === c);
// What the page shows for a letter, a word or several words in a scope: [the total, the verses]
export function shown(x, where = q.WHOLE) {
  const { sum } = q.collect(x, q.chosen(where), where);
  return [sum.total, sum.verses];
}
// Words joined as in the page: pairs of [how they join the first, the word]
export const joined = (first, ...rest) => q.combine([{ x: first, op: '' }, ...rest.map(([op, x]) => ({ x, op }))]);
