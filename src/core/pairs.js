/* ما يلزم توضيحه عن طريقة العد */
const notes=(x,how=st.how,tense=st.tense,feature=st.feature)=>[x.mode==='auto'&&x.as==='part'&&!x.whole.n?'لم ترد منفصلة، فعُرضت الكلمات التي تحتوي عليها.':'',
  how==='root'&&!x.root?isPhrase(x)?'البحث بالجذر لكلمة واحدة لا لعبارة.':'لم يُعرف لها جذر واحد في المصدر.':'',
  how==='lemma'&&!x.lemma?isPhrase(x)?'البحث بالمدخل المعجمي لكلمة واحدة لا لعبارة.':'لم يُعرف لها مدخل في المصدر.':'',
  isRoot(x)&&how!=='root'&&!isPhrase(x)?'لم ترد كلمة بهذه الحروف، فعُرضت كلمات الجذر.':'',
  isLemma(x)&&how!=='lemma'?'لم ترد كلمة بهذه الحروف، فعُرضت كلمات المدخل.':'',
  tense&&!x.tense&&(isRoot(x)||!isPhrase(x))&&x[x.as].n&&!only(x[x.as],tense).n?analysed(x)?'لم يرد '+SORTS.get(tense).name+' من هذا '+(isRoot(x)?'الجذر':'المدخل')+'، فعُرضت كل كلماته.':'لم ترد '+SORTS.get(tense).as+'، فعُرضت كل مواضعها.':'',
  feature&&!x.feature&&(isRoot(x)||!isPhrase(x))&&x[x.as].n?'لم يرد فيها ما وسمه المصدر: '+featureText(feature)+'، فعُرضت دون هذا القيد.':'',pick(x).level.marks&&!pick(x).n?'راجع الحركات أو غيّر مطابقة الكتابة.':pick(x).n?pick(x).level.note:''].filter(Boolean).join(' ');
const result=()=>st.word&&pick(st.word);
/* كلمتان في آية واحدة: لكل كلمة طريقة مطابقتها. ولا تُعد الكلمة الواحدة عن الاثنتين، فلا بد من موضعين لا يشتركان في كلمة */
const inSimple=(at,src,s,i)=>src==='simple'?at:at.map(([a,b])=>{const g=links(s,i).filter(x=>x[2]<b&&x[3]>a);return [g[0][0],g[g.length-1][1]]});
/* قيد الترتيب: first الأولى قبل الثانية، وsecond عكسه. وقيد المسافة: أكثر عدد من الكلمات الفاصلة، و-1 بلا حد.
   تُعد الكلمات الفاصلة بتقسيم الإملائي دائمًا. ومع القيد لا يبقى من مواضع كل كلمة في الآية إلا ما حققه مع موضع للأخرى */
const GAPS=[0,1,2,3,4,5,10,20];
function together(x,y,order=st.order,gap=st.gap){
  const a=pick(x),b=pick(y),bound=!!order||gap>=0,simple=a.level.src==='simple'&&b.level.src==='simple';let n=0;
  const near=(q,u)=>q<=u&&(gap<0||u-q<=gap);
  const found=a.found.map((list,s)=>list.map((at,i)=>{
    const to=b.found[s][i];if(!at.length||!to.length)return false;
    const apart=bound?!simple:a.level.src!==b.level.src,one=apart?inSimple(at,a.level.src,s,i):at,two=apart?inSimple(to,b.level.src,s,i):to;
    let on;
    if(bound){
      const mine=new Set(),its=new Set();
      one.forEach(([p,q],j)=>two.forEach(([u,v],k)=>{if(order!=='second'&&near(q,u)||order!=='first'&&near(v,p)){mine.add(j);its.add(k)}}));
      on=mine.size?{at:at.filter((_,j)=>mine.has(j)),to:to.filter((_,k)=>its.has(k))}:false;
    }else on=one.some(([p,q])=>two.some(([u,v])=>q<=u||v<=p));
    if(on&&surahs[s].parts[i].a)n++;
    return on;
  }));
  return {terms:[{x,op:''},{x:y,op:'and'}],found,n,order,gap,bound};
}
/* أكثر من كلمتين، أو كلمتان بـ«أو» أو «بدون». الأولى أولًا، ثم لكل طرف op: and يرد معها، أو or بديل منها، أو not لا يرد.
   تدخل الآية إذا ورد فيها الأولى أو أحد بدائلها، وكل طرف «و»، في مواضع لا يشترك اثنان منها في كلمة، ولم يرد فيها طرف «بدون».
   وكلمتان بـ«و» وحدهما بحث الكلمتين نفسه، ولهما وحدهما الترتيب والمسافة. by مواضع كل طرف في الآية، بكلمات نص مطابقته */
const isPair=list=>list.length===2&&list[1].op==='and';
function combine(list,order=st.order,gap=st.gap){
  if(isPair(list))return together(list[0].x,list[1].x,order,gap);
  const r=list.map(t=>pick(t.x));let n=0;
  const found=r[0].found.map((rows,s)=>rows.map((_,i)=>{
    const by=r.map(x=>x.found[s][i]);
    if(list.some((t,k)=>t.op==='not'&&by[k].length))return false;
    const simple=k=>inSimple(by[k],r[k].level.src,s,i),groups=[list.flatMap((t,k)=>k&&t.op!=='or'?[]:simple(k))];
    list.forEach((t,k)=>{if(t.op==='and')groups.push(simple(k))});
    if(!noShared(groups))return false;
    if(surahs[s].parts[i].a)n++;
    return {by:list.map((t,k)=>t.op==='not'?[]:by[k])};
  }));
  return {terms:list,found,n,order:'',gap:-1,bound:false};
}
/* هل يمكن أخذ موضع من كل مجموعة دون أن يشترك موضعان في كلمة */
function noShared(groups,k=0,used=[]){
  if(k===groups.length)return true;
  return groups[k].some(([p,q])=>!used.some(([u,v])=>p<v&&u<q)&&noShared(groups,k+1,[...used,[p,q]]));
}
/* الأطراف المعروضة الآن، والنتيجة نفسها إذا تغير طرف واحد منها */
const termsNow=()=>[{x:st.word,op:''},{x:st.also,op:st.join},...st.more.filter(t=>t.x).map(({x,op})=>({x,op}))];
const swapTerm=(d,k,x)=>combine(d.terms.map((t,j)=>j===k?{...t,x}:t),d.order,d.gap);
const gapText=g=>g?'بينهما '+say(g,'كلمة واحدة','كلمتان','كلمات','كلمة')+' على الأكثر':'متجاورتان، لا كلمة بينهما';
/* اسم النتيجة قطعًا، لتلوَّن الكلمات في سطر النتيجة: الأولى وبدائلها بلون، وما يرد معها بلون آخر، وما لا يرد دون لون */
function pairName(d,show=label){
  if(!isPair(d.terms))return termsName(d,show);
  const [x,y]=d.terms.map((z,i)=>show(z.x,!!i)),tail=d.gap<0?'':d.gap?'، '+gapText(d.gap):d.order?' مباشرة':'، متجاورتين';
  return [...d.order?d.order==='first'?[x,' قبل ',y]:[y,' قبل ',x]:[x,' و',y,' معًا'],tail].filter(Boolean);
}
function termsName(d,show=label){
  const of=op=>d.terms.filter((t,k)=>op==='or'?!k||t.op==='or':k&&t.op===op),alts=of('or'),ands=of('and'),nots=of('not');
  const join=(list,word,name)=>list.flatMap((t,k)=>k?[word,name(t.x)]:[name(t.x)]);
  /* ما لا يرد في الآية لا يُظلل فيها، فيُكتب دون لون */
  return [...join(alts,' أو ',x=>show(x,false)),...ands.length?[alts.length>1?'، مع ':' و',...join(ands,' و',x=>show(x,true)),alts.length>1?'':' معًا']:[],
    ...nots.length?[alts.length+ands.length>1?'، بدون ':' بدون ',...join(nots,' ولا ',label)]:[]].filter(Boolean);
}
