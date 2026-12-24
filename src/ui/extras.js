import {pick} from '../core/morphology.js';
import {st} from '../state/state.js';
import {newTerm,write,MOST} from '../state/terms.js';
import {label,missing,notes} from '../wording/labels.js';
import * as texts from '../wording/results.js';
import {el,$} from './dom.js';
import {refresh} from './results.js';
import {choice,action} from './explore.js';
import {rememberSearch} from './library.js';

/* الكلمة الثالثة فما بعدها: لكل منها علاقتها بالأولى وطريقة مطابقتها، وتُطابق كتابتها تلقائيًا.
   تُبنى خاناتها عند إضافتها أو حذفها أو فتح رابط، لا عند كل حرف، فلا تفقد الكتابة مكانها.
   وقبل إعادة بنائها تُطبَّق كتابة لم يمضِ عليها ربع ثانية، فلا تضيع من الخانة ولا يبقى انتظارها شرطًا لا يُرى */
const JOINS=[['and',texts.joinAnd],['or',texts.joinOrFirst],['not',texts.joinNot]],WAYS=[['whole',texts.wayWhole],['part',texts.wayPart],['root',texts.anyRoot],['lemma',texts.anyLemma]];
/* موضع الطرف الثالث في st.terms، وهو أول ما هنا */
const FROM=2;
let extraRows=[];
/* تطبّق ما كُتب ولم يُبحث عنه بعد، وتخبر هل تغيّر شيء */
const settle=()=>extraRows.map(r=>r.settle()).some(Boolean);
export function buildExtras(){
  for(const r of extraRows)r.stop();
  extraRows=st.terms.slice(FROM).map((t,i)=>{
    const k=i+FROM,n=k+1;
    const row=el('div','extra join'),op=choice('',texts.joinOfWord(n),JOINS,t.op),box=el('input','find'),how=choice('',texts.wayOfWord(n),WAYS,t.how);
    const drop=action(texts.dropWord,()=>{settle();st.terms.splice(k,1);buildExtras();refresh()}),note=el('p','note');let soon=0;
    box.type='search';box.value=t.q;box.placeholder=texts.wordOrRoot;box.autocomplete='off';box.enterKeyHint='search';box.setAttribute('aria-label',texts.wordName(n));
    const take=()=>{clearTimeout(soon);soon=0;write(t,box.value)},look=()=>{take();refresh()};
    box.oninput=()=>{clearTimeout(soon);soon=setTimeout(look,250)};
    box.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();look();if(t.x){rememberSearch();box.blur();$('result').scrollIntoView()}}};
    op.onchange=()=>{t.op=op.value;refresh()};
    how.onchange=()=>{Object.assign(t,{how:how.value,tense:'',feature:''});look()};
    row.append(el('span','',texts.rowName(n)),op,box,how,drop,note);
    return {row,note,how,stop:()=>{clearTimeout(soon);soon=0},settle:()=>!!soon&&(take(),true)};
  });
  $('extras').replaceChildren(...extraRows.map(x=>x.row));
}
/* ما يتغير مع كل نتيجة: ملاحظة الكلمة التي لم ترد، والجذر الذي لا يُعرف، وزر الإضافة */
export function extraBar(){
  st.terms.slice(FROM).forEach((t,i)=>{
    const x=t.x,{note}=extraRows[i]||{};if(!note)return;
    note.textContent=!x?'':!pick(x).n?texts.absent(label(x),missing(x)):notes(x,t.how,t.tense,t.feature);
  });
  $('addTerm').hidden=st.terms.length>=MOST;
}
$('addTerm').onclick=()=>{const typed=settle();st.terms.push(newTerm());buildExtras();if(typed)refresh();else extraBar();extraRows[extraRows.length-1].row.querySelector('input').focus()};
$('join').onchange=()=>{st.terms[1].op=$('join').value;refresh()};
