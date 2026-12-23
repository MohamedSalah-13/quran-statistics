/* الأعداد وما يُعد بها، بصيغة المفرد والمثنى والجمع. لا تقرأ حالة الصفحة، فتستخدمها صفحات السور والحروف أيضًا */
export const fmt=n=>n.toLocaleString('en-US');
export const pct=x=>(x<10?Math.round(x*100)/100:Math.round(x*10)/10)+'%';
const rules=new Intl.PluralRules('ar');
export const say=(n,one,two,few,many)=>{const r=rules.select(n);return r==='one'?one:r==='two'?two:fmt(n)+' '+(r==='few'?few:many)};
export const times=n=>say(n,'مرة واحدة','مرتان','مرات','مرة');
export const verses=n=>say(n,'آية واحدة','آيتين','آيات','آية');
export const ayahs=n=>say(n,'آية واحدة','آيتان','آيات','آية');
