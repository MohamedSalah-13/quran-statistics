import {$} from './dom.js';

/* التثبيت كتطبيق: نافذة المتصفح إن أتاحها، وإلا فالشرح أسفل الصفحة. ولا تثبيت لنسخة محفوظة على الجهاز */
let offer=null;
$('install').hidden=$('setup').hidden=location.protocol==='file:';
addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e});
addEventListener('appinstalled',()=>{$('install').hidden=true});
$('install').onclick=()=>{
  if(offer){offer.prompt();offer=null;return}
  $('setup').scrollIntoView();$('setupTitle').focus({preventScroll:true});
};
/* sw.js يحفظ آخر نسخة وصلت من الصفحة، فتفتح دون إنترنت */
if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
