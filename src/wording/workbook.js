import {comma} from './numbers.js';
import {joinedName} from './explain.js';
import {verseName} from './results.js';
export {theVerses,theSurahs,theSurah,theVerse,theWords} from './windows.js';

/* نصوص ملف Excel: أسماء أوراقه وأعمدته، وورقة «عن النتيجة». of ما يميز أعمدة كل كلمة إذا كثرت الكلمات، وهو فارغ لكلمة واحدة */
export const ofTerm=(op,name)=>comma+joinedName(op,name);
export const basmala=verseName();
export const aboutSheet='عن النتيجة';

/* ورقتا الآيات والسور. what ما تُنسب إليه النتيجة: verses أو words أو letters */
const NOUNS={verses:'آياتها',words:'كلماتها',letters:'حروفها'},inside=juz=>juz?' في الجزء '+juz:'';
export const surahNumber='رقم السورة';
export const timesColumn=(of='')=>'عدد المرات'+of;
export const matchedColumn=of=>'الكلمات المطابقة'+of;
export const verseText='نص الآية';
export const placeColumn='مكية أو مدنية';
export const togetherColumn=pair=>pair?'عدد الآيات التي فيها الكلمتان':'عدد الآيات التي تحققت فيها الشروط';
export const totalColumn=(what,juz)=>'مجموع '+NOUNS[what]+inside(juz);
export const shareColumn=what=>'النسبة من '+NOUNS[what];
export const versesColumn=written=>'عدد الآيات التي '+(written?'وردت':'ورد')+' فيها';
export const rivalTimes=name=>'عدد '+name;
export const rivalShare=name=>'نسبة '+name;
export const wordColumn=of=>'الكلمة'+of;

/* ورقة «عن النتيجة» */
export const resultRow='النتيجة';
export const scopeRow='النطاق';
export const spellingRow='الرسم';
export const matchRow=of=>'المطابقة'+of;
export const hamzaRow='الهمزة';
export const shapesRow=of=>'الأوزان'+of;
export const rivalRow='المقارنة مع';
export const rivalModeRow='مطابقة كتابة المقارنة';
export const ruleRow='طريقة العد';
export const basmalaRow='البسملة في أوائل السور';
export const linkRow='رابط النتيجة';
export const textRow='مصدر نص القرآن الكريم';
export const rootsRow='مصدر الجذور';
export const taggedName=name=>name+'، كما في مصدر الجذور';
export const everyRootWord=root=>'كل كلمات الجذر «'+root+'»';
export const everyLemmaWord=lemma=>'كل كلمات المدخل المعجمي «'+lemma+'»';
/* as نوع الكلمة أو شخصها وجنسها وعددها، إن اختيرت */
export const wordWay=(part,as)=>(part?'جزء من كلمة':'كلمة كاملة')+(as?as+' كما في مصدر الجذور':'');
export const rivalLine=(name,part,sum,note)=>name+(part?' جزءًا من كلمة':'')+': '+sum+'. أعدادها في آخر عمودين من ورقة «السور»'+(note?'. '+note:'');
export const gapsLine='. تُعد الكلمات الفاصلة بتقسيم النص الإملائي';
