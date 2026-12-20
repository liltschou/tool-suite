/* One shell, preferences and privacy entry point for all tools. No tracking. */
(function(){
 "use strict";
 const config=window.SUITE_CONFIG||{},network=window.TOOL_NETWORK||{},root=document.documentElement;
 const app=root.dataset.app||"hub",fixed=app==="pixelpress",local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 const key="suite-preferences-v2",labels={hub:network.name||"Tools",pixelpress:"PixelPress",paperdesk:"PaperDesk"},ports={hub:8767,pixelpress:8765,paperdesk:8766};
 const languages=fixed?["de","en","fr","es"]:["de","en"];
 let stored={};try{stored=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const currentUrl=new URL(location.href),paramLang=currentUrl.searchParams.get("lang"),paramTheme=currentUrl.searchParams.get("theme");
 let language=fixed?(languages.includes(root.lang)?root.lang:"de"):(languages.includes(paramLang)?paramLang:languages.includes(stored.language)?stored.language:config.defaultLanguage||"de");
 let theme=["dark","light"].includes(paramTheme)?paramTheme:["dark","light"].includes(stored.theme)?stored.theme:config.defaultTheme||"dark";
 function save(){try{localStorage.setItem(key,JSON.stringify({language,theme}))}catch{}}
 if(paramLang||paramTheme){save();currentUrl.searchParams.delete("lang");currentUrl.searchParams.delete("theme");try{history.replaceState(null,"",currentUrl.href)}catch{}}
 const dictionary={
  de:{nav:"Anwendungen",language:"Sprache",theme:"Design wechseln",private:"Lokal · kein Upload",privacy:"Datenschutz",privacyTitle:"Datenschutz & Einstellungen",close:"Schließen",details:"Weitere Datenschutzhinweise",tracking:"Analytics ist deaktiviert. Es wird kein Tracking-Skript geladen.",prefs:"Sprache und Design werden bei deiner Auswahl lokal gespeichert. Dokumente und Bilder werden nicht übertragen.",pending:"Link noch nicht eingerichtet"},
  en:{nav:"Applications",language:"Language",theme:"Switch theme",private:"Local · no upload",privacy:"Privacy",privacyTitle:"Privacy & settings",close:"Close",details:"More privacy information",tracking:"Analytics is disabled. No tracking script is loaded.",prefs:"Your chosen language and theme are stored locally. Documents and images are not uploaded.",pending:"Link not configured"},
  fr:{nav:"Applications",language:"Langue",theme:"Changer le thème",private:"Local · aucun transfert",privacy:"Confidentialité",privacyTitle:"Confidentialité et réglages",close:"Fermer",details:"Plus d’informations",tracking:"Les statistiques sont désactivées. Aucun script de suivi.",prefs:"La langue et le thème choisis sont stockés localement. Aucun document ni image ne sont transférés.",pending:"Lien non configuré"},
  es:{nav:"Aplicaciones",language:"Idioma",theme:"Cambiar tema",private:"Local · sin carga",privacy:"Privacidad",privacyTitle:"Privacidad y ajustes",close:"Cerrar",details:"Más información",tracking:"Las estadísticas están desactivadas. No se carga seguimiento.",prefs:"El idioma y el tema elegidos se guardan localmente. No se suben archivos.",pending:"Enlace no configurado"}
 };
 const words=()=>dictionary[language]||dictionary.de;
 const hubLabel=()=>({de:"Zur Tool-Übersicht",en:"Back to all tools",fr:"Tous les outils",es:"Todas las herramientas"})[language]||"Zur Tool-Übersicht";
 function safeBase(id){
  if(local&&ports[id])return "http://127.0.0.1:"+ports[id]+"/";
  try{const u=new URL(network[id]);return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}
 }
 function link(id){
  const base=safeBase(id);if(!base)return "";
  const url=new URL(base),lang=id==="pixelpress"?language:["de","en"].includes(language)?language:"de";
  if(id==="pixelpress")url.pathname=lang==="de"?"/":"/"+lang+"/";
  else url.searchParams.set("lang",lang);
  url.searchParams.set("theme",theme);
  return url.href;
 }
 function apply(){root.dataset.theme=theme;root.lang=language;}
 apply();
 function setLanguage(next){
  if(!languages.includes(next)||next===language)return;
  if(!document.dispatchEvent(new CustomEvent("suite:before-language",{cancelable:true,detail:next}))){render();return}
  if(fixed){
   const route=location.pathname.replace(/^\/(en|de|fr|es)(?=\/|$)/,"")||"/";
   language=next;save();
   location.assign((next==="de"?"":"/"+next)+(route.startsWith("/")?route:"/"+route));return;
  }
  language=next;save();apply();render();document.dispatchEvent(new CustomEvent("suite:language",{detail:language}));
 }
 function setTheme(next){theme=next==="light"?"light":"dark";save();apply();render();document.dispatchEvent(new CustomEvent("suite:theme",{detail:theme}))}
 function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 function updateLinks(){
  for(const a of document.querySelectorAll("[data-network-link]")){
   const id=a.dataset.networkLink,href=link(id);a.hidden=!href;
   if(href){a.href=href;a.textContent=id==="hub"&&a.hasAttribute("data-hub-return")?hubLabel():labels[id]||id}
  }
 }
 function openPrivacy(){
  const old=document.getElementById("suitePrivacyDialog");if(old)old.remove();
  const t=words(),dialog=element("dialog","suite-privacy");dialog.id="suitePrivacyDialog";
  const title=element("h2","",t.privacyTitle),p=element("p","",t.prefs),state=element("p","suite-privacy-state",t.tracking),actions=element("div","suite-privacy-actions"),details=element("button","suite-outline",t.details),close=element("button","suite-primary",t.close);
  details.type=close.type="button";close.onclick=()=>dialog.close();
  details.onclick=()=>{dialog.close();if(fixed){const prefix=language==="de"?"":"/"+language;location.assign(prefix+"/privacy.html")}else document.dispatchEvent(new CustomEvent("suite:privacy-details"))};
  actions.append(details,close);dialog.append(title,p,state,actions);document.body.append(dialog);dialog.showModal();
 }
 function render(){
  updateLinks();
  const host=document.getElementById("suiteHeader");if(!host)return;
  const t=words();host.className="suite-header";const inner=element("div","suite-header-inner");
  const brand=element("a","suite-brand"),mark=element("span","suite-mark",app==="hub"?"▦":app==="pixelpress"?"p":"P");
  mark.setAttribute("aria-hidden","true");brand.href=link(app)||"/";brand.append(mark,element("span","",labels[app]||"Tools"));
  const nav=element("nav","suite-nav");nav.setAttribute("aria-label",t.nav);
  for(const id of ["hub","pixelpress","paperdesk"]){
   const href=id===app?"/":link(id);const item=element(href?"a":"span","suite-nav-item",labels[id]);
   if(href)item.href=href;else{item.classList.add("suite-nav-pending");item.title=t.pending}
   if(id===app){item.setAttribute("aria-current","page");item.classList.add("suite-current");if(fixed)item.href=(language==="de"?"/":"/"+language+"/")}
   item.dataset.suiteDestination=id;nav.append(item);
  }
  const controls=element("div","suite-controls"),localBadge=element("span","suite-local",t.private),privacy=element("button","suite-btn",t.privacy),themeBtn=element("button","suite-btn suite-theme",theme==="dark"?"☀":"☾"),select=element("select","suite-language");
  privacy.type=themeBtn.type="button";privacy.onclick=openPrivacy;themeBtn.onclick=()=>setTheme(theme==="dark"?"light":"dark");themeBtn.setAttribute("aria-label",t.theme);themeBtn.setAttribute("aria-pressed",String(theme==="dark"));
  select.setAttribute("aria-label",t.language);
  const names={de:"Deutsch",en:"English",fr:"Français",es:"Español"};
  for(const code of languages){const opt=element("option","",names[code]);opt.value=code;select.append(opt)}select.value=language;select.onchange=()=>setLanguage(select.value);
  controls.append(localBadge,privacy,themeBtn,select);inner.append(brand,nav,controls);host.replaceChildren(inner);
 }
 window.Suite={get language(){return language},get theme(){return theme},link,setLanguage,setTheme,openPrivacy,analyticsEnabled:false};
 document.addEventListener("DOMContentLoaded",()=>{
  render();
  document.addEventListener("click",event=>{const el=event.target.closest?.("[data-privacy-settings]");if(el){event.preventDefault();openPrivacy()}});
 });
})();
