import {load} from './text.js';
import {inSimple} from './alignment.js';
import {pick} from './morphology.js';

/* كلمتان في آية واحدة: لكل كلمة طريقة مطابقتها. ولا تُعد الكلمة الواحدة عن الاثنتين، فلا بد من موضعين لا يشتركان في كلمة */
/* هل المقطع آية؟ البسملة الافتتاحية تُعرض ولا تُعد آية */
export const isVerse=(s,i)=>load('simple')[s].parts[i].a>0;
/* قيد الترتيب: first الأولى قبل الثانية، وsecond عكسه. وقيد المسافة: أكثر عدد من الكلمات الفاصلة، و-1 بلا حد.
   تُعد الكلمات الفاصلة بتقسيم الإملائي دائمًا. ومع القيد لا يبقى من مواضع كل كلمة في الآية إلا ما حققه مع موضع للأخرى */
export const GAPS=[0,1,2,3,4,5,10,20];
export function together(x,y,order='',gap=-1){
  const a=pick(x),b=pick(y),bound=!!order||gap>=0,simple=a.level.src==='simple'&&b.level.src==='simple';let n=0;
  const near=(q,u)=>q<=u&&(gap<0||u-q<=gap);
  const found=a.found.map((list,s)=>list.map((at,i)=>{
    const to=b.found[s][i];if(!at.length||!to.length)return false;
    const apart=bound?!simple:a.level.src!==b.level.src,one=apart?inSimple(at,a.level.src,s,i):at,two=apart?inSimple(to,b.level.src,s,i):to;
    let on;
    if(bound){
      const mine=new Set(),its=new Set();
      one.forEach(([p,q],j)=>two.forEach(([u,v],k)=>{if(order!=='second'&&near(q,u)||order!=='first'&&near(v,p)){mine.add(j);its.add(k)}}));
      on=mine.size?{at:at.filter((_,j)=>mine.has(j)),to:to.filter((_,k)=>its.has(k))}:false;
    }else on=one.some(([p,q])=>two.some(([u,v])=>q<=u||v<=p));
    if(on&&isVerse(s,i))n++;
    return on;
  }));
  return {terms:[{x,op:''},{x:y,op:'and'}],found,n,order,gap,bound};
}
/* أكثر من كلمتين، أو كلمتان بـ«أو» أو «بدون». الأولى أولًا، ثم لكل طرف op: and يرد معها، أو or بديل منها، أو not لا يرد.
   تدخل الآية إذا ورد فيها الأولى أو أحد بدائلها، وكل طرف «و»، في مواضع لا يشترك اثنان منها في كلمة، ولم يرد فيها طرف «بدون».
   وكلمتان بـ«و» وحدهما بحث الكلمتين نفسه، ولهما وحدهما الترتيب والمسافة. by مواضع كل طرف في الآية، بكلمات نص مطابقته */
export const isPair=list=>list.length===2&&list[1].op==='and';
export function combine(list,order='',gap=-1){
  if(isPair(list))return together(list[0].x,list[1].x,order,gap);
  const r=list.map(t=>pick(t.x));let n=0;
  const found=r[0].found.map((rows,s)=>rows.map((_,i)=>{
    const by=r.map(x=>x.found[s][i]);
    if(list.some((t,k)=>t.op==='not'&&by[k].length))return false;
    const simple=k=>inSimple(by[k],r[k].level.src,s,i),groups=[list.flatMap((t,k)=>k&&t.op!=='or'?[]:simple(k))];
    list.forEach((t,k)=>{if(t.op==='and')groups.push(simple(k))});
    if(!noShared(groups))return false;
    if(isVerse(s,i))n++;
    return {by:list.map((t,k)=>t.op==='not'?[]:by[k])};
  }));
  return {terms:list,found,n,order:'',gap:-1,bound:false};
}
/* هل يمكن أخذ موضع من كل مجموعة دون أن يشترك موضعان في كلمة */
function noShared(groups,k=0,used=[]){
  if(k===groups.length)return true;
  return groups[k].some(([p,q])=>!used.some(([u,v])=>p<v&&u<q)&&noShared(groups,k+1,[...used,[p,q]]));
}
/* النتيجة نفسها إذا تغير طرف واحد من أطرافها */
export const swapTerm=(d,k,x)=>combine(d.terms.map((t,j)=>j===k?{...t,x}:t),d.order,d.gap);
