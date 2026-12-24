import {times,verses,ayahs,say,fmt,pct,share,comma,listed} from './numbers.js';
import {SPELLING_NAMES} from './names.js';
export {wholeQuran,change,close,copyLink,copyAddress,joinAnd,joinNot,dropWord} from './page.js';

/* نصوص الصفحة التي تتغير مع النتيجة: سطراها وأزرارها وخيارات الكلمة والرسم والآيات وبطاقة الكلمة.
   ما فيه قيمة دالة تأخذها جاهزة، فلا يحتاج من يترجمها إلى شيء من src/ui */

/* النتيجة. n عدد المرات وv عدد الآيات */
export const letterCount=(name,n)=>name+comma+(n?times(n):'لم يرد');
export const countIn=(n,v)=>times(n)+(v?' في '+verses(v):' في البسملة');
export const found=(who,n,v)=>who+': '+countIn(n,v);
export const notFound=(who,missing,scope)=>who+': '+missing+' في '+scope;
export const inScope=(scope,kind)=>'في '+scope+' بالرسم '+SPELLING_NAMES[kind];
export const letterShare=(part,ofVerses)=>'. يمثل '+pct(part)+' من الحروف، ويظهر في '+pct(ofVerses)+' من الآيات.';
/* kind: phrase لعبارة، وword لكلمة، وanalysed لكلمات جذر أو مدخل، وnarrowed لها بعد اختيار النوع */
export const wordShare=(kind,n,all,ofVerses)=>'. '+(kind==='phrase'?'تظهر في ':{word:'تمثل ',analysed:'كلماته تمثل ',narrowed:'مواضعه تمثل '}[kind]+share(n,all)+' من الكلمات، وتظهر في ')+pct(ofVerses)+' من الآيات.';
export const otherLetter='اختر حرفًا آخر، أو وسّع التصفية من القائمة.';
const widen='وسّع التصفية من القائمة، أو اختر القرآن كله.';
export const elsewhere=analysed=>(analysed?'ورد':'وردت')+' في مواضع أخرى من القرآن الكريم. '+widen;
export const checkWriting='تأكد من كتابتها، أو جرّب جزءًا منها.';
export const scopeButton=scope=>'النطاق: '+scope;

/* نتيجة أكثر من كلمة. both اسمها قطعًا، وbas عدد البسملات التي تحققت فيها، وليست آيات */
const basmalas=bas=>bas===1?'البسملة':'البسملة أول '+say(bas,'','سورتين','سور','سورة');
export const foundTogether=(both,v,bas)=>[...both,' في '+(v?verses(v)+(bas?'، وفي '+basmalas(bas):''):basmalas(bas))];
const limitName=(order,gap)=>order&&gap?'قيد الترتيب والمسافة':order?'قيد الترتيب':'قيد المسافة';
/* v آيات النطاق وof كل آياته، وwhole آيات القرآن كله إذا كان النطاق أضيق منه، وfree الآيات دون قيد الترتيب والمسافة إن وُجد */
export const togetherShare=({v,of,whole,order,gap,free})=>(!whole?'':v?'، من '+verses(whole)+' في القرآن كله':'، وفي القرآن كله '+ayahs(whole))+'.'+(v?' نسبتها من الآيات '+pct(v/of*100)+'.':'')+
  (free===undefined?'':' ودون '+limitName(order,gap)+' تجمعهما '+ayahs(free)+' في النطاق نفسه.');
export const noneTogether=(both,scope)=>['لا آية فيها ',...both,' في '+scope];
export const absent=(name,missing)=>name+' '+missing+' في القرآن الكريم.';
export const togetherElsewhere=(v,plain)=>'في القرآن كله '+ayahs(v)+(plain?' فيها الاثنتان':' تحقق ذلك')+'. '+widen;
export const togetherFree=(v,order,gap)=>'تجمعهما '+ayahs(v)+' في القرآن كله، لكن ليس مع '+limitName(order,gap)+'. '+(order&&gap?'غيّر الترتيب أو زد المسافة.':order?'غيّر الترتيب.':'زد المسافة.');
export const noneMeets='لا آية تحقق هذه الشروط معًا. احذف شرطًا أو غيّر طريقة مطابقة كلمة.';
export const neverTogether='وردت كل منهما، لكن ليس في آية واحدة.';
export const tryWider=' جرّب الجذر أو جزءًا من الكلمة.';

/* الأكثر ورودًا */
export const topTitle=scope=>'الأكثر ورودًا في '+scope;
export const showLess='عرض أقل';
export const showAll=n=>'عرض الكل ('+n+')';
export const showFirst=n=>'عرض أول '+n;
export const rankLabel=(root,name,n)=>(root?'الجذر ':'كلمة ')+name+comma+times(n);

/* اختيار النطاق، والروابط، ورسالة الملاحظات */
export const juzOption=(n,from,to)=>'الجزء '+n+': '+from+' – '+to;
export const copied='تم النسخ';
export const mailSubject='ملاحظة على صفحة حروف القرآن الكريم وكلماته';
export const mailResult='النتيجة المعروضة:';

/* خيارات الكلمة */
export const wayWhole='كلمة كاملة';
export const wayPart='جزء من كلمة';
export const phraseWhole='عبارة كاملة';
export const phrasePart='مع حروف متصلة';
export const wayRoot=name=>'الجذر '+name;
export const wayLemma=name=>'المدخل '+name;
export const everySort='الكل';
export const tryFlexible=count=>'جرّب المطابقة المرنة ('+count+')';
export const otherKin=(lemma,many)=>lemma?many?'مداخل أخرى لهذه الحروف: ':'مدخل آخر لهذه الحروف: ':many?'جذور أخرى لهذه الحروف: ':'جذر آخر لهذه الحروف: ';
/* what: قسم الكلمة بعد اختيار نوعها، أو root أو lemma، أو word لكلمة مكتوبة */
export const formsTitle=(what,together)=>({noun:'كتابات الاسم',verb:'كتابات الفعل',particle:'كتابات الحرف',root:'كلمات الجذر',lemma:'كلمات المدخل',word:'الكلمات المطابقة'})[what]+(together?' في هذه الآيات: ':': ');
export const formsAnd='، و';
export const moreForms=n=>say(n,'كتابة أخرى','كتابتان أخريان','كتابات أخرى','كتابة أخرى');
export const shapesLine=(shapes,passive)=>'أوزان الفعل: '+listed(shapes)+'.'+(passive?' المبني للمجهول منها: '+fmt(passive)+'.':'');
/* الترتيب والمسافة بين كلمتين */
export const anyOrder='بأي ترتيب';
export const before=(x,y)=>x+' قبل '+y;
export const anyGap='بأي مسافة';
/* الكلمة الثالثة فما بعدها. n ترتيبها */
const nth=n=>({3:'الثالثة',4:'الرابعة',5:'الخامسة'})[n];
export const rowName=n=>nth(n).replace('ال','')+':';
export const wordName=n=>'الكلمة '+nth(n);
export const joinOfWord=n=>'علاقة الكلمة '+nth(n)+' بالأولى';
export const wayOfWord=n=>'طريقة مطابقة الكلمة '+nth(n);
export const wordOrRoot='كلمة أو جذر';
export const joinOrFirst='أو بدلًا من الأولى';
export const anyRoot='الجذر';
export const anyLemma='المدخل المعجمي';

/* الرسم والمقارنة. الطرف الأول فوق الخط والثاني تحته */
export const legendLine=(name,part,above,sum)=>name+(part?' جزءًا من كلمة، ':' ')+(above?'فوق الخط':'تحت الخط')+': '+sum;
export const showVersesOf=name=>'عرض آيات '+name;
export const chartHint=first=>'اضغط على عمود لعرض آيات سورته وحدها. '+(first?'الأعداد بجانب أسماء السور، والآيات أدناه، تخص '+first+' فقط.':'الأعداد كلها مكتوبة بجانب أسماء السور في القائمة.');
/* what: verses لأكثر من كلمة، وwords لكلمة، وletters لحرف */
export const rateButton=what=>'النسبة من '+{verses:'آيات',words:'كلمات',letters:'حروف'}[what]+' السورة';
export const chartTitle=(name,other,inVerses)=>'توزيع '+(inVerses?'الآيات التي فيها ':'')+name+(other?' و'+other:'')+' على السور';
export const chartLabel=({first,second,most,secondMost})=>'أعمدة لكل سورة بترتيب المصحف'+(second?'، '+first+' فوق الخط و'+second+' تحته':'')+'.'+(most?' أعلى عدد '+(second?'فوق الخط ':'')+'في سورة '+most+'.':'')+(secondMost?' وأعلى عدد تحته في سورة '+secondMost+'.':'');
export const tipVerses=(v,part)=>ayahs(v)+comma+pct(part)+' من آياتها';
export const tipNoVerse=plain=>plain?'لا آية فيها الاثنتان':'لا آية تحقق ذلك';
export const tipTimes=(n,part,words)=>times(n)+comma+pct(part)+(words?' من كلماتها':' من حروفها');
export const tipNone=missing=>missing+' فيها';
export const tipOutside='خارج التصفية';

/* الآيات. رقم الآية فارغ للبسملة أول السورة */
export const verseName=a=>a?'الآية '+a:'البسملة';
export const verseMark=a=>a?'آية '+a:'البسملة';
export const verseOf=(a,surah)=>verseName(a)+' من سورة '+surah;
export const surahName=name=>'سورة '+name;
const ofVerses=(all,juz)=>' من '+fmt(all)+(juz?' في الجزء '+juz:'');
/* v آيات السورة التي في النتيجة وall كل آياتها، أو ما يقع منها في الجزء juz إن لم تكن كلها فيه */
export const surahVerses=(v,all,juz)=>v?ayahs(v)+ofVerses(all,juz):'في البسملة';
export const surahTimes=(n,v,all,juz)=>times(n)+(v?' في '+verses(v)+ofVerses(all,juz):' في البسملة');
export const showAround='السياق';
export const hideAround='إخفاء السياق';
export const surahStart='أول السورة';
export const surahEnd='آخر السورة';
export const versesBefore='آيات أخرى قبلها';
export const versesAfter='آيات أخرى بعدها';
export const aroundLabel=(text,verse)=>text+' من السياق حول '+verse;
export const quotation=(text,surah,a)=>'﴿'+text+'﴾\n['+(a?'سورة '+surah+': '+a:'البسملة، أول سورة '+surah)+']';
export const copyVerse='نسخ';
export const verseCopied='تم';
export const sendVerse='واتساب';
export const copyVerseOf=verse=>'نسخ '+verse;
export const copiedVerseOf=verse=>'نُسخت '+verse;
export const sendVerseOf=verse=>'واتساب، إرسال '+verse;
export const showMore=left=>'عرض المزيد (بقي '+fmt(left)+')';
export const orWord=' أو ';
export const andWord=' و';
export const bothColours=pair=>'اللونان معًا: كلمة تطابق '+(pair?'الاثنتين':'اللونين');

/* بطاقة الكلمة المضغوطة. unit: root أو lemma أو word */
export const cardLabel=text=>'الكلمة '+text;
export const kindLine=kind=>'نوعها: '+kind+'.';
export const cardName=(unit,name,sort)=>(sort?sort+' من ':'')+{root:'الجذر «',lemma:'المدخل «',word:'كلمة «'}[unit]+name+'»';
export const timesInScope=(n,scope)=>times(n)+' في '+scope;
export const timesInAll=n=>times(n)+' في القرآن كله';
export const showItsVerses=word=>word?'عرض آياتها':'عرض آياته';
export const pageButton=root=>root?'صفحة الجذر':'صفحة الكلمة';
export const shownNow='معروض الآن';
export const toolWithoutRoot='من الأدوات والضمائر، فلا جذر لها.';
export const noRoot='ليس لها جذر في المصدر.';
