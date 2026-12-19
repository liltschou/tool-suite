import {clamp} from "./model.mjs";
const fonts={sans:"Arial, Helvetica, sans-serif",serif:"Georgia, 'Times New Roman', serif",mono:"'Courier New', monospace"};
export function fontString(o){return (o.italic?"italic ":"")+(o.bold?"bold ":"")+(o.fontSize||18)+"px "+(fonts[o.font]||fonts.sans)}
export function textLines(ctx,o){
 ctx.font=fontString(o);const max=Math.max(1,o.w-4),lines=[];
 for(const raw of String(o.text||"").split("\n")){
  if(!raw){lines.push("");continue}
  let line="";
  for(const word of raw.split(/(\s+)/)){
   if(ctx.measureText(line+word).width<=max){line+=word;continue}
   if(line.trim())lines.push(line.trimEnd());
   line=word.trimStart();
   // Split a long unbroken word without losing characters.
   if(ctx.measureText(line).width>max){let part="";for(const ch of line){if(part&&ctx.measureText(part+ch).width>max){lines.push(part);part=ch}else part+=ch}line=part}
  }
  lines.push(line.trimEnd());
 }
 return lines;
}
export function textLayout(ctx,o){
 const size=o.fontSize||18,step=size*1.25,lines=textLines(ctx,o),out=[];
 ctx.font=fontString(o);
 for(let i=0;i<lines.length;i++){
  const baseline=2+size+i*step;if(baseline>o.h+0.5)break;
  const text=lines[i],width=ctx.measureText(text).width,x=o.align==="center"?(o.w-width)/2:o.align==="right"?o.w-width-2:2;
  out.push({text,x,baseline,width});
 }
 return out;
}
export function drawObject(ctx,o,assets,origin=false){
 ctx.save();ctx.translate(origin?0:o.x,origin?0:o.y);ctx.globalAlpha=o.opacity??1;
 if(o.turn){const w=o.w,h=o.h,a=o.turn*Math.PI/180,sw=o.turn%180!==0;ctx.translate(w/2,h/2);ctx.rotate(a);const innerW=sw?h:w,innerH=sw?w:h;ctx.translate(-innerW/2,-innerH/2);o={...o,w:innerW,h:innerH,turn:0}}
 const w=o.w,h=o.h;ctx.fillStyle=o.color||"#243044";ctx.strokeStyle=o.color||"#243044";ctx.lineWidth=o.stroke||2;ctx.lineJoin="round";ctx.lineCap="round";
 if(o.type==="text"||o.type==="replace"){
  if(o.type==="replace"){ctx.save();ctx.globalAlpha=1;ctx.fillStyle="#ffffff";ctx.fillRect(0,0,w,h);ctx.restore()}
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();ctx.font=fontString(o);ctx.textBaseline="alphabetic";
  for(const line of textLayout(ctx,o)){ctx.fillText(line.text,line.x,line.baseline);if(o.underline){ctx.lineWidth=Math.max(.7,(o.fontSize||18)/18);ctx.beginPath();ctx.moveTo(line.x,line.baseline+2);ctx.lineTo(line.x+line.width,line.baseline+2);ctx.stroke()}}
 }else if(o.type==="image"||o.type==="signature"){
  const img=assets.get(o.assetId)?.image;if(img)ctx.drawImage(img,0,0,w,h);
 }else if(o.type==="pen"){
  ctx.beginPath();const pts=o.points||[];pts.forEach((p,i)=>{const x=p.x*w,y=p.y*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});if(pts.length===1){const p=pts[0];ctx.lineTo(p.x*w+.2,p.y*h+.2)}ctx.stroke();
 }else if(o.type==="highlight"||o.type==="cover"){ctx.fillRect(0,0,w,h)}
 else if(o.type==="rect"){
  const inset=Math.min((o.stroke||2)/2,w/2,h/2);
  ctx.beginPath();
  if(o.shape==="ellipse")ctx.ellipse(w/2,h/2,Math.max(.1,w/2-inset),Math.max(.1,h/2-inset),0,0,Math.PI*2);
  else if(o.shape==="line"){ctx.moveTo(inset,inset);ctx.lineTo(w-inset,h-inset)}
  else ctx.rect(inset,inset,Math.max(0,w-inset*2),Math.max(0,h-inset*2));
  if(o.filled&&o.shape!=="line")ctx.fill();else ctx.stroke();
 }
 ctx.restore();
}
export function renderOverlay(canvas,page,assets,scale,extra=null){
 const ctx=canvas.getContext("2d");ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(scale,0,0,scale,0,0);
 for(const o of page.objects)drawObject(ctx,o,assets);
 if(extra)drawObject(ctx,extra,assets);
 ctx.setTransform(1,0,0,1,0,0);
}
export function rasterObject(o,assets){
 let scale=Math.min(3,4096/Math.max(o.w,o.h));scale=Math.max(.5,scale);
 const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.ceil(o.w*scale));canvas.height=Math.max(1,Math.ceil(o.h*scale));
 const ctx=canvas.getContext("2d");ctx.scale(canvas.width/o.w,canvas.height/o.h);drawObject(ctx,o,assets,true);
 return canvas;
}
export function rgba(hex){const h=String(hex).replace("#","");return [0,2,4].map(i=>clamp(parseInt(h.slice(i,i+2),16)||0,0,255)/255)}
