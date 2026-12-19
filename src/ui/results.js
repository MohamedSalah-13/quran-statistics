const filtered=()=>st.sel.size||st.juz||st.place;
const whoNow=()=>{const w=st.word;return st.duo?label(st.duo):w?analysed(w)?label(w):(w.q.includes(' ')?'عبارة «':'كلمة «')+w.q+'»'+asWhat(w):({'ء':'','ة':'','ى':''}[st.letter.c]??'حرف ')+nameOf(st.letter)};
const scopeName=()=>scopeText().replace('سورتين مختارتين','سورتان مختارتان');
function scopeText(){
  const juz=st.juz?'الجزء '+st.juz:'';
  if(st.sel.size)return (st.sel.size===1?'سورة '+surahs[[...st.sel][0]-1].name:say(st.sel.size,'','سورتين مختارتين','سور مختارة','سورة مختارة'))+(juz?' ضمن '+juz:'');
  if(st.place)return 'السور ال'+st.place+(juz?' ضمن '+juz:'');
  return juz||'القرآن الكريم كله';
}

let hits=[];
function refresh(){
  /* الترتيب والمسافة لكلمتين بـ«و» وحدهما */
  if(st.word&&st.also&&!isPair(termsNow())){st.order='';st.gap=-1}
  const forms=formsOf(st.letter),list=chosen(),r=result(),d=st.duo=st.word&&st.also?combine(termsNow()):null;
  hits=[];let total=0,all=0,allV=0,hitV=0;
  for(const s of list){
    allV+=tables(s).verses;all+=sizeNow(s);total+=countNow(s);
    s.parts.forEach((p,i)=>{
      const on=d&&d.found[s.n-1][i];if(!counted(p)||d&&!on)return;
      /* by مواضع كل طرف في الآية. وقد تخلو الآية من الأولى إذا ورد فيها بديل منها */
      const by=d&&(on.by||(on.at?[on.at,on.to]:d.terms.map(t=>pick(t.x).found[s.n-1][i])));
      const at=by?by[0]:r?r.found[s.n-1][i]:null,to=by&&by[1],n=r?at.length:inText(p.k,forms);
      if(n||by){hits.push({s,p,i,n,at,to,by});if(p.a)hitV++}
    });
  }
  st.sum={total,all,verses:hitV,allVerses:allV};
  const per=LETTERS.map(l=>{const f=formsOf(l);let n=0;for(const s of list)n+=count(s,f);return n}),top=Math.max(...per);
  keys.forEach((b,i)=>{
    b.setAttribute('aria-pressed',!st.word&&LETTERS[i]===st.letter);
    b.setAttribute('aria-label',nameOf(LETTERS[i])+'، '+(per[i]?times(per[i]):'لم يرد'));
    b.title=nameOf(LETTERS[i])+': '+fmt(per[i]);
    b.firstChild.style.height=(top?per[i]/top*100:0)+'%';
  });
  $('initial').textContent=st.letter.c;$('initial').hidden=!!st.word;
  for(const id of ['simple','uthmani'])$(id).setAttribute('aria-pressed',id===kind);
  const w=st.word,who=whoNow();
  const spelling=kind==='simple'?' بالرسم الإملائي':' بالرسم العثماني';
  if(d)tellPair(list,hitV,allV,spelling);
  else if(total){
    $('line1').textContent=who+': '+times(total)+(hitV?' في '+verses(hitV):' في البسملة');
    $('line2').textContent='في '+scopeText()+spelling+'. '+(w?isPhrase(w)&&!isRoot(w)?'تظهر في ':(analysed(w)?w.tense||w.feature?'مواضعه تمثل ':'كلماته تمثل ':'تمثل ')+(total/all<5e-5?'أقل من 0.01%':pct(total/all*100))+' من الكلمات، وتظهر في ':'يمثل '+pct(total/all*100)+' من الحروف، ويظهر في ')+pct(hitV/allV*100)+' من الآيات.';
  }else{
    $('line1').textContent=who+': '+missing(main())+' في '+scopeText().replace(' كله','');
    const out=w?r.n:0;
    $('line2').textContent=!w?!list.length?'لا توجد '+scopeText().replace('السور ال','سور ')+'. غيّر الجزء أو مكان النزول.':'اختر حرفًا آخر، أو وسّع التصفية من القائمة.':out?(analysed(w)?'ورد':'وردت')+' في مواضع أخرى من القرآن الكريم. وسّع التصفية من القائمة، أو اختر القرآن كله.':'تأكد من كتابتها، أو جرّب جزءًا منها.';
  }
  $('excel').disabled=!hits.length;
  offerTerm();
  offerCompany();
  offerLines();
  updateLetterPanel();
  showSummary(list);
  topList(list);
  wordBar(list);
  versus(list);
  items.forEach((it,i)=>{it.box.checked=st.sel.has(i+1)});
  $('all').setAttribute('aria-pressed',!filtered());
  $('juz').value=st.juz;
  places.forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===st.place));
  $('openText').textContent='النطاق: '+(filtered()?scopeName():'القرآن كله');
  sift();
  numbers();
  st.shown=PAGE;ayat(0);
  if($('result').getBoundingClientRect().top<0&&document.activeElement!==$('also'))$('result').scrollIntoView();
}
const hue=(x,two)=>el('span',two?'hue two':'hue',label(x));
/* سطرا النتيجة لكلمتين معًا. البسملة في أوائل السور ليست آية، فتُذكر وحدها إذا كان احتسابها مفعّلًا */
function tellPair(list,n,of,spelling){
  const d=st.duo,bas=hits.length-n,both=pairName(d,hue),part=bas===1?'البسملة':'البسملة أول '+say(bas,'','سورتين','سور','سورة');
  const limit=d.order&&d.gap>=0?'قيد الترتيب والمسافة':d.order?'قيد الترتيب':'قيد المسافة',loose=d.bound&&together(d.terms[0].x,d.terms[1].x,'',-1),free=()=>list.reduce((k,s)=>k+countOf(s,loose),0);
  if(hits.length){
    $('line1').replaceChildren(...both,' في '+(n?verses(n)+(bas?'، وفي '+part:''):part));
    $('line2').textContent='في '+scopeText()+spelling+(!filtered()||!d.n?'':n?'، من '+verses(d.n)+' في القرآن كله':'، وفي القرآن كله '+ayahs(d.n))+'.'+(n?' نسبتها من الآيات '+pct(n/of*100)+'.':'')+(d.bound?' ودون '+limit+' تجمعهما '+ayahs(free())+' في النطاق نفسه.':'');
    return;
  }
  const pair=isPair(d.terms),lost=(d.terms.every((t,k)=>k&&t.op!=='or'||!pick(t.x).n)?d.terms[0].x:null)||d.terms.find(t=>t.op==='and'&&!pick(t.x).n)?.x;
  $('line1').replaceChildren('لا آية فيها ',...both,' في '+scopeText().replace(' كله',''));
  $('line2').textContent=!list.length?'لا توجد '+scopeText().replace('السور ال','سور ')+'. غيّر الجزء أو مكان النزول.':
    lost?label(lost)+' '+missing(lost)+' في القرآن الكريم. تأكد من كتابتها، أو جرّب جزءًا منها.':
    d.n?'في القرآن كله '+ayahs(d.n)+(d.bound||!pair?' تحقق ذلك':' فيها الاثنتان')+'. وسّع التصفية من القائمة، أو اختر القرآن كله.':
    d.bound&&loose.n?'تجمعهما '+ayahs(loose.n)+' في القرآن كله، لكن ليس مع '+limit+'. '+(d.order&&d.gap>=0?'غيّر الترتيب أو زد المسافة.':d.order?'غيّر الترتيب.':'زد المسافة.'):
    !pair?'لا آية تحقق هذه الشروط معًا. احذف شرطًا أو غيّر طريقة مطابقة كلمة.':
    'وردت كل منهما، لكن ليس في آية واحدة.'+(d.terms.every(t=>analysed(t.x)||isPhrase(t.x))?'':' جرّب الجذر أو جزءًا من الكلمة.');
}
