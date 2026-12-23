import {readText} from './source.js';
import {load} from './text.js';
import {inSimple} from './alignment.js';
import {bare} from './spelling.js';
import {isRoot,isPhrase,roots} from './roots.js';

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
/* اختيارات نوع الكلمة وصيغة الفعل بأسمائها في الرابط. الصيغة صرفية كما وسمها المصدر، لا زمن المعنى.
   name مع الجذر: «الفعل الماضي من الجذر»، وas مع الكلمة: «علم» فعلًا ماضيًا */
export const SORTS=new Map([
  ['noun',{sort:'noun',name:'الاسم',as:'اسمًا',button:'الأسماء'}],
  ['all',{sort:'verb',name:'الفعل',as:'فعلًا',button:'الأفعال'}],
  ['past',{sort:'verb',tag:'PERF',name:'الفعل الماضي',as:'فعلًا ماضيًا',button:'الماضي'}],
  ['present',{sort:'verb',tag:'IMPF',name:'الفعل المضارع',as:'فعلًا مضارعًا',button:'المضارع'}],
  ['command',{sort:'verb',tag:'IMPV',name:'فعل الأمر',as:'فعل أمر',button:'الأمر'}],
  ['particle',{sort:'particle',name:'الحرف',as:'حرفًا',button:'الحروف'}]
]);
const NOUNS=new Set('N PN ADJ PRON DEM REL T LOC IMPN'.split(' '));
/* الشخص والجنس والعدد: رمز كل منها في وسم المصدر، واسمه في الرابط، وعلى الزر، وفي وصف الكلمة.
   والاختيار في البحث رموز مجموعة واحدة أو أكثر بهذا الترتيب، مثل «1P» للمتكلم، جمع */
export const FEATURES=[
  {key:'person',name:'الشخص',values:[{code:'1',link:'first',button:'المتكلم',name:'للمتكلم'},{code:'2',link:'second',button:'المخاطب',name:'للمخاطب'},{code:'3',link:'third',button:'الغائب',name:'للغائب'}]},
  {key:'gender',name:'الجنس',values:[{code:'M',link:'masculine',button:'المذكر',name:'مذكر'},{code:'F',link:'feminine',button:'المؤنث',name:'مؤنث'}]},
  {key:'number',name:'العدد',values:[{code:'S',link:'singular',button:'المفرد',name:'مفرد'},{code:'D',link:'dual',button:'المثنى',name:'مثنى'},{code:'P',link:'plural',button:'الجمع',name:'جمع'}]}
];
export const featureText=f=>FEATURES.flatMap(g=>g.values.filter(v=>f.includes(v.code)).map(v=>v.name)).join('، ');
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
/* أسماء الأوزان بأرقام المصدر. للرباعي أسماء أخرى: «وسوس» فعلل، و«اقشعر» افعللّ مع أن رقمه رقم أفعل */
const SHAPES={I:'المجرد',II:'فعّل',III:'فاعل',IV:'أفعل',V:'تفعّل',VI:'تفاعل',VII:'انفعل',VIII:'افتعل',IX:'افعلّ',X:'استفعل',XII:'افعللّ'};
export const shapeOf=(form,root)=>root.length===4?{I:'فعلل',IV:'افعللّ'}[form]:SHAPES[form];
/* أسماء الأنواع بوسوم المصدر. النوع لأصل الكلمة دون ما اتصل بها، فكلمة «به» ضمير */
const KINDS={
  N:'اسم',PN:'اسم علم',ADJ:'صفة',IMPN:'اسم فعل أمر',PRON:'ضمير',DEM:'اسم إشارة',REL:'اسم موصول',T:'ظرف زمان',LOC:'ظرف مكان',
  P:'حرف جر',CONJ:'حرف عطف',SUB:'حرف مصدري',ACC:'حرف ناسخ',AMD:'حرف استدراك',ANS:'حرف جواب',AVR:'حرف ردع',CERT:'حرف تحقيق',
  COND:'أداة شرط',EXH:'حرف تحضيض',EXL:'حرف تفصيل',EXP:'أداة استثناء',FUT:'حرف استقبال',INC:'حرف ابتداء أو استفتاح',INL:'حروف مقطعة',INT:'حرف تفسير',
  INTG:'أداة استفهام',NEG:'حرف نفي',PREV:'ما الكافة',PRO:'حرف نهي',RES:'أداة حصر',RET:'حرف إضراب',SUP:'حرف زائد في الإعراب',SUR:'حرف فجاءة',VOC:'حرف نداء'
};
/* كلمات لا يناسبها وسمها في المصدر، مثل «الذين» أداة شرط، فيُذكر لها اسم أعم يصح في الحالين */
const BROAD={'SUR إذا':'حرف','VOC ها':'حرف','IMPN مساس':'اسم','COND الذين':'اسم','COND والذين':'اسم','COND واللاتي':'اسم','REL أولاء':'اسم','REL هؤلاء':'اسم','CERT إلا':'أداة','P مع':'ظرف مكان','P معكم':'ظرف مكان','P معهم':'ظرف مكان'};
const verbName=({tense,form,passive},root)=>({PERF:'فعل ماضٍ',IMPF:'فعل مضارع',IMPV:'فعل أمر'})[tense]+(passive?' مبني للمجهول':'')+(form==='I'&&root.length===3?'، ثلاثي مجرد':'، من وزن '+shapeOf(form,root));
/* الشخص والجنس والعدد بوسم المصدر: «3MS» للغائب، مذكر، مفرد. لا يُستنتج ما لم يوسم، وكثير من الأسماء لها جنس بلا عدد
   فلا تُعد مفردة: «M» مذكر، العدد غير محدد */
const featureName=f=>featureText(f)+(/[MF]/.test(f)&&!/[SDP]/.test(f)?'، العدد غير محدد':'');
/* نوع كلمة من النص الإملائي: w رقمها في المقطع i من السورة s. full يضيف الشخص والجنس والعدد كما في بطاقة الكلمة */
export function kindName(s,i,w,full=false){
  const {kinds,at}=morphology(),{tags,verb,features}=kinds[at[s][i][w]],text=load('simple')[s].parts[i].t.split(' ')[w];
  /* «إذًا» بالتنوين ليست «إذا» الفجائية */
  const key=bare(text),name=tag=>tag==='V'?verbName(verb,roots().names[roots().at[s][i][w]]):(tag!=='SUR'||text.includes('ً'))&&BROAD[tag+' '+key.replace(/^[فو](?=إذا$)/,'')]||KINDS[tag];
  return tags.map((tag,k)=>name(tag)+(full&&features[k]?'، '+featureName(features[k]):'')).join(' + ');
}
/* النتيجة المختارة من كلمة بحث، بطريقة مطابقتها وبعد اختيار النوع والشخص والجنس والعدد */
export const pick=w=>w.tense||w.feature?only(w[w.as],w.tense,w.feature):w[w.as];
