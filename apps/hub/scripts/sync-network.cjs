const fs=require("fs"),path=require("path"),vm=require("vm"),assert=require("assert").strict,{spawnSync}=require("child_process");
const root=path.resolve(__dirname,"../../.."),file=path.join(root,"shared","suite","config.js"),context={window:{}};
vm.runInNewContext(fs.readFileSync(file,"utf8"),context);
const config={...context.window.TOOL_NETWORK},settings=context.window.SUITE_CONFIG,args=process.argv.slice(2);
for(let i=0;i<args.length;i+=2){const key=args[i].replace(/^--/,""),value=args[i+1];assert(["name","hub","paperdesk","pixelpress"].includes(key)&&value,"Expected --name, --hub, --paperdesk or --pixelpress and a value");if(key==="name")config[key]=value.trim();else{const url=new URL(value);assert(url.protocol==="https:"&&!url.username&&!url.password,"Use a public HTTPS URL");config[key]=url.href}}
fs.writeFileSync(file,"window.TOOL_NETWORK = Object.freeze("+JSON.stringify(config,null,2)+");\nwindow.SUITE_CONFIG = Object.freeze("+JSON.stringify(settings,null,2)+");\n","utf8");
const check=spawnSync(process.execPath,[path.join(root,"scripts","sync-shared.cjs")],{stdio:"inherit"});if(check.error||check.status!==0)throw Error("Shared sync failed");
console.log("Central network configuration updated in the monorepo. Review, commit and push.");
