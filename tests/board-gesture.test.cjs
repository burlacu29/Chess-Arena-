const test=require("node:test");
const assert=require("node:assert/strict");
const ts=require("typescript"),fs=require("node:fs");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const {fingerGeometry,classifyBoardGesture,zoomForPinch}=require("../app/BoardGesture.ts");
const g=(x,y)=>fingerGeometry({x,y:0},{x:y,y:0});
test("pinch expands and contracts smoothly and clamps at 100–220%",()=>{
 const start=g(100,200),out=g(50,250),inside=g(120,180);
 assert.equal(classifyBoardGesture(start,out,"pending"),"pinch");
 assert.equal(classifyBoardGesture(start,inside,"pending"),"pinch");
 assert.equal(zoomForPinch(1,100,200,2.2),2);
 assert.equal(zoomForPinch(1,100,500,2.2),2.2);
 assert.equal(zoomForPinch(2,100,70,2.2),1.4);
 assert.equal(zoomForPinch(2,100,10,2.2),1);
});
test("parallel horizontal fingers rotate instead of zooming and mode remains locked",()=>{
 const start=g(100,200),moved=g(180,280);
 assert.equal(classifyBoardGesture(start,moved,"pending"),"orbit");
 assert.equal(classifyBoardGesture(start,g(0,400),"orbit"),"orbit");
 assert.equal(classifyBoardGesture(start,moved,"pinch"),"pinch");
 assert.equal(classifyBoardGesture(start,g(102,202),"pending"),"pending");
});


test("parallel vertical fingers pan rather than pinching or orbiting",()=>{
 const start=fingerGeometry({x:70,y:120},{x:170,y:120});
 const down=fingerGeometry({x:72,y:170},{x:172,y:170});
 const up=fingerGeometry({x:68,y:50},{x:168,y:50});
 assert.equal(classifyBoardGesture(start,down,"pending"),"pan-y");
 assert.equal(classifyBoardGesture(start,up,"pending"),"pan-y");
 assert.equal(classifyBoardGesture(start,g(250,350),"pan-y"),"pan-y");
});
