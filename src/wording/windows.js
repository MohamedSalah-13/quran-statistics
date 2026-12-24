import {times,ayahs,fmt,say} from './numbers.js';
import {SPELLING_NAMES} from './names.js';
import {gapText} from './labels.js';
export {profileTitle,compareTitle,rareTitle,savedTitle,readingTitle,countingTitle,copyLink,withTools,zoomIn,theSurahs,theVerses,theWords,theLetters,theRoots,theCount} from './page.js';
export {copied,anyGap,showItsVerses,noRoot} from './results.js';

/* نصوص النوافذ: السورة والمقارنة والفريدة، وصفحة الجذر والكلمة، وما يجتمع مع النتيجة، وكل موضع في سطر، والمفضلة، والقراءة */

/* ما يتكرر فيها */
export const distributionTitle='توزيع النتائج على السور';
export const theSurah='السورة';
export const theVerse='الآية';
export const theWord='الكلمة';
export const theRoot='الجذر';
export const thePlaces='المواضع';
export const measure='المقياس';
export const differentWords='الكلمات المختلفة';
export const differentRoots='الجذور المختلفة';
export const perThousand='لكل ألف كلمة';
export const vocabularyUnit='نوع المفردات';
export const linkLabel='رابط الإحصائيات';
export const moreRows='عرض المزيد';
export const searchList='ابحث في القائمة';
export const shownOf=(n,of)=>'عرض '+fmt(n)+' من '+fmt(of);
export const noResults='لا توجد نتائج.';
const basmalaNote=basmala=>(basmala?'مع':'دون')+' البسملات الافتتاحية';

/* إحصائيات السورة */
export const surahsNote=(kind,basmala)=>'السور كاملة · الحروف بالرسم '+SPELLING_NAMES[kind]+' · الكلمات بالإملائي دون تشكيل · '+basmalaNote(basmala);
export const previous='السابقة';
export const following='التالية';
export const surahHeading=(name,place)=>'سورة '+name+' · '+place;
export const ownWords='الكلمات الحصرية';
export const wordsPerVerse='متوسط الكلمات للآية';
export const lettersPerVerse='متوسط الحروف للآية';
export const surahResults='عرض نتائج البحث في السورة';
export const compareSurah='قارن بسورة أخرى';
export const verseLengths='أطوال الآيات';
export const lengthsNote='تُستبعد البسملة الافتتاحية من المتوسطات وأطوال الآيات. عند التساوي تظهر أول آية.';
export const mostWords='الأطول بالكلمات';
export const fewestWords='الأقصر بالكلمات';
export const mostLetters='الأطول بالحروف';
export const fewestLetters='الأقصر بالحروف';
export const lengthLine=(title,a,words,letters)=>title+' · آية '+a+' · '+words+' كلمة · '+letters+' حرفًا';
export const topWords='أكثر الكلمات ورودًا';
export const topRoots='أكثر الجذور ورودًا';
export const firstWords='أكثر بدايات الآيات';
export const lastWords='أكثر خواتيم الآيات';
export const lettersHeading='توزيع الحروف';
export const ownWordsHeading='الكلمات التي اختصت بها السورة';

/* الكلمات والجذور الفريدة */
export const someWords='كلمات';
export const someRoots='جذور';
export const repetition='التكرار';
export const once='مرة واحدة';
export const twice='مرتان';
export const exclusive='حصرية في النطاق';
export const rareNote='حسب كتابة الإملائي دون تشكيل. اضغط لعرض الآيات ضمن النطاق نفسه.';

/* مقارنة سورتين */
export const firstSurah='السورة الأولى';
export const secondSurah='السورة الثانية';
export const withSurah='مع';
export const revelation='النزول';
export const wordsOfVerse='متوسط كلمات الآية';
export const wordsAlone='كلمات تنفرد بها عن الأخرى';
export const rootsAlone='جذور تنفرد بها عن الأخرى';
export const compareGroup='المجموعة';
export const shared='المشتركة';
export const onlyIn=name=>name+' فقط';
export const measureUnit='وحدة القياس';
export const compareNote=(first,second)=>'ترتيب العددين من اليمين: '+first+' ثم '+second+'. اضغط لعرض الآيات.';
export const twoCounts=(x,y)=>x+' ‏/‏ '+y;

/* صفحة الجذر أو الكلمة */
export const termTitle=(root,name)=>(root?'صفحة الجذر «':'صفحة كلمة «')+name+'»';
export const termNote=basmala=>'القرآن كله · الكتابة بالإملائي · '+basmalaNote(basmala)+(basmala?'، ولا تدخل في عدد الآيات':'');
export const differentForms='الكتابات المختلفة';
export const vowelForms='صور التشكيل';
export const itsRoots=many=>many?'جذورها':'جذرها';
export const timesWithoutRoot=n=>times(n)+' بلا جذر في المصدر.';
export const firstAndLast='أول موضع وآخر موضع بترتيب المصحف';
export const onlyPlace='الموضع الوحيد في الآيات';
export const firstPlace='الأول';
export const lastPlace='الأخير';
export const placesHeading='المكي والمدني';
export const makkiSurahs='السور المكية';
export const madaniSurahs='السور المدنية';
export const surahsWithIt=root=>'السور التي '+(root?'ورد':'وردت')+' فيها';
export const outOf=(n,all)=>n+' من '+all;
export const theSort='النوع';
export const taggedSort='النوع كما وسمه المصدر';
export const placesCount='عدد المواضع';
export const rootForms='كتابات الجذر';
export const rootFormsNote='دون تشكيل، ومع ما اتصل بالكلمة. اضغط على كتابة لفتح صفحتها.';
export const vowelFormsNote='كما كُتبت في الإملائي حتى آخر الكلمة. قد تختلف صورتان بشدة الإدغام في أولهما، مثل «مَا» و«مَّا». اضغط على صورة لعرض آياتها.';
export const termSurahsNote='من الأكثر إلى الأقل. اضغط على سورة لعرض آياتها فيها.';

/* ما يجتمع مع النتيجة. name اسمها، وorder: first لما بعدها وsecond لما قبلها، وgap -1 لأي مسافة */
export const companyTitle=name=>'ما يجتمع مع '+name;
export const companyUnit='الجذور أو الكلمات';
export const companySide='الموضع من الآية';
export const anySide='في أي موضع من الآية';
export const afterIt=name=>'بعد '+name;
export const beforeIt=name=>'قبل '+name;
export const theGap='المسافة';
export const companyHeading=(name,verses,scope)=>name+': '+(verses?ayahs(verses):'لا آية')+' في '+scope;
export function companyNote(name,root,order,gap){
  const where=(order?order==='first'?afterIt(name):beforeIt(name):'مع '+name+(gap<0?' في الآية نفسها':''))+(gap<0?'':gap?'، و'+gapText(gap):'، بلا كلمة بينهما');
  return (root?'جذور الكلمات التي وردت ':'الكلمات التي وردت ')+where+'، بتقسيم النص الإملائي. «الآيات» عدد الآيات التي اجتمعا فيها، و«المواضع» عدد مرات '+(root?'كلمات الجذر':'الكلمة')+' فيها. '+
    (root?'لا تدخل الكلمات التي لا جذر لها. ':'الكلمة بكتابتها الكاملة دون تشكيل، مع ما اتصل بها. ')+'تُعد الآيات وحدها دون البسملات الافتتاحية. اضغط على '+(root?'جذر':'كلمة')+' لعرض الآيات التي اجتمعا فيها.';
}
export const emptyList='لا شيء في القائمة';

/* كل موضع في سطر. sort: before أو after، أو فارغ لترتيب المصحف */
const places=n=>say(n,'موضع واحد','موضعان','مواضع','موضعًا');
export const linesTitle=name=>'كل موضع في سطر: '+name;
export const linesOrder='ترتيب السطور';
export const inOrder='بترتيب المصحف';
export const byWordBefore='بالكلمة التي قبله';
export const byWordAfter='بالكلمة التي بعده';
export const linesHeading=(name,n,scope)=>name+': '+places(n)+' في '+scope;
export const linesNote=(kind,sort,bas)=>'ما قبل كل موضع وما بعده من الآية نفسها بالرسم '+SPELLING_NAMES[kind]+'. '+
  (sort?'تُرتب السطور بالكلمات التي '+(sort==='after'?'تليه':'تسبقه')+'، الأقرب فالأقرب، بكتابتها الكاملة في الإملائي دون تشكيل. وعند التساوي يبقى ترتيب المصحف. ':'')+
  (bas?'منها '+places(bas)+' في البسملة أول السور، لأن احتسابها مفعّل. ':'')+'اضغط على اسم السورة لعرض الآية كاملة.';
export const wordsBefore='قبله';
export const itself='اللفظ';
export const wordsAfter='بعده';
export const placeIn=(surah,a)=>a?surah+' '+a:'بسملة '+surah;

/* المفضلة والسجل */
export const savedNote='هذه البيانات محفوظة في متصفحك فقط.';
export const noStorage='التخزين غير متاح. تبقى النتائج حتى إغلاق الصفحة.';
export const storageNotice='الحفظ مؤقت في هذه الصفحة فقط.';
export const addFavorite='☆ حفظ في المفضلة';
export const dropFavorite='★ إزالة من المفضلة';
export const favorites='المفضلة';
export const searchHistory='سجل البحث';
export const rememberSearches=' حفظ آخر 30 بحثًا';
export const clearHistory='مسح السجل';
export const noHistory='لا توجد عمليات بحث مسجلة.';
export const noFavorites='اضغط «حفظ في المفضلة» تحت النتيجة لإضافتها هنا.';
export const drop='إزالة';
export const dropOf=title=>'إزالة '+title;

/* إعدادات القراءة، وتوزيع النتائج على السور */
export const theme='المظهر';
export const themeAuto='حسب الجهاز';
export const themeLight='فاتح';
export const themeDark='داكن';
export const verseSize='حجم خط الآيات';
export const verseFont='خط الآيات';
export const sizeAuto='تلقائي';
export const pixels=n=>n+' بكسل';
export const readingNote='تُحفظ إعدادات القراءة في هذا المتصفح.';
export const zoomOut='تصغير الرسم';
export const surahsOrder='ترتيب السور';
export const mushafOrder='ترتيب المصحف';
export const mostFirst='الأكثر أولًا';
export const leastFirst='الأقل أولًا';
export const mostInOther='الأكثر في المقارنة';
export const distributionNote='تظهر السور المتاحة ضمن الجزء ومكان النزول. اضغط على اسم السورة لعرض نتائجها.';
