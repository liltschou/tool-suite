"use strict";
const $ = id => document.getElementById(id);
const locale = document.documentElement.lang;
const de = locale === "de";
const t = (en, german, french, spanish) => ({en,de:german,fr:french,es:spanish}[locale] || en);
const number = new Intl.NumberFormat(locale, {maximumFractionDigits:1});
const bytes = n => number.format(n < 1048576 ? n/1024 : n/1048576) + (n < 1048576 ? " KB" : " MB");
let items = [], busy = false, latestDownloadUrl = null, dragIndex = null;
const message = text => { $("message").textContent = text; };
const element = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };
const button = (text, label, action) => { const el=element("button","secondary compact",text); el.type="button"; el.setAttribute("aria-label",label); el.onclick=action; return el; };
function pdfInfo(){
  const groups=groupImagesByFolder(items), selected=items.filter(i=>i.selected!==false).length, per=+$("pdfLayout").value;
  const groupPages=groups.reduce((sum,g)=>sum+Math.ceil(g.images.length/per),0);
  $("pdfCount").textContent=t(`${selected} selected · ${Math.ceil(selected/per)} pages · ${groups.length} folder PDFs / ${groupPages} pages`,`${selected} markiert · ${Math.ceil(selected/per)} Seiten · ${groups.length} Ordner-PDFs / ${groupPages} Seiten`,`${selected} sélectionnées · ${Math.ceil(selected/per)} pages · ${groups.length} PDF par dossier / ${groupPages} pages`,`${selected} seleccionadas · ${Math.ceil(selected/per)} páginas · ${groups.length} PDF por carpeta / ${groupPages} páginas`);
  $("pdf").disabled=busy||!selected; $("folderPDF").disabled=busy||!selected;
}
function render(){
  $("count").textContent=items.length;
  const list=$("list"); list.replaceChildren();
  if(!items.length) list.append(element("div","empty",t("No images yet. Select files or a folder to get started.","Noch keine Bilder. Wähle Dateien oder einen Ordner aus.","Aucune image. Sélectionnez des fichiers ou un dossier.","No hay imágenes. Selecciona archivos o una carpeta.")));
  items.forEach((it,index)=>{
    const row=element("div","row"), check=element("input"), img=element("img");
    check.type="checkbox"; check.checked=it.selected!==false; check.disabled=busy;
    check.setAttribute("aria-label",t("Select for PDF: ","Für PDF markieren: ","Sélectionner pour le PDF : ","Seleccionar para PDF: ")+it.file.name);
    check.onchange=()=>{it.selected=check.checked;pdfInfo()};
    if(!/\.(heic|heif)$/i.test(it.file.name)||it.heicConverted)img.src=it.url; img.alt=""; img.loading="lazy";
    const detail=element("div","details"), name=element("div","name",it.path||it.file.name);
    name.title=it.path||it.file.name;
    if(it.exportPath)name.textContent += " → "+it.exportPath.split("/").pop();
    const status=it.error || (it.out
      ? `${bytes(it.file.size)} → ${bytes(it.out.size)} · ${it.w} × ${it.h} px · ${it.out.size<=it.file.size ? number.format((1-it.out.size/it.file.size)*100)+"% "+t("saved","gespart","économisés","ahorrado") : number.format((it.out.size/it.file.size-1)*100)+"% "+t("larger","größer","plus grand","más grande")}`
      : bytes(it.file.size)+" · "+(it.processing?t("Processing…","Wird verarbeitet…"):t("Ready","Bereit","Prêt","Listo")));
    detail.append(name,element("div","status"+(it.error?" error":""),status));
    if(it.out && it.targetMet===false)detail.append(element("div","status error",t("Target size not reached","Zielgröße nicht erreicht","Taille cible non atteinte","Tamaño objetivo no alcanzado")));
    const controls=element("div","row-controls");
    const handle=button("⠿",t("Drag to reorder","Zum Sortieren ziehen","Glisser pour déplacer","Arrastrar para ordenar"),()=>{});
    handle.classList.add("drag-handle");handle.draggable=!busy;handle.disabled=busy;
    handle.ondragstart=e=>{dragIndex=index;e.dataTransfer.setData("text/plain",String(index));e.dataTransfer.effectAllowed="move"};
    handle.ondragend=()=>{dragIndex=null};
    row.ondragover=e=>{if(dragIndex!==null&&!busy){e.preventDefault();e.dataTransfer.dropEffect="move"}};
    row.ondrop=e=>{if(dragIndex===null||busy)return;e.preventDefault();const [moved]=items.splice(dragIndex,1);items.splice(index,0,moved);dragIndex=null;render()};
    controls.append(handle);
    if(it.out){
      controls.append(button(t("Compare","Vergleich","Comparer","Comparar"),t("Compare ","Vergleichen ","Comparer ","Comparar ")+it.file.name,()=>{$("before").src=it.url;$("after").src=it.resultUrl;$("preview").showModal()}));
      const link=element("a","secondary compact",t("Download","Download","Télécharger","Descargar"));link.href=it.resultUrl;link.download=it.name;controls.append(link);
    }
    for (const [symbol,delta] of [["↑",-1],["↓",1]]) {
      const label=it.file.name+(delta<0?t(" move up"," nach oben"," monter"," subir"):t(" move down"," nach unten"," descendre"," bajar"));
      const move=button(symbol,label,()=>{[items[index],items[index+delta]]=[items[index+delta],items[index]];render()});
      move.disabled=busy||index+delta<0||index+delta>=items.length;controls.append(move);
    }
    const remove=button("×",t("Remove ","Entfernen ","Retirer ","Quitar ")+it.file.name,()=>{release(it);items.splice(index,1);render()});
    remove.disabled=busy;controls.append(remove);
    row.append(check,img,detail,controls);list.append(row);
  });
  for(const id of ["choose","chooseFolder","clear","selectAll","selectNone","sortNames","format","size","zipMode","pdfLayout","pdfOrientation","pdfResolution","dimensionMode","customWidth","customHeight","keepRatio","allowUpscale","targetKB","targetShrink","renameMode","renamePrefix","renameStart","applyRename","quickPreset","rotation","jpgBackground","flipX","flipY"]) $(id).disabled=busy;
  $("quality").disabled=busy||$("format").value==="image/png";
  $("run").disabled=busy||!items.length;$("zip").disabled=busy||!items.length;
  const done=items.filter(i=>i.out);$("summary").hidden=!done.length;$("report").disabled=busy||!done.length;$("zip").disabled=busy||!items.length||($("zipMode").value==="completed"&&!done.length);
  if(done.length){const orig=done.reduce((sum,i)=>sum+i.file.size,0),out=done.reduce((sum,i)=>sum+i.out.size,0);
    $("summary").textContent=t(`${done.length} completed · ${bytes(orig)} → ${bytes(out)}`,`${done.length} fertig · ${bytes(orig)} → ${bytes(out)}`,`${done.length} terminées · ${bytes(orig)} → ${bytes(out)}`,`${done.length} completadas · ${bytes(orig)} → ${bytes(out)}`)+(out<orig?" · "+bytes(orig-out)+t(" saved"," gespart"," économisés"," ahorrado"):" · "+t("For smaller files, try WebP or reduce dimensions.","Für kleinere Dateien WebP oder geringere Maße wählen.","Essayez WebP ou réduisez les dimensions.","Prueba WebP o reduce las dimensiones."));}
  pdfInfo();
}
function release(it){URL.revokeObjectURL(it.url);if(it.resultUrl)URL.revokeObjectURL(it.resultUrl)}
function add(files,folder=false){
  if(busy)return;
  let added=0,skipped=0,duplicates=0,tooLarge=0;
  const known=new Set(items.map(i=>(i.path||i.file.name)+"|"+i.file.size+"|"+i.file.lastModified));
  for(const file of files){
    if(!/\.(jpe?g|png|webp|avif|bmp|heic|heif)$/i.test(file.name)){skipped++;continue}
    if(file.size>40*1024*1024){tooLarge++;continue}
    let path;try{path=safeRelativePath(file.webkitRelativePath||file.name)}catch{skipped++;continue}
    const key=path+"|"+file.size+"|"+file.lastModified;if(known.has(key)){duplicates++;continue}
    known.add(key);items.push({file,path,url:URL.createObjectURL(file)});added++;
  }
  if(folder)items.sort((a,b)=>a.path.localeCompare(b.path,locale,{numeric:true}));
  message(t(`${added} images added.`,`${added} Bilder hinzugefügt.`,`${added} images ajoutées.`,`${added} imágenes añadidas.`)+(skipped?t(` ${skipped} unsupported/invalid files skipped.`,` ${skipped} nicht unterstützte/ungültige Dateien übersprungen.`,` ${skipped} fichiers non pris en charge ignorés.`,` ${skipped} archivos incompatibles omitidos.`):"")+(tooLarge?t(` ${tooLarge} exceed 40 MB.`,` ${tooLarge} über 40 MB.`,` ${tooLarge} dépassent 40 Mo.`,` ${tooLarge} superan 40 MB.`):"")+(duplicates?t(` ${duplicates} already loaded.`,` ${duplicates} bereits geladen.`,` ${duplicates} déjà chargés.`,` ${duplicates} ya cargados.`):""));
  $("files").value="";$("folderFiles").value="";render();
}
function decode(url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error(t("Could not decode image in this browser.","Bild konnte in diesem Browser nicht gelesen werden.","Impossible de décoder l’image dans ce navigateur.","No se pudo leer la imagen en este navegador.")));im.src=url})}
function formatInfo(){
  $("qhint").textContent=$("format").value==="image/png"?t("PNG ignores quality. Reduce dimensions for smaller files.","PNG ignoriert Qualität. Für kleinere Dateien Maße reduzieren.","Le PNG ignore la qualité. Réduisez les dimensions.","PNG ignora la calidad. Reduce las dimensiones."):t("Balance detail and file size.","Balance zwischen Details und Dateigröße.","Équilibre entre détails et taille.","Equilibrio entre detalle y tamaño.");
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
function dimensionInfo(){const custom=$("dimensionMode").value==="custom";$("customDimensions").hidden=!custom;$("presetDimensions").hidden=custom}
$("dimensionMode").onchange=dimensionInfo;
$("zipMode").onchange=render;
$("quickPreset").onchange=()=>{
 const preset=imagePreset($("quickPreset").value);if(!preset)return;
 $("format").value=preset.mime;$("quality").value=String(preset.quality);$("qvalue").textContent=preset.quality+"%";$("size").value=String(preset.edge);$("targetKB").value=preset.target||"";$("targetShrink").checked=true;$("dimensionMode").value="preset";$("allowUpscale").checked=false;
 dimensionInfo();formatInfo();
};
for(const id of ["format","quality","size","targetKB","dimensionMode","customWidth","customHeight","keepRatio","allowUpscale","targetShrink"])$(id).addEventListener("input",()=>$("quickPreset").value="");
$("applyRename").onclick=()=>{
 const mode=$("renameMode").value,start=Number($("renameStart").value);
 if(!Number.isInteger(start)||start<0||start>999999){message(t("Invalid start number.","Ungültige Startnummer.","Numéro initial invalide.","Número inicial no válido."));return}
 const paths=renamePlan(items,{mode,prefix:$("renamePrefix").value,start});
 items.forEach((it,i)=>{it.exportPath=mode==="keep"?null:paths[i];if(it.out)it.name=outputFileName(it.exportPath||it.path,it.out.type,!!it.exportPath)});
 render();message(t("Download names updated.","Downloadnamen aktualisiert.","Noms de téléchargement mis à jour.","Nombres de descarga actualizados."));
};
$("selectAll").onclick=()=>{items.forEach(i=>i.selected=true);render()};
$("selectNone").onclick=()=>{items.forEach(i=>i.selected=false);render()};
$("sortNames").onclick=()=>{items.sort((a,b)=>a.path.localeCompare(b.path,locale,{numeric:true}));render()};
$("pdfLayout").onchange=pdfInfo;
$("run").onclick=async()=>{
  if(busy||!items.length)return;
  const quality=+ $("quality").value/100,mime=$("format").value,custom=$("dimensionMode").value==="custom",targetKB=Number($("targetKB").value);
  const options=custom?{customWidth:Number($("customWidth").value),customHeight:Number($("customHeight").value),stretch:!$("keepRatio").checked,upscale:$("allowUpscale").checked}:{maxEdge:+$("size").value};
  if(!$("targetKB").checkValidity()||(custom&&(! $("customWidth").checkValidity()||! $("customHeight").checkValidity()||(!options.customWidth&&!options.customHeight)||(options.stretch&&(!options.customWidth||!options.customHeight))))){
    message(t("Enter valid dimensions and target size.","Gültige Abmessungen und Zielgröße eingeben.","Saisissez des dimensions et une taille valides.","Introduce dimensiones y tamaño válidos."));return;
  }
  busy=true;
  for(const it of items){
    it.error=null;it.targetMet=null;it.processing=true;if(it.resultUrl)URL.revokeObjectURL(it.resultUrl);it.out=null;it.resultUrl=null;render();
    await new Promise(r=>setTimeout(r,0));let canvas;
    try{
      const im=await decodeItem(it);
      if(im.naturalWidth*im.naturalHeight>60000000)throw Error(t("Image exceeds 60 megapixels.","Bild über 60 Megapixel.","Image de plus de 60 mégapixels.","La imagen supera 60 megapíxeles."));
      const transform={rotation:Number($("rotation").value),flipX:$("flipX").checked,flipY:$("flipY").checked};
      const sourceDims=rotatedDimensions(im.naturalWidth,im.naturalHeight,transform.rotation);
      const {width,height}=fitDimensions(sourceDims.width,sourceDims.height,options);
      if(width*height>60000000)throw Error(t("Output exceeds 60 megapixels.","Ausgabe über 60 Megapixel.","Sortie de plus de 60 mégapixels.","La salida supera 60 megapíxeles."));
      canvas=document.createElement("canvas");
      const result=await encodeToTarget({width,height,quality,mime,target:Math.round(targetKB*1024),shrink:$("targetShrink").checked,encode:async(w,h,q)=>{
        canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");
        if(mime==="image/jpeg"){ctx.fillStyle=$("jpgBackground").value;ctx.fillRect(0,0,w,h)}
        drawTransformed(ctx,im,w,h,transform);
        const out=await new Promise(r=>canvas.toBlob(r,mime,q));if(!out||out.type!==mime)throw Error(t("Output format not supported by this browser.","Ausgabeformat vom Browser nicht unterstützt.","Format non pris en charge par ce navigateur.","Formato no compatible con este navegador."));return out;
      }});
      it.w=result.width;it.h=result.height;it.out=result.blob;it.targetMet=result.met;it.targetBytes=Math.round(targetKB*1024);it.resultUrl=URL.createObjectURL(it.out);
      it.name=outputFileName(it.exportPath||it.path,mime,!!it.exportPath);
    }catch(error){it.error=error.message}finally{if(canvas)canvas.width=canvas.height=0;it.processing=false;render()}
  }
  busy=false;formatInfo();render();message(t("Processing finished. Change settings and run again if needed.","Verarbeitung abgeschlossen. Bei Bedarf Einstellungen ändern und erneut komprimieren.","Traitement terminé. Modifiez les réglages au besoin.","Proceso finalizado. Ajusta la configuración si es necesario."));
};
function downloadBlob(blob,name){
  const url=URL.createObjectURL(blob), panel=$("downloadReady");panel.replaceChildren();panel.hidden=false;
  panel.append(element("strong","",t("File ready: ","Datei bereit: ","Fichier prêt : ","Archivo listo: ")+name),element("p","",t("If the download did not start, use the button below.","Falls der Download nicht gestartet wurde, nutze den Button unten.","Si le téléchargement n’a pas démarré, utilisez le bouton ci-dessous.","Si no empezó la descarga, usa el botón.")));
  const link=element("a","primary",t("Download file","Datei herunterladen","Télécharger","Descargar archivo"));link.href=url;link.download=name;panel.append(link);
  if(blob.type==="application/pdf"){const open=element("a","secondary",t("Open PDF","PDF öffnen","Ouvrir le PDF","Abrir PDF"));open.href=url;open.target="_blank";open.rel="noopener";panel.append(open)}
  const old=latestDownloadUrl;latestDownloadUrl=url;if(old)URL.revokeObjectURL(old);try{link.click()}catch{}panel.scrollIntoView({block:"nearest",behavior:"auto"});
}
$("report").onclick=()=>{const done=items.filter(i=>i.out);if(done.length)downloadBlob(new Blob(["\ufeff"+conversionReport(done)],{type:"text/csv;charset=utf-8"}),"pixelpress-report.csv")};
$("zip").onclick=async()=>{
  if(busy||!items.length)return;const renamed=$("zipMode").value==="renamed",onlyCompleted=$("zipMode").value==="completed",originals=!onlyCompleted&&$("zipMode").value!=="results";busy=true;render();
  try{
    const entries=archiveEntries(onlyCompleted?items.filter(i=>i.out):items,originals,renamed);if(!entries.length)return;const zip=await buildFolderZip(entries,(n,total)=>message(t(`Creating ZIP: ${n}/${total}`,`ZIP erstellen: ${n}/${total}`,`Création du ZIP : ${n}/${total}`,`Creando ZIP: ${n}/${total}`)));
    downloadBlob(zip,originals?"pixelpress-originals.zip":"pixelpress-images.zip");message(t(`ZIP ready: ${entries.length} images · ${bytes(zip.size)}.`,`ZIP fertig: ${entries.length} Bilder · ${bytes(zip.size)}.`,`ZIP prêt : ${entries.length} images · ${bytes(zip.size)}.`,`ZIP listo: ${entries.length} imágenes · ${bytes(zip.size)}.`));
  }catch(error){message(t("ZIP could not be created: ","ZIP nicht erstellt: ","Impossible de créer le ZIP : ","No se pudo crear el ZIP: ")+error.message)}finally{busy=false;render()}
};
async function exportPDFs(byFolder){
  if(busy)return;const chosen=items.filter(i=>i.selected!==false);if(!chosen.length)return;
  const options={per:+$("pdfLayout").value,dpi:+$("pdfResolution").value,landscape:$("pdfOrientation").value==="landscape"};busy=true;render();
  try{
    if(!byFolder){
      const result=await createImagePDF(chosen,options,(page,total)=>message(t(`PDF: page ${page}/${total}`,`PDF: Seite ${page}/${total}`,`PDF : page ${page}/${total}`,`PDF: página ${page}/${total}`)));
      downloadBlob(result.blob,"pixelpress-images.pdf");message(t(`PDF ready: ${result.pages} pages · ${bytes(result.blob.size)}.`,`PDF fertig: ${result.pages} Seiten · ${bytes(result.blob.size)}.`,`PDF prêt : ${result.pages} pages · ${bytes(result.blob.size)}.`,`PDF listo: ${result.pages} páginas · ${bytes(result.blob.size)}.`));
    }else{
      const groups=groupImagesByFolder(chosen),entries=[];let totalBytes=0,totalPages=0;
      for(let i=0;i<groups.length;i++){
        const group=groups[i],result=await createImagePDF(group.images,options,(page,total)=>message(`PDF ${i+1}/${groups.length} · ${group.folder||t("Individual images","Einzelbilder","Images individuelles","Imágenes individuales")} · ${page}/${total}`));
        totalBytes+=result.blob.size;if(totalBytes>1024*1024*1024)throw new Error(t("PDFs exceed 1 GB. Export smaller folders.","PDFs über 1 GB. Kleinere Ordner exportieren.","PDF de plus de 1 Go. Exportez des dossiers plus petits.","Los PDF superan 1 GB. Exporta carpetas menores."));
        totalPages+=result.pages;entries.push({path:group.path,blob:result.blob});
      }
      const zip=await buildFolderZip(entries,(n,total)=>message(`ZIP: ${n}/${total}`));
      downloadBlob(zip,"pixelpress-folder-pdfs.zip");message(t(`Done: ${entries.length} PDFs, ${totalPages} pages.`,`Fertig: ${entries.length} PDFs, ${totalPages} Seiten.`,`Terminé : ${entries.length} PDF, ${totalPages} pages.`,`Listo: ${entries.length} PDF, ${totalPages} páginas.`));
    }
  }catch(error){message(t("PDF export failed: ","PDF-Export fehlgeschlagen: ","Échec de l’export PDF : ","Error al exportar el PDF: ")+error.message)}finally{busy=false;render()}
}
$("pdf").onclick=()=>exportPDFs(false);$("folderPDF").onclick=()=>exportPDFs(true);
// Locale pages are real crawlable URLs; warn before navigating away from in-memory work.
document.querySelectorAll(".language a").forEach(link=>link.addEventListener("click",event=>{if(items.length&&!link.hasAttribute("aria-current")&&!confirm(t("Changing language clears the current image selection. Continue?","Ein Sprachwechsel leert die aktuelle Bildauswahl. Fortfahren?","Changer de langue efface la sélection actuelle. Continuer ?","Cambiar de idioma borra la selección actual. ¿Continuar?")))event.preventDefault()}));
const preset=$("main").dataset.preset;
if(preset==="compress")$("targetKB").value="500";
if(preset==="resize")$("dimensionMode").value="custom";
if(preset==="heic-to-jpg"||preset==="webp-to-jpg")$("format").value="image/jpeg";
if(preset==="jpg-to-webp")$("format").value="image/webp";
dimensionInfo();formatInfo();render();
document.querySelectorAll("[data-network-link]").forEach(link=>link.addEventListener("click",event=>{if(items.length&&!confirm(t("Leaving this tool clears the current image selection. Continue?","Beim Verlassen des Tools wird die aktuelle Bildauswahl geleert. Fortfahren?","Quitter cet outil efface la sélection actuelle. Continuer ?","Salir de esta herramienta borra la selección actual. ¿Continuar?")))event.preventDefault()}));

document.addEventListener("suite:before-language",event=>{if(items.length&&!confirm(t("Changing language clears the current image selection. Continue?","Ein Sprachwechsel leert die aktuelle Bildauswahl. Fortfahren?","Changer de langue efface la sélection actuelle. Continuer ?","Cambiar de idioma borra la selección actual. ¿Continuar?")))event.preventDefault()});
document.addEventListener("click",event=>{const link=event.target.closest?.("[data-suite-destination]");if(link&&items.length&&!confirm(t("Leaving this tool clears the current image selection. Continue?","Beim Verlassen des Tools wird die aktuelle Bildauswahl geleert. Fortfahren?","Quitter cet outil efface la sélection actuelle. Continuer ?","Salir de esta herramienta borra la selección actual. ¿Continuar?")))event.preventDefault()});
