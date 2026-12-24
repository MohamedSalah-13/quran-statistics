import {LETTERS,JUZ,NAMES} from '../core/text.js';
import {search,MODES} from '../core/search.js';
import {SORTS,FEATURES,withFeature} from '../core/morphology.js';
import {GAPS} from '../core/pairs.js';
import {fits,chosen} from '../core/statistics.js';
import {st,surahs,word,PAGE} from '../state/state.js';
import {newTerm,lookUp,write,fit,HOW} from '../state/terms.js';
import {gapText} from '../wording/labels.js';
import {MODE_NAMES,FEATURE_GROUPS} from '../wording/names.js';
import * as texts from '../wording/results.js';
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
  b.onclick=()=>{st.letter=l;setTerms(0,newTerm({op:'',how:st.terms[0].how}));refresh()};$('keys').append(b);return b;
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
  const op=el('option','',texts.juzOption(i+1,at(o),end));op.value=i+1;$('juz').append(op)});
/* عند تغيير التصفية تُلغى السور المختارة التي تقع خارجها */
const narrow=()=>{for(const n of [...st.sel])if(!fits(surahs()[n-1],st))st.sel.delete(n);$('list').scrollTop=0;refresh()};
$('juz').onchange=()=>{st.juz=+$('juz').value;narrow()};
places.forEach(b=>{b.onclick=()=>{st.place=b.dataset.place;narrow()}});
$('all').onclick=()=>{st.sel.clear();st.juz=0;st.place='';refresh()};
$('open').onclick=()=>{const on=$('side').classList.toggle('on');$('open').setAttribute('aria-expanded',on);$('openAct').textContent=on?texts.close:texts.change};
$('ham').onchange=()=>{st.hamza=$('ham').checked;refresh()};
$('bas').onchange=()=>{st.basmala=$('bas').checked;refresh()};
for(const id of ['simple','uthmani'])$(id).onclick=()=>{st.kind=id;refresh()};
let wait=0;
let soon=0;
/* الطرفان الأول والثاني خاناتهما ثابتة في الصفحة: خانة الكتابة، وعناصر تنتهي أسماؤها بلاحقة الطرف في ENDS. وما بعدهما تبني ui/extras.js خاناته */
const BOXES=['word','also'];
export const ENDS=['','2'];
/* يضع أطرافًا مكان كل ما في الصفحة من الطرف k فما بعده، ويبحث عنها ويكتبها في خاناتها. الترتيب والمسافة كانا لما أزيل */
export function setTerms(k,...terms){
  clearTimeout(soon);if(!k)clearTimeout(wait);
  st.terms=[...st.terms.slice(0,k),...terms];st.order='';st.gap=-1;
  while(st.terms.length<BOXES.length)st.terms.push(newTerm(st.terms.length?{}:{op:''}));
  st.terms.forEach((t,i)=>{if(i<k)return;lookUp(t);if(i<BOXES.length){$(BOXES[i]).value=t.q;$('mode'+ENDS[i]).value=t.mode}});
  $('join').value=st.terms[1].op;if(!k)fit(st.terms[0],st.rivalWord);
  buildExtras();
}
/* الكلمة الثانية وما بعدها تتبع الأولى: تبقى عند تعديلها، وتُلغى إذا مُسحت */
export function ask(){
  const t=st.terms[0];clearTimeout(wait);t.mode=$('mode').value;
  if(!write(t,$('word').value)){setTerms(1);$('mode').value=t.mode='auto'}
  fit(t,st.rivalWord);refresh();
}
$('word').oninput=()=>{clearTimeout(wait);wait=setTimeout(ask,250)};
$('ask').onsubmit=e=>{e.preventDefault();ask();if(word()){rememberSearch();$('word').blur();$('result').scrollIntoView()}};
/* تبقى الخانة في مكانها من الشاشة أثناء الكتابة مهما تغير طول ما فوقها. وإذا مُسحت الكلمة الثانية ذهب معها الترتيب والمسافة */
export function add(){
  const t=st.terms[1],box=$('also'),y=box.getBoundingClientRect().top;clearTimeout(soon);t.mode=$('mode2').value;
  if(!write(t,box.value)){st.order='';st.gap=-1}
  refresh();scrollBy(0,box.getBoundingClientRect().top-y);
}
$('also').oninput=()=>{clearTimeout(soon);soon=setTimeout(add,250)};
$('also').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add();if(st.terms[1].x){rememberSearch();$('also').blur();$('result').scrollIntoView()}}};
/* اختيار للطرف k من أزراره. وما يُختار للكلمة الأولى يتبعه الطرف الثاني في المقارنة */
const choose=(k,change)=>{const t=Object.assign(st.terms[k],change);fit(t);if(!k)fit(t,st.rivalWord);refresh()};
ENDS.forEach((end,k)=>{for(const how of HOW)$(how+end).onclick=()=>choose(k,{how,tense:'',feature:''})});
/* أزرار نوع الكلمة وصيغة الفعل، وأولها يعيد كل النتيجة */
export const sortKeys=ENDS.map((end,k)=>['',...SORTS.keys()].map(t=>{
  const b=el('button','btn');b.type='button';b.dataset.tense=t;
  b.onclick=()=>choose(k,{tense:t});
  $('sorts'+end).append(b);return b;
}));
/* أزرار الشخص والجنس والعدد: مجموعة لكل منها، ويُختار من كل مجموعة واحد أو لا شيء. الضغط على المختار يلغيه */
export const featureKeys=ENDS.map((end,k)=>FEATURES.map((g,i)=>{
  const box=el('span','feature-group');box.setAttribute('role','group');box.setAttribute('aria-label',FEATURE_GROUPS[g.key]);$('features'+end).append(box);
  return g.values.map(v=>{
    const b=el('button','btn');b.type='button';b.dataset.code=v.code;
    b.onclick=()=>{const {feature}=st.terms[k].x;choose(k,{feature:withFeature(feature,i,feature.includes(v.code)?'':v.code)})};
    box.append(b);return b;
  });
}));
/* الترتيب والمسافة بين الكلمتين. أسماء اختيارات الترتيب تتبع الكلمتين، فتُكتب مع كل نتيجة */
$('gap').add(new Option(texts.anyGap,''));for(const g of GAPS)$('gap').add(new Option(gapText(g),g));
$('order').onchange=()=>{st.order=$('order').value;refresh()};
$('gap').onchange=()=>{st.gap=$('gap').value===''?-1:+$('gap').value;refresh()};
$('alone').onclick=()=>{setTerms(1);add();$('also').focus({preventScroll:true})};
/* المقارنة تغير الرسم وحده، فلا يعاد بناء الآيات ولا تتحرك الصفحة أثناء الكتابة */
const compare=()=>{versus(chosen(st));numbers()};
LETTERS.forEach(l=>{const o=el('option');o.value=l.c;$('withLetter').append(o)});
$('withLetter').onchange=()=>{st.rivalLetter=LETTERS.find(l=>l.c===$('withLetter').value)||null;compare()};
export let later=0;
const face=()=>{clearTimeout(later);const {how,tense,feature}=st.terms[0];st.rivalWord=search($('withWord').value,how,$('withMode').value,tense,feature);compare()};
for(const [id,change] of [['mode',ask],['mode2',add],['withMode',face]]){
  const select=$(id);
  for(const mode of MODES)select.add(new Option(MODE_NAMES[mode],mode));
  select.onchange=change;
}
$('withWord').oninput=()=>{clearTimeout(later);later=setTimeout(face,250)};
$('withWord').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();face();rememberSearch();$('withWord').blur()}};
$('swap').onclick=()=>{
  if(word()){
    const t=st.terms[0],x=st.rivalWord;st.rivalWord=t.x;Object.assign(t,{x,q:x.q,mode:x.mode});fit(t);fit(t,st.rivalWord);
    $('word').value=t.q;$('withWord').value=st.rivalWord.q;$('mode').value=t.mode;$('withMode').value=st.rivalWord.mode;
  }
  else [st.letter,st.rivalLetter]=[st.rivalLetter,st.letter];
  refresh();
};
$('byCount').onclick=()=>{st.rate=false;numbers()};
$('byRate').onclick=()=>{st.rate=true;numbers()};
$('more').onclick=()=>{const from=st.shown;st.shown+=PAGE;ayat(from)};
