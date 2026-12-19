(() => {
 let prompt;const btn=document.getElementById("installApp");
 window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();prompt=event;if(btn)btn.hidden=false});
 if(btn)btn.onclick=async()=>{if(prompt){await prompt.prompt();await prompt.userChoice;prompt=null;btn.hidden=true}};
 window.addEventListener("appinstalled",()=>{if(btn)btn.hidden=true});
 if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("/sw.js").catch(()=>{});
})();
