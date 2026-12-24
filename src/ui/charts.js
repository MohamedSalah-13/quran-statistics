import {LETTERS,NAMES} from '../core/text.js';
import {pick} from '../core/morphology.js';
import {isPair} from '../core/pairs.js';
import {countOf,versesOf,fits,sizeOf} from '../core/statistics.js';
import {st,main,rival,surahs,word} from '../state/state.js';
import {times,verses,pct,fmt,ayahs} from '../wording/numbers.js';
import {missing,notes,nameOf,label} from '../wording/labels.js';
import {$,el} from './dom.js';
import {items} from './controls.js';
import {keep} from './links.js';
import {refresh} from './results.js';

/* سطر المقارنة: اختيار الطرف الثاني ومجموع كل طرف */
export const sumUp=(x,list)=>{const n=list.reduce((k,s)=>k+countOf(s,x,st),0),v=list.reduce((k,s)=>k+versesOf(s,x,st),0);
  return n?times(n)+(v?' في '+verses(v):' في البسملة'):missing(x)};
/* الطرف الثاني يتبع طريقة الكلمة الأولى، فتُكتب ملاحظته بها */
const notesFirst=x=>{const {how,tense,feature}=st.terms[0];return notes(x,how,tense,feature)};
export function versus(list){
  const x=main(),y=rival();$('versus').hidden=!!st.duo;
  $('withLetter').hidden=!!word();$('withWord').hidden=!word();$('withMode').hidden=!word()||!y;
  [...$('withLetter').options].forEach((o,i)=>{if(i){const l=LETTERS[i-1];o.textContent=nameOf(l);o.disabled=l===st.letter}});
  $('withLetter').value=!word()&&y?y.c:'';
  $('legend').hidden=!y;$('plot').classList.toggle('duo',!!y);
  $('legend').replaceChildren(...(y?[[x,'فوق الخط'],[y,'تحت الخط']]:[]).map(([z,where])=>{const li=el('li');
    li.append(el('i'),el('span','',label(z)+(z.as==='part'?' جزءًا من كلمة، ':' ')+where+': '+sumUp(z,list)));return li}));
  $('withNote').textContent=y&&y.q&&pick(y).n&&notesFirst(y)?label(y)+': '+notesFirst(y):'';
  $('swap').hidden=!y||!list.some(s=>countOf(s,y,st));
  if(y)$('swap').textContent='عرض آيات '+label(y);
  $('hint').textContent='اضغط على عمود لعرض آيات سورته وحدها. '+(y?'الأعداد بجانب أسماء السور، والآيات أدناه، تخص '+label(x)+' فقط.':'الأعداد كلها مكتوبة بجانب أسماء السور في القائمة.');
}

/* توزيع الحرف أو الكلمة على السور. عند المقارنة يكون الطرف الثاني تحت الخط بالمقياس نفسه */
export let vals=[],other=null;
export function numbers(){
  const y=rival(),column=x=>surahs().map(s=>{const n=fits(s,st)?countOf(s,x,st):0;return{n,r:n?n/sizeOf(s,main(),st)*100:0}});
  vals=column(main());other=y?column(y):null;
  items.forEach((it,i)=>{it.num.textContent=st.rate?pct(vals[i].r):fmt(vals[i].n)});
  $('byCount').setAttribute('aria-pressed',!st.rate);
  $('byRate').setAttribute('aria-pressed',st.rate);
  $('byRate').textContent=st.duo?'النسبة من آيات السورة':word()?'النسبة من كلمات السورة':'النسبة من حروف السورة';
  $('distTitle').textContent='توزيع '+(st.duo?'الآيات التي فيها ':'')+label(main())+(y?' و'+label(y):'')+' على السور';
  $('dist').hidden=!y&&![...vals,...other||[]].some(v=>v.n);$('tip').hidden=true;
  chart();keep();
}
const NS='http://www.w3.org/2000/svg';
let geo={};
export function chart(){
  const svg=$('svg'),W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
  const of=x=>st.rate?x.r:x.n,v=vals.map(of),u=other&&other.map(of),up=Math.max(...v),down=u?Math.max(...u):0,mx=up+down||1;
  const R=44,T=22,B=u?40:22,iw=W-R-2,ih=H-T-B,zero=T+up/mx*ih;
  const raw=mx/(u?5:3),mag=10**Math.floor(Math.log10(raw)),step=Math.max([1,2,5,10].find(k=>k*mag>=raw)*mag,st.rate?0:1);
  const slot=iw/114,bw=Math.max(slot-(slot>5?2:1),1.5),x=i=>W-R-(i+1)*slot+(slot-bw)/2,y=k=>zero-k/mx*ih;
  geo={W,R,slot,x,bw};
  const mk=(t,a,txt)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};
  const out=[],tick=(k,at)=>out.push(mk('line',{x1:0,x2:W-R,y1:Math.round(at)+.5,y2:Math.round(at)+.5}),
    mk('text',{x:W-R+6,y:at+4,direction:'ltr','text-anchor':'start'},st.rate?+k.toFixed(2)+'%':fmt(k)));
  for(let k=0;k<=up*1.0001;k+=step)tick(k,y(k));
  for(let k=step;k<=down*1.0001;k+=step)tick(k,y(-k));
  /* dir: ‏1 فوق الخط، و‎-1 تحته */
  const side=(list,dir,color)=>{
    list.forEach((k,i)=>{if(!k)return;const h=Math.max(k/mx*ih,1),r=Math.min(bw/2,3,h),X=x(i),b=u?zero-dir:zero,e=b-dir*h,c=e+dir*r;
      out.push(mk('path',{d:`M${X},${b}V${c}Q${X},${e} ${X+r},${e}H${X+bw-r}Q${X+bw},${e} ${X+bw},${c}V${b}Z`,style:'fill:var('+color+(!st.sel.size||st.sel.has(i+1)?'':'-off')+')'}))});
    const top=Math.max(...list),best=list.indexOf(top);
    if(top){const c=x(best)+bw/2,left=c<110;out.push(mk('text',{class:'top',x:left?c-bw/2:c+bw/2,y:dir>0?y(top)-8:y(-top)+16,direction:'rtl','text-anchor':left?'end':'start'},NAMES[best]+' '+(st.rate?pct(top):fmt(top))))}
    return top?NAMES[best]:'';
  };
  const best=side(v,1,'--bar'),worst=u?side(u,-1,'--bar2'):'';
  [1,20,40,60,80,100,114].forEach(n=>out.push(mk('text',{x:x(n-1)+bw/2,y:H-5,'text-anchor':n===114?'start':'middle',direction:'ltr'},n)));
  svg.replaceChildren(...out);
  svg.setAttribute('aria-label','أعمدة لكل سورة بترتيب المصحف'+(u?'، '+label(main())+' فوق الخط و'+label(rival())+' تحته':'')+'.'+(best?' أعلى عدد '+(u?'فوق الخط ':'')+'في سورة '+best+'.':'')+(worst?' وأعلى عدد تحته في سورة '+worst+'.':''));
}
const at=e=>{const r=$('svg').getBoundingClientRect(),i=Math.floor((geo.W-geo.R-(e.clientX-r.left))/geo.slot);return i>=0&&i<114?i:-1};
$('svg').onpointermove=e=>{
  const i=at(e),tip=$('tip');tip.hidden=i<0;if(i<0)return;
  const line=(v,x)=>st.duo?v.n?ayahs(v.n)+'، '+pct(v.r)+' من آياتها':(st.duo.bound||!isPair(st.duo.terms)?'لا آية تحقق ذلك':'لا آية فيها الاثنتان'):v.n?times(v.n)+'، '+pct(v.r)+(word()?' من كلماتها':' من حروفها'):missing(x)+' فيها';
  const rows=!fits(surahs()[i],st)?['خارج التصفية']:other?[label(main())+': '+line(vals[i],main()),label(rival())+': '+line(other[i],rival())]:[line(vals[i],main())];
  tip.replaceChildren(el('b','',(i+1)+'. '+NAMES[i]),...rows.flatMap(t=>[el('br'),t]));
  const c=geo.x(i),w=tip.offsetWidth;tip.style.left=Math.max(0,c>w+12?c-w-8:Math.min(c+geo.bw+8,geo.W-w))+'px';
};
$('svg').onpointerleave=()=>{$('tip').hidden=true};
$('svg').onclick=e=>selectColumn(at(e));
function selectColumn(i){
  if(i<0||!fits(surahs()[i],st))return;const only=st.sel.size===1&&st.sel.has(i+1);st.sel=new Set(only?[]:[i+1]);refresh();const l=$('list');l.scrollTop+=items[i].li.getBoundingClientRect().top-l.getBoundingClientRect().top};
new ResizeObserver(chart).observe($('plot'));
