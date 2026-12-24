import {JOINED,SPLIT} from '../core/text.js';
import {loose,spoken,exact} from '../core/spelling.js';
import {isRoot,isPhrase} from '../core/roots.js';
import {SORTS,pick} from '../core/morphology.js';
import {isLemma,analysed} from '../core/lemmas.js';
import {chosen} from '../core/statistics.js';
import {st,word,rival,main} from '../state/state.js';
import {MODE_NAMES,MARK_RULES,featureText,levelNote} from '../wording/names.js';
import {whoNow,pairRule,label,scopeName,hamzaRule,basmalaRule} from '../wording/labels.js';
import * as texts from '../wording/explain.js';
import {el,$} from './dom.js';
import {sumUp} from './charts.js';
import {bodyView} from './explore.js';

/* «كيف حُسب هذا الرقم؟»: قواعد النتيجة المعروضة. العدد والمقام هما ما عرضته refresh، فلا يختلف الشرح عن النتيجة */
const unitOf=x=>!x.q?texts.everyLetter(whoNow()):isRoot(x)?texts.everyOfRoot(x.root.name):isLemma(x)?texts.everyOfLemma(x.lemma.name):isPhrase(x)?texts.everyPhrase(x.as==='part'):x.as==='part'?texts.everyPart(x.q):texts.everyWhole(x.q);
const sortRule=x=>{const {sort,tag}=SORTS.get(x.tense);return texts.sortNote(x.tense,sort==='verb',!!tag)};
/* الكتابة التي وُجدت بها الكلمة فعلًا، ولا تكفي تسمية «تلقائية» لمعرفتها */
function spellingRule(x){
  const {level,n}=pick(x),mode=MODE_NAMES[x.mode]+'. ';
  if(!n)return mode+(x.mode==='auto'?texts.triedAll:texts.notWritten);
  return mode+(level.key===loose||level.key===spoken?levelNote(level):texts.matchedAs(level.src,level.key===exact));
}
const vowelRule=x=>MARK_RULES[pick(x).level.marks]||texts.vowelsNote;
/* كل صف: العنوان، ثم أسطره */
function explain(){
  const list=chosen(st),w=word(),d=st.duo,y=rival(),phrase=w&&isPhrase(w)&&!isRoot(w),{total,all,verses:inVerses,allVerses}=st.sum,rows=[];
  /* الشخص والجنس والعدد كما وسمها المصدر، لا ما يُستنتج من الكتابة */
  const about=x=>[[texts.matchRow,unitOf(x)],...x.tense?[[texts.sortRow,sortRule(x)]]:[],...x.feature?[[texts.featureRow,texts.featureNote(featureText(x.feature))]]:[],
    ...!x.q?[]:analysed(x)?[[texts.writingRow,texts.writingNote(isRoot(x))]]:[[texts.modeRow,spellingRule(x)],[texts.vowelRow,vowelRule(x)]]];
  if(d){
    rows.push([texts.unitRow,texts.verseUnit(pairRule()),...d.order?[texts.orderNote]:[],...d.gap>=0?[texts.gapsNote]:[],...d.bound?[texts.shadeNote]:[]]);
    for(const t of d.terms)rows.push([texts.joinedName(t.op,label(t.x)),...about(t.x).map(([name,text])=>name+': '+text)]);
  }else rows.push([texts.unitRow,!w?texts.letterUnit:phrase?texts.phraseUnit:texts.wordUnit],...about(main()));
  const names=st.sel.size>1&&st.sel.size<=10?list.map(s=>s.name):[];
  rows.push([texts.scopeRow,texts.scopeNote(scopeName(),names,list.length,allVerses),...st.juz?[texts.juzNote]:[],...st.place?[texts.placeNote]:[]]);
  rows.push([texts.spellingRow,texts.spellingNote(st.kind,!!w)]);
  if(!w&&(JOINED[st.letter.c]||SPLIT[st.letter.c]))rows.push([texts.hamzaRow,hamzaRule()+'.']);
  const bas=st.hits.reduce((n,h)=>n+(h.p.a?0:h.n),0);
  rows.push([texts.basmalaRow,st.basmala?basmalaRule()+'.'+(d?'':texts.basmalasIn(bas)):texts.basmalasOut]);
  if(total&&allVerses)rows.push([texts.shareRow,...d||phrase?[]:[w?texts.ofWords(total,all):texts.ofLetters(total,all)],texts.ofVerses(inVerses,allVerses)]);
  if(y)rows.push([texts.rivalRow,texts.rivalNote(label(y),sumUp(y,list)),...y.q&&!analysed(y)?[texts.rivalMode(spellingRule(y))]:[]]);
  const terms=[w,w&&y,...d?d.terms.slice(1).map(t=>t.x):[]].filter(Boolean),kinds=w?['simple','uthmani'].filter(k=>k==='simple'||terms.some(x=>pick(x).level.src===k)):[st.kind];
  rows.push([texts.sourceRow,texts.textSource(kinds),...terms.some(x=>analysed(x)||x.tense||x.feature)?[texts.corpusSource]:[]]);
  return rows;
}
export function showCounting(){
  const box=el('dl','facts'),add=(name,...lines)=>{const row=el('div'),dd=el('dd');dd.append(...lines);row.append(el('dt','',name),dd);box.append(row)};
  for(const [name,...lines] of explain())add(name,...lines.map(t=>el('p','',t)));
  const link=el('a','',texts.rulesLink(METHODOLOGY_VERSION));link.href=texts.rulesPage;
  add(texts.rulesRow,link);
  bodyView.append(el('p','headline',$('line1').textContent),box);
}
