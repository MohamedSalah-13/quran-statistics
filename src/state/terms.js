import {clean,search,suit,MODES} from '../core/search.js';
import {SORTS,FEATURES} from '../core/morphology.js';

/* طرف البحث: كلمة أو عبارة أو جذر، وما اختاره القارئ له. والأطراف كلها من هذا النموذج، فما يُضاف إليه من خيارات يصير لكل طرف:
   op علاقته بالأول: and أو or أو not، وهي فارغة للأول نفسه
   q ما كُتب، وmode مطابقة كتابته من MODES، وhow طريقة المطابقة من HOW، وtense نوعه من SORTS، وfeature شخصه وجنسه وعدده من FEATURES
   x نتيجة search، أو null إذا لم تُكتب كلمة. وفيها ما طُبق من الاختيارات فعلًا: x.as وx.tense وx.feature، فقد لا ترد الكلمة بما اختير لها */
export const HOW=['whole','part','root','lemma'],MOST=5;
export const newTerm=given=>({op:'and',q:'',mode:'auto',how:'whole',tense:'',feature:'',x:null,...given});
export const lookUp=t=>t.x=search(t.q,t.how,t.mode,t.tense,t.feature);
/* يبحث عما كُتب. والنوع والشخص والجنس والعدد تخص الكلمة التي اختيرت لها، فتُترك عند كتابة غيرها */
export function write(t,text){
  const q=clean(text);
  if(!t.x||q!==t.q){t.tense='';t.feature=''}
  t.q=q;return lookUp(t);
}
/* يطبق اختيارات الطرف على نتيجته دون بحث جديد، أو على x أخرى: الطرف الثاني في المقارنة يتبع اختيارات الكلمة الأولى */
export const fit=(t,x=t.x)=>x&&suit(x,t.how,t.tense,t.feature);

/* الأطراف في الرابط: word للأول، وand للثاني، وand3 حتى and5 لما بعده. وخيارات كل طرف تبدأ باسمه، مثل andmatch وand3op، وليس لخيارات الأول بادئة.
   يُكتب ما يختلف عن الوضع الافتراضي وحده. وترتيب المفاتيح ثابت، لأن المفضلة والسجل يقارنان نص الرابط المحفوظ */
const prefix=k=>k?'and'+(k>1?k+1:''):'';
export function putTerms(terms,put){
  terms.forEach((t,k)=>{
    const p=prefix(k),join=()=>put(p+'op',t.op!=='and'&&t.op);
    put(p||'word',t.q);if(k>1)join();
    put(p+'match',t.how!=='whole'&&t.how);put(p+'mode',t.mode!=='auto'&&t.mode);
    /* verb للفعل وصيغه، وtype للاسم والحرف */
    if(t.tense)put(p+(SORTS.get(t.tense).sort==='verb'?'verb':'type'),t.tense);
    /* person وgender وnumber، مثل person=first&number=plural */
    for(const g of FEATURES)put(p+g.key,g.values.find(v=>t.feature.includes(v.code))?.link);
    if(k===1)join();
  });
}
/* الأطراف المكتوبة في الرابط بترتيبها، دون بحث عنها. تُترك كل قيمة غير صحيحة، وخيارات طرف لا كلمة له. ولا يُقرأ الثاني دون الأول، ولا ما بعد الثاني دونه */
export function readTerms(get){
  const read=k=>{
    const p=prefix(k),q=clean(get(p||'word')),one=(key,has,other)=>has(get(p+key))?get(p+key):other;
    const tense=['verb','type'].map(key=>one(key,t=>SORTS.has(t)&&(SORTS.get(t).sort==='verb')===(key==='verb'),'')).find(Boolean)||'';
    return q&&newTerm({q,tense,op:k?one('op',op=>['or','not'].includes(op),'and'):'',how:one('match',how=>HOW.includes(how),'whole'),mode:one('mode',mode=>MODES.has(mode),'auto'),
      feature:FEATURES.map(g=>g.values.find(v=>v.link===get(p+g.key))?.code||'').join('')});
  };
  const terms=Array.from({length:MOST},(_,k)=>read(k)),needed=terms.findIndex((t,k)=>k<2&&!t);
  return needed<0?terms.filter(Boolean):terms.slice(0,needed);
}
