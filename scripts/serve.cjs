const http=require("http"),fs=require("fs"),path=require("path");
const root=path.resolve(__dirname,".."),dist=path.join(root,"dist"),base=fs.existsSync(path.join(dist,"index.html"))?dist:root;
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".pdf":"application/pdf",".wasm":"application/wasm",".png":"image/png",".bcmap":"application/octet-stream",".ttf":"font/ttf"};
const port=Number(process.env.PORT)||8766;
http.createServer((req,res)=>{
 let route;try{route=decodeURIComponent(new URL(req.url,"http://localhost").pathname)}catch{res.writeHead(400);return res.end()}
 let file=path.resolve(base,"."+route);if(file!==base&&!file.startsWith(base+path.sep)){res.writeHead(403);return res.end()}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,"index.html");
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end("Not found")}
 res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' blob: data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'");
 fs.createReadStream(file).pipe(res);
}).listen(port,"127.0.0.1",()=>console.log("PaperDesk: http://127.0.0.1:"+port+"/ ("+(base===dist?"production build":"source preview — install/build for PDF import and export")+")"));
