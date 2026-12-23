/* النصوص المحفوظة: simple وuthmani وroots وkinds وlemmas. هي كل ما يأخذه الحساب من خارجه، فلا يعرف من أين جاءت.
   تعطيها له الصفحة في ui/dom.js، ويعطيها له build/core.mjs للاختبارات ولصفحات السور والحروف */
let read=()=>{throw new Error('readFrom was not called: there are no texts to count')};
export const readFrom=source=>{read=source};
export const readText=name=>read(name);
