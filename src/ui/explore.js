import {NAMES,MADANI,LETTERS,BASE} from '../core/text.js';
import {GAPS} from '../core/pairs.js';
import {termOf} from '../core/term.js';
import {chosen,formsOf} from '../core/statistics.js';
import {scopeStats,summarize,vocabulary,allStats} from '../core/overview.js';
import {st,surahs,filtered} from '../state/state.js';
import {fmt} from '../wording/numbers.js';
import {scopeName} from '../wording/labels.js';
import {$,el} from './dom.js';
import {digits,keys,plain} from './controls.js';
import {linkNow} from './links.js';
import {refresh} from './results.js';
import {visit} from './ranking.js';
import {showCounting} from './explain.js';
import {showTerm,openTerm} from './term.js';
import {showCompany,openCompany} from './company.js';
import {showLines,LINE_LINKS,openLines} from './concordance.js';
import {showLibrary,rememberSearch} from './library.js';
import {showReading,showDistribution} from './reading.js';

// نوافذ الاستكشاف لا تغيّر نطاق البحث حتى يختار القارئ عرض نتيجة.
export const viewer=$('viewer'), bodyView=$('viewBody');
export function action(text,click,cls='btn'){
  const b=el('button',cls,text);
  b.type='button';b.onclick=click;
  return b;
}
export function choice(id,title,entries,value){
  const select=el('select','btn');
  select.id=id;select.setAttribute('aria-label',title);
  for(const [k,name] of entries)select.add(new Option(name,k));
  select.value=value;
  return select;
}
export function metrics(rows){
  return rows.map(([name,n])=>{
    const box=el('div');
    box.append(el('dt','',name),el('dd','num',typeof n==='number'?fmt(n):n));
    return box;
  });
}
export function showSummary(list){
  const s=scopeStats(list,st);
  $('summaryTitle').textContent=scopeName();
  $('totals').replaceChildren(...metrics([['السور',list.length],['الآيات',s.verses],['الكلمات',s.words],
    ['الحروف',s.letters],['الكلمات المختلفة',s.word.size],['الجذور المختلفة',s.root.size]]));
}
const viewTitles={profile:'إحصائيات السورة',compare:'مقارنة السور',rare:'الكلمات والجذور الفريدة',
  saved:'المفضلة والسجل',reading:'إعدادات القراءة',distribution:'توزيع النتائج على السور',counting:'كيف حُسب هذا الرقم؟',term:'',company:'',lines:''};
const surahChoices=NAMES.map((name,i)=>[i+1,(i+1)+' · '+name]);
function validSurah(value){
  const n=Number(digits(String(value)));
  return Number.isInteger(n)&&n>0&&n<=114?n:0;
}
export function openView(type,a,b){
  const selected=chosen(st);
  a=validSurah(a)||selected[0]?.n||1;
  b=validSurah(b)||selected.find(s=>s.n!==a)?.n||(a===1?2:1);
  if(a===b)b=a===1?2:1;
  $('viewTitle').textContent=viewTitles[type];
  viewer.dataset.panel=type;
  $('shareView').hidden=true;
  bodyView.replaceChildren();
  const display={profile:showProfile,compare:showComparison,rare:showRare,saved:showLibrary,reading:showReading,distribution:showDistribution,counting:showCounting,term:showTerm,company:showCompany,lines:showLines};
  display[type](a,b);
  if(!viewer.open)viewer.showModal();
  viewer.scrollTop=0;
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>openView(b.dataset.view);
$('closeView').onclick=()=>viewer.close();
export function restoreView(params){
  const a=validSurah(params.get('profile')),pair=(params.get('compare')||'').split('.').map(validSurah);
  if(a)openView('profile',a);
  else if(pair.length===2&&pair.every(Boolean)&&pair[0]!==pair[1])openView('compare',...pair);
  else if(params.get('page')==='1'&&st.word&&!st.duo&&termOf(st.word)){const {root,name}=termOf(st.word);openTerm(root,name)}
  else if(['words','roots'].includes(params.get('near'))&&st.word&&!st.duo&&st.sum.verses){
    const within=digits(params.get('within')||'');
    openCompany({unit:params.get('near')==='roots'?'root':'word',order:{after:'first',before:'second'}[params.get('side')]||'',gap:GAPS.map(String).includes(within)?+within:-1,tools:params.get('tools')==='1'});
  }
  else if(Object.values(LINE_LINKS).includes(params.get('lines'))&&st.word&&!st.duo&&st.hits.length)
    openLines(Object.keys(LINE_LINKS).find(k=>LINE_LINKS[k]===params.get('lines')));
  else if(viewer.open)viewer.close();
}
function shareStats(a,b){
  const query=new URLSearchParams();
  if(b)query.set('compare',a+'.'+b);else query.set('profile',a);
  shareLink(query);
}
export function shareLink(query){
  if(st.kind==='uthmani')query.set('text',st.kind);
  if(st.basmala)query.set('basmala','1');
  if(!st.hamza)query.set('hamza','apart');
  const url=linkNow().split('#')[0]+'#'+query;
  const share=$('shareView');
  share.hidden=false;share.textContent='نسخ الرابط';
  share.onclick=async()=>{
    try{await navigator.clipboard.writeText(url);share.textContent='تم النسخ'}
    catch{
      const input=el('input','find');input.readOnly=true;input.dir='ltr';input.value=url;
      input.setAttribute('aria-label','رابط الإحصائيات');
      bodyView.querySelector('input[readonly]')?.remove();
      bodyView.prepend(input);input.select();
    }
  };
}
export function goToResult(numbers,term,root=false,tense='',mode='auto'){
  viewer.close();
  if(numbers){
    st.sel=new Set(numbers);st.juz=0;st.place='';$('find').value='';
  }
  if(term){
    st.rivalWord=null;$('withWord').value='';$('withMode').value='auto';
    st.how=root?'root':'whole';visit(root,term,tense,mode);rememberSearch();
  }else refresh();
  $('result').scrollIntoView();
}
/* صفحة السورة والمقارنة لا تتبعان الجزء */
const wholeSurah=s=>summarize([s],{...st,juz:0});
function statsNote(){
  return el('p','hint','السور كاملة · الحروف بالرسم '+(st.kind==='simple'?'الإملائي':'العثماني')+
    ' · الكلمات بالإملائي دون تشكيل · '+(st.basmala?'مع البسملات الافتتاحية':'دون البسملات الافتتاحية'));
}
export function chips(rows,click){
  const grid=el('div','chips');
  for(const [name,value] of rows){
    const b=action('',()=>click(name),'chip');
    b.append(el('span','',name),el('b','num',typeof value==='number'?fmt(value):value));
    grid.append(b);
  }
  return grid;
}
function showProfile(n){
  const menu=el('div','viewControls'),picker=choice('profileSelect','السورة',surahChoices,n),area=el('div');
  const prev=action('السابقة',()=>render(+picker.value-1)),next=action('التالية',()=>render(+picker.value+1));
  picker.onchange=()=>render(+picker.value);
  menu.append(prev,picker,next);
  bodyView.append(menu,area);
  function render(num){
    picker.value=num;prev.disabled=num===1;next.disabled=num===114;
    const s=surahs()[num-1], d=wholeSurah(s), stats=el('dl','measures');
    shareStats(num);
    const unique=vocabulary(d.word,'exclusive',allStats(st).word);
    stats.append(...metrics([['الآيات',d.verses],['الكلمات',d.words],['الحروف',d.letters],['الجذور المختلفة',d.root.size],
      ['الكلمات المختلفة',d.word.size],['الكلمات الحصرية',unique.length],['متوسط الكلمات للآية',+(d.verseWords/d.verses).toFixed(2)],
      ['متوسط الحروف للآية',+(d.verseLetters/d.verses).toFixed(2)]]));
    area.replaceChildren(el('h3','headline','سورة '+s.name+' · '+(MADANI.has(num)?'مدنية':'مكية')),statsNote(),stats);
    const buttons=el('div','viewControls');
    buttons.append(action('عرض نتائج البحث في السورة',()=>goToResult([num])),action('قارن بسورة أخرى',()=>openView('compare',num)));
    area.append(buttons,el('h3','','أطوال الآيات'),el('p','hint','تُستبعد البسملة الافتتاحية من المتوسطات وأطوال الآيات. عند التساوي تظهر أول آية.'));
    for(const [key,title] of [['maxwords','الأطول بالكلمات'],['minwords','الأقصر بالكلمات'],['maxletters','الأطول بالحروف'],['minletters','الأقصر بالحروف']]){
      const row=d[key], details=el('details');
      details.append(el('summary','',title+' · آية '+row.p.a+' · '+row.words+' كلمة · '+row.letters+' حرفًا'),
        el('p','sample',row.p.t));
      area.append(details);
    }
    for(const [title,map] of [['أكثر الكلمات ورودًا',d.word],['أكثر الجذور ورودًا',d.root],['أكثر بدايات الآيات',d.first],['أكثر خواتيم الآيات',d.last]]){
      area.append(el('h3','',title),chips(vocabulary(map).slice(0,8),name=>goToResult([num],name,map===d.root)));
    }
    const letters=LETTERS.map(l=>{
      let count=0;
      for(const ch of formsOf(l,st)){
        const i=ch.charCodeAt(0)-BASE;
        count+=s.aya[i]+(st.basmala?s.bas[i]:0);
      }
      return [l.c,count];
    });
    area.append(el('h3','','توزيع الحروف'),chips(letters,name=>{
      viewer.close();st.sel=new Set([num]);st.place='';st.juz=0;$('find').value='';
      keys[LETTERS.findIndex(l=>l.c===name)].click();$('result').scrollIntoView();
    }));
    area.append(el('h3','','الكلمات التي اختصت بها السورة'));
    listVocabulary(area,unique,name=>goToResult([num],name));
  }
  render(n);
}
// لا نضع آلاف الأزرار في الصفحة دفعة واحدة.
export function listVocabulary(area,entries,visitItem){
  const search=el('input','find'),count=el('p','hint'),page=el('div'),more=action('عرض المزيد',()=>draw(false));
  search.type='search';search.placeholder='ابحث في القائمة';search.setAttribute('aria-label',search.placeholder);
  count.setAttribute('role','status');
  search.hidden=count.hidden=entries.length<=12;
  let rows,offset;
  function draw(reset){
    if(reset){
      const q=plain(search.value);
      rows=q?entries.filter(([name])=>plain(name).includes(q)):entries;
      offset=0;page.replaceChildren();
    }
    page.append(chips(rows.slice(offset,offset+36),visitItem));
    offset+=36;
    more.hidden=offset>=rows.length;
    count.textContent=rows.length?'عرض '+fmt(Math.min(offset,rows.length))+' من '+fmt(rows.length):'لا توجد نتائج.';
  }
  search.oninput=()=>draw(true);
  area.append(search,count,page,more);draw(true);
}
function showRare(){
  const list=chosen(st),scope=scopeStats(list,st),controls=el('div','viewControls'),area=el('div');
  const unit=choice('rareUnit','نوع المفردات',[['word','كلمات'],['root','جذور']],'word');
  const options=[['once','مرة واحدة'],['twice','مرتان']];
  if(filtered())options.push(['exclusive','حصرية في النطاق']);
  const rule=choice('rareRule','التكرار',options,'once');
  controls.append(unit,rule);
  bodyView.append(el('h3','headline',scopeName()),controls,el('p','hint','حسب كتابة الإملائي دون تشكيل. اضغط لعرض الآيات ضمن النطاق نفسه.'),area);
  function render(){
    area.replaceChildren();
    const items=vocabulary(scope[unit.value],rule.value,allStats(st)[unit.value]);
    listVocabulary(area,items,name=>goToResult(null,name,unit.value==='root'));
  }
  unit.onchange=rule.onchange=render;render();
}
export function dataTable(head,rows){
  const table=el('table','numbers'),tr=table.createTHead().insertRow(),body=table.createTBody();
  for(const name of head){const th=el('th','',name);th.scope='col';tr.append(th)}
  for(const values of rows){
    const row=body.insertRow();
    values.forEach((value,i)=>{
      const cell=el(i?'td':'th');if(!i)cell.scope='row';
      cell.append(typeof value==='number'?fmt(value):value);row.append(cell);
    });
  }
  return table;
}
function showComparison(a,b){
  const controls=el('div','viewControls'),area=el('div');
  const left=choice('compareA','السورة الأولى',surahChoices,a),right=choice('compareB','السورة الثانية',surahChoices,b);
  controls.append(left,el('span','','مع'),right);
  bodyView.append(controls,statsNote(),area);
  function render(){
    const nums=[+left.value,+right.value],pair=nums.map(n=>surahs()[n-1]);
    for(const select of [left,right])for(const o of select.options)o.disabled=o.value===(select===left?right:left).value;
    shareStats(...nums);
    const [x,y]=pair.map(wholeSurah),names=pair.map(s=>s.name);
    const metric=(title,get)=>[title,get(x),get(y)];
    area.replaceChildren(dataTable(['المقياس',...names],[
      ['النزول',...nums.map(n=>MADANI.has(n)?'مدنية':'مكية')],
      metric('الآيات',d=>d.verses),metric('الكلمات',d=>d.words),metric('الحروف',d=>d.letters),
      metric('الكلمات المختلفة',d=>d.word.size),metric('الجذور المختلفة',d=>d.root.size),
      metric('متوسط كلمات الآية',d=>+(d.verseWords/d.verses).toFixed(2)),
      ['كلمات تنفرد بها عن الأخرى',vocabulary(x.word,'only',y.word).length,vocabulary(y.word,'only',x.word).length],
      ['جذور تنفرد بها عن الأخرى',vocabulary(x.root,'only',y.root).length,vocabulary(y.root,'only',x.root).length]
    ]));
    const options=el('div','viewControls'),results=el('div');
    const unit=choice('compareUnit','نوع المفردات',[['word','الكلمات'],['root','الجذور']],'word');
    const rule=choice('compareRule','المجموعة',[['shared','المشتركة'],['a',names[0]+' فقط'],['b',names[1]+' فقط']],'shared');
    const rate=choice('compareRate','وحدة القياس',[['n','العدد'],['r','لكل ألف كلمة']],'n');
    options.append(unit,rule,rate);
    area.append(options,results);
    function renderList(){
      results.replaceChildren(el('p','hint','ترتيب العددين من اليمين: '+names.join(' ثم ')+'. اضغط لعرض الآيات.'));
      const first=x[unit.value],second=y[unit.value],group=rule.value;
      const rows=group==='b'?vocabulary(second,'only',first):vocabulary(first,group==='a'?'only':'shared',second);
      const value=(d,name)=>{
        const n=d[unit.value].get(name)||0;
        return rate.value==='n'?n:+(n*1000/d.words).toFixed(2);
      };
      listVocabulary(results,rows.map(([name])=>[name,value(x,name)+' ‏/‏ '+value(y,name)]),name=>goToResult(nums,name,unit.value==='root'));
    }
    unit.onchange=rule.onchange=rate.onchange=renderList;renderList();
  }
  left.onchange=right.onchange=render;render();
}
