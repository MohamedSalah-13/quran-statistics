import {MADANI,NAMES} from '../core/text.js';
import {termStats,wordsByPlace,termOf} from '../core/term.js';
import {vocabulary} from '../core/overview.js';
import {st,surahs,word} from '../state/state.js';
import {SORT_NAMES,kindName} from '../wording/names.js';
import * as texts from '../wording/windows.js';
import {$,el} from './dom.js';
import {wordSpots} from './highlights.js';
import {unpeek} from './word-info.js';
import {viewer,openView,goToResult,shareLink,metrics,action,bodyView,chips,dataTable,listVocabulary} from './explore.js';

/* صفحة الجذر والكلمة. رابطها رابط البحث عنه ومعه page=1، فإذا أُغلقت ظهرت آياته */
let term=null;
export function openTerm(root,name){
  term={root,name};unpeek();
  const inside=viewer.open;openView('term');
  if(inside){$('viewTitle').tabIndex=-1;$('viewTitle').focus({preventScroll:true})}
}
export function showTerm(){
  const {root,name}=term,d=termStats(root,name,st.basmala,kindName),open=(numbers,tense='')=>goToResult(numbers,name,root,tense);
  $('viewTitle').textContent=texts.termTitle(root,name);
  shareLink(new URLSearchParams({word:root?[...name].join(' '):name,page:'1'}));
  const measures=el('dl','measures'),buttons=el('div','viewControls');
  measures.append(...metrics([[texts.thePlaces,d.n],[texts.theVerses,d.verses],[texts.theSurahs,d.surah.size],root?[texts.differentForms,d.form.size]:[texts.vowelForms,d.vowel.size]]));
  buttons.append(action(texts.showItsVerses(!root),()=>open([])));
  bodyView.append(el('p','hint',texts.termNote(st.basmala)),measures,buttons);
  if(!root){
    const mine=vocabulary(d.root).filter(([x])=>x);
    bodyView.append(el('h3','',texts.itsRoots(mine.length>1)));
    if(mine.length)bodyView.append(chips(mine,x=>openTerm(true,x)));
    if(d.root.has(''))bodyView.append(el('p','hint',mine.length?texts.timesWithoutRoot(d.root.get('')):texts.noRoot));
  }
  bodyView.append(el('h3','',texts.firstAndLast));
  for(const [title,at] of d.first===d.last?[[texts.onlyPlace,d.first]]:[[texts.firstPlace,d.first],[texts.lastPlace,d.last]])bodyView.append(placeRow(title,at));
  const words=wordsByPlace(st.basmala),surahsOf=madani=>[...d.surah.keys()].filter(n=>MADANI.has(n)===madani).length;
  bodyView.append(el('h3','',texts.placesHeading),dataTable([texts.measure,texts.makkiSurahs,texts.madaniSurahs],[
    [texts.thePlaces,...d.byPlace],[texts.surahsWithIt(root),texts.outOf(surahsOf(false),86),texts.outOf(surahsOf(true),28)],
    [texts.perThousand,...d.byPlace.map((n,i)=>(n*1000/words[i]).toFixed(2))]]));
  const sorts=[...d.sorts].filter(([,n])=>n);
  if(sorts.length)bodyView.append(el('h3','',texts.theSort),chips(sorts.map(([t,n])=>[SORT_NAMES[t].button,n]),button=>{
    const t=sorts.find(([t])=>SORT_NAMES[t].button===button)[0];open([],t)}));
  bodyView.append(dataTable([texts.taggedSort,texts.placesCount],vocabulary(d.kind)));
  if(root){bodyView.append(el('h3','',texts.rootForms),el('p','hint',texts.rootFormsNote));listVocabulary(bodyView,vocabulary(d.form),x=>openTerm(false,x))}
  else{bodyView.append(el('h3','',texts.vowelForms),el('p','hint',texts.vowelFormsNote));listVocabulary(bodyView,vocabulary(d.vowel),x=>goToResult([],x,false,'','vocalized'))}
  const numbers=new Map(NAMES.map((x,i)=>[x,i+1]));
  bodyView.append(el('h3','',texts.theSurahs),el('p','hint',texts.termSurahsNote));
  listVocabulary(bodyView,[...d.surah].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(([n,x])=>[NAMES[n-1],x]),x=>open([numbers.get(x)]));
}
/* الآية بالرسم المعروض، والكلمة نفسها مظللة. التقسيم عند حدود الكلمات فقط، فلا يختل رسم الحروف */
function placeRow(title,[s,i,w]){
  const p=surahs()[s].parts[i],[a,b]=wordSpots({s:surahs()[s],p,i,at:[[w,w+1]]},'simple')[0],details=el('details'),text=el('p','sample');
  text.append(p.t.slice(0,a),el('mark','',p.t.slice(a,b)),p.t.slice(b));
  details.append(el('summary','',title+' · '+NAMES[s]+' '+p.a),text);return details;
}
/* زر الصفحة تحت النتيجة */
export function offerTerm(){
  const mine=word()&&!st.duo&&termOf(word());
  $('about').hidden=!mine;if(!mine)return;
  $('about').textContent=texts.termTitle(mine.root,mine.name);$('about').onclick=()=>openTerm(mine.root,mine.name);
}
