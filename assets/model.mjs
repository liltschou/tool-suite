export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export const clone=value=>JSON.parse(JSON.stringify(value));
let nextId=0;
export const uid=(prefix="id")=>prefix+"-"+Date.now().toString(36)+"-"+(++nextId).toString(36);
export const makePage=(sourceId=null,sourceIndex=0,width=595.28,height=841.89,baseRotation=0)=>({id:uid("page"),sourceId,sourceIndex,width,height,baseRotation,rotation:0,objects:[]});
export const duplicatePage=page=>({...clone(page),id:uid("page"),objects:page.objects.map(o=>({...clone(o),id:uid("object")}))});
export function moveSelected(pages,ids,delta){
 const selected=new Set(ids),next=pages.slice();
 if(delta<0){for(let i=1;i<next.length;i++)if(selected.has(next[i].id)&&!selected.has(next[i-1].id))[next[i],next[i-1]]=[next[i-1],next[i]]}
 else{for(let i=next.length-2;i>=0;i--)if(selected.has(next[i].id)&&!selected.has(next[i+1].id))[next[i],next[i+1]]=[next[i+1],next[i]]}
 return next;
}
export function movePage(pages,id,targetId,after=false){
 if(id===targetId)return pages.slice();
 const next=pages.slice(),from=next.findIndex(p=>p.id===id);if(from<0)return next;
 const [page]=next.splice(from,1);const target=next.findIndex(p=>p.id===targetId);if(target<0)return pages.slice();
 next.splice(target+(after?1:0),0,page);return next;
}
export const rotation=r=>((r%360)+360)%360;
export function frameSize(w,h,r){return rotation(r)%180?{width:h,height:w}:{width:w,height:h}}
export function inversePoint(x,y,w,h,r){
 switch(rotation(r)){case 90:return{x:y,y:h-x};case 180:return{x:w-x,y:h-y};case 270:return{x:w-y,y:x};default:return{x,y}}
}
export function forwardPoint(x,y,w,h,r){
 switch(rotation(r)){case 90:return{x:h-y,y:x};case 180:return{x:w-x,y:h-y};case 270:return{x:y,y:w-x};default:return{x,y}}
}
export function normalizedBox(a,b,min=3){return{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.max(min,Math.abs(a.x-b.x)),h:Math.max(min,Math.abs(a.y-b.y))}}
export function fitObject(o,p){
 o.w=clamp(Number(o.w)||5,Math.min(5,p.width),p.width);o.h=clamp(Number(o.h)||5,Math.min(5,p.height),p.height);
 o.x=clamp(Number(o.x)||0,0,Math.max(0,p.width-o.w));o.y=clamp(Number(o.y)||0,0,Math.max(0,p.height-o.h));return o;
}
export function objectAt(page,point){return [...page.objects].reverse().find(o=>point.x>=o.x-3&&point.x<=o.x+o.w+3&&point.y>=o.y-3&&point.y<=o.y+o.h+3)}
export function drawPathToObject(points,stroke,color){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 points.forEach(p=>{minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)});
 const pad=stroke/2+2,x=minX-pad,y=minY-pad,w=Math.max(5,maxX-minX+pad*2),h=Math.max(5,maxY-minY+pad*2);
 return {id:uid("object"),type:"pen",x,y,w,h,stroke,color,opacity:1,points:points.map(p=>({x:(p.x-x)/w,y:(p.y-y)/h}))};
}
export function exportName(s){
 let name=String(s||"paperdesk-edited").trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,"-").replace(/\.+$/,"").slice(0,120)||"paperdesk-edited";
 return /\.pdf$/i.test(name)?name:name+".pdf";
}
export class History{
 constructor(limit=30){this.limit=limit;this.past=[];this.future=[]}
 record(state){this.past.push(clone(state));if(this.past.length>this.limit)this.past.shift();this.future=[]}
 undo(state){if(!this.past.length)return null;this.future.push(clone(state));return this.past.pop()}
 redo(state){if(!this.future.length)return null;this.past.push(clone(state));return this.future.pop()}
 clear(){this.past=[];this.future=[]}
}
export function parsePageRange(input,total){
 if(!Number.isInteger(total)||total<1)throw Error("No pages");
 const found=new Set();
 for(const token of String(input).trim().split(",")){
  const match=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!match)throw Error("Invalid page range");
  const a=Number(match[1]),b=match[2]?Number(match[2]):a;
  if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<1||b<a||b>total)throw Error("Page out of range");
  for(let n=a;n<=b;n++)found.add(n);
 }
 return [...found].sort((a,b)=>a-b);
}
export function stampObject(page,text,{size=12,position="bottom",color="#34465c",opacity=1,bold=false}={}){
 const r=rotation(page.rotation),frame=frameSize(page.width,page.height,r);
 const margin=Math.min(24,frame.width*.04,frame.height*.04);
 const w=Math.max(5,frame.width-2*margin),fontSize=clamp(Math.min(size,Math.max(1,w-4)/(Math.max(1,Array.from(text).length)*.67)),Math.min(3,size),size),h=Math.min(frame.height-2*margin,Math.max(5,fontSize*1.55+5));
 const x=margin,y=position==="center"?(frame.height-h)/2:position==="top"?margin:frame.height-margin-h;
 const corners=[inversePoint(x,y,page.width,page.height,r),inversePoint(x+w,y+h,page.width,page.height,r)];
 const box=normalizedBox(corners[0],corners[1],1);
 return fitObject({id:uid("object"),type:"text",...box,turn:rotation(-r),text,font:"sans",fontSize,color,opacity,bold,italic:false,underline:false,align:position==="bottomLeft"?"left":position==="bottomRight"?"right":"center"},page);
}
