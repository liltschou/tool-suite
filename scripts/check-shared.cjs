const fs=require("fs"),path=require("path"),vm=require("vm"),assert=require("assert").strict;
const root=path.resolve(__dirname,"../shared/suite"),config=fs.readFileSync(path.join(root,"config.js"),"utf8"),code=fs.readFileSync(path.join(root,"suite.js"),"utf8");
function make(app,url,lang="de",stored=null){
 const footerLink={dataset:{networkLink:"hub"},hasAttribute:key=>key==="data-hub-return"};const handlers={};
 const doc={querySelectorAll:()=>[footerLink],documentElement:{dataset:{app},lang},dispatchEvent:()=>true,addEventListener:(type,fn)=>handlers[type]=fn,getElementById:()=>null};
 const u=new URL(url),location={href:u.href,hostname:u.hostname,pathname:u.pathname,assign:x=>location.destination=x};
 const ctx=vm.createContext({window:{},document:doc,location,URL,localStorage:{getItem:()=>stored,setItem(){}},history:{replaceState(){}},CustomEvent:class{constructor(type,args){this.type=type;Object.assign(this,args)}}});
 vm.runInContext(config,ctx);vm.runInContext(code,ctx);handlers.DOMContentLoaded();return{suite:ctx.window.Suite,doc,location,footerLink};
}
for(const app of ["hub","paperdesk","pixelpress"]){
 const {suite,doc,footerLink}=make(app,"https://site.example/");
 assert.equal(footerLink.textContent,"Zur Tool-Übersicht");assert.equal(new URL(footerLink.href).hostname,"tool-suite-hub.vercel.app");
 assert.equal(suite.language,"de");assert.equal(doc.documentElement.dataset.theme,"dark");assert.equal(suite.analyticsEnabled,false);
 assert.equal(new URL(suite.link("paperdesk")).hostname,"paperdesk-rho.vercel.app");assert.equal(new URL(suite.link("hub")).hostname,"tool-suite-hub.vercel.app");
 suite.setTheme("light");assert.equal(new URL(suite.link("hub")).searchParams.get("theme"),"light");
}
const h=make("hub","https://site.example/?lang=de&theme=dark","de",'{"language":"en","theme":"light"}');assert.equal(h.suite.language,"de");assert.equal(h.suite.theme,"dark");
h.suite.setLanguage("en");assert.equal(h.footerLink.textContent,"Back to all tools");assert.equal(new URL(h.suite.link("pixelpress")).pathname,"/en/");assert.equal(new URL(h.suite.link("paperdesk")).searchParams.get("lang"),"en");
const p=make("pixelpress","https://site.example/fr/tools/compress/","fr");assert.equal(p.suite.language,"fr");p.suite.setLanguage("en");assert.equal(p.location.destination,"/en/tools/compress/");
console.log("PASS shared dark/German defaults, stored preference override, cross-site links and static locale routes");
