import {JUZ,JOINED,SPLIT,SPAN,tally,BASE,MADANI,load} from './text.js';
import {pick} from './morphology.js';

/* العد في نطاق. scope هو ما يُعد وكيف: kind الرسم المعروض، وjuz رقم الجزء أو 0، وplace مكان النزول، وsel أرقام السور المختارة،
   وhamza ضم الهمزة إلى حرفها، وbasmala احتساب البسملات الافتتاحية. تمرره الصفحة من حالتها في state/state.js، وهذه قيمه عند فتحها */
export const WHOLE={kind:'simple',juz:0,place:'',sel:new Set(),hamza:true,basmala:false};
export const inJuz=(p,{juz})=>!juz||p.o>=JUZ[juz-1]&&p.o<JUZ[juz];
export const formsOf=(l,{hamza})=>(hamza?JOINED[l.c]:SPLIT[l.c])||l.c;
export const letterName=(l,{hamza})=>l.c==='ء'&&hamza?'الهمزة على السطر':l.name;
/* أعداد حروف السورة، أو ما يقع منها في الجزء المختار */
const cut=new WeakMap();
export function tables(s,scope){
  const {juz}=scope;if(!juz)return s;
  if(!cut.has(s))cut.set(s,[]);
  const saved=cut.get(s);
  if(!saved[juz]){const c=saved[juz]={aya:new Uint32Array(SPAN),bas:new Uint32Array(SPAN),verses:0};
    for(const p of s.parts)if(inJuz(p,scope)){tally(p.k,p.a?c.aya:c.bas);if(p.a)c.verses++}}
  return saved[juz];
}
export const count=(s,forms,scope)=>{const t=tables(s,scope);let n=0;for(const f of forms){const i=f.charCodeAt(0)-BASE;n+=t.aya[i]+(scope.basmala?t.bas[i]:0)}return n};
export const size=(s,scope)=>{const t=tables(s,scope);let n=0;for(let i=0;i<SPAN;i++)n+=t.aya[i]+(scope.basmala?t.bas[i]:0);return n};
export const fits=(s,scope)=>(!scope.place||(scope.place==='مدنية')===MADANI.has(s.n))&&(!scope.juz||s.parts.some(p=>inJuz(p,scope)));
export const chosen=scope=>load(scope.kind).filter(s=>fits(s,scope)&&(!scope.sel.size||scope.sel.has(s.n)));
export const counted=(p,scope)=>(p.a||scope.basmala)&&inJuz(p,scope);
export const matches=(s,r,scope)=>r.found[s.n-1].reduce((n,x,i)=>n+(counted(s.parts[i],scope)?x.length:0),0);
const wordCount=(s,scope)=>load('simple')[s.n-1].parts.reduce((n,p)=>n+(counted(p,scope)?p.t.split(' ').length:0),0);
const inText=(k,forms)=>{let n=0;for(const ch of k)if(forms.includes(ch))n++;return n};
/* x هو المعدود: حرف من LETTERS، أو كلمة من search، أو أكثر من كلمة من combine. ولأكثر من كلمة يُعد عدد الآيات لا عدد المرات */
export const countOf=(s,x,scope)=>x.terms?s.parts.filter((p,i)=>p.a&&inJuz(p,scope)&&x.found[s.n-1][i]).length:x.q?matches(s,pick(x),scope):count(s,formsOf(x,scope),scope);
export const versesOf=(s,x,scope)=>{const f=x.q?null:formsOf(x,scope);return s.parts.filter((p,i)=>p.a&&inJuz(p,scope)&&(f?inText(p.k,f):pick(x).found[s.n-1][i].length)).length};
/* ما تُنسب إليه الأعداد: آيات السورة، أو كلماتها، أو حروفها */
export const sizeOf=(s,x,scope)=>x.terms?tables(s,scope).verses:x.q?wordCount(s,scope):size(s,scope);
/* النتيجة التي تعرضها الصفحة: hits المقاطع التي ورد فيها x في السور list، وsum مجموع مراته، وما يُنسب إليه، وآياته، وآيات النطاق.
   في كل مقطع: n عدد المرات، وat مواضع الكلمة، وby مواضع كل طرف إذا كان x أكثر من كلمة. وقد تخلو الآية من الأول إذا ورد فيها بديل منه */
export function collect(x,list,scope){
  const forms=x.q||x.terms?null:formsOf(x,scope),hits=[],sum={total:0,all:0,verses:0,allVerses:0};
  for(const s of list){
    sum.allVerses+=tables(s,scope).verses;sum.all+=sizeOf(s,x,scope);sum.total+=countOf(s,x,scope);
    s.parts.forEach((p,i)=>{
      const on=x.terms&&x.found[s.n-1][i];if(!counted(p,scope)||x.terms&&!on)return;
      const by=x.terms&&(on.by||(on.at?[on.at,on.to]:x.terms.map(t=>pick(t.x).found[s.n-1][i])));
      const at=by?by[0]:forms?null:pick(x).found[s.n-1][i],to=by&&by[1],n=at?at.length:inText(p.k,forms);
      if(n||by){hits.push({s,p,i,n,at,to,by});if(p.a)sum.verses++}
    });
  }
  return {hits,sum};
}
