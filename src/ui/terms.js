/* خيارات البحث عن الكلمة والكلمات التي طابقته */
function wordBar(list){
  const w=st.word,y=st.also;$('words').hidden=!w;if($('words').hidden)return;
  $('words').classList.toggle('pair',!!y);
  termBar(list,w,'');$('alone').hidden=!y;$('second').hidden=!y;if(y)termBar(list,y,'2');
}
/* end: '' للكلمة الأولى و'2' للثانية. والأعداد على الأزرار هي عدد النتيجة إذا اختيرت تلك الطريقة */
function termBar(list,w,end){
  const id=k=>$(k+end),d=st.duo,phrase=isPhrase(w),names={whole:phrase?'عبارة كاملة':'كلمة كاملة',part:phrase?'مع حروف متصلة':'جزء من كلمة',root:w.root&&'الجذر '+w.root.name};
  const total=k=>{const as={...w,as:k},x=d&&together(...end?[d.two[0],as]:[as,d.two[1]]);return list.reduce((n,s)=>n+(d?countOf(s,x):matches(s,w[k])),0)};
  for(const k of HOW){const b=id(k),x=w[k];b.hidden=!x;if(!x)continue;
    b.textContent=names[k]+': '+(d?ayahs(total(k)):fmt(total(k)));b.disabled=!x.n;b.setAttribute('aria-pressed',w.as===k)}
  /* «ر ح م» لا تُعد إلا جذرًا */
  id('ways').hidden=isRoot(w)&&isSpaced(w.q)||!w.part.n&&!w.root;
  const note=id('note');
  note.textContent=notes(w,end?st.how2:st.how);
  if(w.alternative&&w.as==='whole'){
    const other={...w,whole:w.alternative};
    const candidate=d?together(...end?[d.two[0],other]:[other,d.two[1]]):other;
    const n=list.reduce((sum,s)=>sum+countOf(s,candidate),0);
    const b=el('button','as-text','جرّب المطابقة المرنة ('+(d?ayahs(n):times(n))+')');
    b.type='button';
    b.onclick=()=>{id('mode').value='flexible';id('mode').onchange();id('mode').focus({preventScroll:true})};
    note.append(' ',b);
  }
  const kin=isRoot(w)?w.root.kin:[];
  id('kin').hidden=!kin.length;
  id('kin').replaceChildren(kin.length>1?'جذور أخرى لهذه الحروف: ':'جذر آخر لهذه الحروف: ',...kin.flatMap((name,i)=>{
    const b=el('button','as-text',name);b.type='button';b.onclick=()=>{$(end?'also':'word').value=[...name].join(' ');(end?add:ask)()};return i?['، ',b]:[b]}),'.');
  const top=formsNow(w,end),more=top.length-12,show=all=>{
    id('forms').textContent=(isRoot(w)?'كلمات الجذر':'الكلمات المطابقة')+(d?' في هذه الآيات: ':': ')+(all?top:top.slice(0,12)).map(([f,n])=>f+' ('+fmt(n)+')').join('، ');
    if(all||more<=0)return id('forms').append('.');
    const b=el('button','as-text',say(more,'كتابة أخرى','كتابتان أخريان','كتابات أخرى','كتابة أخرى'));b.type='button';b.onclick=()=>show(true);id('forms').append('، و',b,'.');
  };
  if(top.length>1||top.length&&top[0][0]!==w.q)show(false);else id('forms').textContent='';
}
/* كل كتابة من الكلمات المظللة وعدد مراتها، من الأكثر إلى الأقل */
function formsNow(w,end){
  const forms=new Map(),text=load(pick(w).level.src);
  for(const h of hits){const line=text[h.s.n-1].parts[h.i].t,t=(pick(w).level.marks?line:bare(line)).split(' ');for(const [a,b] of end?h.to:h.at){const f=t.slice(a,b).join(' ');forms.set(f,(forms.get(f)||0)+1)}}
  return [...forms].sort((a,b)=>b[1]-a[1]);
}
