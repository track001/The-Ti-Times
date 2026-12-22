import {PDFDocument,StandardFonts,rgb,degrees} from 'pdf-lib';
import {checkFile,MAX_PAGES} from './logic.js';
let engine;
export async function pdfEngine(){if(!engine){const p=await import('pdfjs-dist');const w=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');p.GlobalWorkerOptions.workerSrc=w.default;engine=p}return engine}
export async function loadPDF(file){checkFile(file);const doc=await PDFDocument.load(await file.arrayBuffer());if(doc.getPageCount()>MAX_PAGES)throw Error('Use a PDF with up to '+MAX_PAGES+' pages.');return doc}
export async function readPDF(bytes){const p=await pdfEngine();return p.getDocument({data:bytes.slice(),isEvalSupported:false,disableFontFace:false,enableXfa:false,useSystemFonts:true}).promise}
export async function renderPDFPage(doc,index,canvas,scale=1.5){const page=await doc.getPage(index+1);const natural=page.getViewport({scale:1});const viewport=page.getViewport({scale:Math.min(scale,1800/Math.max(natural.width,natural.height))});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d',{willReadFrequently:true}),viewport}).promise;return viewport}
export const canvasBlob=(canvas,mime='image/png',quality=.85)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image encoding failed.')),mime,quality));
export async function pdfExtract(bytes){const doc=await readPDF(bytes);try{const text=[];for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i);const content=await page.getTextContent();text.push(content.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim())}return text.join('\n\n')}finally{await doc.destroy()}}
export async function subsetPDF(doc,indexes){const next=await PDFDocument.create();const pages=await next.copyPages(doc,indexes);pages.forEach(p=>next.addPage(p));return next}
export async function typesetter(d){
 const fonts=await Promise.all([StandardFonts.Helvetica,StandardFonts.Symbol].map(f=>d.embedFont(f)));
 const sets=fonts.map(f=>new Set(f.getCharacterSet()));
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 function layout(text,size){
   const runs=[];
   for(const ch of text){
     const index=sets.findIndex(set=>set.has(ch.codePointAt(0)));
     if(runs.at(-1)?.index===index)runs.at(-1).value+=ch;
     else runs.push({index,value:ch});
   }
   ctx.font=size*3+'px Arial, sans-serif';
   let width=0;
   for(const r of runs){
     r.offset=width;
     r.width=r.index<0?ctx.measureText(r.value).width/3:fonts[r.index].widthOfTextAtSize(r.value,size);
     width+=r.width;
   }
   return {runs,width};
 }
 async function draw(page,line,x,y,size,rotation=0,ink='#151922'){
   const a=rotation*Math.PI/180,rotate=degrees(rotation),color=rgb(...ink.slice(1).match(/../g).map(s=>parseInt(s,16)/255));
   for(const r of line.runs){
     const X=x+r.offset*Math.cos(a),Y=y+r.offset*Math.sin(a);
     if(r.index>=0)page.drawText(r.value,{x:X,y:Y,font:fonts[r.index],size,color,rotate});
     else {
       c.width=Math.ceil(r.width*3)+6;c.height=size*6;
       ctx.font=size*3+'px Arial, sans-serif';ctx.fillStyle=ink;ctx.fillText(r.value,3,size*4);
       const img=await d.embedPng(await (await canvasBlob(c)).arrayBuffer());
       page.drawImage(img,{x:X-Math.cos(a)+size*2/3*Math.sin(a),y:Y-Math.sin(a)-size*2/3*Math.cos(a),width:c.width/3,height:c.height/3,rotate});
     }
   }
 }
 return {layout,draw};
}
export async function textPDF(text){
 const d=await PDFDocument.create(),t=await typesetter(d);
 let page=d.addPage([612,792]),y=740;
 async function print(line){
   if(y<50){page=d.addPage([612,792]);y=740}
   await t.draw(page,t.layout(line,11),48,y,11);y-=16;
 }
 for(const paragraph of String(text).split(/\r\n?|\n/)){
   let line='';
   for(const word of paragraph.trim().split(/\s+/)){
     for(const piece of word.match(/.{1,80}/gu)||['']){
       const trial=line?line+' '+piece:piece;
       if(t.layout(trial,11).width<=516){line=trial;continue}
       if(line)await print(line);
       line='';
       for(const ch of piece){
         if(t.layout(line+ch,11).width>516){await print(line);line=''}
         line+=ch;
       }
     }
   }
   await print(line);
 }
 return d.save();
}
export async function imageCanvas(file){checkFile(file);const bitmap=await createImageBitmap(file);try{if(bitmap.width*bitmap.height>32e6)throw Error('Image exceeds 32 megapixels.');const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;c.getContext('2d').drawImage(bitmap,0,0);return c}finally{bitmap.close()}}
export async function imagesPDF(files){const d=await PDFDocument.create();for(const f of files.slice(0,MAX_PAGES)){const c=await imageCanvas(f);const pic=await d.embedPng(await (await canvasBlob(c)).arrayBuffer());const scale=Math.min(1,540/c.width,720/c.height);const w=c.width*scale,h=c.height*scale;const p=d.addPage([w+36,h+36]);p.drawImage(pic,{x:18,y:18,width:w,height:h})}return d.save()}
export async function rasterPDF(bytes,quality=.65,recognize=null,progress=()=>{}){const doc=await readPDF(bytes),out=await PDFDocument.create(),font=recognize?await out.embedFont(StandardFonts.Helvetica):null;try{for(let i=0;i<doc.numPages;i++){progress(i+1,doc.numPages);const c=document.createElement('canvas');const vp=await renderPDFPage(doc,i,c,2);const img=await out.embedJpg(await (await canvasBlob(c,'image/jpeg',quality)).arrayBuffer());const page=out.addPage([vp.width/vp.scale,vp.height/vp.scale]);page.drawImage(img,{x:0,y:0,width:page.getWidth(),height:page.getHeight()});if(recognize){const data=await recognize(c);for(const w of (data.blocks||[]).flatMap(b=>b.paragraphs||[]).flatMap(p=>p.lines||[]).flatMap(l=>l.words||[])){const text=String(w.text||'').replace(/[^\x20-\x7e]/g,'');if(!text||!w.bbox)continue;const b=w.bbox;page.drawText(text,{x:b.x0/c.width*page.getWidth(),y:page.getHeight()-b.y1/c.height*page.getHeight(),size:Math.max(4,(b.y1-b.y0)/c.height*page.getHeight()),font,opacity:0})}}c.width=1;c.height=1}return await out.save()}finally{await doc.destroy()}}
export {PDFDocument,StandardFonts,rgb,degrees};

/* Text replacement is intentionally page-local and visual. No font or PDF-content
   stream rewriting, and no claim of secure redaction. */
export async function pdfTextRuns(bytes,index){
 const reader=await readPDF(bytes);
 try{
  const p=await reader.getPage(index+1),vp=p.getViewport({scale:1}),content=await p.getTextContent(),engine=await pdfEngine();
  return content.items.flatMap((item,i)=>{
   if(!item.str?.trim()||!item.transform||item.dir==='ttb')return [];
   const [a,b,c,d,x,y]=engine.Util.transform(vp.transform,item.transform);
   const height=Math.hypot(c,d),width=item.width*vp.scale;
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||a<=0||Math.abs(b)>Math.abs(a)*.05||Math.abs(c)>height*.05)return [];
   const style=content.styles[item.fontName]||{},ascent=Number.isFinite(style.ascent)?style.ascent:.85,descent=Number.isFinite(style.descent)?style.descent:-.2;
   return [{id:i,text:item.str,x,y,top:y-height*ascent,bottom:y-height*descent,width,height,pageWidth:vp.width,pageHeight:vp.height}];
  });
 }finally{await reader.destroy()}
}
const hexRgb=hex=>{if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error('Choose a valid color.');return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)};
export async function replaceVisiblePDFText(doc,bytes,index,edits){
 if(!Array.isArray(edits)||!edits.length||edits.length>300)throw Error('Choose at least one text line.');
 if(doc.getForm().getFields().length)throw Error('This PDF contains interactive form fields. Use form filling or editable-text export instead, to avoid damaging the form.');
 const reader=await readPDF(bytes);
 try{
  const canvas=document.createElement('canvas'),vp=await renderPDFPage(reader,index,canvas,2),pageWidth=vp.width/vp.scale,pageHeight=vp.height/vp.scale;
  const font=await doc.embedFont(StandardFonts.Helvetica),prepared=[];
  for(const {run,replacement,bg='#ffffff',ink='#111111'} of edits){
   if(!run||typeof replacement!=='string'||replacement.length>500||/[\r\n]/.test(replacement))throw Error('Choose a text line and enter up to 500 characters on one line.');
   if(Math.abs(pageWidth-run.pageWidth)>.1||Math.abs(pageHeight-run.pageHeight)>.1)throw Error('The page changed. Reload the editable text first.');
   let fontSize=Math.max(3,run.height),width=0;
   const color=rgb(...hexRgb(ink));hexRgb(bg);
   if(replacement){try{width=font.widthOfTextAtSize(replacement,fontSize)}catch{throw Error('This replacement contains characters unsupported by the embedded font. Use editable-text export for other text.')}}
   if(width>run.width)fontSize*=run.width/width;
   if(fontSize<3)throw Error('The replacement does not fit. Use a shorter line or editable-text export.');
   prepared.push({run,replacement,bg,color,fontSize});
  }
  const g=canvas.getContext('2d');
  for(const {run,bg} of prepared){g.fillStyle=bg;g.fillRect(Math.max(0,run.x*vp.scale-1),Math.max(0,run.top*vp.scale-1),run.width*vp.scale+2,(run.bottom-run.top)*vp.scale+2)}
  const img=await doc.embedPng(await (await canvasBlob(canvas)).arrayBuffer());
  doc.removePage(index);const p=doc.insertPage(index,[pageWidth,pageHeight]);
  p.drawImage(img,{x:0,y:0,width:pageWidth,height:pageHeight});
  for(const {run,replacement,fontSize,color} of prepared)if(replacement)p.drawText(replacement,{x:run.x,y:pageHeight-run.y,size:fontSize,font,color});
 }finally{await reader.destroy()}
}
