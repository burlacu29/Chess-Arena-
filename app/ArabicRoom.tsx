"use client";
import React,{useContext,useLayoutEffect,useMemo} from "react";
import * as T from "three";
import {useLoader,useThree} from "@react-three/fiber";
import {Environment,Lightformer,RoundedBox,MeshReflectorMaterial} from "@react-three/drei";
import {positionBoardCamera,BoardZoomContext} from "./BoardCamera";
import {THREE_CAMERA_SCALE,THREE_FRAME_DROP} from "./ThreeBoardLayout";
import {classicBoardScale} from "./RoundTable";
const TAU=Math.PI*2,FLOOR=-1.85;
const HALL_HALF=18.0, WALL_Z=-17.55;
const ARCH_STONE="/backgrounds/arabic-architectural-marble.jpg";
const STONE="/backgrounds/arabic-marble.jpg",RELIEF="/backgrounds/arabic-relief.jpg";
const noHit=()=>null;
type Mats={stone:T.MeshPhysicalMaterial;carved:T.MeshStandardMaterial;tile:T.MeshPhysicalMaterial;dark:T.MeshPhysicalMaterial;gold:T.MeshStandardMaterial;floor:T.MeshPhysicalMaterial;tableStone:T.MeshPhysicalMaterial;tableBase:T.MeshPhysicalMaterial;floorMap:T.Texture;frame:T.MeshPhysicalMaterial;frameGold:T.MeshStandardMaterial};
const rt=(source:T.Texture,x=1,y=x)=>{const t=source.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t};
function mosaic(){
 const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d")!;
 const s=256;g.fillStyle="#d0a457";g.fillRect(0,0,1024,1024);
 function star(x:number,y:number,r:number,n=8){
  g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,d=i%2?r*.42:r;const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath();
 }
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=i*s,y=j*s;g.fillStyle=(i+j)%2?"#114c8a":"#103c74";g.fillRect(x+3,y+3,s-6,s-6);g.lineWidth=4;g.strokeStyle="#d6b66e";g.strokeRect(x+3,y+3,s-6,s-6);
  star(x+s/2,y+s/2,s*.48);g.fillStyle="#d8ac54";g.fill();g.strokeStyle="#ede0bf";g.lineWidth=2;g.stroke();star(x+s/2,y+s/2,s*.25);g.fillStyle=(i+j)%2?"#174d97":"#17659f";g.fill();
  for(let z=0;z<4;z++){const a=z*Math.PI/2+Math.PI/4;star(x+s/2+Math.cos(a)*108,y+s/2+Math.sin(a)*108,42,4);g.fillStyle="#dec58a";g.fill()}
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function floorTiles(image:CanvasImageSource){
 const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d")!;
 const sz=128;g.fillStyle="#9e7b58";g.fillRect(0,0,1024,1024);
 for(let x=0;x<8;x++)for(let y=0;y<8;y++){
  g.save();g.translate(x*sz+1,y*sz+1);
  if((x+y)%2){g.translate(sz-2,0);g.scale(-1,1);}
  g.drawImage(image,0,0,sz-2,sz-2);
  g.fillStyle=(x*3+y*5)%4===0?"rgba(111,73,45,.11)":"rgba(244,215,177,.08)";g.fillRect(0,0,sz-2,sz-2);g.restore();
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=8;return t;
}
function useMats(){
 const [s,r,architecture]=useLoader(T.TextureLoader,[STONE,RELIEF,ARCH_STONE]);
 return useMemo(()=>{
  const st=rt(s),naturalMarble=rt(architecture),rel=rt(r),height=r.clone();height.colorSpace=T.NoColorSpace;height.wrapS=height.wrapT=T.RepeatWrapping;height.needsUpdate=true;
  const stoneBump=architecture.clone();stoneBump.colorSpace=T.NoColorSpace;stoneBump.needsUpdate=true;
  const stone=new T.MeshPhysicalMaterial({color:"#edc9a5",map:naturalMarble,bumpMap:stoneBump,bumpScale:.060,roughness:.57,clearcoat:.11,clearcoatRoughness:.27,envMapIntensity:.74});
  const carved=new T.MeshStandardMaterial({map:rel,bumpMap:height,bumpScale:.18,color:"#efcaa4",roughness:.53});
  const tile=new T.MeshPhysicalMaterial({map:mosaic(),roughness:.20,clearcoat:.6,clearcoatRoughness:.12});
  const dark=new T.MeshPhysicalMaterial({color:"#38271f",map:st,roughness:.21,metalness:.29,clearcoat:.8});
  const gold=new T.MeshStandardMaterial({color:"#b48b39",metalness:.78,roughness:.27,envMapIntensity:1.55});
  const frame=new T.MeshPhysicalMaterial({color:"#2d1b12",map:st,roughness:.065,metalness:.28,clearcoat:1,clearcoatRoughness:.028,envMapIntensity:1.9});
  const frameGold=new T.MeshStandardMaterial({color:"#d4a450",metalness:.87,roughness:.115,envMapIntensity:2});
  const tableMap=rt(architecture),tableBump=architecture.clone();tableBump.colorSpace=T.NoColorSpace;tableBump.wrapS=tableBump.wrapT=T.RepeatWrapping;tableBump.needsUpdate=true;
  const tableStone=new T.MeshPhysicalMaterial({color:"#d1ac85",map:tableMap,bumpMap:tableBump,bumpScale:.045,roughness:.27,metalness:0,clearcoat:.38,clearcoatRoughness:.15,envMapIntensity:1.15});
  const tableBase=new T.MeshPhysicalMaterial({color:"#bc936f",map:rt(architecture),roughness:.43,metalness:0,clearcoat:.15,envMapIntensity:.70});
  const floor=new T.MeshPhysicalMaterial({color:"#d5b68f",map:rt(s,17),roughness:.17,clearcoat:.78,clearcoatRoughness:.085,metalness:.08,envMapIntensity:1.6});
  floor.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec2 tileP;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntileP=position.xy;");
   shader.fragmentShader="varying vec2 tileP;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    vec2 cell=tileP/2.5;
    vec2 edges=min(fract(cell),1.-fract(cell));
    float seam=smoothstep(.002,.009,min(edges.x,edges.y));
    float shade=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);
    diffuseColor.rgb*=mix(.53,.88+.19*shade,seam);`);
  };
  return {m:{stone,carved,tile,dark,gold,floor,tableStone,tableBase,floorMap:floorTiles(s.image),frame,frameGold}};
 },[s,r,architecture]);
}
function Box({at,dim,mat,rot=0,shadow=true}:{at:[number,number,number];dim:[number,number,number];mat:T.Material;rot?:number;shadow?:boolean}){
 return <mesh position={at} rotation={[0,rot,0]} material={mat} castShadow={shadow} receiveShadow raycast={noHit}><boxGeometry args={dim}/></mesh>;
}
function archPath(path:T.Path,w:number,h:number,bottom:number){
 const shoulder=bottom+h*.59,left=-w/2,right=w/2;
 path.moveTo(left,bottom);path.lineTo(left,shoulder);
 path.bezierCurveTo(left-w*.04,shoulder+h*.14,-w*.22,bottom+h*.89,0,bottom+h);
 path.bezierCurveTo(w*.22,bottom+h*.89,right+w*.04,shoulder+h*.14,right,shoulder);
 path.lineTo(right,bottom);
}
function grandArchPath(w:number,h:number,bottom:number){
 const p=new T.Path(),shoulder=bottom+h*.49;
 p.moveTo(-w*.43,bottom);p.lineTo(-w*.43,shoulder-.19);
 p.bezierCurveTo(-w*.59,shoulder+h*.11,-w*.49,bottom+h*.82,-w*.20,bottom+h*.94);
 p.bezierCurveTo(-w*.10,bottom+h*.985,-w*.04,bottom+h,0,bottom+h);
 p.bezierCurveTo(w*.04,bottom+h,w*.10,bottom+h*.985,w*.20,bottom+h*.94);
 p.bezierCurveTo(w*.49,bottom+h*.82,w*.59,shoulder+h*.11,w*.43,shoulder-.19);
 p.lineTo(w*.43,bottom);return p.getPoints(24);
}
function Arch({x,wallZ,m,w=7.6,h=5.75,frameWidth}:{x:number;wallZ:number;m:Mats;w?:number;h?:number;frameWidth?:number}){
 const frameW=frameWidth??w+1.25,b=FLOOR;
 const [wall,band,trim]=useMemo(()=>{
  const inner=grandArchPath(w,h,b),outer=grandArchPath(w+1.03,h+.48,b),middle=grandArchPath(w+.33,h+.16,b);
  const surround=new T.Shape(inner);surround.lineTo(frameW/2,b);surround.lineTo(frameW/2,b+h+2.35);surround.lineTo(-frameW/2,b+h+2.35);surround.lineTo(-frameW/2,b);surround.closePath();
  for(const sign of [-1,1]){const cx=sign*13.4,cy=b+3.52,hw=1.94,hh=2.95;const opening=new T.Path();opening.moveTo(cx-hw,cy-hh);opening.lineTo(cx-hw,cy+hh);opening.lineTo(cx+hw,cy+hh);opening.lineTo(cx+hw,cy-hh);opening.closePath();surround.holes.push(opening);}

  const rim=new T.Shape([...inner,...outer.slice().reverse()]);rim.closePath();
  const edge=new T.Shape([...inner,...middle.slice().reverse()]);edge.closePath();
  const opts={depth:1.0,bevelEnabled:true,bevelSize:.045,bevelThickness:.05,bevelSegments:2,steps:1};
  const W=new T.ExtrudeGeometry(surround,opts),R=new T.ExtrudeGeometry(rim,{...opts,depth:.19,bevelSize:.03}),E=new T.ExtrudeGeometry(edge,{...opts,depth:.26,bevelSize:.04});
  for(const geo of [W,R,E]){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(geo===W?.17:.46),uv.getY(i)*(geo===W?.17:.46));uv.needsUpdate=true}
  return [W,R,E];
 },[w,h,frameW,b]);
 return <group position={[x,0,wallZ]}>
  <mesh geometry={wall} material={m.stone} castShadow receiveShadow raycast={noHit}/>
  <mesh position={[0,0,1.03]} geometry={band} material={m.carved} castShadow receiveShadow raycast={noHit}/>
  <mesh position={[0,0,1.16]} geometry={trim} material={m.stone} castShadow receiveShadow raycast={noHit}/>
 </group>;
}
function Lantern({at,m,scale=1}:{at:[number,number,number];m:Mats;scale?:number}){
 return <group position={at} scale={scale} raycast={noHit}>
  <mesh material={m.gold} position={[0,.52,0]} castShadow><latheGeometry args={[[[.43,0],[.41,.10],[.32,.19],[.15,.34],[.10,.40],[0,.46]].map(p=>new T.Vector2(p[0],p[1])),40]}/></mesh>
  <mesh><cylinderGeometry args={[.35,.35,1,8]}/><meshPhysicalMaterial color="#ffd78d" emissive="#ffc05a" emissiveIntensity={1.6} roughness={.5}/></mesh>
  {Array.from({length:8},(_,i)=>i*TAU/8).map(a=><group key={a} rotation={[0,a,0]}>
   <Box at={[0,0,.36]} dim={[.034,1.04,.034]} mat={m.gold} shadow={false}/>
   {[-.33,-.1,.13,.36].map((y,i)=><group position={[0,y,.354]} key={y} rotation={[0,0,Math.PI/4+(i%2)*Math.PI/2]}>
    <mesh material={m.gold}><torusGeometry args={[.093,.017,6,8]}/></mesh><mesh material={m.gold}><boxGeometry args={[.025,.20,.025]}/></mesh>
   </group>)}
  </group>)}
  {[-.53,.50].map(y=><mesh key={y} material={m.gold} position={[0,y,0]}><cylinderGeometry args={[.43,.43,.09,32]}/></mesh>)}
  <mesh position={[0,-.71,0]} material={m.gold}><coneGeometry args={[.26,.33,24]}/></mesh>
  <mesh position={[0,-.91,0]} material={m.gold}><sphereGeometry args={[.075,20,12]}/></mesh>
  <mesh position={[0,1.25,0]} material={m.gold}><cylinderGeometry args={[.024,.024,1.25,8]}/></mesh>
 </group>;
}
function FootShadow({at,size=[2.5,2.4],opacity=.62,square=false}:{at:[number,number,number];size?:[number,number];opacity?:number;square?:boolean}){
 return <mesh position={at} rotation={[-Math.PI/2,0,0]} raycast={noHit} renderOrder={3}>
  <planeGeometry args={size}/>
  <shaderMaterial transparent depthWrite={false} uniforms={{amount:{value:opacity},square:{value:square?1:0}}}
   vertexShader={`varying vec2 vShadow;void main(){vShadow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
   fragmentShader={`varying vec2 vShadow;uniform float amount;uniform float square;
   void main(){vec2 p=abs(vShadow*2.-1.);float d=mix(length(p),pow(pow(p.x,6.)+pow(p.y,6.),1./6.),square);
   float a=amount*(1.-smoothstep(.26,1.,d));gl_FragColor=vec4(.072,.048,.028,a);
   #include <colorspace_fragment>
   }`}/>
 </mesh>;
}
function Palms({at,m,scale=1}:{at:[number,number,number];m:Mats;scale?:number}){
 const leaves=useMemo(()=>{
  const pos:number[]=[],col:number[]=[],base=new T.Color("#1c4829"),tip=new T.Color("#527146"),old=new T.Color("#9a8050"),dry=new T.Color("#b59a60");
  for(let k=0;k<21;k++){
   const tier=k<12?0:k<18?1:2,a=k*2.39996,dx=Math.cos(a),dz=Math.sin(a);
   const l=(tier===0?2.16:tier===1?1.72:1.04)+.24*Math.sin(k*1.3);
   const rise=tier===0?.85:tier===1?1.18:1.42,drop=tier===0?.65:tier===1?.20:-.24;
   const aging=tier===0&&k%5===0;
   const p=(u:number)=>new T.Vector3(dx*l*u,2.18+rise*Math.sin(Math.PI*u*.79)-drop*u,dz*l*u);
   for(let i=2;i<28;i++){
    const u=i/28,root=p(u),length=(tier===2?.35:.51)*Math.sin(Math.PI*u)+.055;
    for(const side of [-1,1]){
     const end=root.clone().add(new T.Vector3(-dz*side*length+dx*.33,-.19-(tier===0?.12:0)-dx*.07,dx*side*length+dz*.33));
     const narrow=p(Math.max(0,u-.019)),narrow2=p(Math.min(1,u+.019));
     const v=T.MathUtils.clamp(u*.65+.16*Math.sin(i+k)+.1*tier,0,1);
     const c=aging?old.clone().lerp(dry,v):base.clone().lerp(tip,v);
     if(!aging&&tier===0&&u>.78)c.lerp(old,(u-.78)*.65);
     const mid=root.clone().lerp(end,.48).add(new T.Vector3(0,.045,0));
     [narrow,mid,end,mid,narrow2,end].forEach((v,j)=>{pos.push(v.x,v.y,v.z);const x=c.clone().multiplyScalar(j%3===2?1.07:.90);col.push(x.r,x.g,x.b)});
    }
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("color",new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();return geo;
 },[]);
 const profile=useMemo(()=>[[.34,0],[.52,.11],[.62,.35],[.68,.74],[.65,.96],[.57,1.08],[.57,1.15],[.49,1.17],[.48,1.04]].map(p=>new T.Vector2(p[0],p[1])),[]);
 return <group position={at} scale={scale} raycast={noHit}>
  <FootShadow at={[0,.017,0]} size={[2.60,2.45]} opacity={.78}/>
  <mesh material={m.gold} castShadow receiveShadow><latheGeometry args={[profile,64]}/></mesh>
  <mesh material={m.carved} position={[0,.68,0]}><cylinderGeometry args={[.67,.66,.56,48,1,true]}/></mesh>
  <mesh position={[0,1.09,0]} material={m.dark}><cylinderGeometry args={[.47,.47,.06,48]}/></mesh>
  <mesh position={[0,1.63,0]} castShadow><cylinderGeometry args={[.09,.12,1.08,13]}/><meshStandardMaterial color="#6b4c29" roughness={.95}/></mesh>
  <mesh geometry={leaves} castShadow receiveShadow><meshPhysicalMaterial vertexColors side={T.DoubleSide} roughness={.61} clearcoat={.16} clearcoatRoughness={.28} envMapIntensity={.58}/></mesh>
 </group>;
}
function Table({m,three}:{m:Mats;three:boolean}){
 const height=three?-.995:-.665;
 const half=three?7.20:6.55,cut=three?1.0:.78;
 const shape=useMemo(()=>{
  const coords=[[-half+cut,-half],[half-cut,-half],[half,-half+cut],[half,half-cut],[half-cut,half],[-half+cut,half],[-half,half-cut],[-half,-half+cut]];
  const sh=new T.Shape();coords.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();return sh;
 },[half,cut]);
 const layer=(depth:number,bevel=.045)=>{const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel*1.7,bevelSegments:3,steps:1});const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.19,uv.getY(i)*.19);uv.needsUpdate=true;return geo;};
 const slab=useMemo(()=>layer(.31,.045),[shape]);
 const under=height-.355,baseTop=FLOOR+.15,bodyHeight=Math.max(.15,under-baseTop);
 const body=useMemo(()=>layer(bodyHeight,.035),[shape,bodyHeight]);
 const plinth=useMemo(()=>layer(.12,.035),[shape]);
 const cornice=useMemo(()=>layer(.095,.035),[shape]);
 return <group raycast={noHit}>
  <FootShadow at={[0,FLOOR+.018,0]} size={[half*2.12,half*2.12]} opacity={.72} square/>
  {/* Exact original playing-plane support, polished compact stone rim. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,height-.322,0]} material={m.tableStone} geometry={slab} castShadow receiveShadow/>
  {/* Continuous solid sculpted skirt, supported by plinth on actual floor. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,baseTop,0]} scale={[.92,.92,1]} material={m.tableBase} geometry={body} castShadow receiveShadow/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,FLOOR+.036,0]} scale={[.94,.94,1]} material={m.tableStone} geometry={plinth} castShadow receiveShadow/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,under-.095,0]} scale={[.955,.955,1]} material={m.tableStone} geometry={cornice} castShadow receiveShadow/>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
   <Box at={[0,height-.17,half+.065]} dim={[half*1.55,.043,.045]} mat={m.gold} shadow={false}/>
   {!three&&<>
    <Box at={[0,(under+baseTop)/2,half*.92+.055]} dim={[half*1.60,.46,.13]} mat={m.carved}/>
    <Box at={[0,(under+baseTop)/2,half*.92+.135]} dim={[1.07,.35,.075]} mat={m.tile}/>
    {[-1,1].map(side=><Box key={side} at={[side*half*.74,(under+baseTop)/2,half*.92+.14]} dim={[.19,.51,.16]} mat={m.tableStone}/>)}
   </>}
  </group>)}
 </group>;
}
export function ArabicSquare({light}:{light:boolean}){
 const marble=useLoader(T.TextureLoader,STONE);const t=useMemo(()=>rt(marble),[marble]);
 return <meshPhysicalMaterial map={t} color={light?"#fff0d6":"#49301e"} roughness={light?.20:.16} clearcoat={.95} clearcoatRoughness={.09} metalness={.04} envMapIntensity={1.6}/>;
}
function Frame({m}:{m:Mats}){
 return <><RoundedBox args={[9.58,.73,9.58]} position={[0,-.30,0]} radius={.055} material={m.frame} castShadow receiveShadow/>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
   {[4.03,4.62,4.73].map(r=><Box key={r} at={[0,.070,r]} dim={[r*2,.011,.035]} mat={m.frameGold} shadow={false}/>)}
   <Box at={[0,-.27,4.792]} dim={[9.42,.06,.02]} mat={m.frameGold} shadow={false}/>
  </group>)}
 </>;
}
const COURT_FLOOR=FLOOR-2.25;
const COURT_SHIFT=8.0;
const courtStone=new T.MeshStandardMaterial({color:"#ddc5a4",roughness:.65});
const courtShade=new T.MeshStandardMaterial({color:"#b69a79",roughness:.82});
const soilMat=new T.MeshStandardMaterial({color:"#67513b",roughness:1});
const barkMat=new T.MeshStandardMaterial({color:"#766048",roughness:.94});
const doorMat=new T.MeshStandardMaterial({color:"#4c3a2a",roughness:.89});
const domeMat=new T.MeshPhysicalMaterial({color:"#e6cfaa",roughness:.50,clearcoat:.14,clearcoatRoughness:.28});
// A soft local sun/shade gradient follows the curvature of each dome, rather
// than a flat dark overlay in screen-space. The left flank retains detail.
domeMat.onBeforeCompile=shader=>{
 shader.vertexShader="varying vec3 domePoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ndomePoint=position;");
 shader.fragmentShader="varying vec3 domePoint;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
 float leftFlank=smoothstep(-.86,.50,normalize(vec3(domePoint.x,.001,domePoint.z)).x);
 diffuseColor.rgb*=mix(vec3(.48,.43,.38),vec3(1.),leftFlank);`);
};
domeMat.customProgramCacheKey=()=>"arabic-dome-left-flank-r11";
const domeRibShade=new T.MeshStandardMaterial({color:"#967a59",roughness:.65});
const greenMat=new T.MeshStandardMaterial({color:"#4d682d",roughness:.8});
const goldFinial=new T.MeshStandardMaterial({color:"#c8a05b",metalness:.68,roughness:.32});
const waterMat=new T.MeshPhysicalMaterial({color:"#418b9c",roughness:.075,metalness:.19,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.55});
const sprayMat=new T.MeshPhysicalMaterial({color:"#d5f7ff",roughness:.2,metalness:.06,transparent:true,opacity:.78,clearcoat:.7});
function Pier({m}:{m:Mats}){
 return <group>
 <Box at={[0,FLOOR+.18,0]} dim={[1.23,.36,.91]} mat={m.stone}/>
 <Box at={[0,FLOOR+1.49,-.06]} dim={[1.11,2.24,.75]} mat={m.stone}/>
 <Box at={[0,FLOOR+1.52,.34]} dim={[1.04,2.12,.10]} mat={m.tile}/>
 <Box at={[0,FLOOR+2.64,.01]} dim={[1.21,.13,.86]} mat={m.gold}/>
 <Box at={[0,FLOOR+3.33,-.13]} dim={[1.0,1.30,.64]} mat={m.stone}/>
 {[-.265,.265].map(x=><group key={x} position={[x,FLOOR,.23]}>
 <mesh material={m.stone} castShadow receiveShadow position={[0,3.37,0]}><cylinderGeometry args={[.225,.249,1.30,36]}/></mesh>
 <mesh material={m.carved} castShadow receiveShadow position={[0,4.06,0]}><cylinderGeometry args={[.27,.237,.18,36]}/></mesh>
 </group>)}
 <Box at={[0,FLOOR+4.19,.025]} dim={[1.15,.25,.85]} mat={m.carved}/>
 <Box at={[0,FLOOR+4.52,.005]} dim={[1.0,.37,.75]} mat={m.stone}/>
 <Box at={[0,FLOOR+4.76,.06]} dim={[1.17,.12,.87]} mat={m.carved}/>
 </group>
}
function OuterArch({x,m}:{x:number;m:Mats}){
 const w=2.45,h=3.,frameW=3.07;
 const [facade,border]=useMemo(()=>{
  const s=new T.Shape();archPath(s,w,h,0);s.lineTo(frameW/2,0);s.lineTo(frameW/2,h+.85);s.lineTo(-frameW/2,h+.85);s.lineTo(-frameW/2,0);s.closePath();
  const r=new T.Shape();archPath(r,w,h,0);r.lineTo(w/2+.11,0);r.lineTo(w/2+.11,h*.59);r.bezierCurveTo(w*.54+.11,h*.73,w*.24,h*.93+.11,0,h+.16);r.bezierCurveTo(-w*.24,h*.93+.11,-w*.54-.11,h*.73,-w/2-.11,h*.59);r.lineTo(-w/2-.11,0);r.closePath();
  return [new T.ExtrudeGeometry(s,{depth:.56,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:1,curveSegments:26,steps:1}),new T.ExtrudeGeometry(r,{depth:.085,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:1,curveSegments:26,steps:1})];
 },[]);
 return <group position={[x,0,0]}>
 <mesh geometry={facade} material={m.stone} castShadow receiveShadow raycast={noHit}/>
 <mesh geometry={border} material={m.carved} position={[0,0,.59]} castShadow receiveShadow raycast={noHit}/>
 <Box at={[0,h*.48,-1.34]} dim={[w+.5,h*.96,.14]} mat={doorMat}/>
 <Box at={[0,.42,-1.23]} dim={[w+.05,.76,.045]} mat={m.tile}/>
 <Box at={[0,h*.63,-1.22]} dim={[w*.63,h*.52,.06]} mat={courtShade}/>
 {[-1,1].map(s=><group key={s} position={[s*(w*.5+.15),0,.67]}>
 <mesh position={[0,h*.38,0]} material={courtStone} castShadow receiveShadow><cylinderGeometry args={[.11,.135,h*.74,28]}/></mesh>
 <Box at={[0,.10,0]} dim={[.31,.2,.29]} mat={courtStone}/>
 <Box at={[0,h*.76,0]} dim={[.35,.17,.33]} mat={m.carved}/>
 </group>)}
 </group>;
}
function Dome({r=1.9,h=1.55,at}:{r?:number;h?:number;at:[number,number,number]}){
 const profile=useMemo(()=>Array.from({length:37},(_,i)=>{const a=i/36*Math.PI/2;return new T.Vector2(r*Math.cos(a),h*Math.sin(a))}),[r,h]);
 const ribs=useMemo(()=>Array.from({length:24},(_,i)=>{const a=i/24*TAU;return new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:21},(_,j)=>{const t=j/20*Math.PI/2;return new T.Vector3((r*Math.cos(t)+.018)*Math.cos(a),h*Math.sin(t),(r*Math.cos(t)+.018)*Math.sin(a));})),20,.035,6,false)}),[r,h]);
 return <group position={at}><mesh material={domeMat} position={[0,-.17,0]} castShadow receiveShadow><cylinderGeometry args={[r+.11,r+.11,.34,64]}/></mesh>
 <mesh material={domeMat} castShadow receiveShadow><latheGeometry args={[profile,96]}/></mesh>
 {ribs.map((g,i)=><mesh key={i} material={Math.cos(i/24*TAU)<-.2?domeRibShade:courtStone} geometry={g}/>)}
 <mesh position={[0,h+.13,0]} material={goldFinial}><sphereGeometry args={[.105,18,12]}/></mesh><mesh position={[0,h+.31,0]} material={goldFinial}><coneGeometry args={[.066,.27,20]}/></mesh>
 </group>;
}
function MosqueDrum({m,r,at}:{m:Mats;r:number;at:[number,number,number]}){
 return <group position={at}>
  <mesh material={courtShade} position={[0,.085,0]} castShadow receiveShadow><cylinderGeometry args={[r+.17,r+.22,.17,12]}/></mesh>
  <mesh material={courtStone} position={[0,.70,0]} castShadow receiveShadow><cylinderGeometry args={[r,r+.12,1.40,12]}/></mesh>
  <mesh material={m.carved} position={[0,.24,0]} castShadow receiveShadow><cylinderGeometry args={[r+.12,r+.16,.17,12]}/></mesh>
  {Array.from({length:12},(_,i)=><group key={i} rotation={[0,i*TAU/12,0]}>
   <Box at={[0,.72,r*.968]} dim={[.51,.71,.08]} mat={doorMat}/>
   <mesh position={[0,1.07,r*.974]} material={doorMat}><circleGeometry args={[.255,14,0,Math.PI]}/></mesh>
   {[-.33,.33].map(x=><group key={x}>
    <Box at={[x,.74,r*.992]} dim={[.13,.91,.14]} mat={m.carved}/>
    <Box at={[x,.30,r*.998]} dim={[.22,.13,.17]} mat={courtStone}/>
   </group>)}
   <Box at={[0,1.25,r*.980]} dim={[.70,.13,.12]} mat={m.carved}/>
  </group>)}
  <mesh material={courtShade} position={[0,1.32,0]} castShadow receiveShadow><cylinderGeometry args={[r+.06,r+.08,.09,48]}/></mesh>
  <mesh material={m.stone} position={[0,1.39,0]} castShadow receiveShadow><cylinderGeometry args={[r+.11,r+.14,.12,48]}/></mesh>
 </group>;
}
function Palace({m,side}:{m:Mats;side:number}){
 return <group position={[0,COURT_FLOOR,-17.8]} scale={.73}>
  <Box at={[0,.11,-3.1]} dim={[23.1,.22,8.0]} mat={courtStone}/>
  <Box at={[0,1.96,-4.40]} dim={[22.4,3.92,5.5]} mat={courtStone}/>
  <Box at={[0,4.05,-3.28]} dim={[22.7,.26,7.3]} mat={m.stone}/>
  {[-9.2,-6.14,-3.07,3.07,6.14,9.2].map(x=><OuterArch key={x} x={x} m={m}/>)}
  <group position={[0,0,.24]} scale={[1.16,1.12,1.0]}><OuterArch x={0} m={m}/></group>
  <Box at={[0,3.92,.1]} dim={[22.4,.24,.89]} mat={m.carved}/><Box at={[0,3.62,.65]} dim={[22.3,.12,.08]} mat={m.gold}/>
  <Box at={[0,4.16,.06]} dim={[22.65,.18,1.0]} mat={courtStone}/>
  {Array.from({length:25},(_,i)=><mesh key={i} material={courtStone} position={[-10.8+i*.90,4.37,.12]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[.20,.31,4]}/></mesh>)}
  <Box at={[0,2.26,-4.55]} dim={[7.65,4.52,5.80]} mat={courtStone}/>
  <Box at={[0,4.50,-4.10]} dim={[7.98,.28,6.70]} mat={m.carved}/>
  <Box at={[0,4.67,-4.10]} dim={[7.82,.14,6.55]} mat={m.stone}/>
  {/* The dome is supported by a taller central masonry drum; the cupola
      reads at a less elevated viewing angle without changing the board camera. */}
  <Box at={[0,4.88,-4.10]} dim={[7.65,.42,6.40]} mat={courtStone}/>
  <Box at={[0,5.10,-4.10]} dim={[7.84,.12,6.56]} mat={m.stone}/>
  <MosqueDrum m={m} r={2.95} at={[0,5.16,-3.95]}/>
  <Dome at={[0,6.55,-3.95]} r={2.95} h={1.85}/>
  {[-1,1].map(s=><group key={s}>
   <MosqueDrum m={m} r={1.18} at={[s*6.8,4.15,-3.0]}/>
   <Dome at={[s*6.8,5.54,-3.0]} r={1.18} h={.72}/>
   <Box at={[s*3.76,2.35,.04]} dim={[.44,4.62,.54]} mat={m.carved}/>
  </group>)}
 </group>;
}
function CourtyardPalm({at,scale=1}:{at:[number,number,number];scale?:number}){
 const leaves=useMemo(()=>{
 const pos:number[]=[],colors:number[]=[],a=new T.Color("#1d482a"),b=new T.Color("#547145");
 for(let i=0;i<17;i++){const th=i*2.399963,dx=Math.cos(th),dz=Math.sin(th),len=(i<12?2.10:1.48)+.50*Math.sin(i*1.17)**2;
 const spine=(u:number)=>new T.Vector3(dx*len*u,3.18+(i<12?.95:1.55)*Math.sin(Math.PI*u*.85)-(i<12?.65:.12)*u,dz*len*u);
 for(let j=2;j<26;j++){const u=j/26,p=spine(u),length=(.58*Math.sin(Math.PI*u)+.07)*(1+.12*Math.sin(i+j));for(const s of [-1,1]){
 const end=p.clone().add(new T.Vector3(-dz*s*length+dx*.33,-.30,dx*s*length+dz*.33)),mid=p.clone().lerp(end,.5).add(new T.Vector3(0,.04,0)),p1=spine(u-.02),p2=spine(u+.02),c=(i<12&&i%5===0)?new T.Color("#9a8050").lerp(new T.Color("#b99d65"),u):a.clone().lerp(b,.18+.57*u+.12*Math.sin(i+j));
 [p1,mid,end,mid,p2,end].forEach((v,k)=>{pos.push(v.x,v.y,v.z);const shade=c.clone().multiplyScalar(k%3===2?1.12:.9);colors.push(shade.r,shade.g,shade.b)})}}}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g},[]);
 const barkProfile=useMemo(()=>Array.from({length:34},(_,k)=>new T.Vector2((.20-.085*k/33)*(k%2?1:.86),k/33*3.13)),[]);
 return <group position={at} scale={scale} raycast={noHit}><mesh material={barkMat} castShadow receiveShadow><latheGeometry args={[barkProfile,24]}/></mesh><mesh geometry={leaves} castShadow receiveShadow><meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.8}/></mesh><mesh position={[0,.01,0]} material={soilMat} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.43,32]}/></mesh></group>;
}
function Fountain({m}:{m:Mats}){
 const rim=useMemo(()=>new T.LatheGeometry([[2.10,.08],[2.26,.08],[2.34,.16],[2.34,.40],[2.31,.46],[2.13,.46],[2.10,.39],[2.10,.08]].map(p=>new T.Vector2(p[0],p[1])),8),[]);
 const bowl=useMemo(()=>new T.LatheGeometry([[.20,.28],[.26,.33],[.21,.75],[.40,.90],[.73,1.06],[.77,1.13],[.76,1.18],[.59,1.17],[.37,1.01],[.21,.90]].map(p=>new T.Vector2(p[0],p[1])),56),[]);
 const jets=useMemo(()=>Array.from({length:9},(_,i)=>{const a=i*TAU/9;return new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:16},(_,j)=>{const t=j/15,r=.13+1.14*t;return new T.Vector3(r*Math.cos(a),1.08+.54*Math.sin(Math.PI*t)-.87*t,r*Math.sin(a))})),18,.014,5,false)}),[]);
 return <group position={[0,COURT_FLOOR,-13.95]}><group scale={[2.4,1,1.25]}><mesh geometry={rim} material={m.stone} castShadow receiveShadow/><mesh rotation={[-Math.PI/2,0,0]} position={[0,.28,0]} material={waterMat}><circleGeometry args={[2.10,8]}/></mesh></group><mesh geometry={bowl} material={courtStone} receiveShadow castShadow/><mesh rotation={[-Math.PI/2,0,0]} position={[0,1.14,0]} material={waterMat}><circleGeometry args={[.65,48]}/></mesh>{jets.map((g,i)=><mesh key={i} geometry={g} material={sprayMat}/>)}<mesh position={[0,1.48,0]} material={sprayMat}><cylinderGeometry args={[.017,.026,.64,10]}/></mesh></group>;
}
function Courtyard({m,side,angle}:{m:Mats;side:number;angle:number}){
 const yaw=side*Math.PI/2;if(Math.cos(angle-yaw)<-.3)return null;
 return <group rotation={[0,yaw,0]}>
 <group position={[0,0,-COURT_SHIFT]}>
 <mesh position={[0,COURT_FLOOR-.014,-19.2]} rotation={[-Math.PI/2,0,0]} material={m.floor} receiveShadow raycast={noHit}><planeGeometry args={[23.9,14.2]}/></mesh>
 {Array.from({length:6},(_,i)=><Box key={i} at={[0,FLOOR-(i+.5)*.375,-9.6-i*.53]} dim={[7.5,.39,.56]} mat={m.stone}/>)}
 <mesh position={[0,COURT_FLOOR-.012,-12.5]} rotation={[-Math.PI/2,0,0]} material={m.floor} receiveShadow raycast={noHit}><planeGeometry args={[23.9,8.0]}/></mesh>
 <Palace m={m} side={side}/><Fountain m={m}/>
 {[-1,1].map(s=><group key={s}><CourtyardPalm at={[s*6.35,COURT_FLOOR,-15.0]} scale={1.15}/><CourtyardPalm at={[s*7.9,COURT_FLOOR,-17.8]} scale={.88}/>
 <Box at={[s*7.2,COURT_FLOOR+.22,-17.3]} dim={[4.5,.44,2.2]} mat={m.stone}/><Box at={[s*7.2,COURT_FLOOR+.46,-17.3]} dim={[4.25,.04,1.96]} mat={soilMat}/>
 {Array.from({length:12},(_,i)=><mesh key={i} material={greenMat} castShadow receiveShadow position={[s*7.2+(i%6-2.5)*.64,COURT_FLOOR+.65+(i%3)*.06,-17.3+(Math.floor(i/6)-.5)*.75]}><sphereGeometry args={[.38,12,8]}/></mesh>)}
 </group>)}
 </group></group>;
}
function InteriorFurniture({m}:{m:Mats}){
 // No benches or close foreground furniture; pairs of matching plants and
 // lanterns are far along the walls so the hall reads as one continuous room.
 return <group>{[-1,1].flatMap(s=>[-1,1].map(t=><group key={s+":"+t}>
  <Palms at={[s*14.0,FLOOR,t*12.0]} m={m} scale={.88}/>
  <group position={[s*12.0,FLOOR,t*14.0]}><Box at={[0,.42,0]} dim={[1.3,.84,1.3]} mat={m.carved}/><Box at={[0,.89,0]} dim={[1.48,.10,1.48]} mat={m.stone}/><Lantern at={[0,1.4,0]} m={m} scale={.54}/></group>
 </group>))}</group>;
}
function Sky(){
 return <mesh raycast={noHit} renderOrder={-100}><sphereGeometry args={[69,48,32]}/><shaderMaterial side={T.BackSide} depthWrite={false} uniforms={{}} vertexShader={`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`} fragmentShader={`
 varying vec3 dir;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
 float fb(vec2 p){return .5*n(p)+.25*n(p*2.03)+.125*n(p*4.13)+.0625*n(p*8.27);}
 void main(){vec3 v=normalize(dir);float h=clamp((v.y+.34)/.75,0.,1.);vec3 c=mix(vec3(.72,.86,.96),vec3(.26,.55,.86),pow(h,.65));vec2 p=v.xz/(max(.19,v.y+.36));float f=fb(p*3.1+vec2(13.4,8.2));float w=smoothstep(.47,.74,f)*(.20+.35*smoothstep(.03,.24,h));c=mix(c,vec3(.92,.95,.97),w);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}/></mesh>;
}

function CornerGarden({sx,sz,m,angle}:{sx:number;sz:number;m:Mats;angle:number}){
 const yaw=Math.atan2(-sx,-sz);
 if(Math.cos(angle-yaw)<-.3)return null;
 return <group position={[sx*26.2,COURT_FLOOR-.02,sz*26.2]} rotation={[0,yaw,0]}>
 <mesh rotation={[-Math.PI/2,0,0]} material={m.floor} receiveShadow raycast={noHit}><planeGeometry args={[13,10.5]}/></mesh>
 <Box at={[0,.22,-3.35]} dim={[7.4,.44,2.2]} mat={m.stone}/>
 <Box at={[0,.46,-3.35]} dim={[7.12,.045,2.0]} mat={soilMat}/>
 {[-2.65,-1.7,-.85,.1,1,1.95,2.8].map((x,i)=><mesh key={x} material={greenMat} castShadow receiveShadow position={[x,.74+(i%3)*.10,-3.4]} scale={[1,.8+((i%3)*.13),.8]}><sphereGeometry args={[.68,16,12]}/></mesh>)}
 <CourtyardPalm at={[-2.8,.46,-3.45]} scale={1.04}/><CourtyardPalm at={[2.8,.46,-3.45]} scale={.92}/>
 <group position={[0,0,-5.75]} scale={.72}><OuterArch x={-3.07} m={m}/><OuterArch x={0} m={m}/><OuterArch x={3.07} m={m}/><Box at={[0,3.94,0]} dim={[9.45,.24,.94]} mat={m.carved}/><Dome at={[0,4.07,-.75]} r={1.48} h={1.11}/></group>
 {[-1,1].map(t=><group key={t}><Box at={[t*4.74,.19,-.75]} dim={[1.18,.38,3.4]} mat={m.stone}/><Box at={[t*4.74,.40,-.75]} dim={[.96,.04,3.18]} mat={soilMat}/>{[-1.95,-.75,.45].map(z=><mesh key={z} material={greenMat} position={[t*4.74,.62,z]} scale={[.82,.8,1.06]}><sphereGeometry args={[.6,14,10]}/></mesh>)}</group>)}
 </group>;
}
function CornerPier({x,z,m,angle}:{x:number;z:number;m:Mats;angle:number}){
 const facing=(Math.sign(x)*Math.sin(angle)+Math.sign(z)*Math.cos(angle))/Math.SQRT2;
 if(facing>.32)return null;
 return <group position={[x,0,z]}>
 <Box at={[0,FLOOR+.19,0]} dim={[1.80,.38,1.80]} mat={m.stone}/>
 <Box at={[0,FLOOR+1.49,0]} dim={[1.56,2.24,1.56]} mat={m.stone}/>
 {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}><Box at={[0,FLOOR+1.52,.79]} dim={[1.38,2.12,.045]} mat={m.tile}/></group>)}
 <Box at={[0,FLOOR+2.67,0]} dim={[1.76,.14,1.76]} mat={m.gold}/>
 <Box at={[0,FLOOR+3.46,0]} dim={[1.45,1.52,1.45]} mat={m.stone}/>
 <Box at={[0,FLOOR+4.25,0]} dim={[1.68,.22,1.68]} mat={m.carved}/>
 <Box at={[0,FLOOR+6.53,0]} dim={[1.49,4.43,1.49]} mat={m.stone}/>
 </group>;
}
function LatticePanel({m,at,width,height}:{m:Mats;at:[number,number,number];width:number;height:number}){
 const geom=useMemo(()=>{
  const shape=new T.Shape();shape.moveTo(-width/2,-height/2);shape.lineTo(width/2,-height/2);shape.lineTo(width/2,height/2);shape.lineTo(-width/2,height/2);shape.closePath();
  const cx=8,cy=11,dx=width/cx,dy=height/cy;
  for(let i=0;i<cx;i++)for(let j=0;j<cy;j++){const h=new T.Path(),x=-width/2+(i+.5)*dx,y=-height/2+(j+.5)*dy;
   for(let q=0;q<16;q++){const a=q*Math.PI/8,r=q%2?.28:.43,X=x+Math.sin(a)*dx*r,Y=y+Math.cos(a)*dy*r;q?h.lineTo(X,Y):h.moveTo(X,Y)}h.closePath();shape.holes.push(h);}
  return new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false,steps:1});
 },[width,height]);
 return <mesh position={at} geometry={geom} material={m.gold} castShadow receiveShadow raycast={noHit}/>;
}
function Wall({turn,m,angle}:{turn:number;m:Mats;angle:number}){
 const yaw=turn*Math.PI/2;
 return <group rotation={[0,yaw,0]} visible={Math.cos(angle-yaw)>-.3}>
  {/* One grand opening per wall instead of three closely spaced apertures.
      Broad solid carved stone bays on both sides make the depth readable. */}
  <Arch x={0} wallZ={WALL_Z} frameWidth={HALL_HALF*2} m={m} w={8.3} h={9.0}/>
  {[-1,1].map(side=><group key={side}>
   <group position={[side*4.85,0,WALL_Z+1.0]} scale={[1.42,1.12,1.30]}><group position={[0,FLOOR*(1/1.12-1),0]}><Pier m={m}/></group></group>
   {/* Symmetric recessed tile dados and narrow relief pilasters, rather than
       the previous flat oversized pale rectangles. */}
   <group position={[side*7.9,FLOOR,WALL_Z+1.06]}>
    <Box at={[0,.22,0]} dim={[3.7,.44,.28]} mat={m.stone}/>
    <Box at={[0,1.36,.06]} dim={[3.36,1.92,.17]} mat={m.tile}/>
    <Box at={[0,2.38,.10]} dim={[3.54,.15,.22]} mat={m.gold}/>
    <Box at={[0,3.98,.02]} dim={[3.36,3.05,.17]} mat={m.carved}/>
    {[-1.80,1.80].map(x=><group key={x} position={[x,0,.20]}><Box at={[0,2.78,0]} dim={[.36,5.15,.42]} mat={m.stone}/><Box at={[0,2.70,.24]} dim={[.20,4.82,.05]} mat={m.carved}/></group>)}
   </group>
   <group position={[side*13.4,FLOOR,WALL_Z+1.10]}>
    {[-2.18,2.18].map(x=><Box key={x} at={[x,3.52,0]} dim={[.45,6.6,.38]} mat={m.stone}/>)}
    {[.43,6.62].map(y=><Box key={y} at={[0,y,0]} dim={[4.80,.34,.45]} mat={m.carved}/>)}
    <Box at={[0,3.52,-.72]} dim={[4.03,6.12,.18]} mat={m.carved}/>
    <LatticePanel m={m} at={[0,3.52,.23]} width={3.86} height={5.90}/>
   </group>
   <Lantern at={[side*5.25,FLOOR+5.25,WALL_Z+1.7]} m={m} scale={.85}/>
   <Palms at={[side*6.6,FLOOR,WALL_Z+3.1]} m={m} scale={.86}/>
  </group>)}
  <Box at={[0,FLOOR+10.0,WALL_Z+1.06]} dim={[HALL_HALF*2,.24,.22]} mat={m.carved}/>
  <Box at={[0,FLOOR+9.71,WALL_Z+1.10]} dim={[HALL_HALF*2,.09,.16]} mat={m.gold}/>
 </group>;
}
// Enclosed palace court behind the original mosque and side arches. Real
// world-space stone fills every orbit direction, not a stretched background.
function ArabicLandscapeEnclosure({m}:{m:Mats}){
 return <group name="Arabic enclosed stone courtyard and ceiling continuation">
  <mesh position={[0,COURT_FLOOR-.035,0]} rotation={[-Math.PI/2,0,0]} material={m.stone} receiveShadow raycast={noHit}><planeGeometry args={[92,92]}/></mesh>
  {[0,1,2,3].map(turn=><group key={turn} rotation={[0,turn*Math.PI/2,0]}>
   <Box at={[0,13,-43]} dim={[87,43,.85]} mat={m.stone} shadow={false}/>
   {/* A closer rear arcade wall closes the slim horizon gap above the
       courtyard roof; it remains behind the palace and its cupolas. */}
   <Box at={[0,3.8,-36.8]} dim={[31,19,.52]} mat={m.stone} shadow={false}/>
   <Box at={[0,7.3,-36.43]} dim={[31,.23,.24]} mat={m.carved} shadow={false}/>
   <Box at={[0,4.7,-42.43]} dim={[86,.30,.40]} mat={m.carved} shadow={false}/>
   <Box at={[0,5.25,-42.37]} dim={[86,.12,.25]} mat={m.gold} shadow={false}/>
   {Array.from({length:11},(_,i)=><group key={i} position={[(i-5)*7.5,0,-42.35]}>
    <Box at={[0,4.10,0]} dim={[.62,13.4,.84]} mat={m.carved} shadow={false}/>
    <Box at={[0,10.7,.1]} dim={[1.15,.45,.95]} mat={m.stone} shadow={false}/>
   </group>)}
  </group>)}
 </group>;
}
function ArabicCamera({angle,three}:{angle:number;three:boolean}){
 const {camera,size,invalidate}=useThree();
 const {zoom,pan}=useContext(BoardZoomContext);
 useLayoutEffect(()=>{
  if(!(camera instanceof T.PerspectiveCamera))return;
  const wide=size.width/size.height>1.8;
  positionBoardCamera(camera,angle,size.width,size.height,{scale:three?THREE_CAMERA_SCALE*1.14:wide?1.34:1.34,showTableRim:true,frameDrop:three?THREE_FRAME_DROP+.025:wide?.11:.12,zoom,pan});
  if(!three){camera.position.y*=.78;camera.lookAt(0,.35,0);camera.updateMatrixWorld(true);}
  invalidate();
 },[angle,three,camera,size,invalidate,zoom,pan]);
 return null;
}
export default function ArabicRoom({angle,children,three=false}:{angle:number;children:React.ReactNode;three?:boolean}){
 const {m}=useMats();
 return <>
  <ArabicCamera angle={angle} three={three}/>
  <color attach="background" args={["#bd9b76"]}/>
  <ArabicLandscapeEnclosure m={m}/>
  <Environment frames={1} resolution={256}>
   <Lightformer form="rect" position={[6,9,3]} rotation={[-Math.PI/2,0,0]} scale={[10,8,1]} color="#ffd69b" intensity={2.5}/>
   <Lightformer position={[-10,1,0]} rotation={[0,Math.PI/2,0]} color="#a9d8ff" scale={[7,6,1]} intensity={1.15}/>
   <Lightformer position={[0,2,-13]} color="#8acbff" scale={[15,5,1]} intensity={2.1}/>
   <Lightformer position={[3,3,14]} rotation={[0,Math.PI,0]} color="#eed1a5" scale={[13,6,1]} intensity={.75}/>
  </Environment>
  <hemisphereLight args={["#e8efff","#aa825b",.89]}/>
  <directionalLight color="#fff0d3" intensity={2.65} position={[18,14,-20]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={.5} shadow-camera-far={45} shadow-normalBias={.016} shadow-bias={-.0002}/>
  <directionalLight color="#c2ddff" intensity={.42} position={[-8,6,12]}/>
  <mesh position={[0,FLOOR-.012,0]} rotation={[-Math.PI/2,0,0]} receiveShadow raycast={noHit}>
   <planeGeometry args={[36.4,36.4]}/>
   <MeshReflectorMaterial map={m.floorMap} color="#fff0d9" roughness={.16} metalness={.05} mirror={.40} mixStrength={.91} mixBlur={.63} blur={[90,28]} resolution={512} depthScale={.55} minDepthThreshold={.2} maxDepthThreshold={1.2}/>
  </mesh>
  <Box at={[0,(FLOOR+COURT_FLOOR)/2-.02,0]} dim={[36.0,FLOOR-COURT_FLOOR,36.0]} mat={m.stone}/>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
   <Box at={[0,FLOOR+.007,10.6]} dim={[21.2,.015,.10]} mat={m.tableBase} shadow={false}/>
   <Box at={[0,FLOOR+.008,10.78]} dim={[21.56,.015,.035]} mat={m.gold} shadow={false}/>
   <Box at={[0,FLOOR+.009,15.75]} dim={[31.5,.015,.25]} mat={m.tile} shadow={false}/>
   <Box at={[0,FLOOR+.010,15.98]} dim={[31.96,.015,.045]} mat={m.gold} shadow={false}/>
  </group>)}
  {[0,1,2,3].map(turn=><Wall key={turn} turn={turn} m={m} angle={angle}/>)}
  {[0,1,2,3].map(side=><Courtyard key={side} side={side} m={m} angle={angle}/>)}
  {[-1,1].flatMap(sx=>[-1,1].map(sz=><CornerGarden key={sx+":"+sz} sx={sx} sz={sz} m={m} angle={angle}/>))}
  {[-1,1].flatMap(sx=>[-1,1].map(sz=><CornerPier key={sx+":"+sz} x={sx*17.05} z={sz*17.05} m={m} angle={angle}/>))}
  {[-1,1].flatMap(x=>[-1,1].map(z=><FootShadow key={"corner"+x+z} at={[x*16.1,FLOOR+.018,z*16.1]} size={[6.3,6.3]} opacity={.63} square/>))}
  {[0,1,2,3].map(i=><group key={"wallshade"+i} rotation={[0,i*Math.PI/2,0]}><FootShadow at={[0,FLOOR+.016,WALL_Z+1.80]} size={[34.5,3.45]} opacity={.36} square/></group>)}
  <InteriorFurniture m={m}/>
  <Table m={m} three={three}/>
  <group scale={[classicBoardScale,1,classicBoardScale]}>{!three&&<Frame m={m}/>} {children}</group>
 </>;
}
