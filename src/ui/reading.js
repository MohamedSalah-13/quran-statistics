import {NAMES} from '../core/text.js';
import {fits} from '../core/statistics.js';
import {st,surahs,word,main,rival} from '../state/state.js';
import {pct} from '../wording/numbers.js';
import {label} from '../wording/labels.js';
import {$,el} from './dom.js';
import {refresh} from './results.js';
import {chart,other,vals} from './charts.js';
import {again} from './word-info.js';
import {choice,bodyView,dataTable,action,viewer} from './explore.js';
import {library,persist} from './library.js';

// على الشاشات الصغيرة نطوي لوحة الحروف عند بدء بحث لتقترب النتيجة من الخانة.
let lastSearch=false;
function foldLetters(fold){
  $('letterPanel').classList.toggle('folded',fold);
  $('fold').setAttribute('aria-expanded',!fold);
}
export function updateLetterPanel(){
  if(lastSearch!==!!word())foldLetters(!!word());
  lastSearch=!!word();
}
$('fold').onclick=()=>foldLetters(!$('letterPanel').classList.contains('folded'));
const systemDark=matchMedia('(prefers-color-scheme:dark)');
export function applyReading(){
  const root=document.documentElement;
  root.dataset.theme=library.theme==='auto'?(systemDark.matches?'dark':'light'):library.theme;
  if(library.font)root.style.setProperty('--verse-size',library.font+'px');
  else root.style.removeProperty('--verse-size');
}
systemDark.addEventListener?.('change',applyReading);
export function showReading(){
  const theme=choice('theme','المظهر',[['auto','حسب الجهاز'],['light','فاتح'],['dark','داكن']],library.theme);
  const size=choice('fontSize','حجم خط الآيات',[[0,'تلقائي'],...[22,24,27,30,34,38].map(n=>[n,n+' بكسل'])],library.font);
  const controls=el('div','viewControls');
  for(const [title,select] of [['المظهر',theme],['خط الآيات',size]]){
    const label=el('label','',title+' ');label.append(select);controls.append(label);
  }
  const example=el('p','sample',surahs()[0].parts[0].t);
  bodyView.append(controls,example,el('p','hint','تُحفظ إعدادات القراءة في هذا المتصفح.'));
  // يُحفظ ما تغيّر وحده، فلا يعود الآخر إلى ما كان عليه قبل تغييره في تبويب آخر.
  const change=edit=>{persist(edit);applyReading();again()};
  theme.onchange=()=>change(()=>{library.theme=theme.value});
  size.onchange=()=>change(()=>{library.font=+size.value});
}
$('zoom').onclick=()=>{
  const zoom=$('scrollPlot').classList.toggle('zoom');
  $('zoom').setAttribute('aria-pressed',zoom);
  $('zoom').textContent=zoom?'تصغير الرسم':'تكبير الرسم';
  $('tip').hidden=true;chart();
};
export function showDistribution(){
  const order=choice('tableOrder','ترتيب السور',[['n','ترتيب المصحف'],['high','الأكثر أولًا'],['low','الأقل أولًا'],
    ...(other?[['other','الأكثر في المقارنة']]:[])],'n');
  const area=el('div'),controls=el('div','viewControls');
  controls.append(order);
  bodyView.append(el('p','hint','تظهر السور المتاحة ضمن الجزء ومكان النزول. اضغط على اسم السورة لعرض نتائجها.'),controls,area);
  function draw(){
    const read=x=>st.rate?x.r:x.n,display=x=>st.rate?pct(x.r):x.n;
    const rows=surahs().filter(s=>fits(s,st)).map(s=>s.n-1);
    if(order.value!=='n'){
      const series=order.value==='other'?other:vals,dir=order.value==='low'?1:-1;
      rows.sort((a,b)=>dir*(read(series[a])-read(series[b]))||a-b);
    }
    const head=['السورة',label(main()),...(other?[label(rival())]:[])];
    area.replaceChildren(dataTable(head,rows.map(i=>[
      action((i+1)+' · '+NAMES[i],()=>{
        viewer.close();st.sel=new Set([i+1]);$('find').value='';refresh();$('result').scrollIntoView();
      },'as-text'),display(vals[i]),...(other?[display(other[i])]:[])
    ])));
  }
  order.onchange=draw;draw();
}
$('backTop').onclick=()=>{window.scrollTo(0,0);$('word').focus({preventScroll:true})};
addEventListener('scroll',()=>{$('backTop').hidden=scrollY<innerHeight},{passive:true});
