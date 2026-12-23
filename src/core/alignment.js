import {load} from './text.js';

/* يربط كلمات الآية بين الرسمين، فبعضها منفصل في الإملائي متصل في العثماني مثل «يا أيها». الناتج [من، إلى، من، إلى] */
const bone=w=>w.replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و').replace(/ة/g,'ت').replace(/[^ب-غف-ي]/g,'');
function far(a,b){
  if(a===b)return 0;
  let row=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){let d=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const t=row[j];row[j]=Math.min(t+1,row[j-1]+1,d+(a[i-1]!==b[j-1]));d=t}}
  return row[b.length];
}
export function align(ws,wu){
  const a=ws.map(bone),b=wu.map(bone);
  if(a.length===b.length&&a.every((x,i)=>x===b[i]))return ws.map((_,i)=>[i,i+1,i,i+1]);
  /* لا يتقدم رسم على الآخر في آية بأكثر من كلمات معدودة، فتكفي المواضع القريبة من القطر، وهي تعطي الربط نفسه في كل آيات النصين */
  const n=a.length,m=b.length,w=Math.abs(n-m)+2,best=Array.from({length:n+1},()=>Array(m+1).fill(null));best[0][0]={c:0};
  for(let i=0;i<=n;i++)for(let j=Math.max(0,i-w);j<=Math.min(m,i+w);j++){const at=best[i][j];if(!at)continue;
    for(const [x,y] of [[1,1],[2,1],[1,2],[3,1],[1,3]]){if(i+x>n||j+y>m)continue;
      const c=at.c+far(a.slice(i,i+x).join(''),b.slice(j,j+y).join(''))+(x+y-2)*.6,to=best[i+x][j+y];
      if(!to||c<to.c)best[i+x][j+y]={c,i,j}}}
  const out=[];for(let i=n,j=m;i||j;){const p=best[i][j];out.unshift([p.i,i,p.j,j]);i=p.i;j=p.j}
  return out;
}

/* الربط نفسه لآية من السورة s، ويُحفظ فلا يُحسب مرة أخرى */
const linked=new Map();
export function links(s,i){
  const id=s*1000+i;if(!linked.has(id))linked.set(id,align(...['simple','uthmani'].map(k=>load(k)[s].parts[i].t.split(' '))));
  return linked.get(id);
}
/* مواضع في نص المصدر src تُكتب بأرقام كلمات الإملائي */
export const inSimple=(at,src,s,i)=>src==='simple'?at:at.map(([a,b])=>{const g=links(s,i).filter(x=>x[2]<b&&x[3]>a);return [g[0][0],g[g.length-1][1]]});
