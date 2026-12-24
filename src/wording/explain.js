import {fmt,say,ayahs,verses,share,listed} from './numbers.js';
import {SPELLING_NAMES} from './names.js';

/* نصوص نافذة «كيف حُسب هذا الرقم؟»: أسماء الصفوف، ثم ما يُكتب في كل صف */
export const rulesPage='https://github.com/MohamedSalah-13/quran-statistics/blob/main/METHODOLOGY.ar.md';
export const rulesLink=version=>'منهجية العد، الإصدار '+version;
export const unitRow='وحدة العد';
export const matchRow='المطابقة';
export const sortRow='النوع';
export const featureRow='الشخص والجنس والعدد';
export const writingRow='الكتابة والتشكيل';
export const modeRow='مطابقة الكتابة';
export const vowelRow='التشكيل';
export const scopeRow='النطاق';
export const spellingRow='الرسم';
export const hamzaRow='الهمزة';
export const basmalaRow='البسملة';
export const shareRow='النسبة';
export const rivalRow='المقارنة';
export const sourceRow='المصدر';
export const rulesRow='القواعد كاملة';

/* ما يُعد */
export const letterUnit='الحرف المكتوب.';
export const phraseUnit='موضع العبارة.';
export const wordUnit='الكلمة، وهي ما بين مسافتين في النص الإملائي.';
export const verseUnit=rule=>'الآية، لا عدد المرات. '+rule+'.';
export const orderNote='الترتيب: يكفي أن يسبق موضعٌ للسابقة موضعًا للاحقة في الآية، ولو وردت اللاحقة قبله أيضًا.';
export const gapsNote='المسافة: عدد الكلمات الفاصلة بين الموضعين في الآية نفسها، بتقسيم النص الإملائي مهما كان الرسم المعروض. وتُحسب للعبارة من طرفها الأقرب.';
export const shadeNote='المظلل في كل آية هو المواضع التي تحقق ذلك وحدها.';
/* اسم الكلمة بعد علاقتها بالأولى */
export const joinedName=(op,name)=>(op==='or'?'أو ':op==='not'?'بدون ':'')+name;

/* المطابقة */
export const everyLetter=name=>'كل موضع فيه '+name+'. الحرف المشدد حرف واحد، ولا تُعد الحركات ولا الحروف الصغيرة مثل الألف الخنجرية.';
export const everyOfRoot=name=>'كل كلمة ينسبها المصدر إلى الجذر «'+name+'»، مهما اتصل بها من حروف وضمائر. رد الكلمة إلى جذرها اجتهاد لغوي.';
export const everyOfLemma=name=>'كل كلمة ينسبها المصدر إلى المدخل المعجمي «'+name+'»، مهما اختلفت صيغتها واتصل بها من حروف وضمائر. رد الكلمة إلى مدخلها اجتهاد لغوي.';
export const everyPhrase=part=>'كل موضع وردت فيه هذه الكلمات متتالية في آية واحدة'+(part?'، ولو اتصلت بأولها أو آخرها حروف أخرى.':'.');
export const everyPart=q=>'كل كلمة تحتوي على «'+q+'». تُعد الكلمة مرة واحدة ولو تكرر فيها هذا الجزء.';
export const everyWhole=q=>'كل كلمة تطابق «'+q+'» من أولها إلى آخرها. لا تدخل الكلمة إذا اتصل بها حرف آخر، مثل الواو أو الباء أو الضمير.';
/* sort من SORTS. verb: الاختيار من الأفعال، وtag: بصيغة واحدة منها */
export const sortNote=(sort,verb,tag)=>({noun:'الأسماء وحدها',all:'الأفعال وحدها',past:'الأفعال الماضية وحدها',present:'الأفعال المضارعة وحدها',command:'أفعال الأمر وحدها',particle:'الحروف وحدها'})[sort]+
  '، حسب أصل الكلمة دون ما اتصل به. '+(verb?'وسمها المصدر أفعالًا'+(tag?'، والمقصود صيغة الفعل لا زمن المعنى.':'.'):'التقسيم من وسوم المصدر ومن قاعدة في المنهجية لم يراجعها متخصص بعد.');
export const featureNote=features=>'المواضع التي وسم المصدر أصلها: '+features+'، دون ما اتصل به من ضمائر. لا يُستنتج ما لم يوسم، فالاسم الموسوم بالجنس وحده لا يُعد مفردًا ولا مثنى ولا جمعًا.';
export const writingNote=root=>'لا أثر لهما، '+(root?'فالجذر':'فالمدخل')+' من ملف التحليل لا من حروف الكلمة.';
export const triedAll='جُرّب الرسم الإملائي ثم العثماني ثم المطابقة المرنة، ولم ترد.';
export const notWritten='لم ترد بهذه الكتابة.';
export const matchedAs=(src,dagger)=>'طابقت حروفها النص '+SPELLING_NAMES[src]+' كما كُتبت'+(dagger?'، ومعها الألف الخنجرية.':'.');
export const vowelsNote='لا أثر له. الكلمات المتشابهة في حروفها تُعد معًا وإن اختلف معناها.';

/* النطاق والرسم والبسملة */
export const scopeNote=(scope,names,n,v)=>scope+(names.length?' ('+listed(names)+')':'')+': '+say(n,'سورة واحدة','سورتان','سور','سورة')+'، و'+ayahs(v)+'.';
export const juzNote='تُعد آيات الجزء وحدها، ولو وقع جزء من السورة خارجه.';
export const placeNote='مكان النزول على التقسيم المشهور: 86 سورة مكية و28 مدنية.';
export const spellingNote=(kind,word)=>SPELLING_NAMES[kind]+'. '+(word?'هو للعرض فقط، ولا يتغير العدد بتبديله.':'يتبع عدد الحروف الرسم المعروض، فقد يختلف في الرسم '+SPELLING_NAMES[kind==='simple'?'uthmani':'simple']+'.');
export const basmalasIn=n=>n?' منها في هذا العدد: '+fmt(n)+'.':' لم تُضف شيئًا إلى هذا العدد.';
export const basmalasOut='غير محتسبة في أوائل السور. أما بسملة الفاتحة فآية منها، وتُعد مع آياتها.';

/* النسبة والمقارنة والمصدر */
const part=(n,of,all)=>fmt(n)+' من '+all+'، أي '+share(n,of)+'.';
export const ofWords=(n,of)=>'من الكلمات: '+part(n,of,say(of,'كلمة واحدة','كلمتين','كلمات','كلمة'))+' المقام كل كلمات النطاق في النص الإملائي، مع الأدوات والضمائر.';
export const ofLetters=(n,of)=>'من الحروف: '+part(n,of,say(of,'حرف واحد','حرفين','أحرف','حرفًا'))+' المقام كل حروف النطاق بالرسم نفسه.';
export const ofVerses=(n,of)=>'من الآيات: '+part(n,of,verses(of));
export const rivalNote=(name,sum)=>name+': '+sum+'. تُحسب في النطاق نفسه، ولا تدخل في العدد أعلاه.';
export const rivalMode=rule=>modeRow+': '+rule;
export const textSource=kinds=>'نص مشروع تنزيل (Tanzil) '+kinds.map(kind=>SPELLING_NAMES[kind]).join(' و')+'، النسخة 1.1.';
export const corpusSource='التحليل الصرفي من Quranic Arabic Corpus، الإصدار 0.4.';
