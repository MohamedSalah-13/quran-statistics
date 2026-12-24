import {NAMES,LETTERS,BASE} from '../core/text.js';
import {GAPS} from '../core/pairs.js';
import {termOf} from '../core/term.js';
import {chosen,formsOf,placeOf} from '../core/statistics.js';
import {scopeStats,summarize,vocabulary,allStats} from '../core/overview.js';
import {st,surahs,word,filtered} from '../state/state.js';
import {fmt} from '../wording/numbers.js';
import {PLACE_NAMES} from '../wording/names.js';
import {scopeName} from '../wording/labels.js';
import * as texts from '../wording/windows.js';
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
  $('totals').replaceChildren(...metrics([[texts.theSurahs,list.length],[texts.theVerses,s.verses],[texts.theWords,s.words],
    [texts.theLetters,s.letters],[texts.differentWords,s.word.size],[texts.differentRoots,s.root.size]]));
}
/* للنوافذ الباقية عنوان فيه اسم النتيجة، تكتبه كل منها */
const viewTitles={profile:texts.profileTitle,compare:texts.compareTitle,rare:texts.rareTitle,saved:texts.savedTitle,reading:texts.readingTitle,distribution:texts.distributionTitle,counting:texts.countingTitle};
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
  $('viewTitle').textContent=viewTitles[type]||'';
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
  else if(params.get('page')==='1'&&word()&&!st.duo&&termOf(word())){const {root,name}=termOf(word());openTerm(root,name)}
  else if(['words','roots'].includes(params.get('near'))&&word()&&!st.duo&&st.sum.verses){
    const within=digits(params.get('within')||'');
    openCompany({unit:params.get('near')==='roots'?'root':'word',order:{after:'first',before:'second'}[params.get('side')]||'',gap:GAPS.map(String).includes(within)?+within:-1,tools:params.get('tools')==='1'});
  }
  else if(Object.values(LINE_LINKS).includes(params.get('lines'))&&word()&&!st.duo&&st.hits.length)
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
  share.hidden=false;share.textContent=texts.copyLink;
  share.onclick=async()=>{
    try{await navigator.clipboard.writeText(url);share.textContent=texts.copied}
    catch{
      const input=el('input','find');input.readOnly=true;input.dir='ltr';input.value=url;
      input.setAttribute('aria-label',texts.linkLabel);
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
    visit(root,term,{tense,mode,how:'root'});rememberSearch();
  }else refresh();
  $('result').scrollIntoView();
}
/* صفحة السورة والمقارنة لا تتبعان الجزء */
const wholeSurah=s=>summarize([s],{...st,juz:0});
function statsNote(){
  return el('p','hint',texts.surahsNote(st.kind,st.basmala));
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
  const menu=el('div','viewControls'),picker=choice('profileSelect',texts.theSurah,surahChoices,n),area=el('div');
  const prev=action(texts.previous,()=>render(+picker.value-1)),next=action(texts.following,()=>render(+picker.value+1));
  picker.onchange=()=>render(+picker.value);
  menu.append(prev,picker,next);
  bodyView.append(menu,area);
  function render(num){
    picker.value=num;prev.disabled=num===1;next.disabled=num===114;
    const s=surahs()[num-1], d=wholeSurah(s), stats=el('dl','measures');
    shareStats(num);
    const unique=vocabulary(d.word,'exclusive',allStats(st).word);
    stats.append(...metrics([[texts.theVerses,d.verses],[texts.theWords,d.words],[texts.theLetters,d.letters],[texts.differentRoots,d.root.size],
      [texts.differentWords,d.word.size],[texts.ownWords,unique.length],[texts.wordsPerVerse,+(d.verseWords/d.verses).toFixed(2)],
      [texts.lettersPerVerse,+(d.verseLetters/d.verses).toFixed(2)]]));
    area.replaceChildren(el('h3','headline',texts.surahHeading(s.name,PLACE_NAMES[placeOf(num)])),statsNote(),stats);
    const buttons=el('div','viewControls');
    buttons.append(action(texts.surahResults,()=>goToResult([num])),action(texts.compareSurah,()=>openView('compare',num)));
    area.append(buttons,el('h3','',texts.verseLengths),el('p','hint',texts.lengthsNote));
    for(const [key,title] of [['maxwords',texts.mostWords],['minwords',texts.fewestWords],['maxletters',texts.mostLetters],['minletters',texts.fewestLetters]]){
      const row=d[key], details=el('details');
      details.append(el('summary','',texts.lengthLine(title,row.p.a,row.words,row.letters)),
        el('p','sample',row.p.t));
      area.append(details);
    }
    for(const [title,map] of [[texts.topWords,d.word],[texts.topRoots,d.root],[texts.firstWords,d.first],[texts.lastWords,d.last]]){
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
    area.append(el('h3','',texts.lettersHeading),chips(letters,name=>{
      viewer.close();st.sel=new Set([num]);st.place='';st.juz=0;$('find').value='';
      keys[LETTERS.findIndex(l=>l.c===name)].click();$('result').scrollIntoView();
    }));
    area.append(el('h3','',texts.ownWordsHeading));
    listVocabulary(area,unique,name=>goToResult([num],name));
  }
  render(n);
}
// لا نضع آلاف الأزرار في الصفحة دفعة واحدة.
export function listVocabulary(area,entries,visitItem){
  const search=el('input','find'),count=el('p','hint'),page=el('div'),more=action(texts.moreRows,()=>draw(false));
  search.type='search';search.placeholder=texts.searchList;search.setAttribute('aria-label',search.placeholder);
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
    count.textContent=rows.length?texts.shownOf(Math.min(offset,rows.length),rows.length):texts.noResults;
  }
  search.oninput=()=>draw(true);
  area.append(search,count,page,more);draw(true);
}
function showRare(){
  const list=chosen(st),scope=scopeStats(list,st),controls=el('div','viewControls'),area=el('div');
  const unit=choice('rareUnit',texts.vocabularyUnit,[['word',texts.someWords],['root',texts.someRoots]],'word');
  const options=[['once',texts.once],['twice',texts.twice]];
  if(filtered())options.push(['exclusive',texts.exclusive]);
  const rule=choice('rareRule',texts.repetition,options,'once');
  controls.append(unit,rule);
  bodyView.append(el('h3','headline',scopeName()),controls,el('p','hint',texts.rareNote),area);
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
  const left=choice('compareA',texts.firstSurah,surahChoices,a),right=choice('compareB',texts.secondSurah,surahChoices,b);
  controls.append(left,el('span','',texts.withSurah),right);
  bodyView.append(controls,statsNote(),area);
  function render(){
    const nums=[+left.value,+right.value],pair=nums.map(n=>surahs()[n-1]);
    for(const select of [left,right])for(const o of select.options)o.disabled=o.value===(select===left?right:left).value;
    shareStats(...nums);
    const [x,y]=pair.map(wholeSurah),names=pair.map(s=>s.name);
    const metric=(title,get)=>[title,get(x),get(y)];
    area.replaceChildren(dataTable([texts.measure,...names],[
      [texts.revelation,...nums.map(n=>PLACE_NAMES[placeOf(n)])],
      metric(texts.theVerses,d=>d.verses),metric(texts.theWords,d=>d.words),metric(texts.theLetters,d=>d.letters),
      metric(texts.differentWords,d=>d.word.size),metric(texts.differentRoots,d=>d.root.size),
      metric(texts.wordsOfVerse,d=>+(d.verseWords/d.verses).toFixed(2)),
      [texts.wordsAlone,vocabulary(x.word,'only',y.word).length,vocabulary(y.word,'only',x.word).length],
      [texts.rootsAlone,vocabulary(x.root,'only',y.root).length,vocabulary(y.root,'only',x.root).length]
    ]));
    const options=el('div','viewControls'),results=el('div');
    const unit=choice('compareUnit',texts.vocabularyUnit,[['word',texts.theWords],['root',texts.theRoots]],'word');
    const rule=choice('compareRule',texts.compareGroup,[['shared',texts.shared],['a',texts.onlyIn(names[0])],['b',texts.onlyIn(names[1])]],'shared');
    const rate=choice('compareRate',texts.measureUnit,[['n',texts.theCount],['r',texts.perThousand]],'n');
    options.append(unit,rule,rate);
    area.append(options,results);
    function renderList(){
      results.replaceChildren(el('p','hint',texts.compareNote(...names)));
      const first=x[unit.value],second=y[unit.value],group=rule.value;
      const rows=group==='b'?vocabulary(second,'only',first):vocabulary(first,group==='a'?'only':'shared',second);
      const value=(d,name)=>{
        const n=d[unit.value].get(name)||0;
        return rate.value==='n'?n:+(n*1000/d.words).toFixed(2);
      };
      listVocabulary(results,rows.map(([name])=>[name,texts.twoCounts(value(x,name),value(y,name))]),name=>goToResult(nums,name,unit.value==='root'));
    }
    unit.onchange=rule.onchange=rate.onchange=renderList;renderList();
  }
  left.onchange=right.onchange=render;render();
}
