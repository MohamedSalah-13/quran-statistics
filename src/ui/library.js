import {MODES} from '../core/search.js';
import {analysed} from '../core/lemmas.js';
import {rival,st,word} from '../state/state.js';
import {whoNow,label,scopeName} from '../wording/labels.js';
import {$,el} from './dom.js';
import {address,follow} from './links.js';
import {again} from './word-info.js';
import {action,bodyView,viewer} from './explore.js';
import {applyReading} from './reading.js';

// نخزن روابط النتائج المحلية فقط. يبقى التطبيق صالحًا إذا منع المتصفح التخزين.
const storageKey='quran.statistics.v1';
let localOnly=false;
function readLibrary(){
  let value;
  try{value=JSON.parse(localStorage.getItem(storageKey))}catch{localOnly=true}
  const rows=x=>Array.isArray(x)?x.filter(r=>r&&typeof r.title==='string'&&typeof r.hash==='string'):[];
  return {favorites:rows(value?.favorites),history:rows(value?.history).slice(0,30),
    remember:value?.remember!==false,theme:['light','dark'].includes(value?.theme)?value.theme:'auto',
    font:[22,24,27,30,34,38].includes(value?.font)?value.font:0};
}
export const library=readLibrary();
// قد تكون الصفحة مفتوحة في أكثر من تبويب، وكلها تكتب في مكان واحد. لذلك يُقرأ المحفوظ قبل كل تعديل،
// ثم يُطبَّق التعديل وحده ويُكتب، فلا يمحو تبويب ما حفظه غيره. وما تعذّرت كتابته يبقى في هذه الصفحة،
// ويُعاد تطبيقه على المحفوظ إلى أن تنجح كتابته.
let unsaved=[];
function reload(){
  localOnly=false;
  const saved=readLibrary();
  if(localOnly)return;
  Object.assign(library,saved);
  for(const edit of unsaved)edit();
  localOnly=unsaved.length>0;
}
export function persist(edit){
  reload();edit();unsaved.push(edit);
  try{localStorage.setItem(storageKey,JSON.stringify(library));localOnly=false;unsaved=[]}
  catch{localOnly=true}
  $('storageNotice').textContent=localOnly?'الحفظ مؤقت في هذه الصفحة فقط.':'';
}
function entry(){
  const y=rival();
  return {hash:address(),title:whoNow()+(y?' مع '+label(y):'')+' · '+scopeName()+
    (word()&&!analysed(word())?' · '+MODES.get(word().mode):'')};
}
function saveFavorite(){
  // المطلوب هو ما يقوله الزر، ولو تغيّرت المفضلة في تبويب آخر قبل الضغط بلحظة.
  const row=entry(),saved=library.favorites.some(x=>x.hash===row.hash);
  persist(()=>{
    library.favorites=library.favorites.filter(x=>x.hash!==row.hash);
    if(!saved)library.favorites.unshift(row);
  });
  markFavorite();
}
function markFavorite(){
  const hash=address(),saved=library.favorites.some(x=>x.hash===hash);
  $('favorite').setAttribute('aria-pressed',saved);
  $('favorite').textContent=saved?'★ إزالة من المفضلة':'☆ حفظ في المفضلة';
}
$('favorite').onclick=saveFavorite;
let recordTimer;
export function rememberSearch(){
  clearTimeout(recordTimer);
  if(!library.remember||!st.hits.length)return;
  const row=entry();
  persist(()=>{
    // قد يكون السجل أوقف في تبويب آخر.
    if(library.remember)library.history=[row,...library.history.filter(x=>x.hash!==row.hash)].slice(0,30);
  });
}
// ما يتغير في تبويب آخر يظهر هنا دون إعادة فتح الصفحة.
addEventListener('storage',e=>{
  if(e.key!==storageKey&&e.key!==null)return;
  const {theme,font}=library;
  reload();markFavorite();
  if(theme!==library.theme||font!==library.font){applyReading();again()}
  // نافذة مفتوحة هنا تعرض ما صار محفوظًا. وإلا بقي فيها اختيار قديم لا يمكن اختياره من جديد.
  if($('theme'))$('theme').value=library.theme;
  if($('fontSize'))$('fontSize').value=library.font;
  if($('remember'))$('remember').checked=library.remember;
});
export function syncLibrary(){
  markFavorite();
  clearTimeout(recordTimer);
  // لا تُضف الصفحة الافتراضية أو الروابط المفتوحة تلقائيًا إلى السجل.
  if(library.remember&&st.hits.length&&document.activeElement?.matches('#word,#also,#withWord,.extra input')){
    recordTimer=setTimeout(rememberSearch,1400);
  }
}
document.addEventListener('click',e=>{
  if(e.target.closest('.key,.rank,#ways button,#ways2 button,.sorts button,#swap,#alone,.peek .way .btn,.extra > .btn'))rememberSearch();
});
document.addEventListener('change',e=>{
  if(e.target.matches('#mode,#mode2,#withMode,#withLetter,#order,#gap,#join,.extra select'))rememberSearch();
});
export function showLibrary(){
  reload();
  const tabs=el('div','viewControls'),panel=el('div');
  const saved=action('المفضلة',()=>render('favorites')),recent=action('سجل البحث',()=>render('history'));
  tabs.append(saved,recent);
  bodyView.append(tabs,panel);
  function render(key){
    const isHistory=key==='history';
    saved.setAttribute('aria-pressed',!isHistory);recent.setAttribute('aria-pressed',isHistory);
    panel.replaceChildren(el('p','hint',localOnly?'التخزين غير متاح. تبقى النتائج حتى إغلاق الصفحة.':'هذه البيانات محفوظة في متصفحك فقط.'));
    if(isHistory){
      const settings=el('div','viewControls'),lab=el('label'),box=el('input');
      box.type='checkbox';box.id='remember';box.checked=library.remember;
      box.onchange=()=>{clearTimeout(recordTimer);persist(()=>{library.remember=box.checked})};
      lab.append(box,' حفظ آخر 30 بحثًا');settings.append(lab);
      if(library.history.length)settings.append(action('مسح السجل',()=>{
        clearTimeout(recordTimer);persist(()=>{library.history=[]});render(key);
      }));
      panel.append(settings);
    }
    if(!library[key].length)panel.append(el('p','',isHistory?'لا توجد عمليات بحث مسجلة.':'اضغط «حفظ في المفضلة» تحت النتيجة لإضافتها هنا.'));
    for(const item of library[key]){
      const row=el('div','savedRow');
      const load=action(item.title,()=>{
        viewer.close();
        $('find').value='';
        try{history.pushState(null,'',item.hash?'#'+item.hash:location.pathname+location.search)}
        catch{location.hash=item.hash}
        follow();$('result').scrollIntoView();
      },'as-text');
      const remove=action('إزالة',()=>{
        persist(()=>{library[key]=library[key].filter(x=>x.hash!==item.hash)});markFavorite();render(key);
      });
      remove.setAttribute('aria-label','إزالة '+item.title);
      row.append(load,remove);panel.append(row);
    }
  }
  render(library.favorites.length||!library.history.length?'favorites':'history');
}
