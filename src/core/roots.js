import {readText} from './source.js';
import {load} from './text.js';
import {links} from './alignment.js';
import {bare,loose} from './spelling.js';

/* جذور كلمات النص الإملائي: لكل سورة ومقطع رقم جذر كل كلمة، و0 لما لا جذر له. تُقرأ عند أول بحث */
let table=null;
export function roots(){
  if(table)return table;
  const names=[''],sizes=[0],of=[];let next=0,tools=new Set();
  readText('roots').split('\n').forEach(line=>{
    if(line[0]==='*')tools=new Set(line.slice(2).split(' '));
    const m=/^([ء-ي]{3,4}) (.+)$/.exec(line);if(!m)return;
    const steps=m[2].split(' ');let at=-1;for(const d of steps)of[at+=parseInt(d,36)]=names.length;names.push(m[1]);sizes.push(steps.length);
  });
  const at=load('simple').map(s=>s.parts.map(p=>p.a?p.t.split(' ').map(()=>of[next++]||0):null));
  /* البسملة الافتتاحية كلماتها كلمات أول الفاتحة */
  for(const list of at)list[0]=list[0]||at[0][0];
  return table={names,sizes,at,tools};
}
const hamza=t=>t.replace(/[إآؤئء]/g,'أ').replace(/ى/g,'ي');
/* الحروف المتفرقة «ر ح م» تعني الجذر نفسه. وفي غيرها تُؤخذ جذور الكلمات المطابقة من الأكثر إلى الأقل، إلا إذا كان أكثرها بلا جذر،
   ويتقدم الجذر المكتوب بحروفه ما لم ترد الكلمة من جذر آخر أكثر منه: «وصل» جذر، أما «قيل» فمن «قول» */
export const isSpaced=q=>/^\S(?: \S){2,3}$/.test(q);
export function rootFor(q,whole,part){
  const apart=isSpaced(bare(q)),t=apart?bare(q).replace(/ /g,''):bare(q);if(t.includes(' '))return null;
  const {names,sizes,at}=roots(),r=whole.n?whole:part,sums=new Map(),ids=[];let rooted=0;
  r.found.forEach((list,s)=>list.forEach((spots,i)=>{
    if(!spots.length)return;
    const mine=at[s][i],pairs=r.level.src==='simple'?null:links(s,i);
    for(const [a,b] of spots){
      const id=(pairs?pairs.filter(x=>x[2]<b&&x[3]>a).flatMap(x=>mine.slice(x[0],x[1])):mine.slice(a,b)).find(Boolean);
      if(id){rooted++;sums.set(id,(sums.get(id)||0)+1)}
    }
  }));
  const top=[...sums].sort((a,b)=>b[1]-a[1]);
  if(whole.n?rooted*2>=r.n:top.length&&top[0][1]*2>r.n)ids.push(...top.slice(0,whole.n?4:1).map(x=>x[0]));
  const own=names.indexOf(hamza(t)),near=ids.length||own>0?0:names.findIndex(x=>x&&loose(x)===loose(t));
  if(own>0){if(!whole.n||apart)ids.length=0;if(ids.length&&top[0][1]>sizes[own])ids.push(own);else ids.unshift(own)}else if(near>0)ids.push(near);
  const [id,...rest]=new Set(ids);if(!id)return null;
  let n=0;const found=at.map(list=>list.map(words=>{const out=[];words.forEach((x,i)=>{if(x===id)out.push([i,i+1])});n+=out.length;return out}));
  return {level:{src:'simple',key:bare,note:''},found,n,name:names[id],kin:rest.map(x=>names[x])};
}
export const isRoot=x=>!!x.q&&x.as==='root';
export const isPhrase=x=>x.q.includes(' ');
