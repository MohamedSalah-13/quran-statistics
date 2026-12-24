import {load} from '../core/text.js';
import {inSimple} from '../core/alignment.js';
import {bare} from '../core/spelling.js';
import {isPhrase,isRoot,isSpaced,roots} from '../core/roots.js';
import {pick,only,sortable,SORTS,withFeature,FEATURES,verbAt,shapeOf} from '../core/morphology.js';
import {isLemma,analysed} from '../core/lemmas.js';
import {isPair,swapTerm} from '../core/pairs.js';
import {countOf,matches} from '../core/statistics.js';
import {st,word} from '../state/state.js';
import {HOW} from '../state/terms.js';
import {ayahs,fmt,times,say} from '../wording/numbers.js';
import {label,notes} from '../wording/labels.js';
import {$,el} from './dom.js';
import {ENDS,sortKeys,featureKeys,add,ask} from './controls.js';
import {extraBar} from './extras.js';

/* خيارات البحث عن الكلمة والكلمات التي طابقته */
export function wordBar(list){
  const w=word(),{x:y,op:join}=st.terms[1];$('words').hidden=!w;if($('words').hidden)return;
  $('words').classList.toggle('pair',!!y);
  for(const op of ['or','not'])$('words').classList.toggle('join-'+op,!!y&&join===op);
  termBar(list,0);$('alone').hidden=!y;$('second').hidden=!y;if(!y)return;termBar(list,1);
  $('join').value=join;$('between').hidden=!isPair(st.duo.terms);extraBar();
  $('order').replaceChildren(new Option('بأي ترتيب',''),new Option(label(w)+' قبل '+label(y),'first'),new Option(label(y)+' قبل '+label(w),'second'));
  $('order').value=st.order;$('gap').value=st.gap<0?'':st.gap;$('nearNote').hidden=!st.duo.bound;
}
/* k: 0 للكلمة الأولى و1 للثانية. والأعداد على الأزرار هي عدد النتيجة إذا اختيرت تلك الطريقة */
function termBar(list,k){
  const t=st.terms[k],w=t.x,id=name=>$(name+ENDS[k]),d=st.duo,phrase=isPhrase(w),names={whole:phrase?'عبارة كاملة':'كلمة كاملة',part:phrase?'مع حروف متصلة':'جزء من كلمة',root:w.root&&'الجذر '+w.root.name,lemma:w.lemma&&'المدخل '+w.lemma.name};
  const total=(how,tense='',feature='')=>{const as={...w,as:how,tense,feature},x=d&&swapTerm(d,k,as);return list.reduce((n,s)=>n+(d?countOf(s,x,st):matches(s,pick(as),st)),0)};
  const r=w[w.as],kept=t=>w.feature&&only(r,t,w.feature).n?w.feature:'';
  for(const how of HOW){const b=id(how),x=w[how];b.hidden=!x;if(!x)continue;
    b.textContent=names[how]+': '+(d?ayahs(total(how)):fmt(total(how)));b.disabled=!x.n;b.setAttribute('aria-pressed',w.as===how)}
  /* «ر ح م» لا تُعد إلا جذرًا */
  id('ways').hidden=isRoot(w)&&isSpaced(w.q)||!w.part.n&&!w.root&&!w.lemma;
  const some=sortable(w);id('sorts').hidden=!some;
  if(some)for(const b of sortKeys[k]){
    const t=b.dataset.tense;b.hidden=!!t&&!only(w[w.as],t).n;if(b.hidden)continue;
    const n=total(w.as,t,kept(t));b.textContent=(t?SORTS.get(t).button:'الكل')+': '+(d?ayahs(n):fmt(n));b.setAttribute('aria-pressed',w.tense===t);
  }
  /* الشخص والجنس والعدد بعد اختيار النوع. تظهر المجموعة إذا قصر أحد اختياراتها النتيجة في القرآن كله، أو كان فيها اختيار،
     ويظهر منها ما ورد. والعدد على الزر المختار عدد النتيجة نفسها */
  const can=(isRoot(w)||!isPhrase(w))&&r.n>0;let shown=false;
  featureKeys[k].forEach((buttons,g)=>{
    const base=can?only(r,w.tense,withFeature(w.feature,g,'')).n:0;let some=false;
    for(const b of buttons){
      const on=w.feature.includes(b.dataset.code),f=on?w.feature:withFeature(w.feature,g,b.dataset.code),all=can?only(r,w.tense,f).n:0;
      b.hidden=!all;if(on||all&&all<base)some=true;if(b.hidden)continue;
      const n=total(w.as,w.tense,f);b.textContent=FEATURES[g].values.find(v=>v.code===b.dataset.code).button+': '+(d?ayahs(n):fmt(n));b.setAttribute('aria-pressed',on);
    }
    buttons[0].parentNode.hidden=!some;shown||=some;
  });
  id('features').hidden=!shown;
  id('shapes').textContent=shapesNow(w,k);
  const note=id('note');
  note.textContent=notes(w,t.how,t.tense,t.feature);
  if(w.alternative&&w.as==='whole'){
    const other={...w,whole:w.alternative};
    const candidate=d?swapTerm(d,k,other):other;
    const n=list.reduce((sum,s)=>sum+countOf(s,candidate,st),0);
    const b=el('button','as-text','جرّب المطابقة المرنة ('+(d?ayahs(n):times(n))+')');
    b.type='button';
    b.onclick=()=>{id('mode').value='flexible';id('mode').onchange();id('mode').focus({preventScroll:true})};
    note.append(' ',b);
  }
  /* جذور أو مداخل أخرى للحروف المكتوبة. والمدخل يُكتب بحركاته فلا يلتبس بغيره */
  const lemma=isLemma(w),kin=isRoot(w)?w.root.kin:lemma?w.lemma.kin:[];
  id('kin').hidden=!kin.length;
  id('kin').replaceChildren(lemma?kin.length>1?'مداخل أخرى لهذه الحروف: ':'مدخل آخر لهذه الحروف: ':kin.length>1?'جذور أخرى لهذه الحروف: ':'جذر آخر لهذه الحروف: ',...kin.flatMap((name,i)=>{
    const b=el('button','as-text',name);b.type='button';b.onclick=()=>{$(k?'also':'word').value=lemma?name:[...name].join(' ');if(lemma)t.how='lemma';(k?add:ask)()};return i?['، ',b]:[b]}),'.');
  const top=formsNow(w,k),more=top.length-12,show=all=>{
    id('forms').textContent=(analysed(w)?w.tense?'كتابات '+{noun:'الاسم',verb:'الفعل',particle:'الحرف'}[SORTS.get(w.tense).sort]:isRoot(w)?'كلمات الجذر':'كلمات المدخل':'الكلمات المطابقة')+(d?' في هذه الآيات: ':': ')+(all?top:top.slice(0,12)).map(([f,n])=>f+' ('+fmt(n)+')').join('، ');
    if(all||more<=0)return id('forms').append('.');
    const b=el('button','as-text',say(more,'كتابة أخرى','كتابتان أخريان','كتابات أخرى','كتابة أخرى'));b.type='button';b.onclick=()=>show(true);id('forms').append('، و',b,'.');
  };
  if(top.length>1||top.length&&top[0][0]!==w.q)show(false);else id('forms').textContent='';
}
/* كل كتابة من الكلمات المظللة للطرف k وعدد مراتها، من الأكثر إلى الأقل */
export function formsNow(w,k){
  const forms=new Map(),text=load(pick(w).level.src);
  for(const h of st.hits){const line=text[h.s.n-1].parts[h.i].t,t=(pick(w).level.marks?line:bare(line)).split(' ');for(const [a,b] of h.by?h.by[k]:h.at){const f=t.slice(a,b).join(' ');forms.set(f,(forms.get(f)||0)+1)}}
  return [...forms].sort((a,b)=>b[1]-a[1]);
}
/* أوزان الأفعال المعروضة، فلا يختلط «عَلِمَ» و«عَلَّمَ» وكتابتهما واحدة. والمبني للمجهول داخل في العدد */
export function shapesNow(w,k){
  if(!w.tense||SORTS.get(w.tense).sort!=='verb')return '';
  const shapes=new Map();let passive=0;
  for(const h of st.hits)for(const [a,b] of inSimple(h.by?h.by[k]:h.at,pick(w).level.src,h.s.n-1,h.i)){
    let i=a;while(i<b-1&&!verbAt(h.s.n-1,h.i,i))i++;
    const v=verbAt(h.s.n-1,h.i,i),name=shapeOf(v.form,roots().names[roots().at[h.s.n-1][h.i][i]]);shapes.set(name,(shapes.get(name)||0)+1);passive+=v.passive}
  if(!shapes.size)return '';
  return 'أوزان الفعل: '+[...shapes].sort((a,b)=>b[1]-a[1]).map(([name,n])=>name+' ('+fmt(n)+')').join('، ')+'.'+(passive?' المبني للمجهول منها: '+fmt(passive)+'.':'');
}
