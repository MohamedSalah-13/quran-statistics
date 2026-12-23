import {load} from './text.js';
import {bare} from './spelling.js';
import {roots} from './roots.js';
import {counted} from './statistics.js';

/* كتابات الكلمات في النص الإملائي دون تشكيل: names الكتابات المختلفة، وat لكل سورة ومقطع رقم كتابة كل كلمة */
let spelled=null;
export function spellings(){
  if(spelled)return spelled;
  const names=[],ids=new Map();
  const at=load('simple').map(s=>s.parts.map(p=>bare(p.t).split(' ').map(f=>{if(!ids.has(f))ids.set(f,names.push(f)-1);return ids.get(f)})));
  return spelled={names,at};
}
/* كل جذر أو كتابة في السور list وعدد مراتها، من الأكثر إلى الأقل. unit: root أو word، وtools: هل تدخل الأدوات والضمائر */
export function ranking(unit,tools,list,scope){
  const {names,at}=unit==='root'?roots():spellings(),sums=new Uint32Array(names.length),out=[];
  for(const s of list)s.parts.forEach((p,i)=>{if(counted(p,scope))for(const id of at[s.n-1][i])sums[id]++});
  sums.forEach((n,id)=>{const name=names[id];if(n&&name&&(unit==='root'||tools||!roots().tools.has(name)))out.push([name,n])});
  return out.sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));
}
