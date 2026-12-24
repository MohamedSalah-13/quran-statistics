import {load,MADANI} from './text.js';
import {bare} from './spelling.js';
import {roots,isRoot} from './roots.js';
import {SORTS,kindAt,isSort} from './morphology.js';
import {spellings} from './words.js';

/* صفحة الجذر أو الكلمة: كل مواضعه في القرآن كله، مجموعة بالكتابة والتشكيل والنوع والسورة.
   يُبنى فهرس المواضع مرة واحدة عند فتح أول صفحة: لكل رقم جذر أو كتابة قائمة [السورة، المقطع، الكلمة] */
const termPlaces={};
export function placesOf(root){
  const key=root?'root':'word';if(termPlaces[key])return termPlaces[key];
  const {names,at}=root?roots():spellings(),ids=new Map(names.map((name,id)=>[name,id])),list=names.map(()=>[]);
  at.forEach((parts,s)=>parts.forEach((words,i)=>words.forEach((id,w)=>list[id].push([s,i,w]))));
  ids.delete('');
  return termPlaces[key]={ids,list};
}
/* الكلمة بتشكيلها، دون علامات الوقف والتطويل */
const voweled=t=>t.replace(/[\u0640\u06d6-\u06ed]/g,'');
/* كلمات السور المكية ثم المدنية، لحساب النسبة لكل ألف كلمة */
export const wordsByPlace=bas=>load('simple').reduce((sum,s)=>{for(const p of s.parts)if(p.a||bas)sum[+MADANI.has(s.n)]+=p.t.split(' ').length;return sum},[0,0]);
/* typeOf تعطي اسم نوع الكلمة من رقم سورتها ومقطعها وموضعها فيه، والمواضع تُجمع في kind بهذا الاسم */
export function termStats(root,name,bas,typeOf){
  const {ids,list}=placesOf(root);if(!ids.has(name))return null;
  const simple=load('simple'),verses=new Set(),maps={form:new Map(),vowel:new Map(),kind:new Map(),root:new Map(),surah:new Map()};
  const sorts=new Map([...SORTS.keys()].map(t=>[t,0])),byPlace=[0,0],count=(map,key)=>map.set(key,(map.get(key)||0)+1);
  let n=0,first=null,last=null;
  for(const at of list[ids.get(name)]){
    const [s,i,w]=at,p=simple[s].parts[i];if(!p.a&&!bas)continue;
    const kind=kindAt(s,i,w);n++;byPlace[+MADANI.has(s+1)]++;
    if(p.a){verses.add(p.o);first||=at;last=at}
    count(maps.form,spellings().names[spellings().at[s][i][w]]);count(maps.vowel,voweled(p.t.split(' ')[w]));
    count(maps.kind,typeOf(s,i,w));count(maps.root,roots().names[roots().at[s][i][w]]);count(maps.surah,s+1);
    for(const t of SORTS.keys())if(isSort(kind,t))sorts.set(t,sorts.get(t)+1);
  }
  return {n,verses:verses.size,first,last,byPlace,sorts,...maps};
}
/* الصفحة التي تخص نتيجة البحث: صفحة الجذر، أو صفحة الكلمة الكاملة كما كُتبت في الإملائي */
export function termOf(w){
  if(isRoot(w))return {root:true,name:w.root.name};
  const name=bare(w.q);
  return w.as==='whole'&&w.whole.n&&placesOf(false).ids.has(name)?{root:false,name}:null;
}
