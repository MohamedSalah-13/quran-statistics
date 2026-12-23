import {readText} from './source.js';
import {load} from './text.js';
import {links} from './alignment.js';
import {bare} from './spelling.js';
import {isRoot} from './roots.js';

/* المدخل المعجمي لكل كلمة في النص الإملائي كما وضعه المصدر، أي الكلمة التي تُطلب بها في المعجم: «كِتَٰب» لكتابه والكتب، و«قَالَ» ليقولون وقل.
   يُقرأ عند أول حاجة إليه. names: أسماء المداخل بحروفها وحركاتها، وأولها ''. keys: لكل مفتاح مداخله، فكلمة «مما» لها مدخلان.
   at: لكل سورة ومقطع مفتاح كل كلمة. ويميز المصدر مدخلين متطابقين برقم، فيُكتب الثاني «صَٰلِح٢» */
let lemmaTable=null;
export function lemmas(){
  if(lemmaTable)return lemmaTable;
  const names=[''],keys=[[]],usual=new Map(),others=new Map();let order='',next=0,serial=0;
  readText('lemmas').split('\n').forEach(line=>{
    if(line[0]==='#'||line[1]!==' ')return;
    const rest=line.slice(2).split(' ').filter(Boolean);
    if(line[0]==='~')for(const name of rest){keys.push([names.length]);names.push(name)}
    else if(line[0]==='&')for(const pair of rest)keys.push(pair.split('.').map(x=>parseInt(x,36)));
    else if(line[0]==='=')order=rest.join('');
    else if(line[0]==='+'){let at=-1;for(const x of rest)others.set(at+=parseInt(x.slice(3),36),parseInt(x.slice(0,3),36))}
  });
  const keyOf=w=>{
    if(!usual.has(w)){usual.set(w,parseInt(order.slice(next*3,next*3+3),36));next++}
    const own=others.get(serial++);return own===undefined?usual.get(w):own;
  };
  const at=load('simple').map(s=>s.parts.map(p=>p.a?p.t.split(' ').map(keyOf):null));
  /* البسملة الافتتاحية كلماتها كلمات أول الفاتحة */
  for(const list of at)list[0]=list[0]||at[0][0];
  return lemmaTable={names,keys,at};
}
/* مداخل كلمة من النص الإملائي: w رقمها في المقطع i من السورة s */
export const lemmasAt=(s,i,w)=>{const {keys,at}=lemmas();return keys[at[s][i][w]]};
/* المدخل المطلوب: إذا كُتب اسم مدخل بحروفه وحركاته فهو هو. وإلا فمداخل الكلمات المطابقة من الأكثر إلى الأقل كما في الجذر:
   تكفي الكلمة الكاملة إذا كان لنصف مواضعها على الأقل مدخل، ويلزم في جزء الكلمة أن يجمع مدخل واحد أكثر من نصف مواضعها.
   والباقي مداخل أخرى لهذه الحروف يُختار منها */
export function lemmaFor(q,whole,part){
  if(q.includes(' '))return null;
  const {names,keys,at}=lemmas(),r=whole.n?whole:part,sums=new Map();let named=0;
  r.found.forEach((list,s)=>list.forEach((spots,i)=>{
    if(!spots.length)return;
    const mine=at[s][i],pairs=r.level.src==='simple'?null:links(s,i);
    for(const [a,b] of spots){
      const ids=new Set((pairs?pairs.filter(x=>x[2]<b&&x[3]>a).flatMap(x=>mine.slice(x[0],x[1])):mine.slice(a,b)).flatMap(k=>keys[k]));
      if(ids.size)named++;
      for(const id of ids)sums.set(id,(sums.get(id)||0)+1);
    }
  }));
  const top=[...sums].sort((a,b)=>b[1]-a[1]),own=names.indexOf(q),ids=[];
  if(whole.n?named*2>=r.n:top.length&&top[0][1]*2>r.n)ids.push(...top.slice(0,whole.n?4:1).map(x=>x[0]));
  if(own>0)ids.unshift(own);
  const [id,...rest]=new Set(ids);if(!id)return null;
  let n=0;const found=at.map(list=>list.map(words=>{const out=[];words.forEach((k,w)=>{if(keys[k].includes(id))out.push([w,w+1])});n+=out.length;return out}));
  return {level:{src:'simple',key:bare,note:''},found,n,name:names[id],kin:rest.slice(0,3).map(x=>names[x])};
}
export const isLemma=x=>!!x.q&&x.as==='lemma';
/* الجذر والمدخل يُعرفان من ملف التحليل لا من حروف الكلمة */
export const analysed=x=>isRoot(x)||isLemma(x);
