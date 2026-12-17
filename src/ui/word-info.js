/* الضغط على كلمة في آية يعرض جذرها. الكلمات ليست أزرارًا حتى لا يُقسّم النص، فتُعرف الكلمة من مكان الضغط */
const hitOf=new WeakMap();
function wordAt(p,x,y){
  const t=p.firstChild,r=document.createRange();let pos=0,best=null,near=[Infinity,0];
  t.data.split(' ').forEach((text,i)=>{
    r.setStart(t,pos);r.setEnd(t,pos+text.length);pos+=text.length+1;
    const boxes=[...r.getClientRects()].filter(q=>q.width>=1);
    /* قد تتداخل أسطر الآية في الارتفاع، فيؤخذ السطر الأقرب وسطه، ثم أقرب كلمة فيه إذا وقع الضغط على المسافة بين كلمتين */
    for(const q of boxes){
      const line=Math.round(Math.abs((q.top+q.bottom)/2-y)),gap=Math.max(q.left-x,x-q.right,0);
      if(gap<=12&&y>=q.top&&y<=q.bottom&&(line<near[0]||line===near[0]&&gap<near[1])){near=[line,gap];best={i,text,boxes}}
    }
  });
  return best;
}
/* أرقام الكلمات التي تقابلها في النص الإملائي، فكلمة «يَٰٓأَيُّهَا» في العثماني كلمتان فيه */
function covers({s,i},w){
  if(kind==='simple')return [w];
  const words=load('simple')[s.n-1].parts[i].t.split(' '),[from,to]=align(words,s.parts[i].t.split(' ')).find(g=>g[2]<=w&&g[3]>w);
  return words.map((_,k)=>k).slice(from,to);
}
/* رقم الجذر ورقم الكتابة، وصيغة الفعل إن كانت فعلًا. «يبنؤم» وحدها فيها جذران */
function meaning(hit,w){
  const s=hit.s.n-1,ids=roots().at[s][hit.i],forms=spellings().at[s][hit.i],all=covers(hit,w),rooted=all.filter(k=>ids[k]);
  return (rooted.length?rooted:all.slice(-1)).map(k=>({root:ids[k],form:forms[k],tense:verbAt(s,hit.i,k)?.tense}));
}
const kindText=(hit,w)=>covers(hit,w).map(k=>kindName(hit.s.n-1,hit.i,k)).join(' + ');
const occurs=(at,id,list,ok,tense)=>{let n=0;for(const s of list)s.parts.forEach((p,i)=>{if(ok(p))at[s.n-1][i].forEach((x,k)=>{if(x===id&&(!tense||verbAt(s.n-1,i,k)?.tense===tense))n++})});return n};
let open=null;
function unpeek(){if(!open)return;open.box.remove();open.mark.remove();open=null}
function peek(p,x,y){
  const found=wordAt(p,x,y),same=open&&found&&open.p===p&&open.i===found.i;unpeek();if(!found||same)return;
  const hit=hitOf.get(p),box=el('div','peek'),shut=el('button','shut','×'),r=roots(),f=spellings(),list=chosen();
  box.tabIndex=-1;box.setAttribute('role','dialog');box.setAttribute('aria-label','الكلمة '+found.text);
  shut.type='button';shut.setAttribute('aria-label','إغلاق');shut.onclick=unpeek;box.append(el('h4','',found.text),shut,el('p','sort','نوعها: '+kindText(hit,found.i)+'.'));
  /* صف للجذر، وصف لأفعاله بصيغة الكلمة إن كانت فعلًا، وصف للكلمة نفسها */
  const way=(root,at,id,name,tense='')=>{
    const {tag,name:verb}=SORTS.get(tense)||{},all=occurs(at,id,surahs,q=>q.a||$('bas').checked,tag),row=el('div','way'),text=el('div'),b=el('button','btn',root?'عرض آياته':'عرض آياتها'),w=st.word;
    text.append(el('b','',(tense?verb+' من ':'')+(root?'الجذر «':'كلمة «')+name+'»'),...filtered()?[el('small','',times(occurs(at,id,list,counted,tag))+' في '+scopeText())]:[],el('small','',times(all)+' في القرآن كله'));
    b.type='button';b.onclick=()=>{trail={shown:st.shown,y:scrollY,near:[...around].map(([k,c])=>[k,c.before,c.after])};visit(root,name,tense);$('result').scrollIntoView()};
    if(!tense){const page=el('button','as-text',root?'صفحة الجذر':'صفحة الكلمة');page.type='button';page.onclick=()=>openTerm(root,name);text.append(page)}
    const here=w&&!st.duo&&(root?isRoot(w)&&w.tense===tense&&w.root.name===name:w.as==='whole'&&!w.tense&&bare(w.q)===name);
    row.append(text,here?el('small','','معروض الآن'):b);box.append(row);
  };
  for(const {root,form,tense} of meaning(hit,found.i)){
    if(root)way(true,r.at,root,r.names[root]);
    else box.append(el('p','',r.tools.has(f.names[form])?'من الأدوات والضمائر، فلا جذر لها.':'ليس لها جذر في المصدر.'));
    if(tense)way(true,r.at,root,r.names[root],[...SORTS].find(([,t])=>t.tag===tense)[0]);
    way(false,f.at,form,f.names[form]);
  }
  const o=p.getBoundingClientRect(),a=$('ayat').getBoundingClientRect(),q=found.boxes,left=Math.min(...q.map(b=>b.left)),right=Math.max(...q.map(b=>b.right)),top=Math.min(...q.map(b=>b.top)),bottom=Math.max(...q.map(b=>b.bottom));
  const mark=el('i','aim');mark.style.cssText=`left:${left-o.left}px;top:${top-o.top}px;width:${right-left}px;height:${bottom-top}px`;
  p.append(mark);$('ayat').append(box);
  const h=box.offsetHeight,up=bottom+8+h>innerHeight&&top-8-h>0;
  box.style.left=Math.max(0,Math.min(right-a.left-box.offsetWidth,a.width-box.offsetWidth))+'px';
  box.style.top=(up?top-8-h:bottom+8)-a.top+'px';
  open={box,mark,p,i:found.i};box.focus({preventScroll:true});
}
addEventListener('click',e=>{
  if(e.target.closest('.peek'))return;
  const p=e.target.closest('.aya p');
  if(p&&getSelection().isCollapsed)peek(p,e.clientX,e.clientY);else unpeek();
});
addEventListener('keydown',e=>{if(e.key==='Escape')unpeek()});
/* تتغير أماكن الحروف بتغير عرض الصفحة، وعند وصول خط الآيات إذا رُسمت الصفحة قبله */
const again=()=>{unpeek();shade([...$('ayat').querySelectorAll('p')])};
let wide=0;
new ResizeObserver(()=>{const w=$('ayat').clientWidth;if(w!==wide){wide=w;again()}}).observe($('ayat'));
document.fonts.load('31px "Scheherazade New"','ب').then(again,()=>{});
