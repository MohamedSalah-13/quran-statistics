/* الوصول إلى عناصر الصفحة */
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
/* النصوص المحفوظة في الصفحة، وتأخذها منها دوال src/core */
const readText=name=>$('text-'+name).textContent;
