const fs=require("fs"),path=require("path"),vm=require("vm"),assert=require("assert").strict;
const root=path.resolve(__dirname,".."),context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,"assets/network.js"),"utf8"),context);
const config={...context.window.TOOL_NETWORK};
const arg=process.argv.slice(2);
for(let i=0;i<arg.length;i+=2){const key=arg[i].replace(/^--/,""),value=arg[i+1];assert(["name","hub","paperdesk","pixelpress"].includes(key)&&value,"Expected --name, --hub, --paperdesk or --pixelpress and a value");if(key!=="name"){const url=new URL(value);assert(url.protocol==="https:"&&!url.username&&!url.password,"Use a public HTTPS URL");config[key]=url.href}else config[key]=value.trim()}
const text="window.TOOL_NETWORK = Object.freeze("+JSON.stringify(config,null,2)+");\n";
const targets=[root,path.resolve(root,"../pixelpress"),path.resolve(root,"../paperdesk")];
for(const target of targets){assert(fs.existsSync(path.join(target,"assets")),"Missing assets: "+target);fs.writeFileSync(path.join(target,"assets/network.js"),text,"utf8");if(target!==root)fs.copyFileSync(path.join(root,"assets/network-links.js"),path.join(target,"assets/network-links.js"))}
console.log("Network configuration updated in all three projects. Review, commit and push the monorepo changes together.");

