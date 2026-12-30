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

test("every royal 3D room and three-player grid keeps exactly the same proportions when the phone rotates",()=>{
 const {zenCameraScale}=require("../app/RoundTable.ts");
 const {THREE_CAMERA_SCALE,THREE_FRAME_DROP}=require("../app/ThreeBoardLayout.ts");
 const common={scale:.95,showTableRim:true,frameDrop:roundTableFrameDrop};
 const themes={
   classic:common,futuristic:common,cosmic:common,arabic:common,yin:common,
   zen:{...common,verticalShift:.08*(zenCameraScale-1),lockZoomFraming:true},
   "zen full":{scale:zenCameraScale,terrace:true,lockZoomFraming:true},
   "three players":{...common,scale:THREE_CAMERA_SCALE,frameDrop:THREE_FRAME_DROP},
 };
 const points=[new T.Vector3(-4,.08,4),new T.Vector3(4,.08,4),new T.Vector3(4,.08,-4),
   new T.Vector3(0,3,-4),new T.Vector3(6,-1,1),new T.Vector3(-10,6,-14)];
 for(const [name,cfg] of Object.entries(themes)) {
   for(const [short,long] of [[320,640],[393,873],[430,932],[768,1024]]) {
     for(const angle of [0,45,90,135,180,270])for(const zoom of [1,1.2,1.8,2.2]){
       const camera=(w,h)=>{const c=new T.PerspectiveCamera();positionBoardCamera(c,angle*Math.PI/180,w,h,{...cfg,zoom});return c;};
       const landscape=camera(long,short),portrait=camera(short,long);
       near(landscape.position.distanceTo(portrait.position),0);
       for(const [c,w,h] of [[landscape,long,short],[portrait,short,long]]){
         const m=c.projectionMatrix.elements;
         near(m[0]*w,m[5]*h);
       }
       const pixels=(c,w,h,p)=>{const v=p.clone().project(c);return new T.Vector2(v.x*w/2,v.y*h/2);};
       const a=points.map(p=>pixels(landscape,long,short,p)),b=points.map(p=>pixels(portrait,short,long,p));
       const scale=b[1].distanceTo(b[0])/a[1].distanceTo(a[0]);
       assert.ok(scale>0&&scale<=1.01,name);
       for(let i=1;i<points.length;i++){
          const da=a[i].clone().sub(a[0]),db=b[i].clone().sub(b[0]);
          near(db.x,da.x*scale);near(db.y,da.y*scale);
       }
     }
   }
 }
});

test("camera framing changes continuously through square intermediate sizes",()=>{
 for(const cfg of [options,{terrace:true,scale:.88,lockZoomFraming:true}]){
   const pixelFocal=(w,h)=>{const c=new T.PerspectiveCamera();positionBoardCamera(c,0,w,h,cfg);return c.projectionMatrix.elements[5]*h/2;};
   for(const h of [390,761,1100]){
     const a=pixelFocal(h-.001,h),b=pixelFocal(h+.001,h);
     assert.ok(Math.abs(a-b)<.01,"No sudden zoom jump at orientation breakpoint");
   }
 }
});

test("the Classic wall artwork uses a fixed world projection, not the current screen size",()=>{
 const source=fs.readFileSync(require("node:path").join(__dirname,"../app/ClassicStudy.tsx"),"utf8");
 const room=source.split("function OakRoom")[1].split("return <>")[0];
 assert.match(room,/positionBoardCamera\(reference,0,960,960\/1\.26/);
 assert.doesNotMatch(room,/state\.size|width,height/);
});

// Actual mobile canvas dimensions are a contain-fit of the same original
// laptop aspect, rather than a tall canvas which reveals extra scenery.
test("contained phone canvas preserves the full laptop composition, including the corners",()=>{
 const {zenCameraScale}=require("../app/RoundTable.ts");
 const themes=[{aspect:1.26,config:options},{aspect:1.26,config:{...options,lockZoomFraming:true}},{aspect:1.38,config:{terrace:true,scale:zenCameraScale,lockZoomFraming:true}}];
 const viewports=[[320,640],[393,873],[430,932],[873,393],[932,430],[1024,768]];
 for(const {aspect,config} of themes){
  const at=(w,h,angle,zoom,pan)=>{const c=new T.PerspectiveCamera();positionBoardCamera(c,angle*Math.PI/180,w,h,{...config,zoom,pan});return c;};
  for(const [w,h] of viewports){
   const fitW=Math.min(w,h*aspect),fitH=Math.min(h,w/aspect);
   near(fitW/fitH,aspect);assert.ok(fitW<=w&&fitH<=h);
   for(const a of [0,45,90,135,180,270])for(const zoom of [1,1.2,2.2]){
    const pan={x:.03,y:-.04},laptop=at(960,960/aspect,a,zoom,pan),mobile=at(fitW,fitH,a,zoom,pan);
    near(laptop.position.distanceTo(mobile.position),0);
    for(const [x,y] of [[-1,-1],[-1,1],[1,-1],[1,1],[0,0]]){
     const l=new T.Vector3(x,y,-1).unproject(laptop).sub(laptop.position).normalize();
     const m=new T.Vector3(x,y,-1).unproject(mobile).sub(mobile.position).normalize();
     // Legacy integer rounding in standardBoardHeight is at most one CSS
     // pixel; check the same normalized corner ray within that tolerance.
     near(l.distanceTo(m),0,.003);
    }
   }
  }
 }
});

test("Zen panorama texel footprint stays finite and rotation-invariant even across the atan seam",()=>{
 const {zenCameraScale}=require("../app/RoundTable.ts");
 const {THREE_CAMERA_SCALE,THREE_FRAME_DROP}=require("../app/ThreeBoardLayout.ts");
 const {ZEN_GARDEN_U_SCALE,zenGardenU,zenGardenY,zenGardenGradient,ZEN_GARDEN_GRADIENT_GLSL}=require("../app/ZenPanoramaProjection.ts");
 const ring=26.30,eps=1e-5,wrapDiff=v=>v-Math.round(v/ZEN_GARDEN_U_SCALE)*ZEN_GARDEN_U_SCALE;
 const hitAt=(camera,x,y)=>{
  const o=camera.position,ray=new T.Vector3(x,y,-1).unproject(camera).sub(o).normalize();
  const a=Math.max(.0001,ray.x*ray.x+ray.z*ray.z),b=o.x*ray.x+o.z*ray.z,cc=o.x*o.x+o.z*o.z-ring*ring;
  const disc=b*b-a*cc,travel=(-b+Math.sqrt(Math.max(0,disc)))/a;
  if(disc<0||travel<0)return new T.Vector3(ray.x*ring,o.y+ray.y*ring,ray.z*ring);
  return o.clone().addScaledVector(ray,Math.max(0,travel));
 };
 let seamCount=0,total=0;
 for(const [w,h] of [[393,312],[393,285],[873,393],[960,762],[1440,810]])for(const mode of ["normal","wide","three"]){
  const wide=mode==="wide",three=mode==="three";
  const cfg={scale:wide?zenCameraScale:three?THREE_CAMERA_SCALE:.95,terrace:wide,showTableRim:!wide,
   frameDrop:wide?0:three?THREE_FRAME_DROP:roundTableFrameDrop,verticalShift:wide?0:.08*(zenCameraScale-1),lockZoomFraming:true};
  const reference=new Map();
  for(let degree=0;degree<360;degree+=3){
   const camera=new T.PerspectiveCamera();positionBoardCamera(camera,degree*Math.PI/180,w,h,cfg);
   for(const [x,y] of [[0,0],[-.7,.3],[.7,.3],[-.45,.75],[.45,.75],[-.9,.05],[.9,.05]]){
    const hit=hitAt(camera,x,y),dx=hitAt(camera,x+eps,y).sub(hit),dy=hitAt(camera,x,y+eps).sub(hit);
    for(const [axis,d] of [["x",dx],["y",dy]]){
     const n=hit.clone().add(d),g=zenGardenGradient(hit,d),delta=zenGardenU(n)-zenGardenU(hit);
     if(Math.abs(delta)>ZEN_GARDEN_U_SCALE/2)seamCount++;
     near(g.u,wrapDiff(delta),2e-8);
     // A clamped boundary has a legitimate one-sided derivative.
     if(Math.abs(zenGardenY(hit)-.001)>1e-4&&Math.abs(zenGardenY(hit)-.999)>1e-4)
      near(g.v,zenGardenY(n)-zenGardenY(hit),2e-8);
     const key=[x,y,axis].join(":");if(degree===0)reference.set(key,g);
     else{near(g.u,reference.get(key).u,2e-8);near(g.v,reference.get(key).v,2e-8);}
     total++;
    }
   }
  }
 }
 // Explicit ±pi crossing at the back, where the old atan derivative jumped.
 const a={x:-.0001,y:-3.2,z:26.3},d={x:.0002,y:0,z:0};
 const old=3*(Math.atan2(a.x+d.x,-a.z)-Math.atan2(a.x,-a.z))/(2*Math.PI);
 assert.ok(Math.abs(old)>2.99);assert.ok(Math.abs(zenGardenGradient(a,d).u)<.00001);
 assert.ok(total>20000);assert.match(ZEN_GARDEN_GRADIENT_GLSL,/dFdx\(hit\.xz\)/);assert.match(ZEN_GARDEN_GRADIENT_GLSL,/vec2\(dot\(tangent,hx\),dFdx\(y\)\)/);
 const source=fs.readFileSync(require.resolve("../app/Terrace.tsx"),"utf8");
 assert.match(source,/sakura-orbit\.png/);assert.match(source,/textureGrad\(garden,vec2\(u,y\),du,dv\)/);assert.match(source,/const backdrop=useMemo\(\(\)=>\{const map=garden\.clone\(\)/);
 assert.doesNotMatch(source,/dFdx\(continuous\)|dFdy\(continuous\)/);
});

test("Zen vertical panorama edges never clamp to a repeated texel and keep central view exactly",()=>{
 const {zenGardenY,zenGardenGradient,ZEN_GARDEN_VERTICAL_GLSL,ZEN_GARDEN_SEAM}=require("../app/ZenPanoramaProjection.ts");
 const y=(raw)=>({x:0,y:(raw-.79)/.058-3.2,z:26.3});
 for(const raw of [.12,.16,.3,.5,.7,.88])near(zenGardenY(y(raw)),raw);
 const edges=[-.4,-.3,-.2,-.12,-.05,0,.03,.1,.12,.88,.95,1,1.05,1.12,1.2,1.3,1.4];
 let last=0;
 for(const raw of edges){const v=zenGardenY(y(raw));assert.ok(v>last&&v<1);last=v;const d={x:0,y:.0001,z:0};near(zenGardenGradient(y(raw),d).v,zenGardenY({...y(raw),y:y(raw).y+d.y})-v,2e-8);}
 assert.ok(ZEN_GARDEN_SEAM<.03);assert.doesNotMatch(ZEN_GARDEN_VERTICAL_GLSL,/clamp\(/);
});

test("Futuristic removes only upper skyline rings that projected as floating wide-screen arcs",()=>{
 const source=fs.readFileSync(require.resolve("../app/FutureRoom.tsx"),"utf8");
 assert.doesNotMatch(source,/<LightRing r=\{17\.(82|77)\}/);
 assert.match(source,/<LightRing r=\{7\.61\} y=\{roundTableTop\+\.010\}/);
 assert.match(source,/<LightRing r=\{7\.54\} y=\{roundTableTop\+\.005\}/);
 assert.match(source,/<LightRing r=\{1\.6\} y=\{1\.67\}/);
 assert.match(source,/windowSill=\.705/);assert.match(source,/<Panorama map=\{city\} angle=\{angle\} lowerFade/);
 const visible=(c,r,y)=>{let values=[];for(let i=0;i<720;i++){const a=i*Math.PI/360,p=new T.Vector3(r*Math.sin(a),y,r*Math.cos(a)).project(c);if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z>=-1&&p.z<=1)values.push(.5+.5*p.y);}return values;};
 for(const a of [0,45,90,135,180,270,360]){
 const reference=cameraAt(a,393,312),wide=cameraAt(a,873,393);
 assert.equal(visible(reference,17.82,4).length,0);
 const arcs=visible(wide,17.82,4);assert.ok(arcs.length>0&&Math.min(...arcs)>.90);
 assert.ok(visible(reference,7.61,.01).length>0);
 }
});
