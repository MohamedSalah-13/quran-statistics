/* الأكثر ورودًا في النطاق المختار. الكلمة بكتابتها الكاملة، فعددها هنا هو عددها في «كلمة كاملة» */
const tops={kind:matchMedia('(max-width:860px)').matches?'':'root',all:false},FEW=10,MANY=50;
let forms=null;
function spellings(){
  if(forms)return forms;
  const names=[],ids=new Map();
  const at=load('simple').map(s=>s.parts.map(p=>bare(p.t).split(' ').map(f=>{if(!ids.has(f))ids.set(f,names.push(f)-1);return ids.get(f)})));
  return forms={names,at};
}
function ranking(kind,tools,list){
  const {names,at}=kind==='root'?roots():spellings(),sums=new Uint32Array(names.length),out=[];
  for(const s of list)s.parts.forEach((p,i)=>{if(counted(p))for(const id of at[s.n-1][i])sums[id]++});
  sums.forEach((n,id)=>{const name=names[id];if(n&&name&&(kind==='root'||tools||!roots().tools.has(name)))out.push([name,n])});
  return out.sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));
}
/* يعرض آيات جذر أو أفعاله بصيغة، أو كلمة كاملة */
/* root: true للجذر، و'lemma' للمدخل المعجمي، وfalse للكلمة */
const visit=(root,name,tense='',mode='auto')=>{single();$('mode').value=mode;if(root==='lemma')st.how='lemma';else if(!root)st.how='whole';st.tense=tense;st.feature='';rematch();$('word').value=root===true?[...name].join(' '):name;find()};
function topList(list){
  const {kind,all}=tops,root=kind==='root',w=st.word,held=$('ranks').contains(document.activeElement)&&document.activeElement.dataset.name;
  $('tops').hidden=!list.length;
  $('topsTitle').textContent='الأكثر ورودًا في '+scopeText();
  $('topRoot').setAttribute('aria-pressed',root);$('topWord').setAttribute('aria-pressed',kind==='word');
  $('toolsBox').hidden=kind!=='word';
  const full=kind?ranking(kind,$('tools').checked,list):[],most=Math.min(MANY,full.length);
  $('topAll').hidden=most<=FEW;$('topAll').textContent=all?'عرض أقل':'عرض '+(most<MANY?'الكل ('+most+')':'أول '+MANY);
  $('ranks').replaceChildren(...full.slice(0,all?MANY:FEW).map(([name,n])=>{
    const li=el('li'),b=el('button','rank'),bar=el('i');b.type='button';b.dataset.name=name;
    b.setAttribute('aria-pressed',!!w&&!st.duo&&(root?isRoot(w)&&!w.tense&&!w.feature&&w.root.name===name:w.as==='whole'&&!w.tense&&!w.feature&&bare(w.q)===name));
    b.setAttribute('aria-label',(root?'الجذر ':'كلمة ')+name+'، '+times(n));
    bar.style.width=n/full[0][1]*100+'%';b.append(el('b','',name),el('small','num',fmt(n)),bar);li.append(b);
    b.onclick=()=>{
      visit(root,name);
      if($('result').getBoundingClientRect().top>innerHeight*.6)$('result').scrollIntoView();
    };
    return li;
  }));
  if(held)[...$('ranks').querySelectorAll('button')].find(b=>b.dataset.name===held)?.focus({preventScroll:true});
}
/* الضغط على النوع المفتوح يغلق القائمة */
for(const [id,kind] of [['topRoot','root'],['topWord','word']])$(id).onclick=()=>{tops.kind=tops.kind===kind?'':kind;tops.all=false;topList(chosen())};
$('tools').onchange=()=>topList(chosen());
$('topAll').onclick=()=>{tops.all=!tops.all;topList(chosen())};
