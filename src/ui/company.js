import {search} from '../core/search.js';
import {roots} from '../core/roots.js';
import {GAPS} from '../core/pairs.js';
import {company} from '../core/company.js';
import {st} from '../state/state.js';
import {ayahs,fmt} from '../wording/numbers.js';
import {label,gapText,scopeText} from '../wording/labels.js';
import {el,$} from './dom.js';
import {soon,plain} from './controls.js';
import {address} from './links.js';
import {refresh} from './results.js';
import {buildExtras} from './extras.js';
import {unpeek} from './word-info.js';
import {openView,choice,bodyView,shareLink,viewer,dataTable,action} from './explore.js';
import {rememberSearch} from './library.js';

/* نافذة «ما يجتمع مع» نتيجة البحث. اختياراتها تبقى للمرة التالية، ولها رابط هو رابط النتيجة ومعه near */
let near={unit:'root',order:'',gap:-1,tools:false};
const SIDES={first:'after',second:'before'};
export function openCompany(choice={}){near={...near,...choice};unpeek();openView('company')}
export function showCompany(){
  const w=st.word,name=label(w),controls=el('div','viewControls'),area=el('div');
  $('viewTitle').textContent='ما يجتمع مع '+name;
  const unit=choice('nearUnit','الجذور أو الكلمات',[['root','الجذور'],['word','الكلمات']],near.unit);
  const side=choice('nearSide','الموضع من الآية',[['','في أي موضع من الآية'],['first','بعد '+name],['second','قبل '+name]],near.order);
  const gap=choice('nearGap','المسافة',[['','بأي مسافة'],...GAPS.map(g=>[g,gapText(g)])],near.gap<0?'':near.gap);
  const tools=el('label'),box=el('input');box.type='checkbox';box.id='nearTools';box.checked=near.tools;tools.append(box,'مع الأدوات والضمائر، مثل «من» و«هو»');
  controls.append(unit,side,gap,tools);
  bodyView.append(controls,area);
  function render(){
    near={unit:unit.value,order:side.value,gap:gap.value===''?-1:+gap.value,tools:box.checked};
    const root=near.unit==='root',query=new URLSearchParams(address());tools.hidden=root;
    query.set('near',root?'roots':'words');if(near.order)query.set('side',SIDES[near.order]);if(near.gap>=0)query.set('within',near.gap);if(!root&&near.tools)query.set('tools','1');
    shareLink(query);
    const {verses,rows}=company(w,near.unit,near.order,near.gap,st),shown=rows.filter(([x])=>root||near.tools||!roots().tools.has(x));
    const where=(near.order?(near.order==='first'?'بعد ':'قبل ')+name:'مع '+name+(near.gap<0?' في الآية نفسها':''))+(near.gap<0?'':near.gap?'، و'+gapText(near.gap):'، بلا كلمة بينهما');
    area.replaceChildren(el('h3','headline',name+': '+(verses?ayahs(verses):'لا آية')+' في '+scopeText()),
      el('p','hint',(root?'جذور الكلمات التي وردت ':'الكلمات التي وردت ')+where+'، بتقسيم النص الإملائي. «الآيات» عدد الآيات التي اجتمعا فيها، و«المواضع» عدد مرات '+(root?'كلمات الجذر':'الكلمة')+' فيها. '+
        (root?'لا تدخل الكلمات التي لا جذر لها. ':'الكلمة بكتابتها الكاملة دون تشكيل، مع ما اتصل بها. ')+'تُعد الآيات وحدها دون البسملات الافتتاحية. اضغط على '+(root?'جذر':'كلمة')+' لعرض الآيات التي اجتمعا فيها.'));
    longTable(area,[root?'الجذر':'الكلمة','الآيات','المواضع'],shown,x=>pairWith(x,root));
  }
  unit.onchange=side.onchange=gap.onchange=box.onchange=render;render();
}
/* يفتح البحث بكلمتين: النتيجة نفسها، ومعها الكلمة أو الجذر بالترتيب والمسافة المختارين */
function pairWith(name,root){
  viewer.close();clearTimeout(soon);
  st.how2=root?'root':'whole';st.tense2='';$('mode2').value='auto';$('also').value=root?[...name].join(' '):name;
  st.also=search($('also').value,st.how2,'auto','','');st.join='and';st.more=[];buildExtras();st.order=near.order;st.gap=near.gap;
  refresh();rememberSearch();$('result').scrollIntoView();
}
/* جدول طويل يُعرض 30 صفًا في كل مرة، مع بحث في عموده الأول */
function longTable(area,head,rows,open){
  const search=el('input','find'),count=el('p','hint'),table=dataTable(head,[]),more=action('عرض المزيد',()=>draw(false));
  search.type='search';search.placeholder='ابحث في القائمة';search.setAttribute('aria-label',search.placeholder);count.setAttribute('role','status');
  search.hidden=rows.length<=12;table.classList.add('terms');
  let shown,offset;
  function draw(reset){
    if(reset){const q=plain(search.value);shown=q?rows.filter(([x])=>plain(x).includes(q)):rows;offset=0;table.tBodies[0].replaceChildren()}
    for(const [name,...values] of shown.slice(offset,offset+30)){
      const row=table.tBodies[0].insertRow(),th=el('th');th.scope='row';th.append(action(name,()=>open(name),'as-text'));row.append(th);
      for(const v of values)row.append(el('td','',fmt(v)));
    }
    offset+=30;more.hidden=offset>=shown.length;
    count.textContent=shown.length?'عرض '+fmt(Math.min(offset,shown.length))+' من '+fmt(shown.length):'لا شيء في القائمة';
  }
  search.oninput=()=>draw(true);
  area.append(search,count,table,more);draw(true);
}
/* زر النافذة تحت النتيجة: لكلمة أو عبارة أو جذر لها آيات في النطاق */
export function offerCompany(){
  const on=!!st.word&&!st.duo&&st.sum.verses>0;
  $('company').hidden=!on;if(on)$('company').textContent='ما يجتمع مع '+label(st.word);
}
$('company').onclick=()=>openCompany();
