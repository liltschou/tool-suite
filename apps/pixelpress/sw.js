const CACHE="pixelpress-app-v3.0.1";
const CORE=["/","/de/","/en/","/fr/","/es/","/assets/styles.css","/assets/app.js","/assets/exports.js","/assets/image-tools.js","/assets/heic.js","/assets/suite/config.js","/assets/suite/suite.js","/assets/suite/suite.css","/assets/pwa.js","/assets/icon-192.png","/assets/icon-512.png","/assets/favicon.svg","/manifest.webmanifest"];
const PAGES=["compress","resize","heic-to-jpg","jpg-to-webp","webp-to-jpg","images-to-pdf"];
for(const locale of ["","de/","en/","fr/","es/"]){for(const page of PAGES)CORE.push("/"+locale+"tools/"+page+"/");for(const page of ["imprint.html","privacy.html"])CORE.push("/"+locale+page)}
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(async c=>{await c.addAll(CORE);await c.add("/assets/vendor/heic-to.js").catch(()=>{});await self.skipWaiting()})));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith("pixelpress-app-")&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener("fetch",e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=="GET"||url.origin!==self.location.origin||url.search||(!CORE.includes(url.pathname)&&url.pathname!=="/assets/vendor/heic-to.js"))return;
 e.respondWith((async()=>{const cache=await caches.open(CACHE);try{const result=await fetch(req);if(result.ok)await cache.put(req,result.clone());return result}catch(err){const saved=await cache.match(req);if(saved)return saved;throw err}})());
});
