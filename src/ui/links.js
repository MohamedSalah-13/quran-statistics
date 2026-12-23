import {LETTERS} from '../core/text.js';
import {clean,MODES,search} from '../core/search.js';
import {SORTS,FEATURES} from '../core/morphology.js';
import {GAPS} from '../core/pairs.js';
import {fits} from '../core/statistics.js';
import {st,rival,surahs} from '../state/state.js';
import {$} from './dom.js';
import {wait,digits,HOW,later,single} from './controls.js';
import {refresh} from './results.js';
import {EXTRA,buildExtras} from './extras.js';
import {context} from './verses.js';
import {restoreView} from './explore.js';
import {syncLibrary} from './library.js';

/* رابط النتيجة: يُكتب فيه ما يختلف عن الوضع الافتراضي فقط، وبعد علامة # فلا يصل ما يبحث عنه المستخدم إلى الخادم */
const SITE='https://quran.hamzasoftware.com/';
const PLACE=new Map([['makki','مكية'],['madani','مدنية']]);
export function address(){
  const q=new URLSearchParams(),put=(k,v)=>{if(v)q.set(k,v)},runs=[];
  for(const n of [...st.sel].sort((a,b)=>a-b)){const r=runs[runs.length-1];if(r&&r[1]===n-1)r[1]=n;else runs.push([n,n])}
  const putMode=(name,w)=>{if(w&&w.mode!=='auto')put(name,w.mode)};
  /* verb للفعل وصيغه، وtype للاسم والحرف */
  const putSort=(which,t)=>{if(t)put(which+(SORTS.get(t).sort==='verb'?'verb':'type'),t)};
  /* person وgender وnumber، مثل person=first&number=plural */
  const putFeature=(which,f)=>{for(const g of FEATURES)put(which+g.key,g.values.find(v=>f.includes(v.code))?.link)};
  if(st.word){
    put('word',st.word.q);put('match',st.how!=='whole'&&st.how);putMode('mode',st.word);
    putSort('',st.tense);putFeature('',st.feature);
    if(st.also){put('and',st.also.q);put('andmatch',st.how2!=='whole'&&st.how2);putMode('andmode',st.also);putSort('and',st.tense2);putFeature('and',st.feature2);put('andop',st.join!=='and'&&st.join);put('order',st.order);put('gap',st.gap>=0&&String(st.gap))}
    /* الكلمة الثالثة فما بعدها: and3 وand4 وand5، بترتيبها دون الخانات الفارغة */
    if(st.also)st.more.filter(t=>t.x).forEach((t,k)=>{const n='and'+(k+3);put(n,t.x.q);put(n+'op',t.op!=='and'&&t.op);put(n+'match',t.how!=='whole'&&t.how)});
  }
  else if(st.letter!==LETTERS[1])put('letter',st.letter.c);
  const y=rival();put('with',y&&(y.q||y.c));if(y&&y.q)putMode('withmode',y);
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
  clearTimeout(wait);
  st.kind=get('text')==='uthmani'?'uthmani':'simple';
  $('ham').checked=st.hamza=get('hamza')!=='apart';$('bas').checked=st.basmala=digits(get('basmala'))==='1';
  st.letter=LETTERS.find(l=>l.c===get('letter'))||LETTERS[1];
  const juz=digits(get('juz'));
  st.juz=/^([1-9]|[12]\d|30)$/.test(juz)?+juz:0;
  st.place=PLACE.get(get('place'))||'';
  st.sel=new Set();
  for(const run of digits(get('surah')).split('.')){const m=/^(\d{1,3})(?:-(\d{1,3}))?$/.exec(run);if(!m)continue;
    for(let n=Math.max(1,m[1]);n<=Math.min(114,m[2]||m[1]);n++)if(fits(surahs()[n-1],st))st.sel.add(n)}
  st.how=HOW.includes(get('match'))?get('match'):'whole';st.rate=get('show')==='share';
  const sortOf=which=>['verb','type'].map(k=>[k,get(which+k)]).find(([k,t])=>SORTS.has(t)&&(SORTS.get(t).sort==='verb')===(k==='verb'))?.[1]||'';
  st.tense=sortOf('');
  const featureOf=which=>FEATURES.map(g=>g.values.find(v=>v.link===get(which+g.key))?.code||'').join('');
  st.feature=featureOf('');
  clearTimeout(later);
  const restore=(field,select,text,mode,how,tense,feature)=>{
    $(field).value=clean(text);
    $(select).value=$(field).value&&MODES.has(mode)?mode:'auto';
    return search($(field).value,how,$(select).value,tense,feature);
  };
  st.word=restore('word','mode',get('word'),get('mode'),st.how,st.tense,st.feature);
  single();
  if(st.word){
    if(HOW.includes(get('andmatch')))st.how2=get('andmatch');
    st.tense2=sortOf('and');st.feature2=featureOf('and');
    st.also=restore('also','mode2',get('and'),get('andmode'),st.how2,st.tense2,st.feature2);
    if(st.also){st.order=['first','second'].find(k=>k===get('order'))||'';const gap=digits(get('gap'));st.gap=GAPS.map(String).includes(gap)?+gap:-1}
    const op=k=>['or','not'].includes(get(k))?get(k):'and';
    if(st.also){
      st.join=op('andop');
      for(let n=3;n<3+EXTRA;n++){
        const q=clean(get('and'+n)||''),how=HOW.includes(get('and'+n+'match'))?get('and'+n+'match'):'whole';
        if(q)st.more.push({op:op('and'+n+'op'),how,q,x:search(q,how,'auto','','')});
      }
      buildExtras();
    }
  }
  st.rivalWord=restore('withWord','withMode',st.word?get('with'):'',get('withmode'),st.how,st.tense,st.feature);
  st.rivalLetter=st.word?null:LETTERS.find(l=>l.c===get('with'))||null;
  refresh();
  restoreView(q);
}
/* عند الانتقال من كلمة في آية يُحفظ مكانها، ليعود إليه زر الرجوع في المتصفح */
let trail=null;
export const leaveTrail=place=>{trail=place};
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
