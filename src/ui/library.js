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
const library=readLibrary();
function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify(library));localOnly=false}
  catch{localOnly=true}
  $('storageNotice').textContent=localOnly?'الحفظ مؤقت في هذه الصفحة فقط.':'';
}
function entry(){
  const y=rival();
  return {hash:address(),title:whoNow()+(y?' مع '+label(y):'')+' · '+scopeName()+
    (st.word&&!analysed(st.word)?' · '+MODES.get(st.word.mode):'')};
}
function saveFavorite(){
  const row=entry(),index=library.favorites.findIndex(x=>x.hash===row.hash);
  if(index<0)library.favorites.unshift(row);else library.favorites.splice(index,1);
  persist();markFavorite();
}
function markFavorite(){
  const hash=address(),saved=library.favorites.some(x=>x.hash===hash);
  $('favorite').setAttribute('aria-pressed',saved);
  $('favorite').textContent=saved?'★ إزالة من المفضلة':'☆ حفظ في المفضلة';
}
$('favorite').onclick=saveFavorite;
let recordTimer;
function rememberSearch(){
  clearTimeout(recordTimer);
  if(!library.remember||!hits.length)return;
  const row=entry();
  library.history=[row,...library.history.filter(x=>x.hash!==row.hash)].slice(0,30);
  persist();
}
function syncLibrary(){
  markFavorite();
  clearTimeout(recordTimer);
  // لا تُضف الصفحة الافتراضية أو الروابط المفتوحة تلقائيًا إلى السجل.
  if(library.remember&&hits.length&&document.activeElement?.matches('#word,#also,#withWord,.extra input')){
    recordTimer=setTimeout(rememberSearch,1400);
  }
}
document.addEventListener('click',e=>{
  if(e.target.closest('.key,.rank,#ways button,#ways2 button,.sorts button,#swap,#alone,.peek .way .btn,.extra > .btn'))rememberSearch();
});
document.addEventListener('change',e=>{
  if(e.target.matches('#mode,#mode2,#withMode,#withLetter,#order,#gap,#join,.extra select'))rememberSearch();
});
function showLibrary(){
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
      box.onchange=()=>{clearTimeout(recordTimer);library.remember=box.checked;persist()};
      lab.append(box,' حفظ آخر 30 بحثًا');settings.append(lab);
      if(library.history.length)settings.append(action('مسح السجل',()=>{
        clearTimeout(recordTimer);library.history=[];persist();render(key);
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
        library[key]=library[key].filter(x=>x.hash!==item.hash);persist();markFavorite();render(key);
      });
      remove.setAttribute('aria-label','إزالة '+item.title);
      row.append(load,remove);panel.append(row);
    }
  }
  render(library.favorites.length||!library.history.length?'favorites':'history');
}
