import {bare} from '../core/spelling.js';
import {isRoot} from '../core/roots.js';
import {ranking} from '../core/words.js';
import {chosen} from '../core/statistics.js';
import {st,word} from '../state/state.js';
import {newTerm} from '../state/terms.js';
import {fmt} from '../wording/numbers.js';
import {scopeText} from '../wording/labels.js';
import * as texts from '../wording/results.js';
import {$,el} from './dom.js';
import {setTerms} from './controls.js';
import {refresh} from './results.js';

/* الأكثر ورودًا في النطاق المختار. الكلمة بكتابتها الكاملة، فعددها هنا هو عددها في «كلمة كاملة» */
const tops={kind:matchMedia('(max-width:860px)').matches?'':'root',all:false},FEW=10,MANY=50;
/* يعرض آيات جذر أو أفعاله بصيغة، أو كلمة كاملة. root: true للجذر، و'lemma' للمدخل المعجمي، وfalse للكلمة. والجذر المفرّق جذر مهما كانت how، فتبقى كما اختارها القارئ */
export function visit(root,name,{tense='',mode='auto',how=st.terms[0].how}={}){
  setTerms(0,newTerm({op:'',q:root===true?[...name].join(' '):name,how:root==='lemma'?'lemma':root?how:'whole',mode,tense}));refresh();
}
export function topList(list){
  const {kind,all}=tops,root=kind==='root',w=word(),held=$('ranks').contains(document.activeElement)&&document.activeElement.dataset.name;
  $('tops').hidden=!list.length;
  $('topsTitle').textContent=texts.topTitle(scopeText());
  $('topRoot').setAttribute('aria-pressed',root);$('topWord').setAttribute('aria-pressed',kind==='word');
  $('toolsBox').hidden=kind!=='word';
  const full=kind?ranking(kind,$('tools').checked,list,st):[],most=Math.min(MANY,full.length);
  $('topAll').hidden=most<=FEW;$('topAll').textContent=all?texts.showLess:most<MANY?texts.showAll(most):texts.showFirst(MANY);
  $('ranks').replaceChildren(...full.slice(0,all?MANY:FEW).map(([name,n])=>{
    const li=el('li'),b=el('button','rank'),bar=el('i');b.type='button';b.dataset.name=name;
    b.setAttribute('aria-pressed',!!w&&!st.duo&&(root?isRoot(w)&&!w.tense&&!w.feature&&w.root.name===name:w.as==='whole'&&!w.tense&&!w.feature&&bare(w.q)===name));
    b.setAttribute('aria-label',texts.rankLabel(root,name,n));
    bar.style.width=n/full[0][1]*100+'%';b.append(el('b','',name),el('small','num',fmt(n)),bar);li.append(b);
    b.onclick=()=>{
      visit(root,name);
      if($('result').getBoundingClientRect().top>innerHeight*.6)$('result').scrollIntoView();
    };
    return li;
  }));
  if(held)[...$('ranks').querySelectorAll('button')].find(b=>b.dataset.name===held)?.focus({preventScroll:true});
}
/* الضغط على النوع المفتوح يغلق القائمة */
for(const [id,kind] of [['topRoot','root'],['topWord','word']])$(id).onclick=()=>{tops.kind=tops.kind===kind?'':kind;tops.all=false;topList(chosen(st))};
$('tools').onchange=()=>topList(chosen(st));
$('topAll').onclick=()=>{tops.all=!tops.all;topList(chosen(st))};
