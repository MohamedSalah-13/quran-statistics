/* مفاتيح المطابقة، من الأدق إلى الأوسع: exact تُبقي الألف الخنجرية، وbare تحذفها، وloose تجمع صور الهمزة والياء والتاء، وspoken تعدّ الخنجرية ألفًا */
export const exact=t=>t.replace(/\u0654/g,'ء').replace(/[\u0640\u06e5\u06e6]|(?!\u0670)\p{M}/gu,'').replace(/ٱ/g,'ا');
export const bare=t=>exact(t).replace(/\u0670/g,'');
export const loose=t=>bare(t).replace(/[أإآ]/g,'ا').replace(/ؤ/g,'و').replace(/[ئى]/g,'ي').replace(/ة/g,'ه');
export const spoken=t=>loose(exact(t).replace(/\u0670/g,'ا'));
