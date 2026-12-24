import {concordance} from '../core/concordance.js';
import {st,word,result} from '../state/state.js';
import {label,scopeText} from '../wording/labels.js';
import * as texts from '../wording/windows.js';
import {el,$} from './dom.js';
import {address} from './links.js';
import {wordSpots} from './highlights.js';
import {unpeek} from './word-info.js';
import {openView,choice,bodyView,shareLink,action} from './explore.js';

/* نافذة «كل موضع في سطر»: الموضع في عمود ثابت، وما قبله وما بعده من الآية حوله. ولها رابط هو رابط النتيجة ومعه lines */
let lineSort='';
export const LINE_LINKS={'':'mushaf',before:'before',after:'after'};
const AROUND=8,LINES_PAGE=50;
export function openLines(sort){if(sort!==undefined)lineSort=sort;unpeek();openView('lines')}
export function showLines(){
  const name=label(word()),controls=el('div','viewControls'),area=el('div');
  $('viewTitle').textContent=texts.linesTitle(name);
  const sort=choice('lineSort',texts.linesOrder,[['',texts.inOrder],['before',texts.byWordBefore],['after',texts.byWordAfter]],lineSort);
  controls.append(sort);bodyView.append(controls,area);
  function render(){
    lineSort=sort.value;
    const query=new URLSearchParams(address());query.set('lines',LINE_LINKS[lineSort]);shareLink(query);
    const rows=concordance(st.hits,result().level.src,lineSort),bas=rows.filter(x=>!x.p.a).length;
    area.replaceChildren(el('h3','headline',texts.linesHeading(name,rows.length,scopeText())),el('p','hint',texts.linesNote(st.kind,lineSort,bas)));
    const table=el('table','numbers lines'),body=table.createTBody(),more=action(texts.moreRows,()=>draw());
    table.createTHead().insertRow().append(...[texts.theVerse,texts.wordsBefore,texts.itself,texts.wordsAfter].map(x=>{const th=el('th','',x);th.scope='col';return th}));
    let offset=0;
    function draw(){
      for(const row of rows.slice(offset,offset+LINES_PAGE))body.append(lineRow(row));
      offset+=LINES_PAGE;more.hidden=offset>=rows.length;
    }
    area.append(table,more);draw();
  }
  sort.onchange=render;render();
}
/* سطر الموضع، والضغط على اسم السورة يعرض الآية كاملة تحته ويخفيها */
function lineRow({s,p,i,at}){
  const [x,y]=wordSpots({s,p,i,at:[at]},result().level.src)[0],t=p.t,tr=el('tr'),th=el('th'),mark=el('td','term');
  const before=t.slice(0,x).split(' ').slice(-AROUND-1).join(' '),after=t.slice(y).split(' ').slice(0,AROUND+1).join(' ');
  const where=texts.placeIn(s.name,p.a),open=action(where,()=>{
    const next=tr.nextElementSibling;
    if(next?.classList.contains('whole')){next.remove();open.setAttribute('aria-expanded','false');return}
    const whole=el('tr','whole'),td=el('td'),text=el('p','sample');td.colSpan=4;
    text.append(t.slice(0,x),el('mark','',t.slice(x,y)),t.slice(y));td.append(text);whole.append(td);tr.after(whole);open.setAttribute('aria-expanded','true');
  },'as-text');
  open.setAttribute('aria-expanded','false');th.scope='row';th.append(open);
  mark.append(el('mark','',t.slice(x,y)));
  tr.append(th,el('td','before',before),mark,el('td','after',after));
  return tr;
}
/* زر النافذة تحت النتيجة: لكلمة أو عبارة أو جذر له مواضع في النطاق */
export function offerLines(){
  const on=!!word()&&!st.duo&&st.hits.length>0;
  $('lines').hidden=!on;
}
$('lines').onclick=()=>openLines();
