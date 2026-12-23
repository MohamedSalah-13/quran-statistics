import {LETTERS,JUZ,NAMES} from '../core/text.js';
import {search,clean,suit,MODES} from '../core/search.js';
import {SORTS,FEATURES,withFeature} from '../core/morphology.js';
import {GAPS} from '../core/pairs.js';
import {fits,chosen} from '../core/statistics.js';
import {st,surahs,suitFirst,PAGE} from '../state/state.js';
import {gapText} from '../wording/labels.js';
import {$,el} from './dom.js';
import {refresh} from './results.js';
import {buildExtras} from './extras.js';
import {versus,numbers} from './charts.js';
import {ayat} from './verses.js';
import {rememberSearch} from './library.js';

/* لوحة الحروف */
export const keys=LETTERS.map((l,i)=>{
  if(i===28)$('keys').append(el('i','gap'));
  const b=el('button','key');b.type='button';b.append(el('span'),el('b','',l.c));
  b.onclick=()=>{clearTimeout(wait);st.letter=l;st.word=null;allWords();$('mode').value='auto';$('word').value='';single();refresh()};$('keys').append(b);return b;
});
/* قائمة السور */
export const digits=t=>t.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));
export const plain=t=>digits(t).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ْ]/g,'').trim();
export const items=surahs().map(s=>{
  const li=el('li'),lab=el('label'),box=el('input'),num=el('small','num');box.type='checkbox';
  box.onchange=()=>{box.checked?st.sel.add(s.n):st.sel.delete(s.n);refresh()};
  lab.append(box,el('small','num',s.n),el('span','',s.name),num);li.append(lab);$('list').append(li);
  return {li,box,num,key:plain(s.name)};
});
export const sift=()=>{const q=plain($('find').value);items.forEach((it,i)=>{it.li.hidden=!fits(surahs()[i],st)||!!q&&!(it.key.includes(q)||String(i+1)===q)})};
$('find').oninput=sift;
export const places=[...document.querySelectorAll('[data-place]')];
JUZ.slice(0,30).forEach((o,i)=>{const b=JUZ[i+1],at=k=>NAMES[Math.floor(k/1000)-1]+' '+k%1000;
  const end=b%1000>1?at(b-1):NAMES[Math.floor(b/1000)-2]+' '+surahs()[Math.floor(b/1000)-2].verses;
  const op=el('option','','الجزء '+(i+1)+': '+at(o)+' – '+end);op.value=i+1;$('juz').append(op)});
/* عند تغيير التصفية تُلغى السور المختارة التي تقع خارجها */
const narrow=()=>{for(const n of [...st.sel])if(!fits(surahs()[n-1],st))st.sel.delete(n);$('list').scrollTop=0;refresh()};
$('juz').onchange=()=>{st.juz=+$('juz').value;narrow()};
places.forEach(b=>{b.onclick=()=>{st.place=b.dataset.place;narrow()}});
$('all').onclick=()=>{st.sel.clear();st.juz=0;st.place='';refresh()};
$('open').onclick=()=>{const on=$('side').classList.toggle('on');$('open').setAttribute('aria-expanded',on);$('openAct').textContent=on?'إغلاق':'تغيير'};
$('ham').onchange=()=>{st.hamza=$('ham').checked;refresh()};
$('bas').onchange=()=>{st.basmala=$('bas').checked;refresh()};
for(const id of ['simple','uthmani'])$(id).onclick=()=>{st.kind=id;refresh()};
export let wait=0;
/* الكلمة الثانية تتبع الأولى: تبقى عند تعديلها، وتُلغى إذا مُسحت */
export let soon=0;
export const single=()=>{clearTimeout(soon);st.also=null;st.how2='whole';st.tense2='';st.feature2='';st.order='';st.gap=-1;st.join='and';st.more=[];$('also').value='';$('mode2').value='auto';$('join').value='and';buildExtras()};
export const find=()=>{clearTimeout(wait);st.word=search($('word').value,st.how,$('mode').value,st.tense,st.feature);if(!st.word){single();allWords();$('mode').value='auto'}refresh()};
/* النوع المختار يخص كلمته، فيُترك عند كتابة غيرها */
export const ask=()=>{if(st.word&&clean($('word').value)!==st.word.q)allWords();find()};
$('word').oninput=()=>{clearTimeout(wait);wait=setTimeout(ask,250)};
$('ask').onsubmit=e=>{e.preventDefault();ask();if(st.word){rememberSearch();$('word').blur();$('result').scrollIntoView()}};
export const HOW=['whole','part','root','lemma'];
export const rematch=()=>{for(const w of [st.word,st.rivalWord])if(w)suitFirst(w)};
const allWords=()=>{st.tense='';st.feature='';rematch()};
for(const k of HOW)$(k).onclick=()=>{st.how=k;allWords();refresh()};
for(const k of HOW)$(k+'2').onclick=()=>{st.how2=k;st.tense2='';st.feature2='';suit(st.also,k,'','');refresh()};
/* أزرار نوع الكلمة وصيغة الفعل، وأولها يعيد كل النتيجة */
export const sortKeys=['','2'].map(end=>['',...SORTS.keys()].map(t=>{
  const b=el('button','btn');b.type='button';b.dataset.tense=t;
  b.onclick=()=>{if(end){st.tense2=t;suit(st.also,st.how2,t,st.feature2)}else{st.tense=t;rematch()}refresh()};
  $('sorts'+end).append(b);return b;
}));
/* أزرار الشخص والجنس والعدد: مجموعة لكل منها، ويُختار من كل مجموعة واحد أو لا شيء. الضغط على المختار يلغيه */
export const featureKeys=['','2'].map(end=>FEATURES.map((g,k)=>{
  const box=el('span','feature-group');box.setAttribute('role','group');box.setAttribute('aria-label',g.name);$('features'+end).append(box);
  return g.values.map(v=>{
    const b=el('button','btn');b.type='button';b.dataset.code=v.code;
    b.onclick=()=>{const w=end?st.also:st.word,f=withFeature(w.feature,k,w.feature.includes(v.code)?'':v.code);if(end){st.feature2=f;suit(st.also,st.how2,st.tense2,f)}else{st.feature=f;rematch()}refresh()};
    box.append(b);return b;
  });
}));
/* تبقى الخانة في مكانها من الشاشة أثناء الكتابة مهما تغير طول ما فوقها. وإذا مُسحت الكلمة الثانية ذهب معها الترتيب والمسافة */
export const add=()=>{clearTimeout(soon);const box=$('also'),y=box.getBoundingClientRect().top;if(!st.also||clean(box.value)!==st.also.q){st.tense2='';st.feature2=''}st.also=search(box.value,st.how2,$('mode2').value,st.tense2,st.feature2);if(!st.also){st.order='';st.gap=-1}refresh();scrollBy(0,box.getBoundingClientRect().top-y)};
$('also').oninput=()=>{clearTimeout(soon);soon=setTimeout(add,250)};
$('also').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add();if(st.also){rememberSearch();$('also').blur();$('result').scrollIntoView()}}};
/* الترتيب والمسافة بين الكلمتين. أسماء اختيارات الترتيب تتبع الكلمتين، فتُكتب مع كل نتيجة */
$('gap').add(new Option('بأي مسافة',''));for(const g of GAPS)$('gap').add(new Option(gapText(g),g));
$('order').onchange=()=>{st.order=$('order').value;refresh()};
$('gap').onchange=()=>{st.gap=$('gap').value===''?-1:+$('gap').value;refresh()};
$('alone').onclick=()=>{single();add();$('also').focus({preventScroll:true})};
/* المقارنة تغير الرسم وحده، فلا يعاد بناء الآيات ولا تتحرك الصفحة أثناء الكتابة */
const compare=()=>{versus(chosen(st));numbers()};
LETTERS.forEach(l=>{const o=el('option');o.value=l.c;$('withLetter').append(o)});
$('withLetter').onchange=()=>{st.rivalLetter=LETTERS.find(l=>l.c===$('withLetter').value)||null;compare()};
export let later=0;
const face=()=>{clearTimeout(later);st.rivalWord=search($('withWord').value,st.how,$('withMode').value,st.tense,st.feature);compare()};
for(const [id,change] of [['mode',ask],['mode2',add],['withMode',face]]){
  const select=$(id);
  for(const [value,name] of MODES)select.add(new Option(name,value));
  select.onchange=change;
}
$('withWord').oninput=()=>{clearTimeout(later);later=setTimeout(face,250)};
$('withWord').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();face();rememberSearch();$('withWord').blur()}};
$('swap').onclick=()=>{
  if(st.word){[st.word,st.rivalWord]=[suitFirst(st.rivalWord),suitFirst(st.word)];$('word').value=st.word.q;$('withWord').value=st.rivalWord.q;$('mode').value=st.word.mode;$('withMode').value=st.rivalWord.mode}
  else [st.letter,st.rivalLetter]=[st.rivalLetter,st.letter];
  refresh();
};
$('byCount').onclick=()=>{st.rate=false;numbers()};
$('byRate').onclick=()=>{st.rate=true;numbers()};
$('more').onclick=()=>{const from=st.shown;st.shown+=PAGE;ayat(from)};
