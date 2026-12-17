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
  ['flexible','مرنة بالإملائي']
]);
const SIMPLE={src:'simple',key:bare,note:''};
const UTHMANI={src:'uthmani',key:bare,note:'المطابقة في النص العثماني.'};
const FLEX={src:'simple',key:loose,note:'المطابقة المرنة تجمع أ، إ، آ مع ا، وؤ مع و، وئ وى مع ي، وة مع ه.'};
const SPOKEN={...FLEX,key:spoken,note:'حُسبت الألف الخنجرية ألفًا. '+FLEX.note};
function levelsFor(q,mode){
  const dagger=q.includes('\u0670');
  const simple=dagger?{...SIMPLE,key:exact}:SIMPLE;
  const uthmani=dagger?{...UTHMANI,key:exact}:UTHMANI;
  if(mode==='exact')return [simple];
  if(mode==='uthmani')return [uthmani];
  if(mode==='flexible')return [FLEX];
  return [...(dagger?[simple,uthmani]:[]),SIMPLE,UTHMANI,FLEX,SPOKEN];
}
const clean=t=>t.normalize('NFC').replace(/ی/g,'ي').replace(/ک/g,'ك').replace(/[^\u0621-\u065f\u0670\u0671\u06d6-\u06ed]+/g,' ').split(' ').filter(w=>bare(w)).join(' ');
function lines({src,key}){
  return key[src]||(key[src]=load(src).map(s=>s.parts.map(p=>' '+key(p.t)+' ')));
}
/* لكل سورة ولكل مقطع منها: مواضع المطابقة بأرقام الكلمات [من، إلى] */
function scan(level,q,whole){
  const k=level.key(q),len=k.split(' ').length,pat=whole?' '+k+' ':k;let n=0;
  const found=lines(level).map(list=>list.map(line=>{
    const out=[];let i=line.indexOf(pat),from=0,w=-1;
    for(;i>=0;i=line.indexOf(pat,i+1)){
      const at=whole?i+1:i;for(;from<at;from++)if(line[from]===' ')w++;
      if(!out.length||out[out.length-1][0]!==w)out.push([w,w+len]);
    }
    n+=out.length;return out;
  }));
  return {level,found,n};
}
function search(text,how=st.how,mode='auto'){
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
  return suit({q,mode,whole,part,alternative,root:rootFor(q,whole,part)},how);
}
// في الوضع اليدوي تبقى «كلمة كاملة» على اختيار المستخدم حتى إن كان العدد صفرًا.
function suit(w,how=st.how){
  if(w.root&&isSpaced(bare(w.q)))w.as='root';
  else if(w.mode!=='auto')w.as=w[how]?how:'whole';
  else w.as=[how,'whole','part','root'].find(k=>w[k]&&w[k].n)||'whole';
  return w;
}
const pick=w=>w[w.as];
