import {isPair} from '../core/pairs.js';
import {formsOf,tables} from '../core/statistics.js';
import {st} from '../state/state.js';
import {ayahs,fmt,times,verses} from '../wording/numbers.js';
import {label} from '../wording/labels.js';
import {el,$} from './dom.js';
import {linkNow} from './links.js';
import {spans,verse,shade} from './highlights.js';
import {unpeek,hitOf} from './word-info.js';

/* سياق الآية رقم k في النتيجة: before آيات قبلها وafter بعدها من السورة نفسها. لا يُظلل السياق ولا يدخل في أي عدد */
export const NEAR=2,FURTHER=5,around=new Map();
let rows=[];
export function context(k,before,after){
  const {s,i,p}=st.hits[k],row=rows[k],toggle=row.querySelector('button'),on=before+after>0,name=p.a?'الآية '+p.a:'البسملة';
  unpeek();
  if(around.has(k)){for(const e of around.get(k).added)e.remove();around.delete(k)}
  row.classList.toggle('amid',on);
  toggle.textContent=on?'إخفاء السياق':'السياق';toggle.setAttribute('aria-expanded',on);
  if(!on)return;
  const from=Math.max(0,i-before),to=Math.min(s.parts.length-1,i+after);
  const list=(a,b)=>s.parts.slice(a,b).map((q,j)=>{
    const e=el('div','aya near'),ref=el('div'),t=el('p','',q.t);
    spans.set(t,[]);hitOf.set(t,{s,p:q,i:a+j});ref.append(el('b','',q.a?'آية '+q.a:'البسملة'));e.append(ref,t);return e;
  });
  const edge=(end,note,text,b,a)=>{
    const e=el('div','edge');if(end){e.append(el('span','',note));return e}
    const m=el('button','',text);m.type='button';m.setAttribute('aria-label',text+' من السياق حول '+name);e.append(m);
    m.onclick=()=>{context(k,before+b,after+a);const g=around.get(k).added;(g[b?0:g.length-1].querySelector('button')||toggle).focus({preventScroll:true})};
    return e;
  };
  const above=[edge(from===0,'أول السورة','آيات أخرى قبلها',FURTHER,0),...list(from,i)],below=[...list(i+1,to+1),edge(to===s.parts.length-1,'آخر السورة','آيات أخرى بعدها',0,FURTHER)];
  row.before(...above);row.after(...below);
  around.set(k,{before,after,added:[...above,...below]});
}
/* نسخ الآية وإرسالها: النص كما هو معروض دون أي تغيير، ثم اسم السورة ورقم الآية */
const quote=({s,p})=>'﴿'+p.t+'﴾\n['+(p.a?'سورة '+s.name+': '+p.a:'البسملة، أول سورة '+s.name)+']';
function give(hit,v,first){
  const {s,p}=hit,box=el('span','give'),copy=el('button','','نسخ'),send=el('a','','واتساب'),name=(p.a?'الآية '+p.a:'البسملة')+' من سورة '+s.name;
  copy.type='button';copy.setAttribute('aria-label','نسخ '+name);
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(quote(hit))}catch{getSelection().selectAllChildren(v);return}
    /* كلمة أقصر وعرض ثابت، فلا يتحرك شيء في الصف */
    copy.style.minWidth=copy.getBoundingClientRect().width+'px';copy.textContent='تم';$('copied').textContent='نُسخت '+name;
    setTimeout(()=>{copy.textContent='نسخ';$('copied').textContent=''},2000);
  };
  /* يفتح واتساب بالرسالة جاهزة، ولا تُرسل حتى يختار المستخدم المستلم. ومعها رابط الصفحة */
  send.href='https://wa.me/?text='+encodeURIComponent(quote(hit)+'\n\n'+linkNow().split('#')[0]);
  send.target='_blank';send.rel='noopener noreferrer';send.setAttribute('aria-label','واتساب، إرسال '+name);
  box.append(first,copy,send);return box;
}
export function ayat(from){
  const box=$('ayat'),forms=formsOf(st.letter,st);
  if(!from){unpeek();box.replaceChildren();around.clear();rows=[]}
  $('tapHint').hidden=!st.hits.length;
  const frag=document.createDocumentFragment(),ps=[];
  let prev=from?st.hits[from-1].s:null;
  st.hits.slice(from,st.shown).forEach(hit=>{const {s,p,n}=hit,k=rows.length;
    if(s!==prev){const mine=st.hits.filter(h=>h.s===s),v=mine.filter(h=>h.p.a).length,h=el('h3','surah','سورة '+s.name);
      h.append(el('span','',st.hits[0].to?(v?ayahs(v)+' من '+fmt(tables(s,st).verses)+(tables(s,st).verses<s.verses?' في الجزء '+st.juz:''):'في البسملة'):times(mine.reduce((k,x)=>k+x.n,0))+(v?' في '+verses(v)+' من '+fmt(tables(s,st).verses)+(tables(s,st).verses<s.verses?' في الجزء '+st.juz:''):' في البسملة')));frag.append(h);prev=s}
    const row=el('div','aya'),ref=el('div'),b=el('button','','السياق');rows.push(row);
    b.type='button';b.setAttribute('aria-expanded',false);
    /* عند الفتح تُرى الآية نفسها، أو أولها إن طالت، مهما طال ما قبلها. وعند الإغلاق تبقى في مكانها من الشاشة */
    b.onclick=()=>{
      const y=row.getBoundingClientRect().top;
      if(around.has(k)){context(k,0,0);scrollBy(0,row.getBoundingClientRect().top-y);return}
      context(k,NEAR,NEAR);
      const r=row.getBoundingClientRect(),under=r.top+Math.min(r.height+16,innerHeight/2)-innerHeight;if(under>0)scrollBy(0,under);
    };
    const each=el('span',hit.to?'each':'',hit.to?null:times(n));
    /* عدد مرات كل كلمة ظاهرة في الآية، بلونها */
    if(hit.to)each.append(...st.duo.terms.flatMap((t,j)=>t.op==='not'||!hit.by[j].length?[]:[(()=>{const e=el('span',t.op==='and'?'two':'');e.title=label(t.x);e.append(el('i'),times(hit.by[j].length));return e})()]));
    ref.append(el('b','',p.a?'آية '+p.a:'البسملة'),each);
    const v=verse(hit,forms);hitOf.set(v,hit);ref.append(give(hit,v,b));ps.push(v);row.append(ref,v);frag.append(row);
  });
  box.append(frag);shade(ps);
  /* مفتاح الألوان، ويذكر اجتماع اللونين إذا ظهرت كلمة تطابق الاثنتين */
  const d=st.duo,mixed=d&&[...box.querySelectorAll('p')].some(p=>spans.get(p).some(x=>x[3]));
  $('marks').hidden=!d||!st.hits.length;
  $('marks').replaceChildren(...(d?[...colours(d),...mixed?[el('span','mixed','اللونان معًا: كلمة تطابق '+(isPair(d.terms)?'الاثنتين':'اللونين'))]:[]]:[]).map(x=>{const li=el('li');li.append(x);return li}));
  const left=st.hits.length-st.shown;
  $('more').hidden=left<=0;$('more').textContent='عرض المزيد (بقي '+fmt(Math.max(left,0))+')';
}
/* مفتاح الألوان: الأولى وبدائلها بلون، وما يرد معها بلون آخر */
function colours(d){
  const one=d.terms.filter((t,k)=>!k||t.op==='or'),two=d.terms.filter(t=>t.op==='and'),out=[];
  const box=(list,word,second)=>{const e=el('span',second?'hue two':'hue',list.map(t=>label(t.x)).join(word));return e};
  out.push(box(one,' أو ',false));if(two.length)out.push(box(two,' و',true));
  return out;
}
