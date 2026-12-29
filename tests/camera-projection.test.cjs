const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const ts = require("typescript");
const T = require("three");
for (const ext of [".ts",".tsx"]) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX }
}).outputText, filename);
const {positionBoardCamera} = require("../app/BoardCamera.tsx");
const {classicBoardScale,roundTableFrameDrop} = require("../app/RoundTable.ts");
const near = (a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const options={scale:.95,showTableRim:true,frameDrop:roundTableFrameDrop};
function cameraAt(degrees,width,height){
 const camera=new T.PerspectiveCamera();
 positionBoardCamera(camera,degrees*Math.PI/180,width,height,options);
 return camera;
}
function projectedBoard(camera,width,height){
 const p=[[-4,-4],[-4,4],[4,-4],[4,4]].map(([x,z])=>new T.Vector3(x*classicBoardScale,.08,z*classicBoardScale).project(camera));
 return [(Math.max(...p.map(v=>v.x))-Math.min(...p.map(v=>v.x)))*width/2,
         (Math.max(...p.map(v=>v.y))-Math.min(...p.map(v=>v.y)))*height/2];
}
test("shared orbital perspective has a square-pixel, isotropic projection at every angle and viewport",()=>{
 for(const [w,h] of [[960,762],[1440,810],[390,310]])for(const angle of [0,45,90,135,180,270]){
   const c=cameraAt(angle,w,h),e=c.projectionMatrix.elements;
   near(c.aspect,w/h);
   near(e[0]*w/2,e[5]*h/2);
 }
});
test("orbit preserves camera radius, elevation and focal length; the diagonal is naturally wider, not stretched",()=>{
 const w=960,h=762,front=cameraAt(0,w,h),diag=cameraAt(45,w,h),side=cameraAt(90,w,h);
 for(const c of [diag,side]){
   near(c.position.length(),front.position.length());
   near(c.position.y,front.position.y);
   near(c.fov,front.fov);
 }
 const f=projectedBoard(front,w,h),d=projectedBoard(diag,w,h),s=projectedBoard(side,w,h);
 near(f[0],s[0]);near(f[1],s[1]);
 assert.ok(d[0]>f[0]&&d[1]>f[1],"Diamond perspective must increase both projected extents");
});
test("mobile zoom enlarges the board lens and shifts it up, preserving default orbit",()=>{
 const w=873,h=393,base=cameraAt(0,w,h),zoomed=new T.PerspectiveCamera();
 positionBoardCamera(zoomed,0,w,h,{...options,zoom:1.2});
 near(zoomed.position.distanceTo(base.position),0);near(zoomed.fov,base.fov);
 near(projectedBoard(zoomed,w,h)[0]/projectedBoard(base,w,h)[0],1.2);
 const point=new T.Vector3(0,.08,4*classicBoardScale);
 assert.ok(point.clone().project(zoomed).y>point.clone().project(base).y,"front rank shifts upward instead of being clipped");
});

test("180% zoom retains lens, orbit and isotropic projection and pans without changing extent",()=>{
 const w=873,h=393,base=cameraAt(0,w,h),zoomed=new T.PerspectiveCamera(),panned=new T.PerspectiveCamera();
 positionBoardCamera(zoomed,0,w,h,{...options,zoom:1.8});
 positionBoardCamera(panned,0,w,h,{...options,zoom:1.8,pan:{x:.08,y:-.09}});
 near(zoomed.position.distanceTo(base.position),0);near(zoomed.fov,base.fov);
 near(projectedBoard(zoomed,w,h)[0]/projectedBoard(base,w,h)[0],1.8);
 near(projectedBoard(panned,w,h)[0],projectedBoard(zoomed,w,h)[0]);
 near(projectedBoard(panned,w,h)[1],projectedBoard(zoomed,w,h)[1]);
 const center=new T.Vector3(0,.08,0),z=center.clone().project(zoomed),p=center.clone().project(panned);
 near((p.x-z.x)*w/2,-.08*w);near((p.y-z.y)*h/2,-.09*h);
});
test("normal and extended zoom permit bounded pan in both axes",()=>{
 const {MAX_BOARD_ZOOM,clampBoardPan}=require("../app/BoardCamera.tsx");
 assert.equal(MAX_BOARD_ZOOM,2.2);
 assert.deepEqual(clampBoardPan({x:1,y:-1},1.2),{x:.15,y:-.15});
 const p=clampBoardPan({x:1,y:-1},1.8);near(p.x,.44);near(p.y,-.44);
});

test("220% lens remains isotropic, pannable and does not change orbital position",()=>{
 const w=873,h=393,base=cameraAt(0,w,h),zoomed=new T.PerspectiveCamera(),panned=new T.PerspectiveCamera();
 positionBoardCamera(zoomed,0,w,h,{...options,zoom:2.2});
 positionBoardCamera(panned,0,w,h,{...options,zoom:2.2,pan:{x:.13,y:-.18}});
 near(zoomed.position.distanceTo(base.position),0);near(zoomed.fov,base.fov);
 near(projectedBoard(zoomed,w,h)[0]/projectedBoard(base,w,h)[0],2.2);
 near(projectedBoard(panned,w,h)[0],projectedBoard(zoomed,w,h)[0]);
 near(projectedBoard(panned,w,h)[1],projectedBoard(zoomed,w,h)[1]);
 const center=new T.Vector3(0,.08,0),z=center.clone().project(zoomed),p=center.clone().project(panned);
 near((p.x-z.x)*w/2,-.13*w);near((p.y-z.y)*h/2,-.18*h);
 const {clampBoardPan}=require("../app/BoardCamera.tsx");
 const bound=clampBoardPan({x:1,y:-1},2.2);near(bound.x,.66);near(bound.y,-.66);
});

test("taller phone portrait view retains square-pixel grid and keeps the board inside the viewport",()=>{
 const w=375,referenceHeight=w/1.26,short=cameraAt(0,w,referenceHeight),tall=cameraAt(0,w,665);
 const a=projectedBoard(short,w,referenceHeight),b=projectedBoard(tall,w,665);
 near(a[0],b[0]);near(a[1],b[1]);
 for(const x of [-4,4])for(const z of [-4,4]){
   const p=new T.Vector3(x*classicBoardScale,.08,z*classicBoardScale).project(tall);
   assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);
 }
});


test("portrait preserves exact centered pixel positions of the original scene at all zoom levels",()=>{
 const w=375,h=665,ref=w/1.26;
 for(const angle of [0,45,90,180])for(const zoom of [1,1.2,2.2]){
  const original=new T.PerspectiveCamera(),portrait=new T.PerspectiveCamera();
  positionBoardCamera(original,angle*Math.PI/180,w,ref,{...options,zoom});
  positionBoardCamera(portrait,angle*Math.PI/180,w,h,{...options,zoom});
  for(const x of [-4,0,4])for(const z of [-4,0,4]){
   const point=new T.Vector3(x*classicBoardScale,.08,z*classicBoardScale);
   const p=point.clone().project(original),q=point.clone().project(portrait);
   near(p.x*w,q.x*w);near(p.y*ref,q.y*h);
  }
 }
});


test("vertical slide at 100% moves the entire view without rotating or enlarging",()=>{
 const w=375,h=665,base=new T.PerspectiveCamera(),panned=new T.PerspectiveCamera();
 positionBoardCamera(base,0,w,h,{...options,zoom:1});
 positionBoardCamera(panned,0,w,h,{...options,zoom:1,pan:{x:0,y:-.1}});
 const point=new T.Vector3(0,.08,0),b=point.clone().project(base),p=point.clone().project(panned);
 near((p.y-b.y)*h/2,-.1*h);
 near(p.x,b.x);near(base.position.distanceTo(panned.position),0);
 near(projectedBoard(base,w,h)[0],projectedBoard(panned,w,h)[0]);
});


test("horizontal and diagonal slides at 100% move the view with no angle or zoom change",()=>{
 const w=375,h=665,base=new T.PerspectiveCamera(),panned=new T.PerspectiveCamera();
 positionBoardCamera(base,0,w,h,{...options,zoom:1});
 positionBoardCamera(panned,0,w,h,{...options,zoom:1,pan:{x:-.1,y:.12}});
 const point=new T.Vector3(0,.08,0),b=point.clone().project(base),p=point.clone().project(panned);
 near((p.x-b.x)*w/2,.1*w);near((p.y-b.y)*h/2,.12*h);
 near(base.position.distanceTo(panned.position),0);
 near(projectedBoard(base,w,h)[0],projectedBoard(panned,w,h)[0]);
});

// The Zen garden traces a world-space camera ray with the very same inverse
// projection used here. If its screen ray matches at corresponding zoomed
// pixels, the garden cannot move or scale independently of the 3D chessboard.
test("Zen zoom is one registered optical transform of the board and garden on desktop and phones",()=>{
 const {zenCameraScale}=require("../app/RoundTable.ts");
 const {THREE_CAMERA_SCALE,THREE_FRAME_DROP}=require("../app/ThreeBoardLayout.ts");
 for(const [w,h] of [[1440,810],[873,393],[393,873],[375,665]]) {
  for(const angle of [0,45,90,180,270]) for(const mode of ["board","wide","three"]) {
   const wide=mode==="wide",three=mode==="three";
   const cfg={scale:wide?zenCameraScale:three?THREE_CAMERA_SCALE:.95,terrace:wide,
    showTableRim:!wide,frameDrop:wide?0:three?THREE_FRAME_DROP:roundTableFrameDrop,
    verticalShift:wide?0:.08*(zenCameraScale-1),lockZoomFraming:true};
   const at=(zoom,pan={x:0,y:0})=>{
    const c=new T.PerspectiveCamera();
    positionBoardCamera(c,angle*Math.PI/180,w,h,{...cfg,zoom,pan});return c;
   };
   const base=at(1), old=new T.PerspectiveCamera();
   positionBoardCamera(old,angle*Math.PI/180,w,h,{...cfg,lockZoomFraming:false});
   // The approved unzoomed image/scene stays identical.
   old.projectionMatrix.elements.forEach((v,i)=>near(v,base.projectionMatrix.elements[i]));
   const target=new T.Vector3(0,.08*cfg.scale+cfg.verticalShift,0).project(base);
   for(const zoom of [1,1.1,1.2,1.5,1.8,2.2]){
    const c=at(zoom);
    near(c.position.distanceTo(base.position),0);
    for(const worldPoint of [new T.Vector3(0,.08,0),new T.Vector3(-4,.08,4),new T.Vector3(4,1,-4),new T.Vector3(8,-3.2,-12),new T.Vector3(15,1,-22),new T.Vector3(-11,6,-24)]){
     const a=worldPoint.clone().project(base),b=worldPoint.clone().project(c);
     near(b.x-target.x,(a.x-target.x)*zoom);
     near(b.y-target.y,(a.y-target.y)*zoom);
    }
    // Same physical garden ray for a scene point at all zoom levels.
    for(const [x,y] of [[-.8,.67],[0,.8],[.8,-.4],[.2,.3]]){
     const q=new T.Vector3(x,y,-1).unproject(base).sub(base.position).normalize();
     const mapped=new T.Vector3(target.x+zoom*(x-target.x),target.y+zoom*(y-target.y),-1);
     const z=mapped.unproject(c).sub(c.position).normalize();
     near(q.distanceTo(z),0);
    }
    const p=at(zoom,{x:.1,y:-.09});
    const v=new T.Vector3(0,.08,0),a=v.clone().project(c),b=v.clone().project(p);
    near((b.x-a.x)*w/2,-.1*w);near((b.y-a.y)*h/2,-.09*h);
   }
  }
 }
});
