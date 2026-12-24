import {roots} from '../core/roots.js';
import {GAPS} from '../core/pairs.js';
import {company} from '../core/company.js';
import {st,word} from '../state/state.js';
import {newTerm} from '../state/terms.js';
import {fmt} from '../wording/numbers.js';
import {label,gapText,scopeText} from '../wording/labels.js';
import * as texts from '../wording/windows.js';
import {el,$} from './dom.js';
import {setTerms,plain} from './controls.js';
import {address} from './links.js';
import {refresh} from './results.js';
import {unpeek} from './word-info.js';
import {openView,choice,bodyView,shareLink,viewer,dataTable,action} from './explore.js';
import {rememberSearch} from './library.js';

/* نافذة «ما يجتمع مع» نتيجة البحث. اختياراتها تبقى للمرة التالية، ولها رابط هو رابط النتيجة ومعه near */
let near={unit:'root',order:'',gap:-1,tools:false};
const SIDES={first:'after',second:'before'};
export function openCompany(choice={}){near={...near,...choice};unpeek();openView('company')}
export function showCompany(){
  const w=word(),name=label(w),controls=el('div','viewControls'),area=el('div');
  $('viewTitle').textContent=texts.companyTitle(name);
  const unit=choice('nearUnit',texts.companyUnit,[['root',texts.theRoots],['word',texts.theWords]],near.unit);
  const side=choice('nearSide',texts.companySide,[['',texts.anySide],['first',texts.afterIt(name)],['second',texts.beforeIt(name)]],near.order);
  const gap=choice('nearGap',texts.theGap,[['',texts.anyGap],...GAPS.map(g=>[g,gapText(g)])],near.gap<0?'':near.gap);
  const tools=el('label'),box=el('input');box.type='checkbox';box.id='nearTools';box.checked=near.tools;tools.append(box,texts.withTools);
  controls.append(unit,side,gap,tools);
  bodyView.append(controls,area);
  function render(){
    near={unit:unit.value,order:side.value,gap:gap.value===''?-1:+gap.value,tools:box.checked};
    const root=near.unit==='root',query=new URLSearchParams(address());tools.hidden=root;
    query.set('near',root?'roots':'words');if(near.order)query.set('side',SIDES[near.order]);if(near.gap>=0)query.set('within',near.gap);if(!root&&near.tools)query.set('tools','1');
    shareLink(query);
    const {verses,rows}=company(w,near.unit,near.order,near.gap,st),shown=rows.filter(([x])=>root||near.tools||!roots().tools.has(x));
    area.replaceChildren(el('h3','headline',texts.companyHeading(name,verses,scopeText())),el('p','hint',texts.companyNote(name,root,near.order,near.gap)));
    longTable(area,[root?texts.theRoot:texts.theWord,texts.theVerses,texts.thePlaces],shown,x=>pairWith(x,root));
  }
  unit.onchange=side.onchange=gap.onchange=box.onchange=render;render();
}
/* يفتح البحث بكلمتين: النتيجة نفسها، ومعها الكلمة أو الجذر بالترتيب والمسافة المختارين */
function pairWith(name,root){
  viewer.close();
  setTerms(1,newTerm(root?{q:[...name].join(' '),how:'root'}:{q:name}));st.order=near.order;st.gap=near.gap;
  refresh();rememberSearch();$('result').scrollIntoView();
}
/* جدول طويل يُعرض 30 صفًا في كل مرة، مع بحث في عموده الأول */
function longTable(area,head,rows,open){
  const search=el('input','find'),count=el('p','hint'),table=dataTable(head,[]),more=action(texts.moreRows,()=>draw(false));
  search.type='search';search.placeholder=texts.searchList;search.setAttribute('aria-label',search.placeholder);count.setAttribute('role','status');
  search.hidden=rows.length<=12;table.classList.add('terms');
  let shown,offset;
  function draw(reset){
    if(reset){const q=plain(search.value);shown=q?rows.filter(([x])=>plain(x).includes(q)):rows;offset=0;table.tBodies[0].replaceChildren()}
    for(const [name,...values] of shown.slice(offset,offset+30)){
      const row=table.tBodies[0].insertRow(),th=el('th');th.scope='row';th.append(action(name,()=>open(name),'as-text'));row.append(th);
      for(const v of values)row.append(el('td','',fmt(v)));
    }
    offset+=30;more.hidden=offset>=shown.length;
    count.textContent=shown.length?texts.shownOf(Math.min(offset,shown.length),shown.length):texts.emptyList;
  }
  search.oninput=()=>draw(true);
  area.append(search,count,table,more);draw(true);
}
/* زر النافذة تحت النتيجة: لكلمة أو عبارة أو جذر لها آيات في النطاق */
export function offerCompany(){
  const on=!!word()&&!st.duo&&st.sum.verses>0;
  $('company').hidden=!on;if(on)$('company').textContent=texts.companyTitle(label(word()));
}
$('company').onclick=()=>openCompany();
