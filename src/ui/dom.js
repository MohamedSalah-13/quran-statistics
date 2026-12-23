import {readFrom} from '../core/source.js';

/* الوصول إلى عناصر الصفحة */
export const $=id=>document.getElementById(id);
export const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
/* النصوص المحفوظة في الصفحة، وتأخذها منها دوال src/core */
readFrom(name=>$('text-'+name).textContent);
