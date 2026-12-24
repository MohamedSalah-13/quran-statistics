import {JOINED,SPLIT} from '../core/text.js';
import {loose,spoken,exact} from '../core/spelling.js';
import {MODES} from '../core/search.js';
import {isRoot,isPhrase} from '../core/roots.js';
import {SORTS,featureText,pick} from '../core/morphology.js';
import {isLemma,analysed} from '../core/lemmas.js';
import {chosen} from '../core/statistics.js';
import {st,word,rival,main} from '../state/state.js';
import {fmt,pct,say,ayahs,verses} from '../wording/numbers.js';
import {whoNow,pairRule,label,scopeName,hamzaRule,basmalaRule} from '../wording/labels.js';
import {el,$} from './dom.js';
import {sumUp} from './charts.js';
import {bodyView} from './explore.js';

/* «كيف حُسب هذا الرقم؟»: قواعد النتيجة المعروضة. العدد والمقام هما ما عرضته refresh، فلا يختلف الشرح عن النتيجة */
const RULES={version:METHODOLOGY_VERSION,url:'https://github.com/MohamedSalah-13/quran-statistics/blob/main/METHODOLOGY.ar.md'};
const unitOf=x=>!x.q?'كل موضع فيه '+whoNow()+'. الحرف المشدد حرف واحد، ولا تُعد الحركات ولا الحروف الصغيرة مثل الألف الخنجرية.':
  isRoot(x)?'كل كلمة ينسبها المصدر إلى الجذر «'+x.root.name+'»، مهما اتصل بها من حروف وضمائر. رد الكلمة إلى جذرها اجتهاد لغوي.':
  isLemma(x)?'كل كلمة ينسبها المصدر إلى المدخل المعجمي «'+x.lemma.name+'»، مهما اختلفت صيغتها واتصل بها من حروف وضمائر. رد الكلمة إلى مدخلها اجتهاد لغوي.':
  isPhrase(x)?x.as==='part'?'كل موضع وردت فيه هذه الكلمات متتالية في آية واحدة، ولو اتصلت بأولها أو آخرها حروف أخرى.':'كل موضع وردت فيه هذه الكلمات متتالية في آية واحدة.':
  x.as==='part'?'كل كلمة تحتوي على «'+x.q+'». تُعد الكلمة مرة واحدة ولو تكرر فيها هذا الجزء.':
  'كل كلمة تطابق «'+x.q+'» من أولها إلى آخرها. لا تدخل الكلمة إذا اتصل بها حرف آخر، مثل الواو أو الباء أو الضمير.';
const ONLY={noun:'الأسماء وحدها',all:'الأفعال وحدها',past:'الأفعال الماضية وحدها',present:'الأفعال المضارعة وحدها',command:'أفعال الأمر وحدها',particle:'الحروف وحدها'};
const sortRule=x=>ONLY[x.tense]+'، حسب أصل الكلمة دون ما اتصل به. '+(SORTS.get(x.tense).sort==='verb'?'وسمها المصدر أفعالًا'+(SORTS.get(x.tense).tag?'، والمقصود صيغة الفعل لا زمن المعنى.':'.'):'التقسيم من وسوم المصدر ومن قاعدة في المنهجية لم يراجعها متخصص بعد.');
/* الشخص والجنس والعدد كما وسمها المصدر، لا ما يُستنتج من الكتابة */
const featureRule=x=>'المواضع التي وسم المصدر أصلها: '+featureText(x.feature)+'، دون ما اتصل به من ضمائر. لا يُستنتج ما لم يوسم، فالاسم الموسوم بالجنس وحده لا يُعد مفردًا ولا مثنى ولا جمعًا.';
/* الكتابة التي وُجدت بها الكلمة فعلًا، ولا تكفي تسمية «تلقائية» لمعرفتها */
function spellingRule(x){
  const {level,n}=pick(x),mode=MODES.get(x.mode)+'. ';
  if(!n)return mode+(x.mode==='auto'?'جُرّب الرسم الإملائي ثم العثماني ثم المطابقة المرنة، ولم ترد.':'لم ترد بهذه الكتابة.');
  if(level.key===loose||level.key===spoken)return mode+level.note;
  return mode+'طابقت حروفها النص '+(level.src==='simple'?'الإملائي':'العثماني')+' كما كُتبت'+(level.key===exact?'، ومعها الألف الخنجرية.':'.');
}
const vowelRule=x=>({marked:'تُلزم الحركات المكتوبة فقط.',vocalized:'يلزم تطابق كل الحركات، حتى في آخر الكلمة.'})[pick(x).level.marks]||'لا أثر له. الكلمات المتشابهة في حروفها تُعد معًا وإن اختلف معناها.';
const part=(n,of,unit)=>fmt(n)+' من '+unit(of)+'، أي '+(n&&n/of<5e-5?'أقل من 0.01%':pct(n/of*100))+'.';
/* كل صف: العنوان، ثم أسطره */
function explain(){
  const list=chosen(st),w=word(),d=st.duo,y=rival(),phrase=w&&isPhrase(w)&&!isRoot(w),{total,all,verses:inVerses,allVerses}=st.sum,rows=[];
  const about=x=>[['المطابقة',unitOf(x)],...x.tense?[['النوع',sortRule(x)]]:[],...x.feature?[['الشخص والجنس والعدد',featureRule(x)]]:[],...!x.q?[]:analysed(x)?[['الكتابة والتشكيل','لا أثر لهما، '+(isRoot(x)?'فالجذر':'فالمدخل')+' من ملف التحليل لا من حروف الكلمة.']]:[['مطابقة الكتابة',spellingRule(x)],['التشكيل',vowelRule(x)]]];
  if(d){
    rows.push(['وحدة العد','الآية، لا عدد المرات. '+pairRule()+'.',...d.order?['الترتيب: يكفي أن يسبق موضعٌ للسابقة موضعًا للاحقة في الآية، ولو وردت اللاحقة قبله أيضًا.']:[],
      ...d.gap>=0?['المسافة: عدد الكلمات الفاصلة بين الموضعين في الآية نفسها، بتقسيم النص الإملائي مهما كان الرسم المعروض. وتُحسب للعبارة من طرفها الأقرب.']:[],
      ...d.bound?['المظلل في كل آية هو المواضع التي تحقق ذلك وحدها.']:[]]);
    for(const t of d.terms)rows.push([(t.op==='or'?'أو ':t.op==='not'?'بدون ':'')+label(t.x),...about(t.x).map(([name,text])=>name+': '+text)]);
  }else rows.push(['وحدة العد',!w?'الحرف المكتوب.':phrase?'موضع العبارة.':'الكلمة، وهي ما بين مسافتين في النص الإملائي.'],...about(main()));
  const names=st.sel.size>1&&st.sel.size<=10?' ('+list.map(s=>s.name).join('، ')+')':'';
  rows.push(['النطاق',scopeName()+names+': '+say(list.length,'سورة واحدة','سورتان','سور','سورة')+'، و'+ayahs(allVerses)+'.',
    ...st.juz?['تُعد آيات الجزء وحدها، ولو وقع جزء من السورة خارجه.']:[],...st.place?['مكان النزول على التقسيم المشهور: 86 سورة مكية و28 مدنية.']:[]]);
  rows.push(['الرسم',(st.kind==='simple'?'الإملائي. ':'العثماني. ')+(w?'هو للعرض فقط، ولا يتغير العدد بتبديله.':'يتبع عدد الحروف الرسم المعروض، فقد يختلف في الرسم '+(st.kind==='simple'?'العثماني.':'الإملائي.'))]);
  if(!w&&(JOINED[st.letter.c]||SPLIT[st.letter.c]))rows.push(['الهمزة',hamzaRule()+'.']);
  const bas=st.hits.reduce((n,h)=>n+(h.p.a?0:h.n),0);
  rows.push(['البسملة',st.basmala?basmalaRule()+'.'+(d?'':bas?' منها في هذا العدد: '+fmt(bas)+'.':' لم تُضف شيئًا إلى هذا العدد.'):'غير محتسبة في أوائل السور. أما بسملة الفاتحة فآية منها، وتُعد مع آياتها.']);
  if(total&&allVerses)rows.push(['النسبة',...d||phrase?[]:[w?'من الكلمات: '+part(total,all,n=>say(n,'كلمة واحدة','كلمتين','كلمات','كلمة'))+' المقام كل كلمات النطاق في النص الإملائي، مع الأدوات والضمائر.':
    'من الحروف: '+part(total,all,n=>say(n,'حرف واحد','حرفين','أحرف','حرفًا'))+' المقام كل حروف النطاق بالرسم نفسه.'],'من الآيات: '+part(inVerses,allVerses,verses)]);
  if(y)rows.push(['المقارنة',label(y)+': '+sumUp(y,list)+'. تُحسب في النطاق نفسه، ولا تدخل في العدد أعلاه.',...y.q&&!analysed(y)?['مطابقة الكتابة: '+spellingRule(y)]:[]]);
  const terms=[w,w&&y,...d?d.terms.slice(1).map(t=>t.x):[]].filter(Boolean),texts=w?['simple','uthmani'].filter(k=>k==='simple'||terms.some(x=>pick(x).level.src===k)):[st.kind];
  rows.push(['المصدر','نص مشروع تنزيل (Tanzil) '+texts.map(k=>k==='simple'?'الإملائي':'العثماني').join(' و')+'، النسخة 1.1.',
    ...terms.some(x=>analysed(x)||x.tense||x.feature)?['التحليل الصرفي من Quranic Arabic Corpus، الإصدار 0.4.']:[]]);
  return rows;
}
export function showCounting(){
  const box=el('dl','facts'),add=(name,...lines)=>{const row=el('div'),dd=el('dd');dd.append(...lines);row.append(el('dt','',name),dd);box.append(row)};
  for(const [name,...lines] of explain())add(name,...lines.map(t=>el('p','',t)));
  const link=el('a','','منهجية العد، الإصدار '+RULES.version);link.href=RULES.url;
  add('القواعد كاملة',link);
  bodyView.append(el('p','headline',$('line1').textContent),box);
}
