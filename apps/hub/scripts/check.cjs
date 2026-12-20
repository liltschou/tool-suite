const fs=require("fs"),path=require("path"),vm=require("vm"),assert=require("assert").strict;
const root=path.resolve(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const idList=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(idList).size,idList.length);
class El{
 constructor(tag="div"){this.tagName=tag.toUpperCase();this.dataset={};this.children=[];this.value="";this.textContent="";this.attrs={};this.hidden=false;this.classList={toggle(){}}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attrs[k]=v}
 showModal(){this.open=true}
}
const ids={};for(const id of idList)ids[id]=new El();
const filters=["all","image","pdf","favorites"].map(value=>{const el=new El("button");el.dataset.filter=value;return el});
const handlers={},storage=new Map(),document={documentElement:{dataset:{theme:"dark"}},addEventListener:(type,fn)=>handlers[type]=fn,querySelectorAll:s=>s==="[data-filter]"?filters:[],getElementById:id=>ids[id],createElement:tag=>new El(tag),createTextNode:text=>({textContent:text})};
const ctx=vm.createContext({window:{},document,URL,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
for(const f of ["suite/config.js","catalog.js","app.js"])vm.runInContext(fs.readFileSync(path.join(root,"assets",f),"utf8"),ctx);
const items=ctx.window.TOOL_CATALOG,network=ctx.window.TOOL_NETWORK;
assert.equal(new Set(items.map(p=>p.id)).size,items.length);
assert.ok(items.every(p=>new URL(network[p.id]).protocol==="https:"));
assert.equal(ids.toolGrid.children.length,2);
ids.search.value="HEIC";ids.search.oninput();assert.equal(ids.toolGrid.children.length,1);
ids.search.value="unmatched";ids.search.oninput();assert.equal(ids.noTools.hidden,false);
ids.resetFilters.onclick();assert.equal(ids.toolGrid.children.length,2);
filters[2].onclick();assert.equal(ids.toolGrid.children.length,1);
const fav=ids.toolGrid.children[0].children[1];fav.onclick();
filters[3].onclick();assert.equal(ids.toolGrid.children.length,1);assert.equal(ids.toolGrid.children[0].children[1].attrs["aria-pressed"],"true");
assert.equal(document.documentElement.lang,"de");handlers["suite:language"]({detail:"en"});assert.equal(document.documentElement.lang,"en");
handlers["suite:theme"]();assert.equal(document.documentElement.dataset.theme,"dark");
ids.clearPrefs.onclick();assert.equal(storage.size,0);assert.equal(ids.toolGrid.children.length,2);assert.equal(document.documentElement.lang,"de");
assert.equal(network.hub,"https://tool-suite-hub.vercel.app/");assert.equal(network.paperdesk,"https://paperdesk-rho.vercel.app/");
console.log("PASS hub catalog, search, filters, favorites, German default and language event");
