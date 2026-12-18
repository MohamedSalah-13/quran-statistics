/* ما يلزم توضيحه عن طريقة العد */
const notes=(x,how=st.how,tense=st.tense)=>[x.mode==='auto'&&x.as==='part'&&!x.whole.n?'لم ترد منفصلة، فعُرضت الكلمات التي تحتوي عليها.':'',
  how==='root'&&!x.root?isPhrase(x)?'البحث بالجذر لكلمة واحدة لا لعبارة.':'لم يُعرف لها جذر واحد في المصدر.':'',
  isRoot(x)&&how!=='root'&&!isPhrase(x)?'لم ترد كلمة بهذه الحروف، فعُرضت كلمات الجذر.':'',
  tense&&!x.tense&&(isRoot(x)||!isPhrase(x))&&x[x.as].n&&!only(x[x.as],tense).n?isRoot(x)?'لم يرد '+SORTS.get(tense).name+' من هذا الجذر، فعُرضت كل كلماته.':'لم ترد '+SORTS.get(tense).as+'، فعُرضت كل مواضعها.':'',pick(x).level.marks&&!pick(x).n?'راجع الحركات أو غيّر مطابقة الكتابة.':pick(x).n?pick(x).level.note:''].filter(Boolean).join(' ');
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
  return {two:[x,y],found,n,order,gap,bound};
}
const gapText=g=>g?'بينهما '+say(g,'كلمة واحدة','كلمتان','كلمات','كلمة')+' على الأكثر':'متجاورتان، لا كلمة بينهما';
/* اسم النتيجة قطعًا، لتلوَّن الكلمتان في سطر النتيجة */
function pairName(d,show=label){
  const [x,y]=d.two.map((z,i)=>show(z,!!i)),tail=d.gap<0?'':d.gap?'، '+gapText(d.gap):d.order?' مباشرة':'، متجاورتين';
  return [...d.order?d.order==='first'?[x,' قبل ',y]:[y,' قبل ',x]:[x,' و',y,' معًا'],tail].filter(Boolean);
}
