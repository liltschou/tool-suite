const fs=require("fs"),vm=require("vm"),assert=require("assert").strict,path=require("path");
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../assets/image-tools.js"),"utf8"),ctx);
(async()=>{
 const dim=(...args)=>JSON.parse(JSON.stringify(ctx.fitDimensions(...args)));
 assert.deepEqual(dim(4000,2000,{customWidth:1000,customHeight:1000}),{width:1000,height:500});
 assert.deepEqual(dim(400,200,{customWidth:1000}),{width:400,height:200});
 assert.deepEqual(dim(400,200,{customWidth:800,upscale:true}),{width:800,height:400});
 assert.deepEqual(dim(4000,2000,{customWidth:1000,customHeight:1000,stretch:true}),{width:1000,height:1000});
 const base={width:1000,height:500,quality:.8,mime:"image/jpeg",target:5000,encode:async(w,h,q)=>({size:Math.ceil(w*h*q+30)})};
 const r=await ctx.encodeToTarget(base);assert.ok(r.met&&r.blob.size<=5000);
 const png=await ctx.encodeToTarget({...base,mime:"image/png",encode:async(w,h)=>({size:w*h+100})});assert.ok(png.met&&png.width<1000);
 const no=await ctx.encodeToTarget({...base,shrink:false,target:10,encode:async()=>({size:200})});assert.equal(no.met,false);
 const names=ctx.renamePlan([{path:"folder/a.png"},{path:"folder/a.png"}],{mode:"prefix",prefix:"my/image"});
 assert.equal(names[0],"folder/my-image-a.png");assert.equal(names[1],"folder/my-image-a (2).png");
 assert.equal(ctx.outputFileName("folder/image-001.png","image/webp",true),"image-001.webp");
 console.log("PASS custom bounds, upscale/stretch, target quality, PNG resize, unreachable target, safe rename and collisions");
})().catch(err=>{console.error(err);process.exitCode=1});
