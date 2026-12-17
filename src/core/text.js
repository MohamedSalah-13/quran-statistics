const NAMES='الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبأ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبأ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس'.split(',');
const MADANI=new Set([2,3,4,5,8,9,13,22,24,33,47,48,49,55,57,58,59,60,61,62,63,64,65,66,76,98,99,110]);
/* أول كل جزء: [السورة، الآية]، والأخير حد النهاية */
const JUZ=[[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1],[115,1]].map(([s,a])=>s*1000+a);
const LETTERS='ا الألف,ب الباء,ت التاء,ث الثاء,ج الجيم,ح الحاء,خ الخاء,د الدال,ذ الذال,ر الراء,ز الزاي,س السين,ش الشين,ص الصاد,ض الضاد,ط الطاء,ظ الظاء,ع العين,غ الغين,ف الفاء,ق القاف,ك الكاف,ل اللام,م الميم,ن النون,ه الهاء,و الواو,ي الياء,ة التاء المربوطة,ى الألف المقصورة,ء الهمزة'.split(',').map(x=>({c:x[0],name:x.slice(2)}));
const JOINED={'ا':'اأإآ','و':'وؤ','ي':'يئ'}, SPLIT={'ء':'ءأإآؤئ'};
const BASE=0x621, SPAN=0x64a-BASE+1, PAGE=60, NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id);
const isLetter=c=>c>=0x621&&c<=0x63a||c>=0x641&&c<=0x64a;
const isMark=ch=>/\p{M}/u.test(ch);
const fmt=n=>n.toLocaleString('en-US');
const pct=x=>(x<10?Math.round(x*100)/100:Math.round(x*10)/10)+'%';
const rules=new Intl.PluralRules('ar');
const say=(n,one,two,few,many)=>{const r=rules.select(n);return r==='one'?one:r==='two'?two:fmt(n)+' '+(r==='few'?few:many)};
const times=n=>say(n,'مرة واحدة','مرتان','مرات','مرة');
const verses=n=>say(n,'آية واحدة','آيتين','آيات','آية');
const ayahs=n=>say(n,'آية واحدة','آيتان','آيات','آية');
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};

/* نص بطول الآية نفسه: في موضع كل حرف محسوب الحرفُ الذي يُعد به، وفي غيره مسافة */
const VOWELS=/[\u064b-\u0652]/;
function isYaa(t,i){
  let after='',before='';
  for(let j=i+1;j<t.length&&isMark(t[j]);j++)after+=t[j];
  for(let j=i-1;j>=0&&isMark(t[j]);j--)before+=t[j];
  return VOWELS.test(after)||!after.includes('\u0670')&&!/[\u064e\u064b]/.test(before);
}
function classify(t,uthmani){
  let k='';
  for(let i=0;i<t.length;i++){
    const c=t[i];
    k+=c==='ٱ'?'ا':c==='\u0654'?'ء':c==='ى'&&uthmani&&isYaa(t,i)?'ي':isLetter(c.charCodeAt(0))?c:' ';
  }
  return k;
}
/* كل سورة: قائمة مقاطع {a: رقم الآية، 0 للبسملة الافتتاحية، t: النص، k: حروفه المحسوبة} مع جدول أعداد الحروف */
const tally=(k,into)=>{for(let i=0;i<k.length;i++)if(k[i]!==' ')into[k.charCodeAt(i)-BASE]++};
const parsed={};
function load(kind){
  if(parsed[kind])return parsed[kind];
  const out=NAMES.map((name,i)=>({n:i+1,name,parts:[],aya:new Uint32Array(SPAN),bas:new Uint32Array(SPAN),verses:0}));
  const add=(s,a,t)=>{const k=classify(t,kind==='uthmani');s.parts.push({a,t,k,o:s.n*1000+(a||1)});tally(k,a?s.aya:s.bas)};
  $('text-'+kind).textContent.split('\n').forEach(line=>{
    const m=/^(\d+)\|(\d+)\|(.+)$/.exec(line);if(!m)return;
    const s=out[m[1]-1],a=+m[2];let t=m[3];
    if(a===1&&s.n!==1&&s.n!==9){const w=t.split(' ');add(s,0,w.slice(0,4).join(' '));t=w.slice(4).join(' ')}
    add(s,a,t);s.verses++;
  });
  return parsed[kind]=out;
}
let kind='simple',surahs=load(kind);
