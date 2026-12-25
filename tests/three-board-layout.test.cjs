const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Module=require("node:module");
const ts=require("typescript");
const filename=path.join(__dirname,"../app/ThreeBoardLayout.ts");
const mod=new Module(filename,module);
mod._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},fileName:filename}).outputText,filename);
const {threeCellPolygon,threeCells,hexVertex,pointInCell}=mod.exports;
const area=p=>Math.abs(p.reduce((a,v,i)=>a+v.x*p[(i+1)%p.length].z-v.z*p[(i+1)%p.length].x,0)/2);
const close=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-8;
test("96 polygons with equal sector areas cover the full hex",()=>{
 const cells=threeCells();assert.equal(cells.length,96);assert.equal(new Set(cells.map(c=>c.cell)).size,96);
 const hex=Array.from({length:6},(_,i)=>hexVertex(i));
 const expected=area(hex);
 assert.ok(Math.abs(cells.reduce((a,c)=>a+area(c.polygon),0)-expected)<1e-8);
 for(let s=0;s<3;s++)assert.ok(Math.abs(cells.filter(c=>c.sector===s).reduce((a,c)=>a+area(c.polygon),0)-expected/3)<1e-8);
 for(const c of cells){assert.ok(area(c.polygon)>.1);assert.ok(pointInCell(c.center,c.polygon));}
});
test("visual seam edges agree with mirrored rule coordinates",()=>{
 for(let s=0;s<3;s++)for(let f=0;f<8;f++){
  const a=threeCellPolygon(s,f,3),b=threeCellPolygon((s+(f<4?2:1))%3,7-f,3);
  assert.ok(close(a[2],b[3])&&close(a[3],b[2]), `sector ${s} file ${f}`);
 }
});
