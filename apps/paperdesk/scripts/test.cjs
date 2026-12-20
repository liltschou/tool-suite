const fs=require("fs"),path=require("path"),assert=require("assert").strict,{pathToFileURL}=require("url");
(async()=>{
 const root=path.resolve(__dirname,".."),m=await import(pathToFileURL(path.join(root,"assets/model.mjs")).href);
 const p1=m.makePage(),p2=m.makePage("a",0,200,300,90),p3=m.makePage("b",0,400,200);
 p2.objects.push({id:"old",type:"text",x:20,y:30,w:80,h:20,text:"test"});
 const d=m.duplicatePage(p2);assert.notEqual(d.id,p2.id);assert.notEqual(d.objects[0].id,p2.objects[0].id);assert.deepEqual(d.objects[0].text,p2.objects[0].text);
 d.objects[0].text="copy";assert.equal(p2.objects[0].text,"test");
 assert.deepEqual(m.moveSelected([p1,p2,p3],[p2.id,p3.id],-1).map(p=>p.id),[p2.id,p3.id,p1.id]);
 assert.deepEqual(m.moveSelected([p1,p2,p3],[p1.id,p2.id],1).map(p=>p.id),[p3.id,p1.id,p2.id]);
 assert.deepEqual(m.movePage([p1,p2,p3],p1.id,p3.id,true).map(p=>p.id),[p2.id,p3.id,p1.id]);
 for(const rot of [0,90,180,270]){const point=m.forwardPoint(17,42,200,300,rot);assert.deepEqual(m.inversePoint(point.x,point.y,200,300,rot),{x:17,y:42})}
 assert.deepEqual(m.frameSize(200,300,90),{width:300,height:200});assert.equal(m.rotation(-90),270);
 assert.deepEqual(m.fitObject({w:1000,h:1000,x:-20,y:200},p2),{w:200,h:300,x:0,y:0});
 assert.deepEqual(m.normalizedBox({x:20,y:60},{x:10,y:15}),{x:10,y:15,w:10,h:45});
 const pathObject=m.drawPathToObject([{x:10,y:20},{x:40,y:50}],3,"#000000");assert.equal(pathObject.type,"pen");assert.ok(pathObject.points.every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1));
 assert.deepEqual(m.parsePageRange("1, 3-5, 4, 8",8),[1,3,4,5,8]);
 for(const bad of ["","0","4-2","9","2,,3","1-1000000000"])assert.throws(()=>m.parsePageRange(bad,8));
 for(const rot of [0,90,180,270]){
  const p={...m.makePage(null,0,200,300),rotation:rot};
  const stamp=m.stampObject(p,"1 / 5",{size:12,position:"bottom"});
  const a=m.forwardPoint(stamp.x,stamp.y,p.width,p.height,rot),b=m.forwardPoint(stamp.x+stamp.w,stamp.y+stamp.h,p.width,p.height,rot);
  const frame=m.frameSize(p.width,p.height,rot);
  assert.ok(Math.max(a.y,b.y)<=frame.height&&Math.min(a.y,b.y)>frame.height-60);assert.equal(m.rotation(stamp.turn+rot),0);
 }
 console.log("PASS strict page ranges, numbering geometry on all rotations");
 const hist=new m.History();hist.record({pages:[p1]});const old=hist.undo({pages:[p1,p2]});assert.equal(old.pages.length,1);assert.equal(hist.redo(old).pages.length,2);
 assert.equal(m.exportName("a/b.pdf"),"a-b.pdf");assert.equal(m.exportName(""),"paperdesk-edited.pdf");
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8"),js=fs.readFileSync(path.join(root,"assets/app.mjs"),"utf8");
 assert.match(html,/<footer[^>]*>.*data-network-link="hub" data-hub-return/s);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
 const missing=[...js.matchAll(/\$\("([A-Za-z0-9]+)"\)/g)].map(m=>m[1]).filter(x=>!ids.includes(x));assert.deepEqual(missing,[]);
 assert.ok(!/<script[^>]+src="https?:/i.test(html));assert.ok(!/https?:\/\//.test(js));
 console.log("PASS page copy, selection, reordering, 4 rotations, bounding boxes, drawings, undo/redo, export filenames, DOM IDs and no external script URLs");
 try{require.resolve("pdf-lib")}catch{console.log("SKIP PDF integration: npm libraries are not installed");return}
 const {PDFDocument}=require("pdf-lib"),doc=await PDFDocument.create();doc.addPage([200,300]);doc.addPage([400,500]);const bytes=await doc.save(),loaded=await PDFDocument.load(bytes);
 const result=await PDFDocument.create();const copies=await result.copyPages(loaded,[1,0,1]);copies.forEach(p=>result.addPage(p));const check=await PDFDocument.load(await result.save());assert.equal(check.getPageCount(),3);assert.equal(check.getPage(0).getWidth(),400);assert.equal(check.getPage(1).getWidth(),200);
 console.log("PASS PDF-Lib page copying and PDF round trip");
 global.PDFLib=require("pdf-lib");global.document={createElement:()=>({getContext:()=>({measureText:s=>({width:String(s).length*6})})})};
 const engine=await import(pathToFileURL(path.join(root,"assets/pdf-engine.mjs")).href);
 const numbered=m.makePage(null,0,200,300);numbered.objects.push(m.stampObject(numbered,"1 / 1",{size:12}));
 const stamped=await PDFDocument.load(await engine.createPDF([numbered],new Map(),new Map()));
 assert.equal(stamped.getPageCount(),1);assert.equal(stamped.getPage(0).getWidth(),200);
 console.log("PASS export engine with native text page numbering");
})().catch(err=>{console.error(err);process.exitCode=1});
