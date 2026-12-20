const fs=require("fs"),path=require("path"),assert=require("assert").strict,root=path.resolve(__dirname,"..");
const shared=path.join(root,"shared","suite"),files=["config.js","suite.js","suite.css"];
for(const app of ["hub","pixelpress","paperdesk"]){
 const dir=path.join(root,"apps",app,"assets","suite");
 if(!process.argv.includes("--check"))fs.mkdirSync(dir,{recursive:true});
 for(const name of files){const src=path.join(shared,name),dest=path.join(dir,name);if(process.argv.includes("--check"))assert.ok(fs.readFileSync(src).equals(fs.readFileSync(dest)),app+" "+name+" out of sync");else fs.copyFileSync(src,dest)}
}
console.log(process.argv.includes("--check")?"PASS shared suite assets match all three apps":"Shared suite assets synchronized.");
