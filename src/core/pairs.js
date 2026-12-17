/* ما يلزم توضيحه عن طريقة العد */
const notes=(x,how=st.how,tense=st.tense)=>[x.mode==='auto'&&x.as==='part'&&!x.whole.n?'لم ترد منفصلة، فعُرضت الكلمات التي تحتوي عليها.':'',
  how==='root'&&!x.root?isPhrase(x)?'البحث بالجذر لكلمة واحدة لا لعبارة.':'لم يُعرف لها جذر واحد في المصدر.':'',
  isRoot(x)&&how!=='root'&&!isPhrase(x)?'لم ترد كلمة بهذه الحروف، فعُرضت كلمات الجذر.':'',
  tense&&!x.tense&&(isRoot(x)||!isPhrase(x))&&x[x.as].n&&!only(x[x.as],tense).n?isRoot(x)?'لم يرد '+SORTS.get(tense).name+' من هذا الجذر، فعُرضت كل كلماته.':'لم ترد '+SORTS.get(tense).as+'، فعُرضت كل مواضعها.':'',pick(x).level.marks&&!pick(x).n?'راجع الحركات أو غيّر مطابقة الكتابة.':pick(x).n?pick(x).level.note:''].filter(Boolean).join(' ');
const result=()=>st.word&&pick(st.word);
/* كلمتان في آية واحدة: لكل كلمة طريقة مطابقتها. ولا تُعد الكلمة الواحدة عن الاثنتين، فلا بد من موضعين لا يشتركان في كلمة */
const inSimple=(at,src,s,i)=>src==='simple'?at:at.map(([a,b])=>{const g=links(s,i).filter(x=>x[2]<b&&x[3]>a);return [g[0][0],g[g.length-1][1]]});
function together(x,y){
  const a=pick(x),b=pick(y),same=a.level.src===b.level.src;let n=0;
  const found=a.found.map((list,s)=>list.map((at,i)=>{
    let to=b.found[s][i];if(!at.length||!to.length)return false;
    if(!same){at=inSimple(at,a.level.src,s,i);to=inSimple(to,b.level.src,s,i)}
    const on=at.some(([p,q])=>to.some(([u,v])=>q<=u||v<=p));if(on&&surahs[s].parts[i].a)n++;
    return on;
  }));
  return {two:[x,y],found,n};
}
