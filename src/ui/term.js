import {MADANI,NAMES} from '../core/text.js';
import {SORTS} from '../core/morphology.js';
import {termStats,wordsByPlace,termOf} from '../core/term.js';
import {vocabulary} from '../core/overview.js';
import {st,surahs,word} from '../state/state.js';
import {times} from '../wording/numbers.js';
import {$,el} from './dom.js';
import {wordSpots} from './highlights.js';
import {unpeek} from './word-info.js';
import {viewer,openView,goToResult,shareLink,metrics,action,bodyView,chips,dataTable,listVocabulary} from './explore.js';

/* صفحة الجذر والكلمة. رابطها رابط البحث عنه ومعه page=1، فإذا أُغلقت ظهرت آياته */
let term=null;
export function openTerm(root,name){
  term={root,name};unpeek();
  const inside=viewer.open;openView('term');
  if(inside){$('viewTitle').tabIndex=-1;$('viewTitle').focus({preventScroll:true})}
}
const termTitle=({root,name})=>(root?'صفحة الجذر «':'صفحة كلمة «')+name+'»';
export function showTerm(){
  const {root,name}=term,d=termStats(root,name,st.basmala),open=(numbers,tense='')=>goToResult(numbers,name,root,tense);
  $('viewTitle').textContent=termTitle(term);
  shareLink(new URLSearchParams({word:root?[...name].join(' '):name,page:'1'}));
  const measures=el('dl','measures'),buttons=el('div','viewControls');
  measures.append(...metrics([['المواضع',d.n],['الآيات',d.verses],['السور',d.surah.size],root?['الكتابات المختلفة',d.form.size]:['صور التشكيل',d.vowel.size]]));
  buttons.append(action(root?'عرض آياته':'عرض آياتها',()=>open([])));
  bodyView.append(el('p','hint','القرآن كله · الكتابة بالإملائي · '+(st.basmala?'مع البسملات الافتتاحية، ولا تدخل في عدد الآيات':'دون البسملات الافتتاحية')),measures,buttons);
  if(!root){
    const mine=vocabulary(d.root).filter(([x])=>x);
    bodyView.append(el('h3','',mine.length>1?'جذورها':'جذرها'));
    if(mine.length)bodyView.append(chips(mine,x=>openTerm(true,x)));
    if(d.root.has(''))bodyView.append(el('p','hint',mine.length?times(d.root.get(''))+' بلا جذر في المصدر.':'ليس لها جذر في المصدر.'));
  }
  bodyView.append(el('h3','','أول موضع وآخر موضع بترتيب المصحف'));
  for(const [title,at] of d.first===d.last?[['الموضع الوحيد في الآيات',d.first]]:[['الأول',d.first],['الأخير',d.last]])bodyView.append(placeRow(title,at));
  const words=wordsByPlace(st.basmala),surahsOf=madani=>[...d.surah.keys()].filter(n=>MADANI.has(n)===madani).length;
  bodyView.append(el('h3','','المكي والمدني'),dataTable(['المقياس','السور المكية','السور المدنية'],[
    ['المواضع',...d.byPlace],['السور التي '+(root?'ورد':'وردت')+' فيها',surahsOf(false)+' من 86',surahsOf(true)+' من 28'],
    ['لكل ألف كلمة',...d.byPlace.map((n,i)=>(n*1000/words[i]).toFixed(2))]]));
  const sorts=[...d.sorts].filter(([,n])=>n);
  if(sorts.length)bodyView.append(el('h3','','النوع'),chips(sorts.map(([t,n])=>[SORTS.get(t).button,n]),button=>{
    const t=sorts.find(([t])=>SORTS.get(t).button===button)[0];open([],t)}));
  bodyView.append(dataTable(['النوع كما وسمه المصدر','عدد المواضع'],vocabulary(d.kind)));
  if(root){bodyView.append(el('h3','','كتابات الجذر'),el('p','hint','دون تشكيل، ومع ما اتصل بالكلمة. اضغط على كتابة لفتح صفحتها.'));listVocabulary(bodyView,vocabulary(d.form),x=>openTerm(false,x))}
  else{bodyView.append(el('h3','','صور التشكيل'),el('p','hint','كما كُتبت في الإملائي حتى آخر الكلمة. قد تختلف صورتان بشدة الإدغام في أولهما، مثل «مَا» و«مَّا». اضغط على صورة لعرض آياتها.'));listVocabulary(bodyView,vocabulary(d.vowel),x=>goToResult([],x,false,'','vocalized'))}
  const numbers=new Map(NAMES.map((x,i)=>[x,i+1]));
  bodyView.append(el('h3','','السور'),el('p','hint','من الأكثر إلى الأقل. اضغط على سورة لعرض آياتها فيها.'));
  listVocabulary(bodyView,[...d.surah].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(([n,x])=>[NAMES[n-1],x]),x=>open([numbers.get(x)]));
}
/* الآية بالرسم المعروض، والكلمة نفسها مظللة. التقسيم عند حدود الكلمات فقط، فلا يختل رسم الحروف */
function placeRow(title,[s,i,w]){
  const p=surahs()[s].parts[i],[a,b]=wordSpots({s:surahs()[s],p,i,at:[[w,w+1]]},'simple')[0],details=el('details'),text=el('p','sample');
  text.append(p.t.slice(0,a),el('mark','',p.t.slice(a,b)),p.t.slice(b));
  details.append(el('summary','',title+' · '+NAMES[s]+' '+p.a),text);return details;
}
/* زر الصفحة تحت النتيجة */
export function offerTerm(){
  const mine=word()&&!st.duo&&termOf(word());
  $('about').hidden=!mine;if(!mine)return;
  $('about').textContent=termTitle(mine);$('about').onclick=()=>openTerm(mine.root,mine.name);
}
