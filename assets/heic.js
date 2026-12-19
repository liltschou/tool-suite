// Locally served, lazy-loaded decoder; image bytes never go to an external service.
let decoderPromise;
function heicDecoder(){
 if(window.HeicTo)return Promise.resolve(window.HeicTo);
 if(!decoderPromise)decoderPromise=new Promise((resolve,reject)=>{
  const s=document.createElement("script");s.src="/assets/vendor/heic-to.js";s.async=true;
  s.onload=()=>window.HeicTo?resolve(window.HeicTo):reject(Error("HEIC decoder unavailable"));
  s.onerror=()=>{decoderPromise=null;reject(Error("HEIC decoder unavailable"))};document.head.append(s);
 });
 return decoderPromise;
}
async function decodeItem(item){
 try{return await decode(item.url)}catch(error){
  if(!/\.(heic|heif)$/i.test(item.file.name))throw error;
  if(item.heicConverted)throw error;
  try{
   const convert=await heicDecoder(),blob=await convert({blob:item.file,type:"image/png"});
   if(!(blob instanceof Blob)||blob.type!=="image/png")throw Error("Invalid HEIC output");
   const url=URL.createObjectURL(blob);
   try{const im=await decode(url);URL.revokeObjectURL(item.url);item.url=url;item.heicConverted=true;return im}catch(e){URL.revokeObjectURL(url);throw e}
  }catch(e){throw Error(t("HEIC could not be decoded. The local decoder may be unavailable or the file unsupported.","HEIC konnte nicht gelesen werden. Der lokale Decoder ist eventuell nicht verfügbar oder die Datei wird nicht unterstützt.","Impossible de décoder le HEIC. Le décodeur local ou le fichier peut être incompatible.","No se pudo decodificar HEIC. El decodificador local o el archivo puede no ser compatible."))}
 }
}
