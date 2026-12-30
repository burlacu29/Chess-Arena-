const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),ts=require("typescript");
for(const ext of [".ts",".tsx"])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const {edgeGradient,readPortraitEdges}=require("../app/PortraitEdgeSampler.tsx");
test("portrait edge gradients have 48 actual sample anchors, preserve exact endpoints and alpha",()=>{
 const width=192,row=new Uint8Array(width*4);for(let x=0;x<width;x++)row.set([x,20,255-x,255],x*4);
 const gradient=edgeGradient(row,width,false);assert.equal((gradient.match(/rgb\(/g)||[]).length,48);assert.match(gradient,/rgb\(0 20 255\) 0.000%/);assert.match(gradient,/rgb\(191 20 64\) 100.000%/);
 assert.match(edgeGradient(new Uint8Array([0,0,0,0,128,0,0,128]),2,true),/rgb\(24 18 26\) 0.000%.*rgb\(140 9 13\) 100.000%/);
});
test("actual WebGL top and bottom framebuffer rows remain distinct and read in the proper order",()=>{
 const calls=[];const mock={drawingBufferWidth:2,drawingBufferHeight:40,RGBA:1,UNSIGNED_BYTE:2,isContextLost:()=>false,getContextAttributes:()=>({premultipliedAlpha:false}),readPixels(x,y,w,h,format,type,out){calls.push([x,y,w,h]);out.set(y===39?[1,2,3,255,4,5,6,255]:[7,8,9,255,10,11,12,255]);}};
 const {top,bottom}=readPortraitEdges(mock);assert.deepEqual(calls,[[0,39,2,1],[0,0,2,1]]);assert.match(top,/rgb\(1 2 3\) 0.000%/);assert.match(bottom,/rgb\(7 8 9\) 0.000%/);
});
