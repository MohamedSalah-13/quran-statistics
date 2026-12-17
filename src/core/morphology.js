/* نوع كل كلمة في النص الإملائي كما وسمها المصدر، وصيغة الفعل ووزنه وبناؤه. يُقرأ عند أول بحث بالجذر أو ضغط على كلمة.
   kinds: الأنواع، ولكل منها وسومه وفعله إن وُجد. at: لكل سورة ومقطع رقم نوع كل كلمة */
let wordKinds=null;
function morphology(){
  if(wordKinds)return wordKinds;
  const kinds=[],signs=new Map(),usual=new Map(),others=new Map();let order='',next=0,serial=0;
  $('text-kinds').textContent.split('\n').forEach(line=>{
    if(line[0]==='#'||line[1]!==' ')return;
    const rest=line.slice(2);
    if(line[0]==='=')order=rest;
    else if(line[0]==='+'){let at=-1;for(const x of rest.split(' '))others.set(at+=parseInt(x.slice(1),36),signs.get(x[0]))}
    else{
      /* «V PERF IV PASS» فعل ماضٍ على الوزن الرابع مبني للمجهول. وقد تجمع الكلمة جذعين مثل «مما»: P+REL */
      const stems=rest.split('+').map(x=>x.split(' ')),v=stems.find(x=>x[0]==='V');
      signs.set(line[0],kinds.length);
      kinds.push({tags:stems.map(x=>x[0]),verb:v?{tense:v[1],form:v[2]&&v[2]!=='PASS'?v[2]:'I',passive:v[v.length-1]==='PASS'}:null});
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
/* اختيارات الفعل بأسمائها في الرابط. الصيغة صرفية كما وسمها المصدر، لا زمن المعنى */
const TENSES=new Map([
  ['all',{tag:'',name:'الفعل',button:'أفعاله'}],
  ['past',{tag:'PERF',name:'الفعل الماضي',button:'الماضي'}],
  ['present',{tag:'IMPF',name:'الفعل المضارع',button:'المضارع'}],
  ['command',{tag:'IMPV',name:'فعل الأمر',button:'الأمر'}]
]);
const verbAt=(s,i,w)=>{const {kinds,at}=morphology();return kinds[at[s][i][w]].verb};
/* نتيجة الجذر مقصورة على أفعاله أو على صيغة منها. تُحفظ مع الجذر فلا تُحسب مرة أخرى */
function verbsOf(root,tense){
  const saved=root.verbs||={};if(saved[tense])return saved[tense];
  const {tag}=TENSES.get(tense);let n=0;
  const found=root.found.map((list,s)=>list.map((spots,i)=>{
    const out=spots.filter(([a])=>{const v=verbAt(s,i,a);return v&&(!tag||v.tense===tag)});n+=out.length;return out;
  }));
  return saved[tense]={level:root.level,name:root.name,kin:root.kin,found,n};
}
/* أسماء الأوزان بأرقام المصدر. للرباعي أسماء أخرى: «وسوس» فعلل، و«اقشعر» افعللّ مع أن رقمه رقم أفعل */
const SHAPES={I:'المجرد',II:'فعّل',III:'فاعل',IV:'أفعل',V:'تفعّل',VI:'تفاعل',VII:'انفعل',VIII:'افتعل',IX:'افعلّ',X:'استفعل',XII:'افعللّ'};
const shapeOf=(form,root)=>root.length===4?{I:'فعلل',IV:'افعللّ'}[form]:SHAPES[form];
/* أسماء الأنواع بوسوم المصدر. النوع لأصل الكلمة دون ما اتصل بها، فكلمة «به» ضمير */
const KINDS={
  N:'اسم',PN:'اسم علم',ADJ:'صفة',IMPN:'اسم فعل أمر',PRON:'ضمير',DEM:'اسم إشارة',REL:'اسم موصول',T:'ظرف زمان',LOC:'ظرف مكان',
  P:'حرف جر',CONJ:'حرف عطف',SUB:'حرف مصدري',ACC:'حرف ناسخ',AMD:'حرف استدراك',ANS:'حرف جواب',AVR:'حرف ردع',CERT:'حرف تحقيق',
  COND:'أداة شرط',EXH:'حرف تحضيض',EXL:'حرف تفصيل',EXP:'أداة استثناء',FUT:'حرف استقبال',INC:'حرف ابتداء أو استفتاح',INL:'حروف مقطعة',INT:'حرف تفسير',
  INTG:'أداة استفهام',NEG:'حرف نفي',PREV:'ما الكافة',PRO:'حرف نهي',RES:'أداة حصر',RET:'حرف إضراب',SUP:'حرف زائد في الإعراب',SUR:'حرف فجاءة',VOC:'حرف نداء'
};
/* كلمات لا يناسبها وسمها في المصدر، مثل «الذين» أداة شرط، فيُذكر لها اسم أعم يصح في الحالين */
const BROAD={'SUR إذا':'حرف','VOC ها':'حرف','IMPN مساس':'اسم','COND الذين':'اسم','COND والذين':'اسم','COND واللاتي':'اسم','REL أولاء':'اسم','REL هؤلاء':'اسم','CERT إلا':'أداة'};
const verbName=({tense,form,passive},root)=>({PERF:'فعل ماضٍ',IMPF:'فعل مضارع',IMPV:'فعل أمر'})[tense]+(passive?' مبني للمجهول':'')+(form==='I'&&root.length===3?'، ثلاثي مجرد':'، من وزن '+shapeOf(form,root));
/* نوع كلمة من النص الإملائي: w رقمها في المقطع i من السورة s */
function kindName(s,i,w){
  const {kinds,at}=morphology(),{tags,verb}=kinds[at[s][i][w]],text=load('simple')[s].parts[i].t.split(' ')[w];
  /* «إذًا» بالتنوين ليست «إذا» الفجائية */
  const key=bare(text),name=tag=>tag==='V'?verbName(verb,roots().names[roots().at[s][i][w]]):(tag!=='SUR'||text.includes('ً'))&&BROAD[tag+' '+key.replace(/^[فو](?=إذا$)/,'')]||KINDS[tag];
  return tags.map(name).join(' + ');
}
