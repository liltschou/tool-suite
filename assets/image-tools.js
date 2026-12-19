// Pure helpers. Width/height are pixel bounds unless explicit stretch is selected.
function fitDimensions(width,height,{maxEdge=0,customWidth=0,customHeight=0,stretch=false,upscale=false}={}){
 if(width<1||height<1)throw Error("Invalid dimensions");
 if(stretch&&customWidth&&customHeight&&upscale)return {width:Math.max(1,Math.round(customWidth)),height:Math.max(1,Math.round(customHeight))};
 if(stretch&&customWidth&&customHeight)return {width:Math.max(1,Math.round(Math.min(width,customWidth))),height:Math.max(1,Math.round(Math.min(height,customHeight)))};
 const scales=[upscale?Infinity:1];
 if(maxEdge)scales.push(maxEdge/Math.max(width,height));
 if(customWidth)scales.push(customWidth/width);
 if(customHeight)scales.push(customHeight/height);
 let scale=Math.min(...scales);if(!Number.isFinite(scale))scale=1;
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
// Return the best candidate actually encoded, never claim success from an estimate.
async function encodeToTarget({width,height,quality,mime,target=0,shrink=true,encode}){
 let w=width,h=height,best=null,smallest=null,attempts=0;
 const tryEncode=async(q)=>{const blob=await encode(w,h,q);attempts++;const r={blob,width:w,height:h,quality:q,attempts,met:!target||blob.size<=target};if(!smallest||blob.size<smallest.blob.size)smallest=r;return r};
 for(let scaleAttempt=0;scaleAttempt<11;scaleAttempt++){
  let high=await tryEncode(quality);
  if(high.met)return high;
  if(mime!=="image/png"){
   let lowQ=.01,highQ=quality;const low=await tryEncode(lowQ);
   if(low.met){best=low;for(let i=0;i<7;i++){const q=(lowQ+highQ)/2,candidate=await tryEncode(q);if(candidate.met){best=candidate;lowQ=q}else highQ=q}return best}
  }
  if(!shrink||w===1&&h===1)break;
  const ratio=Math.max(.1,Math.min(.8,Math.sqrt(target/Math.max(1,smallest.blob.size))*.93));
  w=Math.max(1,Math.floor(w*ratio));h=Math.max(1,Math.floor(h*ratio));
 }
 return {...smallest,met:false,attempts};
}
function safeFileStem(value){
 return String(value).trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,"-").replace(/[. ]+$/g,"").slice(0,100)||"image";
}
function renamePlan(source,{mode="keep",prefix="",start=1,padding=3}={}){
 const used=new Set();
 return source.map((it,index)=>{
  const full=it.path||it.file.name,slash=full.lastIndexOf("/"),folder=slash>=0?full.slice(0,slash+1):"",base=full.slice(slash+1),dot=base.lastIndexOf(".");
  const ext=dot>0?base.slice(dot):"",stem=dot>0?base.slice(0,dot):base;
  let next=mode==="sequence"?safeFileStem(prefix||"image")+"-"+String(start+index).padStart(padding,"0"):mode==="prefix"?safeFileStem(prefix||"image")+"-"+safeFileStem(stem):stem;
  let path=folder+next+ext,n=2;while(used.has(path.toLowerCase()))path=folder+next+" ("+n++ +")"+ext;used.add(path.toLowerCase());
  return path;
 });
}
function outputFileName(path,mime,renamed=false){
 const leaf=path.split("/").pop(),stem=leaf.replace(/\.[^.]+$/,""),ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[mime];
 return stem+(renamed?"":"-compressed")+"."+ext;
}
