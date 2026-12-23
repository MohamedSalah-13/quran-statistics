import {JUZ,load} from './text.js';
import {roots} from './roots.js';
import {spellings} from './words.js';

// الكلمات والجذور تتبع تقسيم الإملائي دائمًا. الحروف تتبع الرسم المعروض.
// النطاق العام يحترم الجزء، أما صفحة السورة والمقارنة فتحسبان السورة كاملة.
export function summarize(list, {juz, basmala}) {
  const forms=spellings(), root=roots(), begin=JUZ[juz-1], end=JUZ[juz];
  const info={verses:0, words:0, letters:0, openings:0, verseWords:0, verseLetters:0,
    word:new Map(), root:new Map(), first:new Map(), last:new Map()};
  const increase=(map,key)=>map.set(key,(map.get(key)||0)+1);
  for (const s of list) {
    const index=s.n-1;
    s.parts.forEach((p,i)=>{
      if ((!basmala&&!p.a)||(juz&&(p.o<begin||p.o>=end))) return;
      const words=forms.at[index][i], letters=p.k.replace(/ /g,'').length;
      info.words+=words.length;
      info.letters+=letters;
      for (const id of words) increase(info.word,forms.names[id]);
      for (const id of root.at[index][i]) if (id) increase(info.root,root.names[id]);
      if (!p.a) {info.openings++; return}
      info.verses++;
      info.verseWords+=words.length;
      info.verseLetters+=letters;
      increase(info.first,forms.names[words[0]]);
      increase(info.last,forms.names[words[words.length-1]]);
      const row={p,words:words.length,letters};
      for (const k of ['words','letters']) {
        if (!info['min'+k]||row[k]<info['min'+k][k]) info['min'+k]=row;
        if (!info['max'+k]||row[k]>info['max'+k][k]) info['max'+k]=row;
      }
    });
  }
  return info;
}
let recentScope, entireBook;
export function scopeStats(list, scope) {
  const key=[scope.kind,scope.juz,scope.basmala,...list.map(s=>s.n)].join('/');
  if (recentScope?.key!==key) recentScope={key,data:summarize(list,scope)};
  return recentScope.data;
}
export function allStats(scope) {
  const key=scope.kind+scope.basmala;
  if (entireBook?.key!==key) entireBook={key,data:summarize(load(scope.kind),{...scope,juz:0})};
  return entireBook.data;
}
export function vocabulary(map,rule='all',other) {
  return [...map].filter(([name,n])=>{
    switch(rule){
      case 'once': return n===1;
      case 'twice': return n===2;
      case 'exclusive': return n===other.get(name);
      case 'shared': return other.has(name);
      case 'only': return !other.has(name);
      default: return true;
    }
  }).sort(([a,x],[b,y])=>y-x||(a<b?-1:a>b?1:0));
}
