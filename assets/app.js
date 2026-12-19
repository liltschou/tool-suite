"use strict";
const $=id=>document.getElementById(id), network=window.TOOL_NETWORK||{}, catalog=window.TOOL_CATALOG||[];
const key="toolhub-prefs-v1";
let preferences={lang:"en",theme:"light",favorites:[]};
try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&typeof saved==="object"){preferences.lang=saved.lang==="de"?"de":"en";preferences.theme=saved.theme==="dark"?"dark":"light";preferences.favorites=Array.isArray(saved.favorites)?saved.favorites.filter(v=>typeof v==="string"):[]}}catch{}
let filter="all";
const tr=(en,de)=>preferences.lang==="de"?de:en;
const localized=value=>value[preferences.lang]||value.en;
function save(){try{localStorage.setItem(key,JSON.stringify(preferences))}catch{}}
function normalize(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()}
function safeURL(s){try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null}catch{return null}}
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function applyLanguage(){
 document.documentElement.lang=preferences.lang;document.documentElement.dataset.theme=preferences.theme;
 document.title=(network.name||"Tools")+tr(" — Private browser utilities"," — Private Browser-Tools");
 for(const el of document.querySelectorAll("[data-brand]"))el.textContent=network.name||"Tools";
 for(const el of document.querySelectorAll("[data-en]")){const content=el.dataset[preferences.lang];if(el.tagName==="H1"){el.replaceChildren();content.split("<br>").forEach((part,i)=>{if(i)el.append(node("br"));el.append(document.createTextNode(part))})}else el.textContent=content}
 $("language").textContent=preferences.lang.toUpperCase();$("search").placeholder=tr("Find a tool...","Tool finden...");$("search").setAttribute("aria-label",tr("Find a tool","Tool finden"));
 $("theme").textContent=preferences.theme==="dark"?"☀":"☾";$("theme").setAttribute("aria-pressed",String(preferences.theme==="dark"));$("theme").setAttribute("aria-label",tr("Toggle dark mode","Dunkelmodus umschalten"));
 render();
}
function render(){
 const grid=$("toolGrid");grid.replaceChildren();
 const q=normalize($("search").value).split(/\s+/).filter(Boolean);
 const visible=catalog.filter(p=>{
  const text=normalize([p.name,...Object.values(p.subtitle),...Object.values(p.description),...Object.values(p.tags).flat(),...p.keywords].join(" "));
  return (filter==="all"||filter===p.category||filter==="favorites"&&preferences.favorites.includes(p.id))&&q.every(word=>text.includes(word));
 });
 $("countLabel").textContent=visible.length+" "+tr(visible.length===1?"tool available":"tools available",visible.length===1?"Tool verfügbar":"Tools verfügbar");
 $("noTools").hidden=visible.length!==0;
 for(const p of visible){
  const card=node("article","tool-card"),banner=node("div","card-banner "+p.category),icon=node("span","tool-icon "+p.category,p.icon),title=node("div","card-title");
  title.append(node("h3","",p.name),node("p","",localized(p.subtitle)));banner.append(icon,title);
  const favorite=node("button","favorite"+(preferences.favorites.includes(p.id)?" active":""),preferences.favorites.includes(p.id)?"★":"☆");
  favorite.type="button";favorite.setAttribute("aria-label",tr("Toggle favorite: ","Favorit umschalten: ")+p.name);favorite.setAttribute("aria-pressed",String(preferences.favorites.includes(p.id)));
  favorite.onclick=()=>{preferences.favorites=preferences.favorites.includes(p.id)?preferences.favorites.filter(id=>id!==p.id):[...preferences.favorites,p.id];save();render()};
  const body=node("div","card-body"),tags=node("div","tags");localized(p.tags).forEach(s=>tags.append(node("span","",s)));
  const bottom=node("div","card-bottom"),url=safeURL(network[p.id]);
  if(url){const link=node("a","open",tr("Open tool","Tool öffnen")+"  →");link.href=url;link.setAttribute("aria-label",tr("Open ","Öffnen: ")+p.name);bottom.append(link)}else bottom.append(node("span","local-label",tr("Link pending","Link folgt")));
  bottom.append(node("span","local-label",tr("No file uploads","Keine Datei-Uploads")));body.append(node("p","card-description",localized(p.description)),tags,bottom);
  card.append(banner,favorite,body);grid.append(card);
 }
}
function selectFilter(value){filter=value;for(const btn of document.querySelectorAll("[data-filter]")){const active=btn.dataset.filter===value;btn.classList.toggle("active",active);btn.setAttribute("aria-pressed",String(active))}render()}
document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>selectFilter(b.dataset.filter));
$("resetFilters").onclick=()=>{$("search").value="";selectFilter("all")};
$("search").oninput=render;
$("language").onclick=()=>{preferences.lang=preferences.lang==="de"?"en":"de";save();applyLanguage()};
$("theme").onclick=()=>{preferences.theme=preferences.theme==="dark"?"light":"dark";save();applyLanguage()};
$("clearPrefs").onclick=()=>{try{localStorage.removeItem(key)}catch{}preferences={lang:"en",theme:"light",favorites:[]};$("search").value="";selectFilter("all");applyLanguage()};
$("privacyDetails").onclick=$("privacyFooter").onclick=()=>$("privacyDialog").showModal();
$("legalFooter").onclick=()=>$("legalDialog").showModal();
document.querySelectorAll(".close").forEach(b=>b.onclick=()=>b.closest("dialog").close());
applyLanguage();
