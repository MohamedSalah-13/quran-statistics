import {LETTERS,load} from '../core/text.js';
import {pick} from '../core/morphology.js';
import {WHOLE} from '../core/statistics.js';
import {newTerm} from './terms.js';

/* حالة الصفحة: ما اختاره القارئ، والنتيجة المعروضة: hits مقاطعها وsum مجاميعها كما تعطيهما collect. وهي نفسها النطاق scope الذي تأخذه دوال src/core، ففيها قيم WHOLE كلها.
   terms أطراف البحث بترتيبها. الأول والثاني فيها دائمًا ولو لم تُكتب كلمة، لأن خانتيهما في الصفحة دائمًا. وorder وgap الترتيب والمسافة بينهما، وduo اجتماع الأطراف كما تعطيه combine.
   لا تُقرأ الاختيارات من عناصر الصفحة، بل تكتبها ui/controls.js وui/extras.js وui/links.js هنا */
export const PAGE=60;
export const st={...WHOLE,sel:new Set(),letter:LETTERS[1],terms:[newTerm({op:''}),newTerm()],order:'',gap:-1,duo:null,rivalLetter:null,rivalWord:null,hits:[],sum:null,rate:false,shown:PAGE};
/* سور الرسم المعروض */
export const surahs=()=>load(st.kind);
/* الكلمة الأولى، أو null عند البحث عن حرف */
export const word=()=>st.terms[0].x;
/* أطراف البحث المعروضة الآن. ما بعد الثاني خاناته تحت خانته، فلا يُعد إذا مُسح الثاني */
export const termsNow=()=>!word()?[]:st.terms[1].x?st.terms.filter(t=>t.x):[st.terms[0]];
/* طرفا المقارنة: كل طرف حرف من LETTERS أو نتيجة بحث عن كلمة، وهما دائمًا من النوع نفسه */
export const main=()=>st.duo||word()||st.letter;
export const rival=()=>st.duo?null:word()?st.rivalWord:st.rivalLetter!==st.letter?st.rivalLetter:null;
export const result=()=>word()&&pick(word());
export const filtered=()=>st.sel.size||st.juz||st.place;
