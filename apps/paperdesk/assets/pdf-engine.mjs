import {rasterObject,textLayout,rgba} from "./drawing.mjs";
import {rotation} from "./model.mjs";
let pdfjsPromise;
export async function getPDFJS(){
 if(!pdfjsPromise)pdfjsPromise=import("/vendor/pdfjs/pdf.mjs").then(lib=>{lib.GlobalWorkerOptions.workerSrc="/vendor/pdfjs/pdf.worker.mjs";return lib}).catch(err=>{pdfjsPromise=null;throw new Error("PDF.js is unavailable. Install dependencies and build the project.")});
 return pdfjsPromise;
}
export function libPDF(){if(!globalThis.PDFLib)throw new Error("PDF-Lib is unavailable. Install dependencies and build the project.");return globalThis.PDFLib}
export async function readSource(bytes,name){
 const {PDFDocument}=libPDF(),pdfjs=await getPDFJS();
 // Validate export compatibility as well as display compatibility before importing.
 const pdf=await PDFDocument.load(bytes);
 const task=pdfjs.getDocument({data:bytes.slice(),cMapUrl:"/vendor/pdfjs/cmaps/",cMapPacked:true,standardFontDataUrl:"/vendor/pdfjs/standard_fonts/",wasmUrl:"/vendor/pdfjs/wasm/",isEvalSupported:false,enableXfa:false,disableAutoFetch:true,disableStream:true,maxImageSize:50000000});
 let view;
 try{view=await task.promise;return{name,pdf,view,size:bytes.byteLength}}catch(err){await task.destroy().catch(()=>{});throw err}
}
export async function viewInfo(source,index){
 const p=await source.view.getPage(index+1),vp=p.getViewport({scale:1});
 return{width:vp.width,height:vp.height,baseRotation:p.rotate};
}
export async function renderPage(source,page,canvas,scale=1){
 const ctx=canvas.getContext("2d");canvas.width=Math.max(1,Math.ceil(page.width*scale));canvas.height=Math.max(1,Math.ceil(page.height*scale));
 if(!source){ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);return}
 const p=await source.view.getPage(page.sourceIndex+1),vp=p.getViewport({scale});
 await p.render({canvasContext:ctx,viewport:vp,background:"#ffffff"}).promise;
}
export async function textHit(source,page,point){
 if(!source)return null;
 const pdfjs=await getPDFJS(),p=await source.view.getPage(page.sourceIndex+1),vp=p.getViewport({scale:1}),content=await p.getTextContent();
 for(const item of content.items){
  if(!item.str||!item.transform)continue;
  const tx=pdfjs.Util.transform(vp.transform,item.transform),angle=Math.atan2(tx[1],tx[0]);
  if(Math.abs(angle)>.1)continue; // only horizontal text runs, not arbitrary rotated glyphs
  const size=Math.max(6,Math.hypot(tx[2],tx[3])),x=tx[4],y=tx[5]-size,w=Math.max(9,item.width),h=size*1.25;
  if(point.x>=x-3&&point.x<=x+w+3&&point.y>=y-3&&point.y<=y+h+3)return {x:Math.max(0,x-1),y:Math.max(0,y-1),w:Math.min(page.width-x+1,Math.max(w+6,30)),h:Math.max(h+2,18),fontSize:size,text:item.str};
 }
 return null;
}
function orientation(vp,w,h){
 const convert=vp?(x,y)=>vp.convertToPdfPoint(x,y):(x,y)=>[x,h-y];
 const [x0,y0]=convert(0,0),[x1,y1]=convert(1,0);
 const angle=Math.atan2(y1-y0,x1-x0)*180/Math.PI;
 return{convert,angle,unit:Math.hypot(x1-x0,y1-y0)};
}
function fontKey(o){const family=o.font==="serif"?"TimesRoman":o.font==="mono"?"Courier":"Helvetica";
 if(family==="TimesRoman")return family+(o.bold&&o.italic?"BoldItalic":o.bold?"Bold":o.italic?"Italic":"");
 return family+(o.bold&&o.italic?"BoldOblique":o.bold?"Bold":o.italic?"Oblique":"");
}
export async function createPDF(pages,sources,assets,progress=()=>{}){
 if(!pages.length)throw Error("No pages selected.");
 const {PDFDocument,StandardFonts,rgb,degrees}=libPDF(),out=await PDFDocument.create(),fonts=new Map();
 // Rebuild pages in user-selected order. Original vector content is copied, not rendered to a bitmap.
 for(let index=0;index<pages.length;index++){
  const page=pages[index],src=sources.get(page.sourceId),base=src?(await src.view.getPage(page.sourceIndex+1)).getViewport({scale:1}):null;
  const resultPage=src?(await out.copyPages(src.pdf,[page.sourceIndex]))[0]:out.addPage([page.width,page.height]);
  if(src)out.addPage(resultPage);
  const orient=orientation(base,page.width,page.height),rotate=degrees(orient.angle);
  const drawRaster=async o=>{
   const canvas=rasterObject(o,assets),blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
   if(!blob)throw Error("Could not encode annotation.");
   const embedded=await out.embedPng(await blob.arrayBuffer()),[x,y]=orient.convert(o.x,o.y+o.h);
   resultPage.drawImage(embedded,{x,y,width:o.w*orient.unit,height:o.h*orient.unit,rotate});canvas.width=canvas.height=0;
  };
  for(const o of page.objects){
   if(o.type==="text"||o.type==="replace"){
    // Standard PDF fonts keep ordinary text selectable. Fall back to an image for unsupported characters.
    let font,lines,native=false;
    try{
     const key=fontKey(o);if(!fonts.has(key))fonts.set(key,await out.embedFont(StandardFonts[key]||StandardFonts.Helvetica));font=fonts.get(key);
     const measure=document.createElement("canvas").getContext("2d");lines=textLayout(measure,o);
     for(const line of lines){font.encodeText(line.text);if(font.widthOfTextAtSize(line.text,o.fontSize)>o.w-2)throw Error("Text outside box")}
     native=!o.underline&&!o.turn;
    }catch{}
    if(native){
     if(o.type==="replace")await drawRaster({...o,text:"",opacity:1});
     const color=rgb(...rgba(o.color));
     for(const line of lines){
      if(!line.text)continue;
      const width=font.widthOfTextAtSize(line.text,o.fontSize),xOffset=o.align==="center"?(o.w-width)/2:o.align==="right"?o.w-width-2:2;
      const [x,y]=orient.convert(o.x+xOffset,o.y+line.baseline);
      resultPage.drawText(line.text,{x,y,size:o.fontSize*orient.unit,font,color,rotate,opacity:o.opacity??1});
     }
     continue;
    }
   }
   await drawRaster(o);
  }
  resultPage.setRotation(degrees(rotation(page.baseRotation+page.rotation)));
  progress(index+1,pages.length);
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 return await out.save();
}
export async function samplePDF(){
 const {PDFDocument,StandardFonts,rgb}=libPDF(),pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const p=pdf.addPage([595.28,841.89]);p.drawRectangle({x:0,y:719,width:595,height:123,color:rgb(.12,.34,.31)});
 p.drawText("Project brief",{x:45,y:770,font:bold,size:29,color:rgb(1,1,1)});p.drawText("Sample PDF | PaperDesk",{x:46,y:744,font,size:12,color:rgb(.8,.91,.89)});
 const lines=["Project: Document review","Prepared for: Your team","Date: __________________","", "Overview","This example is ready to annotate, edit visually and sign.","Add a text box, highlight a line or insert an image.","Organize pages in the panel on the left.","","Approval","Name: ______________________________","Signature:","", "____________________________________"];
 lines.forEach((s,i)=>p.drawText(s,{x:46,y:680-i*27,font:i===4||i===9?bold:font,size:13,color:rgb(.14,.20,.25)}));
 const p2=pdf.addPage([595.28,841.89]);p2.drawText("Notes",{x:46,y:776,font:bold,size:28,color:rgb(.12,.34,.31)});for(let y=720;y>80;y-=31)p2.drawLine({start:{x:46,y},end:{x:549,y},thickness:.6,color:rgb(.8,.84,.86)});
 return await pdf.save();
}
