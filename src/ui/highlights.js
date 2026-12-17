/* عرض الآيات وتظليل الحرف مع حركاته */
const spans=new WeakMap();
function wordSpots({s,p,i,at},src){
  const mine=p.t.split(' '),spots=[];let pos=0;
  for(const w of mine){spots.push([pos,pos+w.length]);pos+=w.length+1}
  if(src!==kind){
    const both=links(s.n-1,i),pairs=src==='simple'?both:both.map(([a,b,c,d])=>[c,d,a,b]);
    at=at.map(([a,b])=>{const g=pairs.filter(x=>x[0]<b&&x[1]>a);return [g[0][2],g[g.length-1][3]]});
  }
  return at.filter(([a],n)=>!n||a!==at[n-1][0]).map(([a,b])=>[spots[a][0],spots[b-1][1]]);
}
function verse(hit,forms){
  const {t,k}=hit.p,p=el('p','',t),at=[];
  if(hit.at){const a=wordSpots(hit,result().level.src);
    /* ما طابق الاثنتين يأخذ لون الأولى، ولون الثانية في نصفه الأسفل */
    if(hit.to)a.push(...wordSpots({...hit,at:hit.to},pick(st.also).level.src).map(([x,y])=>[x,y,true,a.some(([p,q])=>p<y&&x<q)]));
    a.word=true;spans.set(p,a);return p}
  for(let i=0;i<t.length;i++){
    if(!forms.includes(k[i]))continue;
    let a=i,j=i+1;
    while(a&&isMark(t[a]))a--;
    while(j<t.length&&isMark(t[j]))j++;
    at.push([a,j]);
  }
  spans.set(p,at);return p;
}
/* تقاس أماكن الحروف كلها أولًا ثم تضاف الطبقات، وتعاد عند تغير عرض الصفحة.
   يقرّب الخط ما بعد الراء والزاي والواو فوق ذيلها أحيانًا، كما في «دياركم»، فلا يبقى للحرف إلا مكان ضيق. عندها يمتد التظليل يسارًا مع الذيل */
function shade(ps){
  const r=document.createRange();
  const boxes=ps.map(p=>{
    const o=p.getBoundingClientRect(),least=parseFloat(getComputedStyle(p).fontSize)*.3,out=[];
    const at=spans.get(p);
    for(const [a,j,two,low] of at){
      r.setStart(p.firstChild,a);r.setEnd(p.firstChild,j);
      for(const q of r.getClientRects()){
        let x=q.left-o.left,w=q.width;
        if(at.word&&w<1)continue;
        if(w<least/2&&'رزوؤ'.includes(p.firstChild.data[a])){x-=least-w;w=least}
        else if(w<3){x-=(least-w)/2;w=least}
        const h=low?q.height/2:q.height;
        out.push([`left:${x.toFixed(2)}px;top:${(q.bottom-h-o.top).toFixed(2)}px;width:${w.toFixed(2)}px;height:${h.toFixed(2)}px`,two?' two':'']);
      }
    }
    return out;
  });
  ps.forEach((p,i)=>{
    const f=document.createDocumentFragment();
    for(const [css,two] of boxes[i])for(const c of ['wash','tint']){const e=el('i',c+two);e.style.cssText=css;f.append(e)}
    while(p.childNodes.length>1)p.lastChild.remove();
    p.append(f);
  });
}
