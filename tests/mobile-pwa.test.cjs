const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const ts=require("typescript");
const root=path.resolve(__dirname,"..");
test("manifest provides valid standalone Android icons and both orientations",()=>{
 const source=fs.readFileSync(path.join(root,"app/manifest.ts"),"utf8");
 const mod={exports:{}};
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:mod.exports,module:mod});
 const m=mod.exports.default();
 assert.equal(m.name,"Chess Arena");assert.equal(m.short_name,"Chess Arena");
 assert.equal(m.display,"standalone");assert.equal(m.orientation,"any");
 assert.equal(m.start_url,"/");assert.equal(m.scope,"/");assert.equal(m.id,"/");
 for(const icon of m.icons){
   const b=fs.readFileSync(path.join(root,"public",icon.src));
   assert.equal(b.toString("hex",0,8),"89504e470d0a1a0a");
   assert.equal(icon.sizes,b.readUInt32BE(16)+"x"+b.readUInt32BE(20));
 }
 assert.ok(m.icons.some(i=>i.purpose==="maskable"&&i.sizes==="512x512"));
});
function worker(fetch){
 const handlers={};
 vm.runInNewContext(fs.readFileSync(path.join(root,"public/sw.js"),"utf8"),{
   self:{addEventListener:(name,fn)=>handlers[name]=fn, location:{origin:"https://cesarena.test"}},
   fetch,Response,URL
 });
 return handlers.fetch;
}
test("service worker uses a network-only fresh navigation and never intercepts assets or non-GET",async()=>{
 let called=0, response;
 const handler=worker(async(req,options)=>{called++;assert.equal(options.cache,"no-store");return new Response("latest");});
 for(const req of [{method:"GET",mode:"cors",url:"https://cesarena.test/model.glb"},{method:"POST",mode:"navigate",url:"https://cesarena.test/"},{method:"GET",mode:"navigate",url:"https://external.test/"}]){
   handler({request:req,respondWith(){assert.fail("Unexpected interception");}});
 }
 handler({request:{method:"GET",mode:"navigate",url:"https://cesarena.test/"},respondWith(p){response=p;}});
 assert.equal(await (await response).text(),"latest");assert.equal(called,1);
});
test("failed navigation shows a reconnect page instead of stale chess code",async()=>{
 let response;
 worker(async()=>{throw Error("offline");})({request:{method:"GET",mode:"navigate",url:"https://cesarena.test/"},respondWith(p){response=p;}});
 const r=await response;assert.equal(r.status,503);assert.equal(r.headers.get("cache-control"),"no-store");const html=await r.text();assert.match(html,/No connection/);assert.match(html,/<h1>Chess Arena<\/h1>/);
});
