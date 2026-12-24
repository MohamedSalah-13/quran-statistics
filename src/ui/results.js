import {LETTERS} from '../core/text.js';
import {isPhrase,isRoot} from '../core/roots.js';
import {pick} from '../core/morphology.js';
import {analysed} from '../core/lemmas.js';
import {isPair,combine,together} from '../core/pairs.js';
import {chosen,collect,formsOf,count,countOf} from '../core/statistics.js';
import {st,word,termsNow,result,main,filtered,PAGE} from '../state/state.js';
import {fmt} from '../wording/numbers.js';
import {nameOf,whoNow,scopeText,scopeBrief,noSurahs,missing,scopeName,label,pairName} from '../wording/labels.js';
import * as texts from '../wording/results.js';
import {$,el} from './dom.js';
import {keys,items,places,sift} from './controls.js';
import {topList} from './ranking.js';
import {wordBar} from './terms.js';
import {versus,numbers} from './charts.js';
import {ayat} from './verses.js';
import {showSummary} from './explore.js';
import {offerTerm} from './term.js';
import {offerCompany} from './company.js';
import {offerLines} from './concordance.js';
import {updateLetterPanel} from './reading.js';

export function refresh(){
  /* الترتيب والمسافة لكلمتين بـ«و» وحدهما */
  const terms=termsNow().map(({x,op})=>({x,op})),more=terms.length>1;
  if(more&&!isPair(terms)){st.order='';st.gap=-1}
  const list=chosen(st),r=result(),d=st.duo=more?combine(terms,st.order,st.gap):null;
  Object.assign(st,collect(main(),list,st));
  const {total,all,verses:hitV,allVerses:allV}=st.sum;
  const per=LETTERS.map(l=>{const f=formsOf(l,st);let n=0;for(const s of list)n+=count(s,f,st);return n}),top=Math.max(...per);
  keys.forEach((b,i)=>{
    b.setAttribute('aria-pressed',!word()&&LETTERS[i]===st.letter);
    b.setAttribute('aria-label',texts.letterCount(nameOf(LETTERS[i]),per[i]));
    b.title=nameOf(LETTERS[i])+': '+fmt(per[i]);
    b.firstChild.style.height=(top?per[i]/top*100:0)+'%';
  });
  $('initial').textContent=st.letter.c;$('initial').hidden=!!word();
  for(const id of ['simple','uthmani'])$(id).setAttribute('aria-pressed',id===st.kind);
  const w=word(),who=whoNow();
  if(d)tellPair(list,hitV,allV);
  else if(total){
    $('line1').textContent=texts.found(who,total,hitV);
    const ofVerses=hitV/allV*100,kind=w&&(isPhrase(w)&&!isRoot(w)?'phrase':!analysed(w)?'word':w.tense||w.feature?'narrowed':'analysed');
    $('line2').textContent=texts.inScope(scopeText(),st.kind)+(w?texts.wordShare(kind,total,all,ofVerses):texts.letterShare(total/all*100,ofVerses));
  }else{
    $('line1').textContent=texts.notFound(who,missing(main()),scopeBrief());
    $('line2').textContent=!w?!list.length?noSurahs():texts.otherLetter:r.n?texts.elsewhere(analysed(w)):texts.checkWriting;
  }
  $('excel').disabled=!st.hits.length;
  offerTerm();
  offerCompany();
  offerLines();
  updateLetterPanel();
  showSummary(list);
  topList(list);
  wordBar(list);
  versus(list);
  items.forEach((it,i)=>{it.box.checked=st.sel.has(i+1)});
  $('all').setAttribute('aria-pressed',!filtered());
  $('juz').value=st.juz;
  places.forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===st.place));
  $('openText').textContent=texts.scopeButton(filtered()?scopeName():texts.wholeQuran);
  sift();
  numbers();
  st.shown=PAGE;ayat(0);
  if($('result').getBoundingClientRect().top<0&&document.activeElement!==$('also'))$('result').scrollIntoView();
}
const hue=(x,two)=>el('span',two?'hue two':'hue',label(x));
/* سطرا النتيجة لكلمتين معًا. البسملة في أوائل السور ليست آية، فتُذكر وحدها إذا كان احتسابها مفعّلًا */
function tellPair(list,n,of){
  const d=st.duo,both=pairName(d,hue),gap=d.gap>=0;
  const loose=d.bound&&together(d.terms[0].x,d.terms[1].x,'',-1),free=()=>list.reduce((k,s)=>k+countOf(s,loose,st),0);
  if(st.hits.length){
    $('line1').replaceChildren(...texts.foundTogether(both,n,st.hits.length-n));
    $('line2').textContent=texts.inScope(scopeText(),st.kind)+texts.togetherShare({v:n,of,whole:filtered()?d.n:0,order:d.order,gap,free:d.bound?free():undefined});
    return;
  }
  const pair=isPair(d.terms),lost=(d.terms.every((t,k)=>k&&t.op!=='or'||!pick(t.x).n)?d.terms[0].x:null)||d.terms.find(t=>t.op==='and'&&!pick(t.x).n)?.x;
  $('line1').replaceChildren(...texts.noneTogether(both,scopeBrief()));
  $('line2').textContent=!list.length?noSurahs():
    lost?texts.absent(label(lost),missing(lost))+' '+texts.checkWriting:
    d.n?texts.togetherElsewhere(d.n,!d.bound&&pair):
    d.bound&&loose.n?texts.togetherFree(loose.n,d.order,gap):
    !pair?texts.noneMeets:
    texts.neverTogether+(d.terms.every(t=>analysed(t.x)||isPhrase(t.x))?'':texts.tryWider);
}
