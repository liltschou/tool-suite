const fs=require("fs"),path=require("path"),assert=require("assert").strict,{pathToFileURL}=require("url");
const root=path.resolve(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
class El{
 constructor(tag="div"){this.tagName=tag.toUpperCase();this.style={};this.dataset={};this.attrs={};this.listeners={};this.children=[];this.classList={toggle:()=>false,contains:()=>true,add(){},remove(){}};this.hidden=false;this.disabled=false;this.value="";this.checked=false;this.width=100;this.height=100;this.clientWidth=860;this.clientHeight=740;this.offsetHeight=90;this.textContent="";this.options=[]}
 addEventListener(type,fn){(this.listeners[type]||(this.listeners[type]=[])).push(fn)}
 setAttribute(name,val){this.attrs[name]=val}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 getContext(){return new Proxy({measureText:s=>({width:String(s).length*8}),getImageData:()=>({data:new Uint8Array(4)})},{get:(obj,key)=>obj[key]||(()=>{})})}
 getBoundingClientRect(){return{left:0,top:0,width:this.clientWidth,height:this.clientHeight}}
 setPointerCapture(){} toDataURL(){return"data:image/png;base64,AA=="} focus(){} select(){} matches(){return false} click(){if(!this.disabled)this.onclick?.({})}
 showModal(){this.open=true}close(){this.open=false}contains(){return false}
 async dispatch(type,data={}){for(const fn of this.listeners[type]||[])await fn({target:this,button:0,pointerId:1,clientX:40,clientY:50,preventDefault(){},stopPropagation(){},...data})}
}
const ids={};for(const match of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/gi)){ids[match[2]]=new El(match[1]);const val=match[0].match(/\bvalue="([^"]*)"/);if(val)ids[match[2]].value=val[1]}
for(const id of ["fontFamily","align","shapeType"])ids[id].options=[new El("option"),new El("option"),new El("option")];
const tools=["select","text","replace","pen","highlight","rect","cover"].map(type=>{const el=new El("button");el.dataset.tool=type;return el});
const signModes=["draw","type","image"].map(type=>{const el=new El("button");el.dataset.signMode=type;return el});
const listeners={};global.document={addEventListener:(type,fn)=>listeners[type]=fn,documentElement:{lang:"de"},getElementById:id=>ids[id],createElement:tag=>new El(tag),querySelectorAll:s=>s==="[data-tool]"?tools:s==="[data-sign-mode]"?signModes:[],querySelector:()=>null};
global.window={devicePixelRatio:1,innerWidth:1000,addEventListener(){}};
global.confirm=()=>true;
(async()=>{
 await import(pathToFileURL(path.join(root,"assets/app.mjs")).href);
 assert.equal(ids.pageCount.textContent,0);ids.welcomeBlank.click();assert.equal(ids.pageCount.textContent,1);assert.equal(ids.pagePosition.textContent,"1 / 1");
 tools[1].click();await ids.paper.dispatch("pointerdown");assert.equal(ids.selectedProperties.hidden,false);assert.equal(ids.textProperties.hidden,false);
 ids.textValue.value="A test";await ids.textValue.dispatch("input");await ids.textValue.dispatch("change");assert.equal(ids.textValue.value,"A test");
 ids.copyObject.click();assert.equal(ids.selectedProperties.hidden,false);ids.deleteObject.click();assert.equal(ids.selectedProperties.hidden,true);
 ids.duplicatePage.click();assert.equal(ids.pageCount.textContent,2);ids.rotatePage.click();assert.equal(ids.paper.style.transform,"rotate(90deg)");
 ids.deletePage.click();assert.equal(ids.pageCount.textContent,1);ids.undoBtn.click();assert.equal(ids.pageCount.textContent,2);ids.redoBtn.click();assert.equal(ids.pageCount.textContent,1);
 ids.rangePage.click();ids.rangeValue.value="1";ids.applyRange.click();assert.equal(ids.rangeDialog.open,false);
 ids.stampPage.click();ids.stampType.value="number";ids.stampText.value="{n} / {total}";ids.stampStart.value="1";ids.stampSize.value="12";ids.stampOpacity.value="100";ids.stampPosition.value="bottom";ids.stampColor.value="#34465c";ids.applyStamp.click();assert.equal(ids.stampDialog.open,false);ids.undoBtn.click();
 assert.equal(document.documentElement.lang,"de");listeners["suite:language"]({detail:"en"});assert.equal(document.documentElement.lang,"en");ids.formBtn.click();assert.equal(ids.formDialog.open,true);assert.equal(ids.applyForms.disabled,true);
 console.log("PASS application initialization, blank page, add/edit/copy/remove text, page duplicate/rotate/delete, undo/redo and language switch (mock DOM)");
})().catch(err=>{console.error(err);process.exitCode=1});


