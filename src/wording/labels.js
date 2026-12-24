import {isRoot,isPhrase} from '../core/roots.js';
import {only,pick} from '../core/morphology.js';
import {isLemma,analysed} from '../core/lemmas.js';
import {isPair} from '../core/pairs.js';
import {st,surahs,word} from '../state/state.js';
import {say} from './numbers.js';
import {PLACE_NAMES,SORT_NAMES,featureText,letterName,levelNote} from './names.js';

/* أسماء النتائج المعروضة وقواعدها بالعربية، كما تظهر في سطر النتيجة والنوافذ وملف Excel */
export const nameOf=l=>letterName(l,st);
/* قواعد يذكرها ملف Excel ونافذة «كيف حُسب هذا الرقم؟» بنصها */
export const pairRule=(d=st.duo)=>!isPair(d.terms)?termsRule(d):'تُعد الآية مرة واحدة إذا وردت فيها الكلمتان في موضعين مختلفين، '+({first:'والأولى قبل الثانية',second:'والثانية قبل الأولى'}[d.order]||'بأي ترتيب')+(d.gap<0?'':d.gap?'، و'+gapText(d.gap):'، وهما متجاورتان لا كلمة بينهما');
/* قاعدة أكثر من كلمتين، أو كلمتين بـ«أو» أو «بدون» */
function termsRule(d){
  const alts=d.terms.filter((t,k)=>!k||t.op==='or'),ands=d.terms.filter((t,k)=>k&&t.op==='and'),nots=d.terms.filter(t=>t.op==='not'),names=list=>list.map(t=>label(t.x));
  const groups=1+ands.length;
  return 'تُعد الآية مرة واحدة إذا ورد فيها '+names(alts).join(' أو ')+(ands.length?'، و'+names(ands).join(' و'):'')+
    (groups>1?'، '+(groups===2?'في موضعين لا يشتركان في كلمة':'في مواضع لا يشترك اثنان منها في كلمة'):'')+(nots.length?'، ولم يرد فيها '+names(nots).join(' ولا '):'');
}
export const hamzaRule=()=>st.hamza?'مضمومة إلى حرفها (أ إ آ مع ا، ؤ مع و، ئ مع ي)':'مفصولة عن حرفها';
export const basmalaRule=()=>st.basmala?st.duo?'معروضة إذا '+(isPair(st.duo.terms)?'وردت فيها الكلمتان':'تحققت فيها الشروط')+'، ولا تدخل في عدد الآيات':'محتسبة في العدد، ولا تدخل في عدد الآيات':'غير محتسبة، وغير مكتوبة في نص الآية الأولى';
const featureAs=x=>x.feature?' ('+featureText(x.feature)+')':'';
export const asWhat=x=>(x.tense?' '+SORT_NAMES[x.tense].as:'')+featureAs(x);
export const label=x=>x.terms?pairName(x).join(''):isRoot(x)?(x.tense?SORT_NAMES[x.tense].name+' من ':'')+'الجذر «'+x.root.name+'»'+featureAs(x):isLemma(x)?'المدخل «'+x.lemma.name+'»'+asWhat(x):x.q?'«'+x.q+'»'+asWhat(x):nameOf(x);
export const gapText=g=>g?'بينهما '+say(g,'كلمة واحدة','كلمتان','كلمات','كلمة')+' على الأكثر':'متجاورتان، لا كلمة بينهما';
/* اسم النتيجة قطعًا، لتلوَّن الكلمات في سطر النتيجة: الأولى وبدائلها بلون، وما يرد معها بلون آخر، وما لا يرد دون لون */
export function pairName(d,show=label){
  if(!isPair(d.terms))return termsName(d,show);
  const [x,y]=d.terms.map((z,i)=>show(z.x,!!i)),tail=d.gap<0?'':d.gap?'، '+gapText(d.gap):d.order?' مباشرة':'، متجاورتين';
  return [...d.order?d.order==='first'?[x,' قبل ',y]:[y,' قبل ',x]:[x,' و',y,' معًا'],tail].filter(Boolean);
}
function termsName(d,show=label){
  const of=op=>d.terms.filter((t,k)=>op==='or'?!k||t.op==='or':k&&t.op===op),alts=of('or'),ands=of('and'),nots=of('not');
  const join=(list,word,name)=>list.flatMap((t,k)=>k?[word,name(t.x)]:[name(t.x)]);
  /* ما لا يرد في الآية لا يُظلل فيها، فيُكتب دون لون */
  return [...join(alts,' أو ',x=>show(x,false)),...ands.length?[alts.length>1?'، مع ':' و',...join(ands,' و',x=>show(x,true)),alts.length>1?'':' معًا']:[],
    ...nots.length?[alts.length+ands.length>1?'، بدون ':' بدون ',...join(nots,' ولا ',label)]:[]].filter(Boolean);
}
/* اسم الطرف الثاني في المقارنة بعد اسم الأول */
export const comparedWith=name=>' مع '+name;
export const missing=x=>x.q&&!analysed(x)?'لم ترد':'لم يرد';
/* ما يلزم توضيحه عن طريقة العد */
export const notes=(x,how,tense,feature)=>[x.mode==='auto'&&x.as==='part'&&!x.whole.n?'لم ترد منفصلة، فعُرضت الكلمات التي تحتوي عليها.':'',
  how==='root'&&!x.root?isPhrase(x)?'البحث بالجذر لكلمة واحدة لا لعبارة.':'لم يُعرف لها جذر واحد في المصدر.':'',
  how==='lemma'&&!x.lemma?isPhrase(x)?'البحث بالمدخل المعجمي لكلمة واحدة لا لعبارة.':'لم يُعرف لها مدخل في المصدر.':'',
  isRoot(x)&&how!=='root'&&!isPhrase(x)?'لم ترد كلمة بهذه الحروف، فعُرضت كلمات الجذر.':'',
  isLemma(x)&&how!=='lemma'?'لم ترد كلمة بهذه الحروف، فعُرضت كلمات المدخل.':'',
  tense&&!x.tense&&(isRoot(x)||!isPhrase(x))&&x[x.as].n&&!only(x[x.as],tense).n?analysed(x)?'لم يرد '+SORT_NAMES[tense].name+' من هذا '+(isRoot(x)?'الجذر':'المدخل')+'، فعُرضت كل كلماته.':'لم ترد '+SORT_NAMES[tense].as+'، فعُرضت كل مواضعها.':'',
  feature&&!x.feature&&(isRoot(x)||!isPhrase(x))&&x[x.as].n?'لم يرد فيها ما وسمه المصدر: '+featureText(feature)+'، فعُرضت دون هذا القيد.':'',pick(x).level.marks&&!pick(x).n?'راجع الحركات أو غيّر مطابقة الكتابة.':pick(x).n?levelNote(pick(x).level):''].filter(Boolean).join(' ');
/* ما هو معروض، وفي أي نطاق */
export const whoNow=()=>{const w=word();return st.duo?label(st.duo):w?analysed(w)?label(w):(w.q.includes(' ')?'عبارة «':'كلمة «')+w.q+'»'+asWhat(w):({'ء':'','ة':'','ى':''}[st.letter.c]??'حرف ')+nameOf(st.letter)};
/* النطاق في جملة لم يرد فيها شيء، وفي جملة لا سور فيها، واسمه وحده */
export const scopeBrief=()=>scopeText().replace(' كله','');
export const noSurahs=()=>'لا توجد '+scopeText().replace('السور ال','سور ')+'. غيّر الجزء أو مكان النزول.';
export const scopeName=()=>scopeText().replace('سورتين مختارتين','سورتان مختارتان');
export function scopeText(){
  const juz=st.juz?'الجزء '+st.juz:'';
  if(st.sel.size)return (st.sel.size===1?'سورة '+surahs()[[...st.sel][0]-1].name:say(st.sel.size,'','سورتين مختارتين','سور مختارة','سورة مختارة'))+(juz?' ضمن '+juz:'');
  if(st.place)return 'السور ال'+PLACE_NAMES[st.place]+(juz?' ضمن '+juz:'');
  return juz||'القرآن الكريم كله';
}
