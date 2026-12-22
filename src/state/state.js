/* حالة الصفحة: ما اختاره القارئ. وهي نفسها النطاق scope الذي تأخذه دوال src/core، ففيها قيم WHOLE كلها.
   لا تُقرأ الاختيارات من عناصر الصفحة، بل تكتبها ui/controls.js وui/links.js هنا */
const PAGE=60;
const st={...WHOLE,sel:new Set(),letter:LETTERS[1],word:null,also:null,join:'and',more:[],duo:null,order:'',gap:-1,how2:'whole',tense:'',tense2:'',feature:'',feature2:'',rivalLetter:null,rivalWord:null,how:'whole',sum:null,rate:false,shown:PAGE};
/* سور الرسم المعروض، ومقاطع النتيجة المعروضة */
let surahs=load(st.kind),hits=[];
const setKind=kind=>{st.kind=kind;surahs=load(kind)};
/* طرفا المقارنة: كل طرف حرف من LETTERS أو نتيجة بحث عن كلمة، وهما دائمًا من النوع نفسه */
const main=()=>st.duo||st.word||st.letter;
const rival=()=>st.duo?null:st.word?st.rivalWord:st.rivalLetter!==st.letter?st.rivalLetter:null;
const result=()=>st.word&&pick(st.word);
/* أطراف البحث المعروضة الآن */
const termsNow=()=>[{x:st.word,op:''},{x:st.also,op:st.join},...st.more.filter(t=>t.x).map(({x,op})=>({x,op}))];
/* المقارنة تتبع طريقة الكلمة الأولى والنوع المختار لها */
const suitFirst=w=>suit(w,st.how,st.tense,st.feature);
const filtered=()=>st.sel.size||st.juz||st.place;
