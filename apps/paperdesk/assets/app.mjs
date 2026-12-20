import {clamp,clone,uid,makePage,duplicatePage,moveSelected,movePage,rotation,frameSize,inversePoint,normalizedBox,fitObject,objectAt,drawPathToObject,exportName,History,parsePageRange,stampObject} from "./model.mjs";
import {renderOverlay,drawObject,textLines,fontString} from "./drawing.mjs";
import {readSource,viewInfo,renderPage,textHit,createPDF,samplePDF} from "./pdf-engine.mjs";
import {tr,translate,language} from "./i18n.mjs";
import {normalizeValue,canKeepForm} from "./forms.mjs";
const $=id=>document.getElementById(id), sources=new Map(),assets=new Map(),history=new History(35);
let formEdits=[];
let pages=[],activeId=null,selectedPages=new Set(),selectedId=null,tool="select",zoom=1,fitMode=true,scale=1,pixelScale=1,docName="",busy=false,gesture=null,renderVersion=0,thumbVersion=0,dragPageId=null,toastTimer=null,importMode="open",pendingAsset=null,thumbs=new Map(),downloaded=true;
const status=(text)=>{$("status").textContent=text};
function toast(text){$("toast").textContent=text;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,4200);status(text)}
const active=()=>pages.find(p=>p.id===activeId),object=()=>active()?.objects.find(o=>o.id===selectedId);
const snapshot=()=>({pages,activeId,selectedPages:[...selectedPages],selectedId,docName,formEdits});
function restore(s){pages=s.pages;activeId=s.activeId;selectedPages=new Set(s.selectedPages);selectedId=s.selectedId;docName=s.docName;formEdits=s.formEdits||[];thumbs.clear();downloaded=false;refresh(true)}
function record(){history.record(snapshot());downloaded=false}
function validActive(){if(!pages.some(p=>p.id===activeId))activeId=pages[0]?.id||null;if(!object())selectedId=null}
function nameOf(p){return p.sourceId?sources.get(p.sourceId)?.name||tr("PDF","PDF"):tr("Blank page","Leere Seite")}
function selectedOrActive(){const picked=pages.filter(p=>selectedPages.has(p.id));return picked.length?picked:active()?[active()]:[]}
function setActive(id,draw=true){if(!pages.some(p=>p.id===id))return;activeId=id;selectedId=null;gesture=null;refresh(draw)}
function setTool(type){
 tool=type;pendingAsset=null;selectedId=null;gesture=null;
 for(const el of document.querySelectorAll("[data-tool]")){const yes=el.dataset.tool===tool;el.classList.toggle("selected",yes);if(el.classList.contains("tool"))el.setAttribute("aria-pressed",String(yes))}
 $("paper").style.cursor=type==="select"?"default":type==="text"||type==="replace"?"text":"crosshair";
 updateInspector();drawOverlay();status(toolMessage(type));
}
const toolMessage=type=>({select:tr("Select or move an added element.","Eingefügtes Element auswählen oder verschieben."),text:tr("Click on the page to add text.","Klicke auf die Seite, um Text einzufügen."),replace:tr("Click existing horizontal text to cover and replace it visually.","Klicke vorhandenen horizontalen Text an, um ihn visuell zu ersetzen."),pen:tr("Draw directly on the page.","Zeichne direkt auf die Seite."),highlight:tr("Drag to highlight an area.","Ziehe zum Markieren eines Bereichs."),rect:tr("Drag to draw a shape.","Ziehe eine Form auf."),cover:tr("Drag to cover visually — not secure redaction.","Ziehe zum visuellen Abdecken – keine sichere Schwärzung."),image:tr("Click on the page to place the image.","Klicke auf die Seite, um das Bild zu platzieren."),signature:tr("Click on the page to place the signature.","Klicke auf die Seite, um die Unterschrift zu platzieren.")}[type]||"");
function setBusy(value){busy=value;updateControls()}
function updateControls(){
 const p=active(),has=!!p,idx=pages.indexOf(p);
 for(const id of ["openBtn","addBtn","blankBtn","welcomeOpen","welcomeBlank","demoBtn","appendPage"])$(id).disabled=busy;
 for(const btn of document.querySelectorAll("[data-tool]"))btn.disabled=busy||!has;
 for(const id of ["signBtn","formBtn","imageBtn","quickImage","quickSign","allPages","noPages","pageMenuBtn","rangePage","stampPage","moveUp","moveDown","duplicatePage","rotatePage","extractPage","deletePage","exportBtn","zoomOut","zoomIn","zoomFit"])$(id).disabled=busy||!has;
 $("prevBtn").disabled=busy||idx<=0;$("nextBtn").disabled=busy||idx<0||idx===pages.length-1;
 $("undoBtn").disabled=busy||!history.past.length;$("redoBtn").disabled=busy||!history.future.length;
 $("pageCount").textContent=pages.length;
 $("pagePosition").textContent=has?(idx+1)+" / "+pages.length:"— / —";
 $("docName").textContent=docName||tr("Untitled document","Unbenanntes Dokument");
 $("docMeta").textContent=pages.length?pages.length+" "+tr("pages","Seiten")+" · "+tr("Local session","Lokale Sitzung"):tr("No document open","Kein Dokument geöffnet");
 $("emptyState").hidden=has;$("pageFrame").hidden=!has;
 $("dimensions").textContent=has?Math.round(p.width)+" × "+Math.round(p.height)+" pt":"";
}
function pageThumbKey(p){return(p.sourceId||"blank")+":"+p.sourceIndex+":"+p.rotation+":"+p.width+":"+p.height}
function makeThumb(p,node,version){
 const key=pageThumbKey(p);if(thumbs.has(key)){node.append(renderCachedThumb(thumbs.get(key)));return Promise.resolve()}
 return (async()=>{
  try{
   const c=document.createElement("canvas"),ratio=Math.min(126/p.width,150/p.height,0.5);
   await renderPage(sources.get(p.sourceId),p,c,ratio,formEdits.filter(e=>e.sourceId===p.sourceId));
   if(version!==thumbVersion)return;
   const r=rotation(p.rotation),dim=frameSize(c.width,c.height,r),out=document.createElement("canvas");out.width=dim.width;out.height=dim.height;
   const ctx=out.getContext("2d");ctx.translate(out.width/2,out.height/2);ctx.rotate(r*Math.PI/180);ctx.drawImage(c,-c.width/2,-c.height/2);
   thumbs.set(key,out.toDataURL());node.replaceChildren(renderCachedThumb(thumbs.get(key)));
  }catch{node.textContent=tr("Preview unavailable","Vorschau nicht verfügbar")}
 })();
}
function renderCachedThumb(url){const img=document.createElement("img");img.src=url;img.alt="";img.style.maxWidth="100%";img.style.maxHeight="150px";img.style.boxShadow="0 1px 5px #1c344029";return img}
function renderList(){
 const version=++thumbVersion,list=$("pageList"),scroll=list.scrollTop;list.replaceChildren();
 if(!pages.length){const p=document.createElement("p");p.className="side-empty";p.textContent=tr("Open a PDF to see its pages here.","Öffne eine PDF, um ihre Seiten zu sehen.");list.append(p);return}
 const jobs=[];
 pages.forEach((p,index)=>{
  const card=document.createElement("div");card.className="page-card"+(p.id===activeId?" active":"");card.tabIndex=0;card.setAttribute("role","button");card.setAttribute("aria-label",tr("Page ","Seite ")+(index+1));card.setAttribute("aria-selected",String(selectedPages.has(p.id)));card.draggable=!busy;
  card.onclick=()=>{if(!busy)setActive(p.id)};card.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!busy)setActive(p.id)}};
  card.ondragstart=e=>{if(busy)return;dragPageId=p.id;e.dataTransfer.setData("text/paperdesk-page",p.id);e.dataTransfer.effectAllowed="move"};
  card.ondragend=()=>dragPageId=null;
  card.ondragover=e=>{if(dragPageId){e.preventDefault();e.dataTransfer.dropEffect="move"}};
  card.ondrop=e=>{if(!dragPageId||busy)return;e.preventDefault();e.stopPropagation();if(dragPageId!==p.id){record();pages=movePage(pages,dragPageId,p.id,e.clientY>card.getBoundingClientRect().top+card.offsetHeight/2);refresh(false)}dragPageId=null};
  const media=document.createElement("div");media.className="page-thumb";
  const row=document.createElement("div");row.className="page-card-row";
  const check=document.createElement("input");check.type="checkbox";check.checked=selectedPages.has(p.id);check.disabled=busy;check.setAttribute("aria-label",tr("Select page ","Seite auswählen ")+(index+1));
  check.onclick=e=>e.stopPropagation();check.onchange=()=>{if(check.checked)selectedPages.add(p.id);else selectedPages.delete(p.id);card.setAttribute("aria-selected",String(check.checked))};
  const number=document.createElement("span");number.className="page-number";number.textContent=String(index+1)+(p.objects.length?" · ✎":"");
  const grip=document.createElement("span");grip.className="drag-grip";grip.textContent="⠿";grip.title=tr("Drag to reorder","Zum Sortieren ziehen");row.append(check,number,grip);
  const source=document.createElement("div");source.className="page-source";source.textContent=nameOf(p);source.title=source.textContent;card.append(media,row,source);list.append(card);jobs.push([p,media]);
 });
 list.scrollTop=scroll;
 (async()=>{for(const [p,node] of jobs){if(version!==thumbVersion)break;await makeThumb(p,node,version)}})();
}
function calculateZoom(p){
 const dims=frameSize(p.width,p.height,p.rotation),box=$("canvasScroll");
 if(fitMode)zoom=clamp(Math.min((box.clientWidth-48)/dims.width,(box.clientHeight-45)/dims.height,1.3),.15,3);
 scale=zoom;pixelScale=Math.min(scale*Math.min(window.devicePixelRatio||1,2),Math.sqrt(10000000/(p.width*p.height)));
 const width=p.width*scale,height=p.height*scale,frame=frameSize(width,height,p.rotation);
 $("paper").style.width=width+"px";$("paper").style.height=height+"px";$("paper").style.left=(frame.width-width)/2+"px";$("paper").style.top=(frame.height-height)/2+"px";$("paper").style.transform="rotate("+p.rotation+"deg)";
 $("pageFrame").style.width=frame.width+"px";$("pageFrame").style.height=frame.height+"px";$("zoomFit").textContent=Math.round(zoom*100)+"%";
}
async function renderActive(){
 const version=++renderVersion,p=active();
 if(!p){$("pageFrame").hidden=true;return}
 calculateZoom(p);const off=document.createElement("canvas");
 try{
  await renderPage(sources.get(p.sourceId),p,off,pixelScale,formEdits.filter(e=>e.sourceId===p.sourceId));
  if(version!==renderVersion||activeId!==p.id)return;
  const c=$("pdfCanvas");c.width=off.width;c.height=off.height;c.getContext("2d").drawImage(off,0,0);drawOverlay();updateSelection();
 }catch(err){if(version===renderVersion)toast(tr("Could not display page: ","Seite konnte nicht angezeigt werden: ")+err.message)}
}
function drawOverlay(extra=null){
 const p=active();if(!p)return;
 const c=$("editCanvas"),w=Math.max(1,Math.ceil(p.width*pixelScale)),h=Math.max(1,Math.ceil(p.height*pixelScale));
 if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;
 renderOverlay(c,p,assets,pixelScale,extra);updateSelection();
}
function updateSelection(){
 const o=object(),box=$("selectionBox");box.hidden=!o||tool!=="select";
 if(o){box.style.left=o.x*scale+"px";box.style.top=o.y*scale+"px";box.style.width=o.w*scale+"px";box.style.height=o.h*scale+"px"}
}
function refresh(draw=true,list=true){validActive();updateControls();if(list)renderList();updateInspector();if(draw)renderActive();else drawOverlay()}
function touchChange(){downloaded=false;updateControls();drawOverlay();renderList()}
function addBlank(){
 if(busy)return;record();const p=makePage();const idx=pages.findIndex(p=>p.id===activeId);pages.splice(idx<0?pages.length:idx+1,0,p);activeId=p.id;selectedPages=new Set();selectedId=null;refresh(true);status(tr("Blank A4 page added.","Leere A4-Seite hinzugefügt."))
}
async function importFiles(files,mode="open"){
 if(busy||!files.length)return;
 if(mode==="open"&&pages.length&&!confirm(tr("Open a new document and discard this workspace?","Neues Dokument öffnen und diesen Arbeitsstand verwerfen?")))return;
 setBusy(true);let staged=[],addedSources=[],errors=[],totalBytes=mode==="append"?[...sources.values()].reduce((n,s)=>n+s.size,0):0;
 try{
  for(const file of files){
   if(!/\.pdf$/i.test(file.name)&&file.type!=="application/pdf"){errors.push(file.name+": "+tr("Not a PDF","Keine PDF"));continue}
   if(file.size>100*1024*1024){errors.push(file.name+": "+tr("File exceeds 100 MB","Datei über 100 MB"));continue}
   if(totalBytes+file.size>250*1024*1024){errors.push(file.name+": "+tr("Workspace exceeds 250 MB","Arbeitsbereich über 250 MB"));continue}
   status(tr("Opening ","Öffne ")+file.name+"…");
   let src;
   try{
    src=await readSource(new Uint8Array(await file.arrayBuffer()),file.name);const count=src.view.numPages,id=uid("source");
    if(count+staged.length+(mode==="append"?pages.length:0)>500){throw Error(tr("Maximum 500 pages per workspace","Maximal 500 Seiten pro Arbeitsbereich"))}
    const batch=[];for(let i=0;i<count;i++){const info=await viewInfo(src,i);if(info.width<1||info.height<1||info.width*info.height>50000000)throw Error(tr("Page dimensions unsupported","Seitengröße nicht unterstützt"));batch.push(makePage(id,i,info.width,info.height,info.baseRotation))}
    staged.push(...batch);addedSources.push([id,src]);totalBytes+=file.size;
   }catch(err){if(src)try{await src.view.destroy()}catch{}errors.push(file.name+": "+err.message)}
  }
  if(staged.length){
   if(mode==="open"){for(const src of sources.values())src.view.destroy().catch(()=>{});sources.clear();assets.clear();thumbs.clear();pages=[];formEdits=[];history.clear();selectedPages.clear();docName=files.length===1?files[0].name:tr("Merged document","Zusammengeführtes Dokument")}
   else record();
   addedSources.forEach(([id,src])=>sources.set(id,src));pages.push(...staged);activeId=staged[0].id;selectedId=null;downloaded=false;fitMode=true;setTool("select");
   if(!docName)docName=files.length===1?files[0].name:tr("Merged document","Zusammengeführtes Dokument");
   toast(tr("Added ","Hinzugefügt: ")+staged.length+" "+tr("pages","Seiten")+(errors.length?" · "+errors.join("; "):""))
  }else if(errors.length)toast(errors.join("; "));
 }finally{setBusy(false);refresh(true)}
}
function chooseFiles(mode){importMode=mode;$("pdfInput").click()}
$("pdfInput").onchange=e=>{const files=Array.from(e.target.files);e.target.value="";importFiles(files,importMode)};
$("openBtn").onclick=$("welcomeOpen").onclick=()=>chooseFiles("open");
$("addBtn").onclick=()=>chooseFiles("append");
$("blankBtn").onclick=$("welcomeBlank").onclick=$("appendPage").onclick=addBlank;
$("demoBtn").onclick=async()=>{try{const bytes=await samplePDF();await importFiles([new File([bytes],"paperdesk-sample.pdf",{type:"application/pdf"})],"open")}catch(err){toast(err.message)}};
$("workspace").addEventListener("dragover",e=>{if(Array.from(e.dataTransfer.types).includes("Files")){e.preventDefault();$("canvasScroll").classList.add("drag-over")}});
$("workspace").addEventListener("dragleave",e=>{if(!$("workspace").contains(e.relatedTarget))$("canvasScroll").classList.remove("drag-over")});
$("workspace").addEventListener("drop",e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();$("canvasScroll").classList.remove("drag-over");importFiles(Array.from(e.dataTransfer.files),pages.length?"append":"open")});
$("prevBtn").onclick=()=>setActive(pages[pages.indexOf(active())-1]?.id);$("nextBtn").onclick=()=>setActive(pages[pages.indexOf(active())+1]?.id);
function zoomTo(value){fitMode=false;zoom=clamp(value,.15,3);renderActive()}
$("zoomOut").onclick=()=>zoomTo(zoom/1.2);$("zoomIn").onclick=()=>zoomTo(zoom*1.2);$("zoomFit").onclick=()=>{fitMode=true;renderActive()};
let resizeTimer;window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(active()&&fitMode)renderActive()},120)});
$("pageMenuBtn").onclick=()=>{$("pageMenu").hidden=!$("pageMenu").hidden};
$("rangePage").onclick=()=>{$("rangeValue").value=[...selectedPages].map(id=>pages.findIndex(p=>p.id===id)+1).filter(n=>n>0).sort((a,b)=>a-b).join(",");$("rangeError").hidden=true;$("rangeDialog").showModal();$("rangeValue").focus()};
$("applyRange").onclick=()=>{
 try{const numbers=parsePageRange($("rangeValue").value,pages.length);selectedPages=new Set(numbers.map(n=>pages[n-1].id));$("rangeDialog").close();renderList();toast(numbers.length+" "+tr("pages selected.","Seiten ausgewählt."))}
 catch(err){$("rangeError").textContent=tr("Enter valid pages between 1 and ","Gib gültige Seiten zwischen 1 und ")+pages.length+"."; $("rangeError").hidden=false}
};
$("stampPage").onclick=()=>{$("stampError").hidden=true;$("stampSelected").checked=selectedPages.size>0;$("stampDialog").showModal()};
$("stampType").onchange=()=>{
 const watermark=$("stampType").value==="watermark";
 $("stampText").value=watermark?tr("CONFIDENTIAL","VERTRAULICH"):"{n} / {total}";$("stampStart").disabled=watermark;$("stampPattern").hidden=watermark;$("stampSize").value=watermark?"38":"12";$("stampPosition").value=watermark?"center":"bottom";$("stampOpacity").value=watermark?"24":"100";
};
$("applyStamp").onclick=()=>{
 if(busy)return;const selected=$("stampSelected").checked,chosen=selected?selectedOrActive():pages;
 const type=$("stampType").value,text=$("stampText").value.trim(),start=Number($("stampStart").value),size=Number($("stampSize").value),opacity=Number($("stampOpacity").value);
 if(!chosen.length||!text||text.length>80||!Number.isInteger(start)||start<0||start>999999||size<6||size>100||opacity<10||opacity>100||!Number.isFinite(size)||!Number.isFinite(opacity)){
  $("stampError").textContent=tr("Enter valid pages, text, size and opacity.","Gültige Seiten, Text, Größe und Deckkraft eingeben.");$("stampError").hidden=false;return;
 }
 record();chosen.forEach((p,i)=>{
  const label=type==="number"?text.replace(/\{n\}/g,String(start+i)).replace(/\{total\}/g,String(chosen.length)):text;
  p.objects.push(stampObject(p,label,{size,position:$("stampPosition").value,color:$("stampColor").value,opacity:opacity/100,bold:type==="watermark"}));
 });
 $("stampDialog").close();selectedId=null;refresh(false);toast(tr("Text added to ","Text hinzugefügt auf ")+chosen.length+" "+tr("pages.","Seiten."));
};
$("allPages").onclick=()=>{selectedPages=new Set(pages.map(p=>p.id));renderList()};
$("noPages").onclick=()=>{selectedPages.clear();renderList()};
$("moveUp").onclick=()=>{record();pages=moveSelected(pages,selectedOrActive().map(p=>p.id),-1);refresh(false)};
$("moveDown").onclick=()=>{record();pages=moveSelected(pages,selectedOrActive().map(p=>p.id),1);refresh(false)};
$("duplicatePage").onclick=()=>{const chosen=new Set(selectedOrActive().map(p=>p.id));if(pages.length+chosen.size>500){toast(tr("Maximum 500 pages.","Maximal 500 Seiten."));return}record();const copies=[];pages=pages.flatMap(p=>{if(!chosen.has(p.id))return[p];const copy=duplicatePage(p);copies.push(copy);return[p,copy]});activeId=copies[0]?.id||activeId;selectedId=null;selectedPages=new Set(copies.map(p=>p.id));refresh(true)};
$("rotatePage").onclick=()=>{record();selectedOrActive().forEach(p=>p.rotation=rotation(p.rotation+90));refresh(true)};
$("deletePage").onclick=()=>{const chosen=new Set(selectedOrActive().map(p=>p.id));if(!chosen.size)return;record();pages=pages.filter(p=>!chosen.has(p.id));selectedPages.clear();selectedId=null;validActive();refresh(true)};
$("undoBtn").onclick=()=>{const s=history.undo(snapshot());if(s)restore(s)};$("redoBtn").onclick=()=>{const s=history.redo(snapshot());if(s)restore(s)};
$("toggleInspector").onclick=()=>{const open=$("inspector").classList.toggle("open");$("toggleInspector").setAttribute("aria-expanded",String(open))};
function revealInspector(){if(window.innerWidth<=780){$("inspector").classList.add("open");$("toggleInspector").setAttribute("aria-expanded","true")}}
document.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>{if(active()&&!busy)setTool(b.dataset.tool)});
function pointAt(e){
 const p=active(),r=$("pageFrame").getBoundingClientRect();
 const q=inversePoint((e.clientX-r.left)/scale,(e.clientY-r.top)/scale,p.width,p.height,p.rotation);
 return{x:clamp(q.x,0,p.width),y:clamp(q.y,0,p.height)};
}
function newText(p,point,old=null){
 const size=old?.fontSize||18,w=old?.w||Math.min(230,p.width-point.x),h=old?.h||Math.min(60,p.height-point.y);
 return fitObject({id:uid("object"),type:old?"replace":"text",x:old?.x??point.x,y:old?.y??point.y,w:Math.max(45,w),h:Math.max(size*1.35,h),font:"sans",fontSize:size,text:old?.text||tr("Type your text","Dein Text"),color:"#26343e",opacity:1,bold:false,italic:false,underline:false,align:"left"},p)
}
function selectNew(o,focusText=false){
 const p=active();record();p.objects.push(fitObject(o,p));setTool("select");selectedId=o.id;refresh(false);revealInspector();
 if(focusText){$("textValue").focus();$("textValue").select()}
}
let replaceBusy=false;
$("paper").addEventListener("pointerdown",async e=>{
 const p=active();if(!p||busy||replaceBusy||e.button!==0)return;e.preventDefault();const q=pointAt(e);
 if(tool==="text"){selectNew(newText(p,q),true);return}
 if(tool==="replace"){
  replaceBusy=true;const id=p.id;try{const hit=await textHit(sources.get(p.sourceId),p,q);if(activeId!==id||tool!=="replace")return;
   if(!hit){toast(tr("No horizontal text found here. Use Text or Cover instead.","Kein horizontaler Text gefunden. Verwende Text oder Abdecken."));return}
   selectNew(newText(p,q,hit),true);toast(tr("Visual replacement: the original content remains underneath.","Visuelle Ersetzung: Der ursprüngliche Inhalt bleibt darunter erhalten."));
  }catch(err){toast(err.message)}finally{replaceBusy=false}return;
 }
 if((tool==="image"||tool==="signature")&&pendingAsset){
  const a=assets.get(pendingAsset),w=Math.min(p.width*.55,tool==="signature"?185:240,a.width),h=w*a.height/a.width,factor=Math.min(1,p.height*.65/h);
  selectNew({id:uid("object"),type:tool,assetId:pendingAsset,x:q.x,y:q.y,w:w*factor,h:h*factor,opacity:1});return;
 }
 if(tool==="select"){
  const resize=e.target===$("resizeHandle"),o=resize?object():objectAt(p,q);
  selectedId=o?.id||null;updateInspector();updateSelection();
  if(!o)return;
  gesture={type:resize?"resize":"move",start:q,original:clone(o),id:o.id,recorded:false,pointer:e.pointerId};
 }else{
  gesture={type:"draw",tool,start:q,end:q,points:[q],pointer:e.pointerId};
 }
 $("paper").setPointerCapture(e.pointerId);
});
function draftFrom(g){
 const p=active(),color=$("defaultColor").value,stroke=+$("defaultStroke").value;
 if(g.tool==="pen")return drawPathToObject(g.points,stroke,color);
 const box=normalizedBox(g.start,g.end);
 return fitObject({id:uid("object"),type:g.tool,...box,color:g.tool==="cover"?"#ffffff":g.tool==="highlight"?"#ffe05c":color,stroke,opacity:g.tool==="highlight"?.38:1,shape:"rect",filled:false},p);
}
$("paper").addEventListener("pointermove",e=>{
 if(!gesture||gesture.pointer!==e.pointerId||busy||!active())return;const q=pointAt(e);
 if(gesture.type==="draw"){
  gesture.end=q;if(gesture.tool==="pen")gesture.points.push(q);
  drawOverlay(draftFrom(gesture));return;
 }
 const o=object();if(!o||o.id!==gesture.id)return;const dx=q.x-gesture.start.x,dy=q.y-gesture.start.y;
 if(!gesture.recorded&&Math.hypot(dx,dy)>1){record();gesture.recorded=true}
 if(!gesture.recorded)return;
 if(gesture.type==="move"){o.x=gesture.original.x+dx;o.y=gesture.original.y+dy}
 else{const base=gesture.original;if((o.type==="image"||o.type==="signature")&&!e.shiftKey){const factor=Math.max(.04,Math.min((base.w+dx)/base.w,(base.h+dy)/base.h));o.w=base.w*factor;o.h=base.h*factor}else{o.w=base.w+dx;o.h=base.h+dy}}
 fitObject(o,active());drawOverlay();$("objWidth").value=Math.round(o.w);$("objHeight").value=Math.round(o.h);
});
function finishGesture(e,cancel=false){
 if(!gesture||gesture.pointer!==e.pointerId)return;const g=gesture;gesture=null;
 if(g.type==="draw"&&!cancel){
  if(g.tool==="pen"||Math.hypot(g.end.x-g.start.x,g.end.y-g.start.y)>3){const o=draftFrom(g);record();active().objects.push(fitObject(o,active()));setTool("select");selectedId=o.id;refresh(false);return}
 }else if(g.recorded){renderList();updateControls()}
 drawOverlay();updateInspector();
}
$("paper").addEventListener("pointerup",e=>finishGesture(e));$("paper").addEventListener("pointercancel",e=>finishGesture(e,true));
$("paper").addEventListener("dblclick",()=>{const o=object();if(o&&["text","replace"].includes(o.type)){revealInspector();$("textValue").focus();$("textValue").select()}});
function updateInspector(){
 const o=object();$("nothingSelected").hidden=!!o||tool!=="select";$("selectedProperties").hidden=!o;$("toolSettings").hidden=!!o||!["pen","highlight","rect","cover","text","replace"].includes(tool);
 $("toolHint").textContent=toolMessage(tool);
 if(!o)return;
 $("objectType").textContent=({text:tr("Text","Text"),replace:tr("Visual replacement","Visuelle Ersetzung"),pen:tr("Drawing","Zeichnung"),highlight:tr("Highlight","Markierung"),cover:tr("Visual cover","Visuelle Abdeckung"),rect:tr("Shape","Form"),image:tr("Image","Bild"),signature:tr("Signature","Unterschrift")})[o.type];
 const text=["text","replace"].includes(o.type);$("textProperties").hidden=!text;$("colorProperties").hidden=["image","signature"].includes(o.type);$("strokeProperties").hidden=!["pen","rect"].includes(o.type);$("shapeProperties").hidden=o.type!=="rect";$("coverWarning").hidden=!["replace","cover"].includes(o.type);
 if(text){$("textValue").value=o.text;$("fontFamily").value=o.font;$("fontSize").value=Math.round(o.fontSize);$("align").value=o.align;for(const id of ["bold","italic","underline"]){$(id).classList.toggle("active",!!o[id]);$(id).setAttribute("aria-pressed",String(!!o[id]))}}
 $("color").value=o.color||"#26343e";$("colorLabel").textContent=o.color||"#26343e";$("stroke").value=o.stroke||2;$("opacity").value=Math.round((o.opacity??1)*100);$("opacityLabel").textContent=$("opacity").value+"%";$("objWidth").value=Math.round(o.w);$("objHeight").value=Math.round(o.h);$("shapeType").value=o.shape||"rect";$("shapeFill").checked=!!o.filled;
}
function growText(o){
 const ctx=document.createElement("canvas").getContext("2d"),quarter=!!(o.turn%180),inner=quarter?{...o,w:o.h,h:o.w}:o;ctx.font=fontString(inner);const lines=textLines(ctx,inner),needed=(o.fontSize||18)*1.25*Math.max(1,lines.length)+5;
 if(quarter)o.w=Math.max(o.w,Math.min(active().width-o.x,needed));else o.h=Math.max(o.h,Math.min(active().height-o.y,needed));
}
let editField=null;
function bindProperty(id,fn){
 const input=$(id);input.addEventListener("input",()=>{
  const o=object();if(!o||busy)return;
  if(editField!==id){record();editField=id}
  fn(o,input);fitObject(o,active());drawOverlay();updateControls();
 });
 input.addEventListener("change",()=>{editField=null;updateInspector();renderList()});
 input.addEventListener("blur",()=>{editField=null});
}
bindProperty("textValue",(o,input)=>{o.text=input.value;growText(o)});
bindProperty("fontFamily",(o,input)=>{o.font=input.value;growText(o)});
bindProperty("fontSize",(o,input)=>{o.fontSize=clamp(Number(input.value)||6,6,200);growText(o)});
bindProperty("align",(o,input)=>o.align=input.value);
bindProperty("color",(o,input)=>{o.color=input.value;$("colorLabel").textContent=input.value});
bindProperty("stroke",(o,input)=>o.stroke=Number(input.value));
bindProperty("opacity",(o,input)=>{o.opacity=Number(input.value)/100;$("opacityLabel").textContent=input.value+"%"});
bindProperty("objWidth",(o,input)=>{const prev=o.w;o.w=clamp(Number(input.value)||5,5,active().width);if(["image","signature"].includes(o.type)){o.h*=o.w/prev;const f=Math.min(1,active().height/o.h);o.w*=f;o.h*=f}});
bindProperty("objHeight",(o,input)=>{const prev=o.h;o.h=clamp(Number(input.value)||5,5,active().height);if(["image","signature"].includes(o.type)){o.w*=o.h/prev;const f=Math.min(1,active().width/o.w);o.w*=f;o.h*=f}});
bindProperty("shapeType",(o,input)=>o.shape=input.value);
bindProperty("shapeFill",(o,input)=>o.filled=input.checked);
for(const id of ["bold","italic","underline"])$(id).onclick=()=>{const o=object();if(!o||busy)return;record();o[id]=!o[id];growText(o);updateInspector();touchChange()};
function removeObject(){const p=active();if(!object()||busy)return;record();p.objects=p.objects.filter(o=>o.id!==selectedId);selectedId=null;refresh(false)}
$("deleteObject").onclick=removeObject;
$("bringFront").onclick=()=>{const p=active(),o=object();if(!o||busy)return;record();p.objects=p.objects.filter(x=>x.id!==o.id);p.objects.push(o);refresh(false)};
$("copyObject").onclick=()=>{const o=object();if(o&&!busy)selectNew({...clone(o),id:uid("object"),x:o.x+12,y:o.y+12})};
async function imageAsset(file){
 if(!file||!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>25*1024*1024)throw Error(tr("Choose a PNG, JPEG, WebP or GIF under 25 MB.","Wähle PNG, JPEG, WebP oder GIF unter 25 MB."));
 const url=URL.createObjectURL(file),img=new Image();
 try{
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error(tr("Image cannot be decoded.","Bild kann nicht gelesen werden.")));img.src=url});
  if(img.naturalWidth*img.naturalHeight>50000000)throw Error(tr("Image exceeds 50 megapixels.","Bild über 50 Megapixel."));
  const ratio=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
  return canvas;
 }finally{URL.revokeObjectURL(url)}
}
function registerAsset(canvas){const id=uid("asset");assets.set(id,{image:canvas,width:canvas.width,height:canvas.height});return id}
function pickImage(){if(active()&&!busy)$("imageInput").click()}
$("imageBtn").onclick=$("quickImage").onclick=pickImage;
$("imageInput").onchange=async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{const id=registerAsset(await imageAsset(file));setTool("image");pendingAsset=id;status(toolMessage("image"))}catch(err){toast(err.message)}};
let formSourceId=null,formInputs=[];
function formValue(sourceId,field){const edit=formEdits.find(e=>e.sourceId===sourceId&&e.name===field.name);return edit?edit.value:field.value}
function formElement(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
function openForms(){
 const p=active(),src=sources.get(p?.sourceId);formSourceId=p?.sourceId||null;formInputs=[];$("formFields").replaceChildren();$("formError").hidden=true;
 const fields=src?.formFields||[];$("formSummary").textContent=fields.length?fields.length+" "+tr("fields in ","Felder in ")+src.name:src?.formError?tr("Form fields could not be read.","Formularfelder konnten nicht gelesen werden."):tr("No interactive fields detected. Scanned or printed forms can still be filled using the Text tool.","Keine interaktiven Felder erkannt. Gescannte oder gedruckte Formulare kannst du mit dem Textwerkzeug ausfüllen.");
 for(const field of fields){
  const row=formElement("div",undefined,"form-field"),label=formElement("label",field.name+(field.required?" *":""));
  const value=formValue(formSourceId,field),id="form-input-"+formInputs.length;
  row.append(label);
  if(field.type==="unsupported"){row.append(formElement("p",tr("Unsupported field type","Nicht unterstützter Feldtyp"),"muted"));$("formFields").append(row);continue}
  let input;
  if(field.type==="checkbox"){input=formElement("input");input.type="checkbox";input.checked=!!value}
  else if(field.type==="text"){input=formElement(field.multiline?"textarea":"input");if(!field.multiline)input.type=field.password?"password":"text";input.value=value||"";if(field.maxLength)input.maxLength=field.maxLength}
  else if(field.editable&&!field.multi){input=formElement("input");input.type="text";input.value=value||"";const list=formElement("datalist");list.id=id+"-options";for(const option of field.options){const el=formElement("option");el.value=option;list.append(el)}input.setAttribute("list",list.id);row.append(list)}
  else{input=formElement("select");input.multiple=!!field.multi;
   if(!field.multi){const empty=formElement("option",tr("No selection","Keine Auswahl"));empty.value="";input.append(empty)}
   for(const option of field.options){const el=formElement("option",option);el.value=option;el.selected=Array.isArray(value)?value.includes(option):value===option;input.append(el)}
   if(!field.multi)input.value=value||"";
  }
  label.htmlFor=id;input.id=id;input.disabled=field.readOnly;row.append(input);
  if(field.readOnly)row.append(formElement("small",tr("Read only","Schreibgeschützt"),"muted"));
  formInputs.push({field,input});$("formFields").append(row);
 }
 $("applyForms").disabled=!fields.some(f=>!f.readOnly&&f.type!=="unsupported");$("formDialog").showModal();
}
$("formBtn").onclick=openForms;
$("applyForms").onclick=()=>{
 if(!formSourceId||busy)return;
 try{
  const changed=[];
  for(const {field,input} of formInputs){
   if(field.readOnly)continue;
   const raw=field.type==="checkbox"?input.checked:field.multi?Array.from(input.selectedOptions,o=>o.value):input.value;
   const value=normalizeValue(field,raw);
   if(JSON.stringify(value)!==JSON.stringify(formValue(formSourceId,field)))changed.push({sourceId:formSourceId,name:field.name,value});
  }
  if(changed.length){
   record();for(const edit of changed){formEdits=formEdits.filter(e=>e.sourceId!==edit.sourceId||e.name!==edit.name);formEdits.push(edit)}
   thumbs.clear();refresh(true);toast(changed.length+" "+tr("form fields updated.","Formularfelder aktualisiert."));
  }
  $("formDialog").close();
 }catch(err){$("formError").textContent=tr("Invalid form value: ","Ungültiger Formularwert: ")+err.message;$("formError").hidden=false}
};
let signMode="draw",signImage=null,signHasInk=false,signDrawing=false;
const sign=$("signCanvas"),signCtx=sign.getContext("2d");
function clearSignature(){signCtx.clearRect(0,0,sign.width,sign.height);signHasInk=false}
function signPoint(e){const r=sign.getBoundingClientRect();return{x:(e.clientX-r.left)*sign.width/r.width,y:(e.clientY-r.top)*sign.height/r.height}}
sign.addEventListener("pointerdown",e=>{if(e.button!==0)return;e.preventDefault();signDrawing=true;sign.setPointerCapture(e.pointerId);const q=signPoint(e);signCtx.strokeStyle="#173852";signCtx.lineWidth=3.5;signCtx.lineCap="round";signCtx.lineJoin="round";signCtx.beginPath();signCtx.moveTo(q.x,q.y);signCtx.lineTo(q.x+.3,q.y+.3);signCtx.stroke();signHasInk=true});
sign.addEventListener("pointermove",e=>{if(!signDrawing)return;const q=signPoint(e);signCtx.lineTo(q.x,q.y);signCtx.stroke()});
sign.addEventListener("pointerup",()=>signDrawing=false);sign.addEventListener("pointercancel",()=>signDrawing=false);
$("clearSign").onclick=clearSignature;
function changeSignMode(mode){signMode=mode;for(const btn of document.querySelectorAll("[data-sign-mode]"))btn.classList.toggle("active",btn.dataset.signMode===mode);$("signDraw").hidden=mode!=="draw";$("signType").hidden=mode!=="type";$("signImage").hidden=mode!=="image"}
document.querySelectorAll("[data-sign-mode]").forEach(b=>b.onclick=()=>changeSignMode(b.dataset.signMode));
function openSignature(){if(!active()||busy)return;clearSignature();$("signatureText").value="";$("typedPreview").textContent="";$("signatureFile").value="";$("signImagePreview").hidden=true;signImage=null;changeSignMode("draw");$("signatureDialog").showModal()}
$("signBtn").onclick=$("quickSign").onclick=openSignature;
$("signatureText").oninput=()=>{$("typedPreview").textContent=$("signatureText").value};
$("signatureFile").onchange=async e=>{try{signImage=await imageAsset(e.target.files[0]);$("signImagePreview").src=signImage.toDataURL();$("signImagePreview").hidden=false}catch(err){signImage=null;$("signImagePreview").hidden=true;toast(err.message)}};
function croppedInk(canvas){
 const {width:w,height:h}=canvas,ctx=canvas.getContext("2d"),a=ctx.getImageData(0,0,w,h).data;let minX=w,minY=h,maxX=-1,maxY=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>8){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
 if(maxX<0)throw Error(tr("Draw a signature first.","Zeichne zuerst eine Unterschrift."));
 const out=document.createElement("canvas"),pad=5;out.width=maxX-minX+1+pad*2;out.height=maxY-minY+1+pad*2;out.getContext("2d").drawImage(canvas,minX,minY,maxX-minX+1,maxY-minY+1,pad,pad,maxX-minX+1,maxY-minY+1);return out;
}
$("placeSignature").onclick=()=>{
 try{
  let canvas;
  if(signMode==="draw"){if(!signHasInk)throw Error(tr("Draw a signature first.","Zeichne zuerst eine Unterschrift."));canvas=croppedInk(sign)}
  else if(signMode==="type"){
   const name=$("signatureText").value.trim();if(!name)throw Error(tr("Enter your name.","Gib deinen Namen ein."));
   canvas=document.createElement("canvas");const measure=canvas.getContext("2d");measure.font="italic 65px Georgia";canvas.width=Math.min(4000,Math.ceil(measure.measureText(name).width+30));canvas.height=120;const ctx=canvas.getContext("2d");ctx.font="italic 65px Georgia";ctx.fillStyle="#193b57";ctx.fillText(name,12,82,canvas.width-24);canvas=croppedInk(canvas);
  }else{if(!signImage)throw Error(tr("Choose a signature image first.","Wähle zuerst ein Unterschriftsbild."));canvas=signImage}
  const id=registerAsset(canvas);$("signatureDialog").close();setTool("signature");pendingAsset=id;status(toolMessage("signature"));
 }catch(err){toast(err.message)}
};
for(const btn of document.querySelectorAll(".close-dialog"))btn.onclick=()=>btn.closest("dialog").close();
function updateFormExportNote(){
 const choice=$("onlySelected").checked?selectedOrActive():pages;
 const has=choice.some(p=>sources.get(p.sourceId)?.formFields?.length),keep=canKeepForm(choice,sources);
 $("formExportNote").hidden=!has;$("formExportNote").textContent=keep?tr("Interactive form fields will remain editable in the PDF.","Interaktive Formularfelder bleiben in der PDF bearbeitbar."):tr("For merged, reordered or extracted pages, form values are flattened into page content.","Bei zusammengeführten, umsortierten oder extrahierten Seiten werden Formularwerte fest in den Seiteninhalt übernommen.");
}
$("onlySelected").onchange=updateFormExportNote;
function openExport(selected=false){
 if(!pages.length||busy)return;
 $("exportName").value=exportName((docName||"paperdesk").replace(/\.pdf$/i,"")+"-edited");$("onlySelected").checked=selected;$("onlySelected").disabled=!selectedPages.size&&!active();$("exportProgress").textContent="";updateFormExportNote();$("exportDialog").showModal()
}
$("exportBtn").onclick=()=>openExport(false);$("extractPage").onclick=()=>openExport(true);
$("confirmExport").onclick=async()=>{
 if(busy)return;const chosen=$("onlySelected").checked?selectedOrActive():pages;
 if(!chosen.length){toast(tr("Select at least one page.","Wähle mindestens eine Seite."));return}
 setBusy(true);$("confirmExport").disabled=true;
 try{
  const result=await createPDF(chosen,sources,assets,(n,total)=>{$("exportProgress").textContent=tr("Creating PDF: ","PDF wird erstellt: ")+n+" / "+total},formEdits);
  const blob=new Blob([result],{type:"application/pdf"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=exportName($("exportName").value);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
  if(chosen.length===pages.length)downloaded=true;$("exportDialog").close();toast(tr("PDF ready: ","PDF fertig: ")+chosen.length+" "+tr("pages","Seiten"));
 }catch(err){$("exportProgress").textContent=tr("Export failed: ","Export fehlgeschlagen: ")+err.message}
 finally{setBusy(false);$("confirmExport").disabled=false}
};
document.addEventListener("suite:privacy-details",()=>$("privacyDialog").showModal());
document.addEventListener("suite:language",event=>{translate(event.detail);refresh(false);status(toolMessage(tool))});
window.addEventListener("keydown",e=>{
 if(e.target.matches("input,textarea,select")||document.querySelector("dialog[open]"))return;
 const ctrl=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(ctrl&&k==="s"){e.preventDefault();openExport(false)}
 if(ctrl&&k==="z"){e.preventDefault();if(!busy)(e.shiftKey?$("redoBtn"):$("undoBtn")).click()}
 if(ctrl&&k==="y"){e.preventDefault();$("redoBtn").click()}
 if((e.key==="Delete"||e.key==="Backspace")&&object()){e.preventDefault();removeObject()}
 if(e.key==="Escape")setTool("select");
});
window.addEventListener("beforeunload",e=>{if(pages.length&&!downloaded){e.preventDefault();e.returnValue=""}});
translate(window.Suite?.language||"de");refresh(true);status(tr("Ready","Bereit"));
