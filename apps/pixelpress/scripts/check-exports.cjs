// Unit checks for the independent archive and PDF byte writers.
const fs=require("fs"),vm=require("vm"),assert=require("assert").strict,path=require("path");
// Node 14 on the development machine lacks global Blob. Test with a minimal byte-preserving equivalent.
const Blob=global.Blob||class{
 constructor(parts=[],options={}){this.buffer=Buffer.concat(parts.map(p=>p instanceof this.constructor?p.buffer:Buffer.from(p)));this.size=this.buffer.length;this.type=options.type||""}
 async arrayBuffer(){return this.buffer.buffer.slice(this.buffer.byteOffset,this.buffer.byteOffset+this.buffer.byteLength)}
};
const context=vm.createContext({Blob,TextEncoder,Uint8Array,DataView,setTimeout,t:(en,de)=>en});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../assets/exports.js"),"utf8"),context);
(async()=>{
 const entries=[{path:"folder/a.png",blob:new Blob(["A"])},{path:"folder/b.png",blob:new Blob(["BB"])}];
 const zip=await context.buildFolderZip(entries);
 const data=Buffer.from(await zip.arrayBuffer());
 assert.equal(data.readUInt32LE(0),0x04034b50);
 assert.equal(data.readUInt32LE(data.length-22),0x06054b50);
 assert.equal(data.readUInt16LE(data.length-12),2);
 assert.equal(context.safeRelativePath("folder/file.png"),"folder/file.png");
 assert.throws(()=>context.safeRelativePath("../file.png"));
 let out=context.archiveEntries([{path:"folder/a.png",file:entries[0].blob,out:new Blob(["x"],{type:"image/jpeg"})},{path:"folder/a.jpg",file:entries[0].blob,out:new Blob(["y"],{type:"image/jpeg"})}]);
 assert.equal(out[0].path,"folder/a.jpg");assert.equal(out[1].path,"folder/a (2).jpg");
 const groups=context.groupImagesByFolder([{path:"folder/a.png"},{path:"other/a.png",selected:false},{path:"b.png"}]);assert.equal(groups.length,2);
 const pdf=Buffer.from(await context.makePDF([{width:595,height:842,pxw:1,pxh:1,data:new Uint8Array([255,216,255,217])}]).arrayBuffer()).toString("latin1");
 assert.ok(pdf.startsWith("%PDF-1.4"));assert.ok(pdf.endsWith("%%EOF"));
 const start=+pdf.match(/startxref\n(\d+)/)[1];assert.equal(pdf.slice(start,start+4),"xref");
 console.log("PASS ZIP headers, entry count, path safety, collision handling, PDF offsets and folder grouping");
})().catch(err=>{console.error(err);process.exitCode=1});
