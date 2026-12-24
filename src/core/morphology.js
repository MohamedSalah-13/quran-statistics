import {readText} from './source.js';
import {load} from './text.js';
import {inSimple} from './alignment.js';
import {isRoot,isPhrase} from './roots.js';

/* نوع كل كلمة في النص الإملائي كما وسمها المصدر، وصيغة الفعل ووزنه وبناؤه، والشخص والجنس والعدد. يُقرأ عند أول بحث أو ضغط على كلمة.
   kinds: الأنواع، ولكل منها وسومه وأقسامه (اسم أو فعل أو حرف) وفعله إن وُجد، وشخص كل جذع وجنسه وعدده. at: لكل سورة ومقطع رقم نوع كل كلمة */
let wordKinds=null;
function morphology(){
  if(wordKinds)return wordKinds;
  const kinds=[],signs=new Map(),usual=new Map(),others=new Map();let order='',next=0,serial=0;
  readText('kinds').split('\n').forEach(line=>{
    if(line[0]==='#'||line[1]!==' ')return;
    const rest=line.slice(2);
    if(line[0]==='=')order=rest;
    else if(line[0]==='+'){let at=-1;for(const x of rest.split(' '))others.set(at+=parseInt(x.slice(1),36),signs.get(x[0]))}
    else{
      /* «V PERF IV PASS» فعل ماضٍ على الوزن الرابع مبني للمجهول. وقد تجمع الكلمة جذعين مثل «مما»: P+REL.
         وبعد / الشخص والجنس والعدد إن وسمها المصدر: «V PERF/3MS» و«N/FP» */
      const parts=rest.split('+').map(x=>x.split('/')),stems=parts.map(([x])=>x.split(' ')),v=stems.find(x=>x[0]==='V');
      signs.set(line[0],kinds.length);
      /* «:N» اسم لا يدل عليه وسمه، مثل «كيف» ووسمها استفهام. وللحروف المقطعة قسم وحدها */
      const tags=stems.map(x=>x[0].replace(':N','')),sorts=stems.map(([x])=>x==='V'?'verb':x==='INL'?'letters':x.endsWith(':N')||NOUNS.has(x)?'noun':'particle');
      kinds.push({tags,sorts,features:parts.map(x=>x[1]||''),verb:v?{tense:v[1],form:v[2]&&v[2]!=='PASS'?v[2]:'I',passive:v[v.length-1]==='PASS'}:null});
    }
  });
  const kindOf=w=>{
    if(!usual.has(w))usual.set(w,signs.get(order[next++]));
    const own=others.get(serial++);return own===undefined?usual.get(w):own;
  };
  const at=load('simple').map(s=>s.parts.map(p=>p.a?p.t.split(' ').map(kindOf):null));
  /* البسملة الافتتاحية كلماتها كلمات أول الفاتحة */
  for(const list of at)list[0]=list[0]||at[0][0];
  return wordKinds={kinds,at};
}
/* اختيارات نوع الكلمة وصيغة الفعل بأسمائها في الرابط. الصيغة صرفية كما وسمها المصدر، لا زمن المعنى */
export const SORTS=new Map([
  ['noun',{sort:'noun'}],
  ['all',{sort:'verb'}],
  ['past',{sort:'verb',tag:'PERF'}],
  ['present',{sort:'verb',tag:'IMPF'}],
  ['command',{sort:'verb',tag:'IMPV'}],
  ['particle',{sort:'particle'}]
]);
const NOUNS=new Set('N PN ADJ PRON DEM REL T LOC IMPN'.split(' '));
/* الشخص والجنس والعدد: رمز كل منها في وسم المصدر، واسمه في الرابط.
   والاختيار في البحث رموز مجموعة واحدة أو أكثر بهذا الترتيب، مثل «1P» للمتكلم، جمع */
export const FEATURES=[
  {key:'person',values:[{code:'1',link:'first'},{code:'2',link:'second'},{code:'3',link:'third'}]},
  {key:'gender',values:[{code:'M',link:'masculine'},{code:'F',link:'feminine'}]},
  {key:'number',values:[{code:'S',link:'singular'},{code:'D',link:'dual'},{code:'P',link:'plural'}]}
];
/* يغير اختيار مجموعة واحدة، أو يلغيه إذا كان code فارغًا */
export const withFeature=(f,group,code)=>FEATURES.map((g,k)=>k===group?code:g.values.find(v=>f.includes(v.code))?.code||'').join('');
export const kindAt=(s,i,w)=>{const {kinds,at}=morphology();return kinds[at[s][i][w]]};
export const verbAt=(s,i,w)=>kindAt(s,i,w).verb;
/* هل في الكلمة جذع من النوع t وعليه وسوم f كلها؟ ويكفي أحد جذعي الكلمة التي تجمع نوعين، على أن يكون الجذع نفسه للاثنين:
   «بئسما» فعل للغائب واسم موصول، فلا تدخل في الأسماء للغائب */
const ofKind=(kind,t,f)=>{const {sort,tag}=SORTS.get(t)||{};return kind.sorts.some((x,k)=>(!t||x===sort&&(!tag||kind.verb.tense===tag))&&[...f].every(c=>kind.features[k].includes(c)))};
export const isSort=(kind,t)=>ofKind(kind,t,'');
/* نتيجة البحث مقصورة على نوع أو صيغة، أو على شخص وجنس وعدد. الكلمة التي تجمع نوعين مثل «مما» تدخل في كليهما. تُحفظ مع النتيجة فلا تُحسب مرة أخرى */
export function only(r,tense,feature=''){
  const saved=r.sorts||={},key=tense+'/'+feature;if(saved[key])return saved[key];
  let n=0;
  const found=r.found.map((list,s)=>list.map((spots,i)=>{
    if(!spots.length)return spots;
    const simple=inSimple(spots,r.level.src,s,i),out=spots.filter((_,x)=>{const [a,b]=simple[x];for(let w=a;w<b;w++)if(ofKind(kindAt(s,i,w),tense,feature))return true;return false});
    n+=out.length;return out;
  }));
  return saved[key]={level:r.level,name:r.name,kin:r.kin,found,n};
}
/* هل يفيد اختيار النوع؟ للجذر الذي منه أفعال، ولكل كلمة تتوزع مواضعها على أكثر من نوع أو صيغة */
export const sortable=w=>{const r=w[w.as];return (isRoot(w)||!isPhrase(w))&&r.n>0&&(isRoot(w)&&only(r,'all').n>0||[...SORTS.keys()].some(t=>{const {n}=only(r,t);return n&&n<r.n}))};
/* النتيجة المختارة من كلمة بحث، بطريقة مطابقتها وبعد اختيار النوع والشخص والجنس والعدد */
export const pick=w=>w.tense||w.feature?only(w[w.as],w.tense,w.feature):w[w.as];
