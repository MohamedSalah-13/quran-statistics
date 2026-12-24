import {readText} from '../core/source.js';
import {isRoot} from '../core/roots.js';
import {pick} from '../core/morphology.js';
import {analysed} from '../core/lemmas.js';
import {isPair} from '../core/pairs.js';
import {chosen,countOf,placeOf,sizeOf,tables} from '../core/statistics.js';
import {st,word,rival,main} from '../state/state.js';
import {comma,listed} from '../wording/numbers.js';
import {MODE_NAMES,PLACE_NAMES,SPELLING_NAMES,levelNote} from '../wording/names.js';
import {label,comparedWith,scopeName,asWhat,hamzaRule,pairRule,basmalaRule,whoNow} from '../wording/labels.js';
import * as texts from '../wording/workbook.js';
import {$,el} from '../ui/dom.js';
import {linkNow} from '../ui/links.js';
import {shapesNow,formsNow} from '../ui/terms.js';
import {sumUp} from '../ui/charts.js';
import {wordSpots} from '../ui/highlights.js';

/* ملف Excel هو أرشيف zip فيه صفحات XML. يُبنى هنا كاملًا دون مكتبة ولا خادم */
const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?n>>>1^0xedb88320:n>>>1;return n});
function zip(files){
  const enc=new TextEncoder(),body=[],index=[];let at=0,listed=0;
  const pack=list=>{const v=new DataView(new ArrayBuffer(list.reduce((n,x)=>n+x[0],0)));let i=0;
    for(const [size,x] of list){size===4?v.setUint32(i,x,true):v.setUint16(i,x,true);i+=size}return v};
  for(const [name,text] of files){
    const n=enc.encode(name),d=enc.encode(text);let c=-1;for(const x of d)c=CRC[(c^x)&255]^c>>>8;
    /* الإصدار، الخيارات، دون ضغط، الوقت، التاريخ 1980-01-01، البصمة، الحجم قبل الضغط وبعده، طول الاسم، الإضافات */
    const about=[[2,20],[2,0],[2,0],[2,0],[2,33],[4,~c>>>0],[4,d.length],[4,d.length],[2,n.length],[2,0]];
    const head=pack([[4,0x04034b50],...about]),entry=pack([[4,0x02014b50],[2,20],...about,[2,0],[2,0],[2,0],[4,0],[4,at]]);
    body.push(head,n,d);index.push(entry,n);at+=head.byteLength+n.length+d.length;listed+=entry.byteLength+n.length;
  }
  return new Blob([...body,...index,pack([[4,0x06054b50],[2,0],[2,0],[2,files.length],[2,files.length],[4,listed],[4,at],[2,0]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',OOX='http://schemas.openxmlformats.org/',MAIN='xmlns="'+OOX+'spreadsheetml/2006/main"';
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
/* أنماط الخلايا بترتيبها بعد النمط الافتراضي: عادي، عنوان، نص الآية، نسبة، نص طويل، نص إنجليزي.
   هامش نص الآية (indent) ضروري: من دونه يقص Excel أول حرف من بعض الأسطر */
const [PLAIN,HEAD,AYA,SHARE,LONG,LATIN]=[1,2,3,4,5,6];
const STYLES=XML+`<styleSheet ${MAIN}><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font><font><sz val="18"/><name val="Traditional Arabic"/></font></fonts>`+
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3E9F7"/></patternFill></fill></fills>'+
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+
  [[0,0,0,''],[0,1,2,'wrapText="1"'],[0,2,0,'wrapText="1" horizontal="right" indent="2" readingOrder="2"'],[10,0,0,''],[0,0,0,'wrapText="1" horizontal="right" readingOrder="2"'],[0,0,0,'wrapText="1" horizontal="left" readingOrder="1"']]
    .map(([n,f,b,a])=>`<xf numFmtId="${n}" fontId="${f}" fillId="${b}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" ${a}/></xf>`).join('')+
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
/* اسم العمود. أكثر الأعمدة 14، مع خمس كلمات في ورقة الآيات، فيكفيه حرف واحد */
const columnName=c=>String.fromCharCode(65+c);
/* cols: [العنوان، العرض، النمط]. الجدول يثبت صف العناوين ويضيف أزرار التصفية. الخلية قيمة، أو [قيمة، نمط] */
function sheet(cols,rows,table){
  const cell=(x,c,r,s)=>{const [v,style]=Array.isArray(x)?x:[x,s],at=columnName(c)+r;
    return typeof v==='number'?`<c r="${at}" s="${style}"><v>${v}</v></c>`:`<c r="${at}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`};
  const all=table?[cols.map(c=>[c[0],HEAD]),...rows]:rows;
  return XML+`<worksheet ${MAIN}><sheetViews><sheetView rightToLeft="1" workbookViewId="0">${table?'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>':''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>`+
    cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c[1]}" customWidth="1"/>`).join('')+'</cols><sheetData>'+
    all.map((row,i)=>`<row r="${i+1}">`+row.map((x,c)=>cell(x,c,i+1,cols[c][2])).join('')+'</row>').join('')+'</sheetData>'+
    (table?`<autoFilter ref="A1:${columnName(cols.length-1)}${all.length}"/>`:'')+'</worksheet>';
}
function workbook(sheets){
  const rel=OOX+'officeDocument/2006/relationships',each=f=>sheets.map((x,i)=>f(x,i+1)).join(''),pk=OOX+'package/2006/';
  return zip([
    ['[Content_Types].xml',XML+`<Types xmlns="${pk}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`+each((x,n)=>`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)+'</Types>'],
    ['_rels/.rels',XML+`<Relationships xmlns="${pk}relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',XML+`<workbook ${MAIN} xmlns:r="${rel}"><sheets>`+each(([name],n)=>`<sheet name="${esc(name)}" sheetId="${n}" r:id="rId${n}"/>`)+'</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels',XML+`<Relationships xmlns="${pk}relationships">`+each((x,n)=>`<Relationship Id="rId${n}" Type="${rel}/worksheet" Target="worksheets/sheet${n}.xml"/>`)+`<Relationship Id="rId${sheets.length+1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',STYLES],...sheets.map(([,text],i)=>[`xl/worksheets/sheet${i+1}.xml`,text])]);
}
function excel(){
  const w=word(),y=rival(),d=st.duo,what=d?'verses':w?'words':'letters';
  /* لكل كلمة تظهر في الآيات عمودان: عدد مراتها في الآية، وما طابقها. وما لا يرد فيها لا عمود له */
  const of=t=>texts.ofTerm(t.op,label(t.x)),sides=d?d.terms.flatMap((t,k)=>t.op==='not'?[]:[[t.x,h=>h.by[k],of(t),k]]):w?[[w,h=>h.at,'',0]]:[];
  const matched=d?d.terms.map(t=>[t.x,,of(t)]):sides;
  const rows=st.hits.map(h=>[h.s.n,h.s.name,h.p.a||texts.basmala,...w?sides.flatMap(([x,at])=>[at(h).length,wordSpots({...h,at:at(h)},pick(x).level.src).map(([a,b])=>h.p.t.slice(a,b)).join(comma)]):[h.n],h.p.t]);
  const seen=new Map();for(const h of st.hits)if(h.p.a)seen.set(h.s.n,(seen.get(h.s.n)||0)+1);
  const per=chosen(st).map(s=>{const n=countOf(s,main(),st),all=sizeOf(s,main(),st);return [s.n,s.name,PLACE_NAMES[placeOf(s.n)],n,all,all?n/all:0,...d?[]:[seen.get(s.n)||0,tables(s,st).verses],...y?[countOf(s,y,st),all?countOf(s,y,st)/all:0]:[]]});
  const noticeIn=k=>readText(k).split('\n').filter(l=>l[0]==='#').join('\n'),notice=noticeIn(st.kind);
  /* x الكلمة، وof ما يميز صفوفها إذا كثرت الكلمات */
  const matching=x=>analysed(x)?x.tense||x.feature?texts.taggedName(label(x)):isRoot(x)?texts.everyRootWord(x.root.name):texts.everyLemmaWord(x.lemma.name):texts.wordWay(x.as==='part',asWhat(x));
  const facts=[[texts.resultRow,$('line1').textContent],[texts.scopeRow,scopeName()+(st.sel.size>1?': '+listed(per.map(x=>x[1])):'')],[texts.spellingRow,SPELLING_NAMES[st.kind]],
    ...w?matched.map(([x,,of])=>[texts.matchRow(of),[matching(x),MODE_NAMES[x.mode],levelNote(pick(x).level)].filter(Boolean).join('. ')]):[[texts.hamzaRow,hamzaRule()]],
    ...sides.flatMap(([x,,of,k])=>shapesNow(x,k)?[[texts.shapesRow(of),shapesNow(x,k)]]:[]),
    ...y?[[texts.rivalRow,texts.rivalLine(label(y),y.as==='part',sumUp(y,chosen(st)),y.q&&levelNote(pick(y).level))]]:[],
    ...y&&y.q?[[texts.rivalModeRow,MODE_NAMES[y.mode]]]:[],
    ...d?[[texts.ruleRow,pairRule()+(d.gap>=0?texts.gapsLine:'')]]:[],
    [texts.basmalaRow,basmalaRule()],
    [texts.linkRow,[linkNow(),LATIN]],[texts.textRow,[notice,LATIN]],
    ...w&&[w,y,...d?d.terms.map(t=>t.x):[]].some(x=>x&&(analysed(x)||x.tense||x.feature))?[[texts.rootsRow,[noticeIn('roots'),LATIN]]]:[]];
  const surah=[[texts.surahNumber,13,PLAIN],[texts.theSurah,14,PLAIN]];
  return workbook([
    [texts.theVerses,sheet([...surah,[texts.theVerse,10,PLAIN],...w?sides.flatMap(([,,of])=>[[texts.timesColumn(of),of?18:13,PLAIN],[texts.matchedColumn(of),24,AYA]]):[[texts.timesColumn(),13,PLAIN]],[texts.verseText,100,AYA]],rows,true)],
    [texts.theSurahs,sheet([...surah,[texts.placeColumn,16,PLAIN],[d?texts.togetherColumn(isPair(d.terms)):texts.timesColumn(),d?20:13,PLAIN],[texts.totalColumn(what,st.juz),17,PLAIN],[texts.shareColumn(what),18,SHARE],
      ...d?[]:[[texts.versesColumn(w&&!analysed(w)),20,PLAIN],[texts.totalColumn('verses',st.juz),17,PLAIN]],...y?[[texts.rivalTimes(label(y)),18,PLAIN],[texts.rivalShare(label(y)),18,SHARE]]:[]],per,true)],
    ...sides.flatMap(([x,,of,k],i)=>analysed(x)?[[texts.theWords+(of&&' '+(i+1)),sheet([[texts.wordColumn(of),24,AYA],[texts.timesColumn(),13,PLAIN]],formsNow(x,k),true)]]:[]),
    [texts.aboutSheet,sheet([['',26,HEAD],['',90,LONG]],facts,false)]]);
}
$('excel').onclick=()=>{
  const a=el('a');a.href=URL.createObjectURL(excel());
  const y=rival(),short=t=>t.replace(/[«»]/g,'').slice(0,60);
  a.download=short(whoNow())+(y?comparedWith(short(label(y))):'')+' - '+scopeName()+'.xlsx';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
};
