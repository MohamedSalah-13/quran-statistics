import {inSimple} from './alignment.js';
import {spellings} from './words.js';

/* كل موضع من مواضع النتيجة في سطر: موضعه بكلمات نص المطابقة، وبكلمات الإملائي. وهي مواضع العدد نفسه، ومعها البسملات إذا احتُسبت.
   تبدأ بترتيب المصحف، ثم تُرتب بالكلمات التي تلي الموضع (after) أو تسبقه (before) الأقرب فالأقرب: بكتابتها الكاملة في الإملائي
   دون تشكيل، وبترتيب ترميز الحروف، والسطر الذي تنتهي كلماته أولًا يتقدم. وعند التساوي يبقى ترتيب المصحف */
/* hits مقاطع النتيجة كما يعطيها collect، وsrc نص مطابقتها */
export function concordance(hits,src,sort=''){
  const {names,at}=spellings(),rows=[];
  for(const h of hits)for(const spot of h.at){
    const [a,b]=inSimple([spot],src,h.s.n-1,h.i)[0],ids=at[h.s.n-1][h.i];
    rows.push({s:h.s,p:h.p,i:h.i,at:spot,w:[a,b],key:sort==='after'?ids.slice(b).map(x=>names[x]):sort==='before'?ids.slice(0,a).reverse().map(x=>names[x]):[]});
  }
  rows.sort((x,y)=>x.s.n-y.s.n||x.i-y.i||x.w[0]-y.w[0]);
  if(sort)rows.sort((x,y)=>{
    for(let k=0;;k++){
      if(k>=x.key.length||k>=y.key.length)return x.key.length-y.key.length;
      if(x.key[k]!==y.key[k])return x.key[k]<y.key[k]?-1:1;
    }
  });
  return rows;
}
