"use strict";
(function(){
 const config=window.TOOL_NETWORK||{},local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 const labels={hub:config.name||"Tools",pixelpress:"PixelPress",paperdesk:"PaperDesk"};
 const ports={hub:8767,pixelpress:8765,paperdesk:8766};
 function valid(s){try{const url=new URL(s);if(url.protocol==="https:"&&!url.username&&!url.password)return url.href}catch{}return ""}
 for(const anchor of document.querySelectorAll("[data-network-link]")){
  const id=anchor.dataset.networkLink;
  const href=valid(config[id])||(local&&ports[id]?"http://127.0.0.1:"+ports[id]+"/":"");
  if(href){anchor.href=href;anchor.hidden=false;anchor.textContent=labels[id]||id}else anchor.hidden=true;
 }
})();
