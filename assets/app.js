"use strict";
const $ = id => document.getElementById(id);
const de = document.documentElement.lang === "de";
const t = (en, german) => de ? german : en;
const number = new Intl.NumberFormat(de ? "de-DE" : "en-US", {maximumFractionDigits:1});
const bytes = n => number.format(n < 1048576 ? n/1024 : n/1048576) + (n < 1048576 ? " KB" : " MB");
let items = [], busy = false, latestDownloadUrl = null;
const message = text => { $("message").textContent = text; };
const element = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };
const button = (text, label, action) => { const el=element("button","secondary compact",text); el.type="button"; el.setAttribute("aria-label",label); el.onclick=action; return el; };
function pdfInfo(){
  const groups=groupImagesByFolder(items), selected=items.filter(i=>i.selected!==false).length, per=+$("pdfLayout").value;
  const groupPages=groups.reduce((sum,g)=>sum+Math.ceil(g.images.length/per),0);
  $("pdfCount").textContent=t(`${selected} selected · ${Math.ceil(selected/per)} pages · ${groups.length} folder PDFs / ${groupPages} pages`,`${selected} markiert · ${Math.ceil(selected/per)} Seiten · ${groups.length} Ordner-PDFs / ${groupPages} Seiten`);
  $("pdf").disabled=busy||!selected; $("folderPDF").disabled=busy||!selected;
}
function render(){
  $("count").textContent=items.length;
  const list=$("list"); list.replaceChildren();
  if(!items.length) list.append(element("div","empty",t("No images yet. Select files or a folder to get started.","Noch keine Bilder. Wähle Dateien oder einen Ordner aus.")));
  items.forEach((it,index)=>{
    const row=element("div","row"), check=element("input"), img=element("img");
    check.type="checkbox"; check.checked=it.selected!==false; check.disabled=busy;
    check.setAttribute("aria-label",t("Select for PDF: ","Für PDF markieren: ")+it.file.name);
    check.onchange=()=>{it.selected=check.checked;pdfInfo()};
    img.src=it.url; img.alt=""; img.loading="lazy";
    const detail=element("div","details"), name=element("div","name",it.path||it.file.name);
    name.title=it.path||it.file.name;
    const status=it.error || (it.out
      ? `${bytes(it.file.size)} → ${bytes(it.out.size)} · ${it.w} × ${it.h} px · ${it.out.size<=it.file.size ? number.format((1-it.out.size/it.file.size)*100)+"% "+t("saved","gespart") : number.format((it.out.size/it.file.size-1)*100)+"% "+t("larger","größer")}`
      : bytes(it.file.size)+" · "+(it.processing?t("Processing…","Wird verarbeitet…"):t("Ready","Bereit")));
    detail.append(name,element("div","status"+(it.error?" error":""),status));
    const controls=element("div","row-controls");
    if(it.out){
      controls.append(button(t("Compare","Vergleich"),t("Compare ","Vergleichen ")+it.file.name,()=>{$("before").src=it.url;$("after").src=it.resultUrl;$("preview").showModal()}));
      const link=element("a","secondary compact",t("Download","Download"));link.href=it.resultUrl;link.download=it.name;controls.append(link);
    }
    for (const [symbol,delta] of [["↑",-1],["↓",1]]) {
      const label=it.file.name+(delta<0?t(" move up"," nach oben"):t(" move down"," nach unten"));
      const move=button(symbol,label,()=>{[items[index],items[index+delta]]=[items[index+delta],items[index]];render()});
      move.disabled=busy||index+delta<0||index+delta>=items.length;controls.append(move);
    }
    const remove=button("×",t("Remove ","Entfernen ")+it.file.name,()=>{release(it);items.splice(index,1);render()});
    remove.disabled=busy;controls.append(remove);
    row.append(check,img,detail,controls);list.append(row);
  });
  for(const id of ["choose","chooseFolder","clear","selectAll","selectNone","sortNames","format","size","zipMode","pdfLayout","pdfOrientation","pdfResolution"]) $(id).disabled=busy;
  $("quality").disabled=busy||$("format").value==="image/png";
  $("run").disabled=busy||!items.length;$("zip").disabled=busy||!items.length;
  const done=items.filter(i=>i.out);$("summary").hidden=!done.length;
  if(done.length){const orig=done.reduce((sum,i)=>sum+i.file.size,0),out=done.reduce((sum,i)=>sum+i.out.size,0);
    $("summary").textContent=t(`${done.length} completed · ${bytes(orig)} → ${bytes(out)}`,`${done.length} fertig · ${bytes(orig)} → ${bytes(out)}`)+(out<orig?" · "+bytes(orig-out)+t(" saved"," gespart"):" · "+t("For smaller files, try WebP or reduce dimensions.","Für kleinere Dateien WebP oder geringere Maße wählen."));}
  pdfInfo();
}
function release(it){URL.revokeObjectURL(it.url);if(it.resultUrl)URL.revokeObjectURL(it.resultUrl)}
function add(files,folder=false){
  if(busy)return;
  let added=0,skipped=0,duplicates=0,tooLarge=0;
  const known=new Set(items.map(i=>(i.path||i.file.name)+"|"+i.file.size+"|"+i.file.lastModified));
  for(const file of files){
    if(!/\.(jpe?g|png|webp|avif|bmp)$/i.test(file.name)){skipped++;continue}
    if(file.size>40*1024*1024){tooLarge++;continue}
    let path;try{path=safeRelativePath(file.webkitRelativePath||file.name)}catch{skipped++;continue}
    const key=path+"|"+file.size+"|"+file.lastModified;if(known.has(key)){duplicates++;continue}
    known.add(key);items.push({file,path,url:URL.createObjectURL(file)});added++;
  }
  if(folder)items.sort((a,b)=>a.path.localeCompare(b.path,de?"de":"en",{numeric:true}));
  message(t(`${added} images added.`,`${added} Bilder hinzugefügt.`)+(skipped?t(` ${skipped} unsupported/invalid files skipped.`,` ${skipped} nicht unterstützte/ungültige Dateien übersprungen.`):"")+(tooLarge?t(` ${tooLarge} exceed 40 MB.`,` ${tooLarge} über 40 MB.`):"")+(duplicates?t(` ${duplicates} already loaded.`,` ${duplicates} bereits geladen.`):""));
  $("files").value="";$("folderFiles").value="";render();
}
function decode(url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error(t("Could not decode image in this browser.","Bild konnte in diesem Browser nicht gelesen werden.")));im.src=url})}
function formatInfo(){
  $("qhint").textContent=$("format").value==="image/png"?t("PNG ignores quality. Reduce dimensions for smaller files.","PNG ignoriert Qualität. Für kleinere Dateien Maße reduzieren."):t("Balance detail and file size.","Balance zwischen Details und Dateigröße.");
  $("quality").disabled=busy||$("format").value==="image/png";
}
$("choose").onclick=()=>$("files").click();$("chooseFolder").onclick=()=>$("folderFiles").click();
$("files").onchange=e=>add(e.target.files);$("folderFiles").onchange=e=>add(e.target.files,true);
for(const event of ["dragenter","dragover"]) $("drop").addEventListener(event,e=>{e.preventDefault();$("drop").classList.add("over")});
for(const event of ["dragleave","drop"]) $("drop").addEventListener(event,e=>{e.preventDefault();$("drop").classList.remove("over")});
$("drop").addEventListener("drop",e=>add(e.dataTransfer.files));
$("clear").onclick=()=>{items.forEach(release);items=[];message("");render()};
$("close").onclick=()=>$("preview").close();
$("quality").oninput=()=>$("qvalue").textContent=$("quality").value+"%";
$("format").onchange=formatInfo;
$("selectAll").onclick=()=>{items.forEach(i=>i.selected=true);render()};
$("selectNone").onclick=()=>{items.forEach(i=>i.selected=false);render()};
$("sortNames").onclick=()=>{items.sort((a,b)=>a.path.localeCompare(b.path,de?"de":"en",{numeric:true}));render()};
$("pdfLayout").onchange=pdfInfo;
$("run").onclick=async()=>{
  if(busy||!items.length)return;busy=true;
  const quality=+$("quality").value/100,mime=$("format").value,max=+$("size").value;
  for(const it of items){
    it.error=null;it.processing=true;if(it.resultUrl)URL.revokeObjectURL(it.resultUrl);it.out=null;it.resultUrl=null;render();
    await new Promise(r=>setTimeout(r,0));let canvas;
    try{
      const im=await decode(it.url);if(im.naturalWidth*im.naturalHeight>60000000)throw new Error(t("Image exceeds 60 megapixels.","Bild über 60 Megapixel."));
      const scale=max?Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)):1;
      canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));
      const ctx=canvas.getContext("2d");if(!ctx)throw new Error(t("Canvas unavailable.","Canvas nicht verfügbar."));
      if(mime==="image/jpeg"){ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height)}
      ctx.drawImage(im,0,0,canvas.width,canvas.height);
      const out=await new Promise(r=>canvas.toBlob(r,mime,quality));if(!out||out.type!==mime)throw new Error(t("Output format not supported by this browser.","Ausgabeformat vom Browser nicht unterstützt."));
      it.w=canvas.width;it.h=canvas.height;it.out=out;it.resultUrl=URL.createObjectURL(out);
      it.name=it.file.name.replace(/\.[^.]+$/,"")+"-compressed."+({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[mime]);
    }catch(error){it.error=error.message}finally{if(canvas)canvas.width=canvas.height=0;it.processing=false;render()}
  }
  busy=false;formatInfo();render();message(t("Processing finished. Change settings and run again if needed.","Verarbeitung abgeschlossen. Bei Bedarf Einstellungen ändern und erneut komprimieren."));
};
function downloadBlob(blob,name){
  const url=URL.createObjectURL(blob), panel=$("downloadReady");panel.replaceChildren();panel.hidden=false;
  panel.append(element("strong","",t("File ready: ","Datei bereit: ")+name),element("p","",t("If the download did not start, use the button below.","Falls der Download nicht gestartet wurde, nutze den Button unten.")));
  const link=element("a","primary",t("Download file","Datei herunterladen"));link.href=url;link.download=name;panel.append(link);
  if(blob.type==="application/pdf"){const open=element("a","secondary",t("Open PDF","PDF öffnen"));open.href=url;open.target="_blank";open.rel="noopener";panel.append(open)}
  const old=latestDownloadUrl;latestDownloadUrl=url;if(old)URL.revokeObjectURL(old);try{link.click()}catch{}panel.scrollIntoView({block:"nearest",behavior:"auto"});
}
$("zip").onclick=async()=>{
  if(busy||!items.length)return;const originals=$("zipMode").value==="originals";busy=true;render();
  try{
    const entries=archiveEntries(items,originals);const zip=await buildFolderZip(entries,(n,total)=>message(t(`Creating ZIP: ${n}/${total}`,`ZIP erstellen: ${n}/${total}`)));
    downloadBlob(zip,originals?"pixelpress-originals.zip":"pixelpress-images.zip");message(t(`ZIP ready: ${entries.length} images · ${bytes(zip.size)}.`,`ZIP fertig: ${entries.length} Bilder · ${bytes(zip.size)}.`));
  }catch(error){message(t("ZIP could not be created: ","ZIP nicht erstellt: ")+error.message)}finally{busy=false;render()}
};
async function exportPDFs(byFolder){
  if(busy)return;const chosen=items.filter(i=>i.selected!==false);if(!chosen.length)return;
  const options={per:+$("pdfLayout").value,dpi:+$("pdfResolution").value,landscape:$("pdfOrientation").value==="landscape"};busy=true;render();
  try{
    if(!byFolder){
      const result=await createImagePDF(chosen,options,(page,total)=>message(t(`PDF: page ${page}/${total}`,`PDF: Seite ${page}/${total}`)));
      downloadBlob(result.blob,"pixelpress-images.pdf");message(t(`PDF ready: ${result.pages} pages · ${bytes(result.blob.size)}.`,`PDF fertig: ${result.pages} Seiten · ${bytes(result.blob.size)}.`));
    }else{
      const groups=groupImagesByFolder(chosen),entries=[];let totalBytes=0,totalPages=0;
      for(let i=0;i<groups.length;i++){
        const group=groups[i],result=await createImagePDF(group.images,options,(page,total)=>message(`PDF ${i+1}/${groups.length} · ${group.folder||t("Individual images","Einzelbilder")} · ${page}/${total}`));
        totalBytes+=result.blob.size;if(totalBytes>1024*1024*1024)throw new Error(t("PDFs exceed 1 GB. Export smaller folders.","PDFs über 1 GB. Kleinere Ordner exportieren."));
        totalPages+=result.pages;entries.push({path:group.path,blob:result.blob});
      }
      const zip=await buildFolderZip(entries,(n,total)=>message(`ZIP: ${n}/${total}`));
      downloadBlob(zip,"pixelpress-folder-pdfs.zip");message(t(`Done: ${entries.length} PDFs, ${totalPages} pages.`,`Fertig: ${entries.length} PDFs, ${totalPages} Seiten.`));
    }
  }catch(error){message(t("PDF export failed: ","PDF-Export fehlgeschlagen: ")+error.message)}finally{busy=false;render()}
}
$("pdf").onclick=()=>exportPDFs(false);$("folderPDF").onclick=()=>exportPDFs(true);
// Locale pages are real crawlable URLs; warn before navigating away from in-memory work.
document.querySelectorAll(".language a").forEach(link=>link.addEventListener("click",event=>{if(items.length&&!link.hasAttribute("aria-current")&&!confirm(t("Changing language clears the current image selection. Continue?","Ein Sprachwechsel leert die aktuelle Bildauswahl. Fortfahren?")))event.preventDefault()}));
formatInfo();render();
