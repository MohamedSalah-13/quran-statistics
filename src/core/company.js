import {inSimple} from './alignment.js';
import {roots} from './roots.js';
import {pick} from './morphology.js';
import {spellings} from './words.js';
import {chosen,inJuz} from './statistics.js';

/* ما يجتمع مع نتيجة البحث في آياتها: لكل كلمة بكتابتها الكاملة، أو لكل جذر، عدد الآيات التي اجتمع فيها معها وعدد مواضعه فيها.
   القاعدة قاعدة البحث بكلمتين نفسها، فيفتح كل صف بحثًا بكلمتين بالعددين أنفسهما: يُشترط موضع منفصل عن موضع للنتيجة،
   ومع الترتيب أو المسافة لا يُعد إلا ما حققهما مع موضع لها. الكلمات بتقسيم الإملائي، وتُعد الآيات وحدها دون البسملات الافتتاحية */
export function company(w,unit,order,gap,scope){
  const r=pick(w),src=r.level.src,{names,at}=unit==='root'?roots():spellings(),bound=!!order||gap>=0;
  const near=(q,u)=>q<=u&&(gap<0||u-q<=gap),verses=new Uint32Array(names.length),places=new Uint32Array(names.length);
  let seen=0;
  for(const s of chosen(scope))s.parts.forEach((p,i)=>{
    const found=r.found[s.n-1][i];if(!p.a||!inJuz(p,scope)||!found.length)return;
    const mine=src==='simple'?found:inSimple(found,src,s.n-1,i),fit=new Map(),apart=new Set(),all=new Map();seen++;
    at[s.n-1][i].forEach((id,k)=>{
      if(!names[id])return;
      if(bound){if(mine.some(([a,b])=>order!=='second'&&near(b,k)||order!=='first'&&near(k+1,a)))fit.set(id,(fit.get(id)||0)+1)}
      else{all.set(id,(all.get(id)||0)+1);if(mine.some(([a,b])=>k<a||k>=b))apart.add(id)}
    });
    if(!bound)for(const id of apart)fit.set(id,all.get(id));
    for(const [id,n] of fit){verses[id]++;places[id]+=n}
  });
  const rows=[];verses.forEach((n,id)=>{if(n)rows.push([names[id],n,places[id]])});
  return {verses:seen,rows:rows.sort((a,b)=>b[1]-a[1]||b[2]-a[2]||(a[0]<b[0]?-1:1))};
}
