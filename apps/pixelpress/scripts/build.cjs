const fs=require("fs"),path=require("path");
const root=path.resolve(__dirname,".."),dist=path.resolve(root,"dist");
if(path.dirname(dist)!==root||path.basename(dist)!=="dist")throw Error("Invalid output path");
const decoder=path.join(root,"node_modules","heic-to","dist","iife");
const offline=process.argv.includes("--without-heic");
if(!offline&&!fs.existsSync(path.join(decoder,"heic-to.js")))throw Error("HEIC decoder missing. Run npm install before building.");
if(fs.existsSync(dist))fs.rmSync(dist,{recursive:true,force:true});
function copy(src,dst){if(fs.statSync(src).isDirectory()){fs.mkdirSync(dst,{recursive:true});for(const name of fs.readdirSync(src))copy(path.join(src,name),path.join(dst,name))}else{fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst)}}
for(const name of ["index.html","imprint.html","privacy.html","robots.txt","sitemap.xml","manifest.webmanifest","sw.js","assets","de","en","fr","es","tools"])copy(path.join(root,name),path.join(dist,name));
if(!offline){copy(decoder,path.join(dist,"assets","vendor"));const pkg=path.join(root,"node_modules","heic-to");for(const name of fs.readdirSync(pkg).filter(n=>/^(license|notice|copying)/i.test(n)))copy(path.join(pkg,name),path.join(dist,"assets","vendor",name))}
console.log("Built "+dist+(offline?" (offline development check, no HEIC decoder)":" with HEIC decoder"));
