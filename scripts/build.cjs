const fs=require("fs"),path=require("path");
const root=path.resolve(__dirname,".."),dist=path.join(root,"dist");
if(path.dirname(dist)!==root||path.basename(dist)!=="dist")throw Error("Invalid output path");
const pdfjs=path.join(root,"node_modules","pdfjs-dist"),pdflib=path.join(root,"node_modules","pdf-lib");
const required=[path.join(pdfjs,"build","pdf.mjs"),path.join(pdfjs,"build","pdf.worker.mjs"),path.join(pdflib,"dist","pdf-lib.min.js")];
if(required.some(p=>!fs.existsSync(p)))throw Error("PDF dependencies missing. Run npm install first.");
if(fs.existsSync(dist))fs.rmSync(dist,{recursive:true,force:true});
function copy(src,dst){if(fs.statSync(src).isDirectory()){fs.mkdirSync(dst,{recursive:true});for(const name of fs.readdirSync(src))copy(path.join(src,name),path.join(dst,name))}else{fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst)}}
copy(path.join(root,"index.html"),path.join(dist,"index.html"));copy(path.join(root,"assets"),path.join(dist,"assets"));
for(const name of ["pdf.mjs","pdf.worker.mjs"])copy(path.join(pdfjs,"build",name),path.join(dist,"vendor","pdfjs",name));
for(const name of ["cmaps","standard_fonts","wasm","LICENSE"])if(fs.existsSync(path.join(pdfjs,name)))copy(path.join(pdfjs,name),path.join(dist,"vendor","pdfjs",name));
for(const name of ["dist/pdf-lib.min.js","LICENSE.md","LICENSE"])if(fs.existsSync(path.join(pdflib,name)))copy(path.join(pdflib,name),path.join(dist,"vendor","pdf-lib",path.basename(name)));
console.log("Production build created: "+dist);
