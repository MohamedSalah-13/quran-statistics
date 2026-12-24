import {LETTERS} from '../core/text.js';
import {clean,MODES,search} from '../core/search.js';
import {GAPS} from '../core/pairs.js';
import {fits} from '../core/statistics.js';
import {st,rival,surahs,word,termsNow} from '../state/state.js';
import {putTerms,readTerms} from '../state/terms.js';
import {$} from './dom.js';
import {digits,later,setTerms} from './controls.js';
import {refresh} from './results.js';
import {context} from './verses.js';
import {restoreView} from './explore.js';
import {syncLibrary} from './library.js';

/* رابط النتيجة: يُكتب فيه ما يختلف عن الوضع الافتراضي فقط، وبعد علامة # فلا يصل ما يبحث عنه المستخدم إلى الخادم */
const SITE='https://quran.hamzasoftware.com/';
const PLACE=new Map([['makki','مكية'],['madani','مدنية']]);
export function address(){
  const q=new URLSearchParams(),put=(k,v)=>{if(v)q.set(k,v)},runs=[];
  for(const n of [...st.sel].sort((a,b)=>a-b)){const r=runs[runs.length-1];if(r&&r[1]===n-1)r[1]=n;else runs.push([n,n])}
  if(word()){putTerms(termsNow(),put);put('order',st.order);put('gap',st.gap>=0&&String(st.gap))}
  else if(st.letter!==LETTERS[1])put('letter',st.letter.c);
  const y=rival();put('with',y&&(y.q||y.c));put('withmode',y&&y.q&&y.mode!=='auto'&&y.mode);
  put('surah',runs.map(([a,b])=>a===b?a:a+'-'+b).join('.'));
  put('juz',st.juz);
  put('place',[...PLACE.keys()].find(k=>PLACE.get(k)===st.place));
  put('text',st.kind==='uthmani'&&st.kind);
  put('hamza',!st.hamza&&'apart');
  put('basmala',st.basmala&&'1');
  put('show',st.rate&&'share');
  return q.toString();
}
/* يضبط الصفحة على ما في الرابط، ويتجاهل أي قيمة غير صحيحة فيه */
export function follow(){
  const q=new URLSearchParams(location.hash.slice(1)),get=k=>q.get(k)||'';
  st.kind=get('text')==='uthmani'?'uthmani':'simple';
  $('ham').checked=st.hamza=get('hamza')!=='apart';$('bas').checked=st.basmala=digits(get('basmala'))==='1';
  st.letter=LETTERS.find(l=>l.c===get('letter'))||LETTERS[1];
  const juz=digits(get('juz'));
  st.juz=/^([1-9]|[12]\d|30)$/.test(juz)?+juz:0;
  st.place=PLACE.get(get('place'))||'';
  st.sel=new Set();
  for(const run of digits(get('surah')).split('.')){const m=/^(\d{1,3})(?:-(\d{1,3}))?$/.exec(run);if(!m)continue;
    for(let n=Math.max(1,m[1]);n<=Math.min(114,m[2]||m[1]);n++)if(fits(surahs()[n-1],st))st.sel.add(n)}
  st.rate=get('show')==='share';
  st.rivalWord=null;setTerms(0,...readTerms(get));
  if(st.terms[1].x){st.order=['first','second'].find(k=>k===get('order'))||'';const gap=digits(get('gap'));st.gap=GAPS.map(String).includes(gap)?+gap:-1}
  clearTimeout(later);
  const {how,tense,feature}=st.terms[0],text=word()?clean(get('with')):'',mode=text&&MODES.has(get('withmode'))?get('withmode'):'auto';
  $('withWord').value=text;$('withMode').value=mode;st.rivalWord=search(text,how,mode,tense,feature);
  st.rivalLetter=word()?null:LETTERS.find(l=>l.c===get('with'))||null;
  refresh();
  restoreView(q);
}
/* عند الانتقال من كلمة في آية يُحفظ مكانها، ليعود إليه زر الرجوع في المتصفح */
let trail=null;
export const leaveTrail=from=>{trail=from};
export function keep(){
  $('link').hidden=true;
  syncLibrary();
  const a=address(),url=a?'#'+a:location.pathname+location.search,from=trail;trail=null;if(a===location.hash.slice(1))return;
  /* سفاري يرفض التغيير إذا تكرر كثيرًا في ثوانٍ، ولا يضر ذلك لأن زر النسخ لا يعتمد على شريط العنوان */
  try{if(from){history.replaceState(from,'');history.pushState(null,'',url)}else history.replaceState(null,'',url)}catch{}
}
addEventListener('hashchange',()=>{const was=history.state;follow();if(was&&was.shown){while(st.shown<was.shown)$('more').onclick();for(const c of was.near)context(...c);scrollTo(0,was.y)}});
export const linkNow=()=>{const a=address();return (location.protocol==='file:'?SITE:location.origin+location.pathname)+(a?'#'+a:'')};
let said=0;
$('copy').onclick=async()=>{
  const url=linkNow();
  try{
    await navigator.clipboard.writeText(url);
    $('copyText').textContent='تم النسخ';clearTimeout(said);said=setTimeout(()=>{$('copyText').textContent='نسخ الرابط'},2000);
  }catch{const l=$('link');l.value=url;l.hidden=false;l.focus();l.select()}
};

/* رسالة الملاحظات: لا ترسل الصفحة شيئًا، بل تفتح برنامج البريد. الروابط الطويلة لا تفتحها بعض البرامج، فيُترك منها رابط النتيجة */
const MAIL=$('mail').href;
$('mail').onclick=()=>{
  const plain=MAIL+'?subject='+encodeURIComponent('ملاحظة على صفحة حروف القرآن الكريم وكلماته');
  const full=plain+'&body='+encodeURIComponent('\r\n\r\n\r\nالنتيجة المعروضة:\r\n'+linkNow());
  $('mail').href=address()&&full.length<1900?full:plain;
};
let told=0;
$('copyMail').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('mail').textContent);
    $('copyMailText').textContent='تم النسخ';clearTimeout(told);told=setTimeout(()=>{$('copyMailText').textContent='نسخ العنوان'},2000);
  }catch{getSelection().selectAllChildren($('mail'))}
};
