/* البحث عن كلمة: تُجرب الكتابة كما هي أولًا، ثم كتابات أقرب فأقرب حتى ترد الكلمة */
const exact=t=>t.replace(/\u0654/g,'ء').replace(/[\u0640\u06e5\u06e6]|(?!\u0670)\p{M}/gu,'').replace(/ٱ/g,'ا');
const bare=t=>exact(t).replace(/\u0670/g,'');
const loose=t=>bare(t).replace(/[أإآ]/g,'ا').replace(/ؤ/g,'و').replace(/[ئى]/g,'ي').replace(/ة/g,'ه');
const spoken=t=>loose(exact(t).replace(/\u0670/g,'ا'));
// مصدر المطابقة مستقل عن رسم العرض. لا تُدمج نتائج الرسمين كيلا تتكرر المواضع.
const MODES=new Map([
  ['auto','تلقائية'],
  ['exact','دقيقة بالإملائي'],
  ['uthmani','دقيقة بالعثماني'],
  ['flexible','مرنة بالإملائي'],
  ['marked','بالحركات المكتوبة'],
  ['vocalized','بالتشكيل الكامل']
]);
const SIMPLE={src:'simple',key:bare,note:''};
const UTHMANI={src:'uthmani',key:bare,note:'المطابقة في النص العثماني.'};
const FLEX={src:'simple',key:loose,note:'المطابقة المرنة تجمع أ، إ، آ مع ا، وؤ مع و، وئ وى مع ي، وة مع ه.'};
const SPOKEN={...FLEX,key:spoken,note:'حُسبت الألف الخنجرية ألفًا. '+FLEX.note};
function levelsFor(q,mode){
  const dagger=q.includes('\u0670');
  const simple=dagger?{...SIMPLE,key:exact}:SIMPLE;
  const uthmani=dagger?{...UTHMANI,key:exact}:UTHMANI;
  if(mode==='marked'||mode==='vocalized'){
    const rule=mode==='marked'?'تُلزم الحركات المكتوبة فقط.':'يلزم تطابق كل الحركات، حتى في آخر الكلمة.';
    return [simple,uthmani].map(level=>({...level,marks:mode,note:rule+' '+level.note}));
  }
  if(mode==='exact')return [simple];
  if(mode==='uthmani')return [uthmani];
  if(mode==='flexible')return [FLEX];
  return [...(dagger?[simple,uthmani]:[]),SIMPLE,UTHMANI,FLEX,SPOKEN];
}
/* الرقم ٢ ملتصقًا بآخر الكلمة يدل على المدخل الثاني من مدخلين بحروف واحدة وحركات واحدة، مثل «صَٰلِح٢» علمًا */
const clean=t=>{
  const n=t.normalize('NFC').replace(/ی/g,'ي').replace(/ک/g,'ك'),second=/[\u0621-\u065f\u0670\u0671\u06d6-\u06ed][2٢۲]\s*$/.test(n);
  const q=n.replace(/[^\u0621-\u065f\u0670\u0671\u06d6-\u06ed]+/g,' ').split(' ').filter(w=>bare(w)).join(' ');
  return q&&second?q+'٢':q;
};
function lines({src,key}){
  return key[src]||(key[src]=load(src).map(s=>s.parts.map(p=>' '+key(p.t)+' ')));
}
// تقارن الحركات على الحرف نفسه بعد توحيد ترتيب الشدّة والحركة.
// تتضمن المواضع فراغات الكلمات، وتستبعد علامات الوقف والزخارف مثل مفتاح البحث.
function vowelsByLetter(text,key){
  const marks=[];
  for(const c of text.normalize('NFC')){
    if(VOWELS.test(c)){
      if(marks.length)marks[marks.length-1]+=c;
    }else if(key(c))marks.push('');
  }
  return marks;
}
function sameVowels(pattern,actual,at,full){
  return pattern.every((v,i)=>full?v===actual[at+i]:[...v].every(c=>actual[at+i]?.includes(c)));
}
/* لكل سورة ولكل مقطع منها: مواضع المطابقة بأرقام الكلمات [من، إلى] */
function scan(level,q,whole){
  const k=level.key(q),len=k.split(' ').length,pat=whole?' '+k+' ':k;let n=0;
  const marks=level.marks&&vowelsByLetter(q,level.key);
  const found=lines(level).map((list,s)=>list.map((line,index)=>{
    let actual;
    const out=[];let i=line.indexOf(pat),from=0,w=-1;
    for(;i>=0;i=line.indexOf(pat,i+1)){
      const at=whole?i+1:i;for(;from<at;from++)if(line[from]===' ')w++;
      if(marks){
        actual??=vowelsByLetter(load(level.src)[s].parts[index].t,level.key);
        if(!sameVowels(marks,actual,at-1,level.marks==='vocalized'))continue;
      }
      if(!out.length||out[out.length-1][0]!==w)out.push([w,w+len]);
    }
    n+=out.length;return out;
  }));
  return {level,found,n};
}
/* how: طريقة المطابقة whole أو part أو root أو lemma، وmode من MODES، وtense من SORTS، وfeature رموز من FEATURES */
function search(text,how='whole',mode='auto',tense='',feature=''){
  const q=clean(text);if(!q)return null;
  const levels=levelsFor(q,mode);
  const first=whole=>{let r;for(const l of levels)if((r=scan(l,q,whole)).n)break;return r};
  const whole=first(true),part=whole.n?scan(whole.level,q,false):first(false);
  // عند تنافس العثماني والمرن (مثل «صلوة») نعرض البديل منفصلًا.
  let alternative=null;
  if(mode==='auto'&&whole.n&&whole.level.src==='uthmani'){
    const other=scan(FLEX,q,true);
    if(other.n&&other.n!==whole.n)alternative=other;
  }
  return suit({q,mode,whole,part,alternative,root:rootFor(q,whole,part),lemma:lemmaFor(q,whole,part)},how,tense,feature);
}
// في الوضع اليدوي تبقى «كلمة كاملة» على اختيار المستخدم حتى إن كان العدد صفرًا.
// يُترك النوع إذا لم ترد به الكلمة، أو كانت كل مواضعها من نوع واحد فلا يُعرض اختيار.
// ويُترك الشخص والجنس والعدد إذا لم يرد بها شيء من النتيجة بعد اختيار النوع، ولا يكونان لعبارة.
function suit(w,how,tense,feature){
  if(w.root&&isSpaced(bare(w.q)))w.as='root';
  else if(w.mode!=='auto')w.as=w[how]?how:'whole';
  else w.as=[how,'whole','part','root','lemma'].find(k=>w[k]&&w[k].n)||'whole';
  const r=w[w.as];
  w.tense=tense&&r.n&&(isRoot(w)||sortable(w))&&only(r,tense).n?tense:'';
  w.feature=feature&&r.n&&(isRoot(w)||!isPhrase(w))&&only(r,w.tense,feature).n?feature:'';
  return w;
}
const pick=w=>w.tense||w.feature?only(w[w.as],w.tense,w.feature):w[w.as];
