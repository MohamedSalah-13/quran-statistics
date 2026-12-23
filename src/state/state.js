import {LETTERS,load} from '../core/text.js';
import {suit} from '../core/search.js';
import {pick} from '../core/morphology.js';
import {WHOLE} from '../core/statistics.js';

/* حالة الصفحة: ما اختاره القارئ، والنتيجة المعروضة: hits مقاطعها وsum مجاميعها كما تعطيهما collect. وهي نفسها النطاق scope الذي تأخذه دوال src/core، ففيها قيم WHOLE كلها.
   لا تُقرأ الاختيارات من عناصر الصفحة، بل تكتبها ui/controls.js وui/links.js هنا */
export const PAGE=60;
export const st={...WHOLE,sel:new Set(),letter:LETTERS[1],word:null,also:null,join:'and',more:[],duo:null,order:'',gap:-1,how2:'whole',tense:'',tense2:'',feature:'',feature2:'',rivalLetter:null,rivalWord:null,how:'whole',hits:[],sum:null,rate:false,shown:PAGE};
/* سور الرسم المعروض */
export const surahs=()=>load(st.kind);
/* طرفا المقارنة: كل طرف حرف من LETTERS أو نتيجة بحث عن كلمة، وهما دائمًا من النوع نفسه */
export const main=()=>st.duo||st.word||st.letter;
export const rival=()=>st.duo?null:st.word?st.rivalWord:st.rivalLetter!==st.letter?st.rivalLetter:null;
export const result=()=>st.word&&pick(st.word);
/* أطراف البحث المعروضة الآن */
export const termsNow=()=>[{x:st.word,op:''},{x:st.also,op:st.join},...st.more.filter(t=>t.x).map(({x,op})=>({x,op}))];
/* المقارنة تتبع طريقة الكلمة الأولى والنوع المختار لها */
export const suitFirst=w=>suit(w,st.how,st.tense,st.feature);
export const filtered=()=>st.sel.size||st.juz||st.place;
