/* طرفا المقارنة: كل طرف حرف من LETTERS أو نتيجة بحث عن كلمة، وهما دائمًا من النوع نفسه */
const main=()=>st.duo||st.word||st.letter;
const rival=()=>st.duo?null:st.word?st.rivalWord:st.rivalLetter!==st.letter?st.rivalLetter:null;
/* قواعد يذكرها ملف Excel ونافذة «كيف حُسب هذا الرقم؟» بنصها */
const pairRule=(d=st.duo)=>!isPair(d.terms)?termsRule(d):'تُعد الآية مرة واحدة إذا وردت فيها الكلمتان في موضعين مختلفين، '+({first:'والأولى قبل الثانية',second:'والثانية قبل الأولى'}[d.order]||'بأي ترتيب')+(d.gap<0?'':d.gap?'، و'+gapText(d.gap):'، وهما متجاورتان لا كلمة بينهما');
/* قاعدة أكثر من كلمتين، أو كلمتين بـ«أو» أو «بدون» */
function termsRule(d){
  const alts=d.terms.filter((t,k)=>!k||t.op==='or'),ands=d.terms.filter((t,k)=>k&&t.op==='and'),nots=d.terms.filter(t=>t.op==='not'),names=list=>list.map(t=>label(t.x));
  const groups=1+ands.length;
  return 'تُعد الآية مرة واحدة إذا ورد فيها '+names(alts).join(' أو ')+(ands.length?'، و'+names(ands).join(' و'):'')+
    (groups>1?'، '+(groups===2?'في موضعين لا يشتركان في كلمة':'في مواضع لا يشترك اثنان منها في كلمة'):'')+(nots.length?'، ولم يرد فيها '+names(nots).join(' ولا '):'');
}
const hamzaRule=()=>$('ham').checked?'مضمومة إلى حرفها (أ إ آ مع ا، ؤ مع و، ئ مع ي)':'مفصولة عن حرفها';
const basmalaRule=()=>$('bas').checked?st.duo?'معروضة إذا '+(isPair(st.duo.terms)?'وردت فيها الكلمتان':'تحققت فيها الشروط')+'، ولا تدخل في عدد الآيات':'محتسبة في العدد، ولا تدخل في عدد الآيات':'غير محتسبة، وغير مكتوبة في نص الآية الأولى';
const featureAs=x=>x.feature?' ('+featureText(x.feature)+')':'';
const asWhat=x=>(x.tense?' '+SORTS.get(x.tense).as:'')+featureAs(x);
const label=x=>x.terms?pairName(x).join(''):isRoot(x)?(x.tense?SORTS.get(x.tense).name+' من ':'')+'الجذر «'+x.root.name+'»'+featureAs(x):isLemma(x)?'المدخل «'+x.lemma.name+'»'+asWhat(x):x.q?'«'+x.q+'»'+asWhat(x):nameOf(x);

const st={letter:LETTERS[1],word:null,also:null,join:'and',more:[],duo:null,order:'',gap:-1,how2:'whole',tense:'',tense2:'',feature:'',feature2:'',rivalLetter:null,rivalWord:null,how:'whole',sum:null,sel:new Set(),juz:0,place:'',rate:false,shown:PAGE};
const inJuz=p=>!st.juz||p.o>=JUZ[st.juz-1]&&p.o<JUZ[st.juz];
const formsOf=l=>($('ham').checked?JOINED[l.c]:SPLIT[l.c])||l.c;
const nameOf=l=>l.c==='ء'&&$('ham').checked?'الهمزة على السطر':l.name;
/* أعداد حروف السورة، أو ما يقع منها في الجزء المختار */
const cut=new Map();
function tables(s){
  if(!st.juz)return s;
  const id=kind+st.juz+'/'+s.n;
  if(!cut.has(id)){const c={aya:new Uint32Array(SPAN),bas:new Uint32Array(SPAN),verses:0};
    for(const p of s.parts)if(inJuz(p)){tally(p.k,p.a?c.aya:c.bas);if(p.a)c.verses++}cut.set(id,c)}
  return cut.get(id);
}
const count=(s,forms)=>{const t=tables(s);let n=0;for(const f of forms){const i=f.charCodeAt(0)-BASE;n+=t.aya[i]+($('bas').checked?t.bas[i]:0)}return n};
const size=s=>{const t=tables(s);let n=0;for(let i=0;i<SPAN;i++)n+=t.aya[i]+($('bas').checked?t.bas[i]:0);return n};
const fits=s=>(!st.place||(st.place==='مدنية')===MADANI.has(s.n))&&(!st.juz||s.parts.some(inJuz));
const chosen=()=>surahs.filter(s=>fits(s)&&(!st.sel.size||st.sel.has(s.n)));
const counted=p=>(p.a||$('bas').checked)&&inJuz(p);
const matches=(s,r)=>r.found[s.n-1].reduce((n,x,i)=>n+(counted(s.parts[i])?x.length:0),0);
const wordCount=s=>load('simple')[s.n-1].parts.reduce((n,p)=>n+(counted(p)?p.t.split(' ').length:0),0);
/* العدد والمجموع لما هو معروض الآن: حرف أو كلمة. وللكلمتين معًا يُعد عدد الآيات لا عدد المرات */
const countOf=(s,x)=>x.terms?s.parts.filter((p,i)=>p.a&&inJuz(p)&&x.found[s.n-1][i]).length:x.q?matches(s,pick(x)):count(s,formsOf(x));
const versesOf=(s,x)=>{const f=x.q?null:formsOf(x);return s.parts.filter((p,i)=>p.a&&inJuz(p)&&(f?inText(p.k,f):pick(x).found[s.n-1][i].length)).length};
const countNow=s=>countOf(s,main());
const sizeNow=s=>st.duo?tables(s).verses:st.word?wordCount(s):size(s);
const inText=(k,forms)=>{let n=0;for(const ch of k)if(forms.includes(ch))n++;return n};
