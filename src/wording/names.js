import {load} from '../core/text.js';
import {bare,loose,spoken} from '../core/spelling.js';
import {roots} from '../core/roots.js';
import {FEATURES,kindAt} from '../core/morphology.js';
import {makki,madani} from './page.js';

/* أسماء ما في src/core من رموز: الرسمان ومكان النزول وطرق المطابقة وأنواع الكلمات. لا تقرأ حالة الصفحة، فتستخدمها صفحات السور والحروف أيضًا */
export const SPELLING_NAMES={simple:'الإملائي',uthmani:'العثماني'};
export const PLACE_NAMES={makki,madani};
export const letterName=(l,{hamza})=>l.c==='ء'&&hamza?'الهمزة على السطر':l.name;
/* مطابقة الكتابة: اسم كل طريقة من MODES، وما تلزم به الحركات، وما وُجدت به الكلمة فعلًا */
export const MODE_NAMES={auto:'تلقائية',exact:'دقيقة بالإملائي',uthmani:'دقيقة بالعثماني',flexible:'مرنة بالإملائي',marked:'بالحركات المكتوبة',vocalized:'بالتشكيل الكامل'};
export const MARK_RULES={marked:'تُلزم الحركات المكتوبة فقط.',vocalized:'يلزم تطابق كل الحركات، حتى في آخر الكلمة.'};
const FLEXIBLE='المطابقة المرنة تجمع أ، إ، آ مع ا، وؤ مع و، وئ وى مع ي، وة مع ه.';
export function levelNote({src,key,marks}){
  const note=src==='uthmani'?'المطابقة في النص العثماني.':key===loose?FLEXIBLE:key===spoken?'حُسبت الألف الخنجرية ألفًا. '+FLEXIBLE:'';
  return marks?MARK_RULES[marks]+' '+note:note;
}
/* نوع الكلمة وصيغة الفعل. name مع الجذر: «الفعل الماضي من الجذر»، وas مع الكلمة: «علم» فعلًا ماضيًا، وbutton على زر الاختيار */
export const SORT_NAMES={
  noun:{name:'الاسم',as:'اسمًا',button:'الأسماء'},
  all:{name:'الفعل',as:'فعلًا',button:'الأفعال'},
  past:{name:'الفعل الماضي',as:'فعلًا ماضيًا',button:'الماضي'},
  present:{name:'الفعل المضارع',as:'فعلًا مضارعًا',button:'المضارع'},
  command:{name:'فعل الأمر',as:'فعل أمر',button:'الأمر'},
  particle:{name:'الحرف',as:'حرفًا',button:'الحروف'}
};
/* الشخص والجنس والعدد: اسم كل مجموعة بمفتاحها في FEATURES، ثم اسم كل رمز في وصف الكلمة وعلى الزر */
export const FEATURE_GROUPS={person:'الشخص',gender:'الجنس',number:'العدد'};
export const FEATURE_NAMES={
  1:{name:'للمتكلم',button:'المتكلم'},2:{name:'للمخاطب',button:'المخاطب'},3:{name:'للغائب',button:'الغائب'},
  M:{name:'مذكر',button:'المذكر'},F:{name:'مؤنث',button:'المؤنث'},
  S:{name:'مفرد',button:'المفرد'},D:{name:'مثنى',button:'المثنى'},P:{name:'جمع',button:'الجمع'}
};
export const featureText=f=>FEATURES.flatMap(g=>g.values.filter(v=>f.includes(v.code)).map(v=>FEATURE_NAMES[v.code].name)).join('، ');
/* أسماء الأوزان بأرقام المصدر. للرباعي أسماء أخرى: «وسوس» فعلل، و«اقشعر» افعللّ مع أن رقمه رقم أفعل */
const SHAPES={I:'المجرد',II:'فعّل',III:'فاعل',IV:'أفعل',V:'تفعّل',VI:'تفاعل',VII:'انفعل',VIII:'افتعل',IX:'افعلّ',X:'استفعل',XII:'افعللّ'};
export const shapeOf=(form,root)=>root.length===4?{I:'فعلل',IV:'افعللّ'}[form]:SHAPES[form];
/* أسماء الأنواع بوسوم المصدر. النوع لأصل الكلمة دون ما اتصل بها، فكلمة «به» ضمير */
const KINDS={
  N:'اسم',PN:'اسم علم',ADJ:'صفة',IMPN:'اسم فعل أمر',PRON:'ضمير',DEM:'اسم إشارة',REL:'اسم موصول',T:'ظرف زمان',LOC:'ظرف مكان',
  P:'حرف جر',CONJ:'حرف عطف',SUB:'حرف مصدري',ACC:'حرف ناسخ',AMD:'حرف استدراك',ANS:'حرف جواب',AVR:'حرف ردع',CERT:'حرف تحقيق',
  COND:'أداة شرط',EXH:'حرف تحضيض',EXL:'حرف تفصيل',EXP:'أداة استثناء',FUT:'حرف استقبال',INC:'حرف ابتداء أو استفتاح',INL:'حروف مقطعة',INT:'حرف تفسير',
  INTG:'أداة استفهام',NEG:'حرف نفي',PREV:'ما الكافة',PRO:'حرف نهي',RES:'أداة حصر',RET:'حرف إضراب',SUP:'حرف زائد في الإعراب',SUR:'حرف فجاءة',VOC:'حرف نداء'
};
/* كلمات لا يناسبها وسمها في المصدر، مثل «الذين» أداة شرط، فيُذكر لها اسم أعم يصح في الحالين */
const BROAD={'SUR إذا':'حرف','VOC ها':'حرف','IMPN مساس':'اسم','COND الذين':'اسم','COND والذين':'اسم','COND واللاتي':'اسم','REL أولاء':'اسم','REL هؤلاء':'اسم','CERT إلا':'أداة','P مع':'ظرف مكان','P معكم':'ظرف مكان','P معهم':'ظرف مكان'};
const verbName=({tense,form,passive},root)=>({PERF:'فعل ماضٍ',IMPF:'فعل مضارع',IMPV:'فعل أمر'})[tense]+(passive?' مبني للمجهول':'')+(form==='I'&&root.length===3?'، ثلاثي مجرد':'، من وزن '+shapeOf(form,root));
/* الشخص والجنس والعدد بوسم المصدر: «3MS» للغائب، مذكر، مفرد. لا يُستنتج ما لم يوسم، وكثير من الأسماء لها جنس بلا عدد
   فلا تُعد مفردة: «M» مذكر، العدد غير محدد */
const featureName=f=>featureText(f)+(/[MF]/.test(f)&&!/[SDP]/.test(f)?'، العدد غير محدد':'');
/* نوع كلمة من النص الإملائي: w رقمها في المقطع i من السورة s. full يضيف الشخص والجنس والعدد كما في بطاقة الكلمة */
export function kindName(s,i,w,full=false){
  const {tags,verb,features}=kindAt(s,i,w),text=load('simple')[s].parts[i].t.split(' ')[w];
  /* «إذًا» بالتنوين ليست «إذا» الفجائية */
  const key=bare(text),name=tag=>tag==='V'?verbName(verb,roots().names[roots().at[s][i][w]]):(tag!=='SUR'||text.includes('ً'))&&BROAD[tag+' '+key.replace(/^[فو](?=إذا$)/,'')]||KINDS[tag];
  return tags.map((tag,k)=>name(tag)+(full&&features[k]?'، '+featureName(features[k]):'')).join(' + ');
}
