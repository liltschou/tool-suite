const fs=require("fs"),path=require("path"),{spawnSync}=require("child_process");
const root=path.resolve(__dirname,".."),node=process.execPath;
function run(app,cmd,args){
 const cwd=path.join(root,"apps",app),result=spawnSync(cmd,args,{cwd,stdio:"inherit"});
 if(result.error)throw result.error;if(result.status!==0)throw Error(app+" check failed ("+result.status+")");
}
run("..",node,["scripts/sync-shared.cjs","--check"]);
run("..",node,["scripts/check-shared.cjs"]);
run("hub",node,["scripts/check.cjs"]);
run("pixelpress","python",["scripts/check.py"]);
run("pixelpress",node,["scripts/check-exports.cjs"]);
run("pixelpress",node,["scripts/check-image-tools.cjs"]);
run("paperdesk",node,["scripts/test.cjs"]);
run("paperdesk",node,["scripts/test-ui.cjs"]);
run("paperdesk",node,["scripts/test-forms.cjs"]);
if(process.argv.includes("--build")){
 const heic=fs.existsSync(path.join(root,"apps","pixelpress","node_modules","heic-to","dist","iife","heic-to.js"));
 if(!heic&&!process.argv.includes("--without-heic"))throw Error("Install PixelPress dependencies before building, or explicitly use --without-heic for local checking.");
 run("pixelpress",node,["scripts/build.cjs",...(!heic?["--without-heic"]:[])]);
 run("paperdesk",node,["scripts/build.cjs"]);
}
console.log("Suite checks passed.");
