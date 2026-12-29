"use client";
import React,{useMemo} from "react";
import * as T from "three";
import {useLoader} from "@react-three/fiber";
import {Environment,Lightformer,RoundedBox} from "@react-three/drei";
import BoardCamera from "./BoardCamera";
import {THREE_CAMERA_SCALE,THREE_FRAME_DROP} from "./ThreeBoardLayout";
import {classicBoardScale,roundTableFrameDrop} from "./RoundTable";
const TAU=Math.PI*2,FLOOR=-3.2;
const ARCH_STONE="/backgrounds/arabic-architectural-marble.jpg";
const STONE="/backgrounds/arabic-marble.jpg",RELIEF="/backgrounds/arabic-relief.jpg";
const noHit=()=>null;
type Mats={stone:T.MeshPhysicalMaterial;carved:T.MeshStandardMaterial;tile:T.MeshPhysicalMaterial;dark:T.MeshPhysicalMaterial;gold:T.MeshStandardMaterial;floor:T.MeshPhysicalMaterial};
const rt=(source:T.Texture,x=1,y=x)=>{const t=source.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t};
function mosaic(){
 const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d")!;
 const s=128;g.fillStyle="#b49859";g.fillRect(0,0,1024,1024);
 function star(x:number,y:number,r:number,n=8){
  g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,d=i%2?r*.42:r;const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath();
 }
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const x=i*s,y=j*s;g.fillStyle=(i+j)%2?"#13365b":"#102943";g.fillRect(x+3,y+3,s-6,s-6);g.lineWidth=4;g.strokeStyle="#d6b66e";g.strokeRect(x+3,y+3,s-6,s-6);
  star(x+s/2,y+s/2,s*.48);g.fillStyle="#c09951";g.fill();g.strokeStyle="#ede0bf";g.lineWidth=2;g.stroke();star(x+s/2,y+s/2,s*.25);g.fillStyle=(i+j)%2?"#123351":"#225281";g.fill();
  for(let z=0;z<4;z++){const a=z*Math.PI/2+Math.PI/4;star(x+s/2+Math.cos(a)*54,y+s/2+Math.sin(a)*54,21,4);g.fillStyle="#dec58a";g.fill()}
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function useMats(){
 const [s,r,architecture]=useLoader(T.TextureLoader,[STONE,RELIEF,ARCH_STONE]);
 return useMemo(()=>{
  const st=rt(s),naturalMarble=rt(architecture),rel=rt(r),height=r.clone();height.colorSpace=T.NoColorSpace;height.wrapS=height.wrapT=T.RepeatWrapping;height.needsUpdate=true;
  const stone=new T.MeshPhysicalMaterial({color:"#fffaf1",map:naturalMarble,roughness:.26,clearcoat:.64,clearcoatRoughness:.10,envMapIntensity:1.3});
  const carved=new T.MeshStandardMaterial({map:rel,bumpMap:height,bumpScale:.075,color:"#fff0d3",roughness:.67});
  const tile=new T.MeshPhysicalMaterial({map:mosaic(),roughness:.20,clearcoat:.6,clearcoatRoughness:.12});
  const dark=new T.MeshPhysicalMaterial({color:"#38271f",map:st,roughness:.21,metalness:.29,clearcoat:.8});
  const gold=new T.MeshStandardMaterial({color:"#b48b39",metalness:.78,roughness:.27,envMapIntensity:1.55});
  const floor=new T.MeshPhysicalMaterial({color:"#fff1df",map:rt(s,10),roughness:.19,clearcoat:.78,clearcoatRoughness:.085,metalness:.08,envMapIntensity:1.6});
  floor.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec2 tileP;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntileP=position.xy;");
   shader.fragmentShader="varying vec2 tileP;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    vec2 cell=tileP/2.5;
    vec2 edges=min(fract(cell),1.-fract(cell));
    float seam=smoothstep(.002,.009,min(edges.x,edges.y));
    float shade=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);
    diffuseColor.rgb*=mix(.53,.88+.19*shade,seam);`);
  };
  return {m:{stone,carved,tile,dark,gold,floor}};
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
function Arch({x,wallZ,m,w=4.5,h=5.1}:{x:number;wallZ:number;m:Mats;w?:number;h?:number}){
 const frameW=w+1.25,b=FLOOR;
 const [wall,band]=useMemo(()=>{
  const surround=new T.Shape();archPath(surround,w,h,b);surround.lineTo(frameW/2,b);surround.lineTo(frameW/2,b+h+2.1);surround.lineTo(-frameW/2,b+h+2.1);surround.lineTo(-frameW/2,b);surround.closePath();
  const rim=new T.Shape();archPath(rim,w,h,b);rim.lineTo(w/2+.24,b);rim.lineTo(w/2+.24,b+h*.59);
  rim.bezierCurveTo(w*.54+.24,b+h*.73,w*.23,b+h*.93+.24,0,b+h+.30);rim.bezierCurveTo(-w*.23,b+h*.93+.24,-w*.54-.24,b+h*.73,-w/2-.24,b+h*.59);rim.lineTo(-w/2-.24,b);rim.closePath();
  const opts={depth:.77,bevelEnabled:true,bevelSize:.045,bevelThickness:.05,bevelSegments:2,steps:1,curveSegments:36};
  const W=new T.ExtrudeGeometry(surround,opts);
  const uv=W.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.18,uv.getY(i)*.18);uv.needsUpdate=true;
  return [W,new T.ExtrudeGeometry(rim,{...opts,depth:.11,bevelSize:.035})];
 },[w,h,frameW,b]);
 return <group position={[x,0,wallZ]}>
  <mesh geometry={wall} material={m.stone} castShadow receiveShadow raycast={noHit}/>
  <mesh position={[0,0,.8]} geometry={band} material={m.carved} castShadow receiveShadow raycast={noHit}/>
  <mesh position={[0,0,-.17]} geometry={band} material={m.stone} castShadow receiveShadow raycast={noHit}/>
 </group>;
}
function Lantern({at,m,scale=1}:{at:[number,number,number];m:Mats;scale?:number}){
 return <group position={at} scale={scale} raycast={noHit}>
  <mesh material={m.gold} position={[0,.52,0]} castShadow><latheGeometry args={[[[.43,0],[.41,.10],[.32,.19],[.15,.34],[.10,.40],[0,.46]].map(p=>new T.Vector2(p[0],p[1])),40]}/></mesh>
  <mesh><cylinderGeometry args={[.35,.35,1,8]}/><meshPhysicalMaterial color="#ffe7a4" emissive="#ffc553" emissiveIntensity={.85} roughness={.5}/></mesh>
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
function Palms({at,m,scale=1}:{at:[number,number,number];m:Mats;scale?:number}){
 const leaves=useMemo(()=>{
  const pos:number[]=[],col:number[]=[],base=new T.Color("#264416"),tip=new T.Color("#81953b");
  for(let k=0;k<11;k++){
   const a=k*2.39996,dx=Math.cos(a),dz=Math.sin(a),l=1.65+.5*Math.sin(k*1.3);
   const p=(u:number)=>new T.Vector3(dx*l*u,2.15+.77*Math.sin(Math.PI*u)-.35*u,dz*l*u);
   for(let i=2;i<25;i++){
    const u=i/25,root=p(u),length=.58*Math.sin(Math.PI*u)+.07;
    for(const s of [-1,1]){
     const end=root.clone().add(new T.Vector3(-dz*s*length+dx*.33,-.18-dx*.07,dx*s*length+dz*.33));
     const narrow=p(Math.max(0,u-.024)),narrow2=p(Math.min(1,u+.022));
     const c=base.clone().lerp(tip,u*.75+Math.sin(i+k)*.15),mid=root.clone().lerp(end,.5).add(new T.Vector3(0,.045,0));
     [narrow,mid,end,mid,narrow2,end].forEach((v,j)=>{pos.push(v.x,v.y,v.z);const x=c.clone().multiplyScalar(j%3===2?1.13:.88);col.push(x.r,x.g,x.b)});
    }
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("color",new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();return geo;
 },[]);
 const profile=useMemo(()=>[[.34,0],[.52,.11],[.62,.35],[.68,.74],[.65,.96],[.57,1.08],[.57,1.15],[.49,1.17],[.48,1.04]].map(p=>new T.Vector2(p[0],p[1])),[]);
 return <group position={at} scale={scale} raycast={noHit}>
  <mesh material={m.gold} castShadow receiveShadow><latheGeometry args={[profile,64]}/></mesh>
  <mesh material={m.carved} position={[0,.68,0]}><cylinderGeometry args={[.67,.66,.56,48,1,true]}/></mesh>
  <mesh position={[0,1.09,0]} material={m.dark}><cylinderGeometry args={[.47,.47,.06,48]}/></mesh>
  <mesh position={[0,1.63,0]} castShadow><cylinderGeometry args={[.09,.12,1.08,13]}/><meshStandardMaterial color="#6b4c29" roughness={.95}/></mesh>
  <mesh geometry={leaves} castShadow receiveShadow><meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.74}/></mesh>
 </group>;
}
function Bench({m}:{m:Mats}){
 return <group>
 <Box at={[0,FLOOR+.38,0]} dim={[5.25,.76,1.83]} mat={m.stone}/>
 <Box at={[0,FLOOR+.085,0]} dim={[5.38,.17,1.89]} mat={m.stone}/>
 <Box at={[0,FLOOR+.39,.93]} dim={[4.95,.49,.075]} mat={m.carved}/>
 <Box at={[0,FLOOR+.69,0]} dim={[5.37,.13,1.90]} mat={m.stone}/>
 <RoundedBox position={[0,FLOOR+.83,0]} args={[5.22,.28,1.80]} radius={.085} castShadow receiveShadow><meshPhysicalMaterial color="#182c51" roughness={.86} sheen={.7} sheenColor="#7693b4"/></RoundedBox>
 <RoundedBox position={[0,FLOOR+1.23,-.76]} args={[5.22,.83,.32]} radius={.09} castShadow receiveShadow><meshPhysicalMaterial color="#152b51" roughness={.9} sheen={.6}/></RoundedBox>
 {[-1.85,-.65,.65,1.85].map((x,i)=><RoundedBox key={x} position={[x,FLOOR+1.26,-.45]} rotation={[-.17,0,i%2?.13:-.13]} args={[.81,.80,.23]} radius={.16} castShadow receiveShadow>{i%2?<meshPhysicalMaterial color="#bc934d" roughness={.89} sheen={.8} sheenColor="#ffe1a3"/>:<meshPhysicalMaterial color="#193860" roughness={.86} sheen={.72} sheenColor="#8caacd"/>}</RoundedBox>)}
 </group>;
}
function Table({m,three}:{m:Mats;three:boolean}){
 const height=three?-.995:-.665;
 const shape=useMemo(()=>{const s=new T.Shape();for(let i=0;i<8;i++){const a=Math.PI/8+i*TAU/8,x=9.05*Math.cos(a),y=9.05*Math.sin(a);i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s},[]);
 const slab=useMemo(()=>{const geo=new T.ExtrudeGeometry(shape,{depth:.36,bevelEnabled:true,bevelThickness:.04,bevelSize:.12,bevelSegments:3,steps:1});const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.14,uv.getY(i)*.14);uv.needsUpdate=true;return geo},[shape]);
 return <group raycast={noHit}>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,height-.37,0]} material={m.stone} geometry={slab} castShadow receiveShadow/>
  <mesh material={m.carved} position={[0,(height+FLOOR)/2-.18,0]} rotation={[0,Math.PI/8,0]} castShadow receiveShadow><cylinderGeometry args={[7.65,6.65,height-FLOOR-.36,8,1]}/></mesh>
  <mesh material={m.stone} position={[0,FLOOR+.14,0]} rotation={[0,Math.PI/8,0]}><cylinderGeometry args={[6.87,7.09,.28,8]}/></mesh>
  {Array.from({length:8},(_,i)=><group key={i} rotation={[0,i*TAU/8,0]}>
   <Box at={[0,height-.93,6.72]} dim={[2.8,.82,.055]} mat={m.carved}/><Box at={[0,height-.93,6.76]} dim={[.85,.64,.04]} mat={m.tile}/><Box at={[0,height-.43,7.02]} dim={[4.0,.07,.07]} mat={m.gold}/>
  </group>)}
 </group>;
}
export function ArabicSquare({light}:{light:boolean}){
 const marble=useLoader(T.TextureLoader,STONE);const t=useMemo(()=>rt(marble),[marble]);
 return <meshPhysicalMaterial map={t} color={light?"#fff0d6":"#49301e"} roughness={light?.20:.16} clearcoat={.95} clearcoatRoughness={.09} metalness={.04} envMapIntensity={1.6}/>;
}
function Frame({m}:{m:Mats}){
 return <><RoundedBox args={[9.58,.73,9.58]} position={[0,-.30,0]} radius={.055} material={m.dark} castShadow receiveShadow/>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
   {[4.03,4.62,4.73].map(r=><Box key={r} at={[0,.070,r]} dim={[r*2,.011,.035]} mat={m.gold} shadow={false}/>)}
   <Box at={[0,-.27,4.792]} dim={[9.42,.06,.02]} mat={m.gold} shadow={false}/>
  </group>)}
 </>;
}
const COURT_FLOOR=-5.85;
const courtStone=new T.MeshStandardMaterial({color:"#f0e2c9",roughness:.65});
const courtShade=new T.MeshStandardMaterial({color:"#b69a79",roughness:.82});
const soilMat=new T.MeshStandardMaterial({color:"#67513b",roughness:1});
const barkMat=new T.MeshStandardMaterial({color:"#766048",roughness:.94});
const doorMat=new T.MeshStandardMaterial({color:"#4c3a2a",roughness:.89});
const domeMat=new T.MeshPhysicalMaterial({color:"#fff0d6",roughness:.38,clearcoat:.22,clearcoatRoughness:.2});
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
 {ribs.map((g,i)=><mesh key={i} material={courtStone} geometry={g}/>)}
 <mesh position={[0,h+.13,0]} material={goldFinial}><sphereGeometry args={[.105,18,12]}/></mesh><mesh position={[0,h+.31,0]} material={goldFinial}><coneGeometry args={[.066,.27,20]}/></mesh>
 </group>;
}
function Palace({m,side}:{m:Mats;side:number}){
 return <group position={[0,COURT_FLOOR,-22.75]} scale={.74}>
 <Box at={[0,.12,-.4]} dim={[23.1,.24,3.4]} mat={courtStone}/>
 {[-9.2,-6.14,-3.07,0,3.07,6.14,9.2].map(x=><OuterArch key={x} x={x} m={m}/>)}
 <Box at={[0,3.92,.1]} dim={[22.4,.24,.89]} mat={m.carved}/><Box at={[0,3.62,.65]} dim={[22.3,.12,.08]} mat={m.gold}/>
 <Box at={[0,4.16,.06]} dim={[22.65,.18,1.0]} mat={courtStone}/>
 {Array.from({length:25},(_,i)=><mesh key={i} material={courtStone} position={[-10.8+i*.90,4.37,.12]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[.20,.31,4]}/></mesh>)}
 {side%2===0?<><Box at={[0,3.52,-1.12]} dim={[6.3,1.14,2.25]} mat={courtStone}/><Dome at={[0,4.14,-1.06]} r={2.25} h={1.54}/><Dome at={[-6.8,4.02,-.88]} r={1.15} h={.88}/><Dome at={[6.8,4.02,-.88]} r={1.15} h={.88}/></>:<><Box at={[0,4.06,-.8]} dim={[5.2,.29,2.1]} mat={courtStone}/><Dome at={[0,4.19,-.75]} r={1.46} h={1.08}/><Dome at={[-7.5,4.02,-.75]} r={.92} h={.70}/></>}
 <Box at={[0,1.95,-1.60]} dim={[22.5,3.90,.3]} mat={courtShade}/><Box at={[0,3.85,-.95]} dim={[22.5,.23,2.20]} mat={courtStone}/>
 </group>;
}
function CourtyardPalm({at,scale=1}:{at:[number,number,number];scale?:number}){
 const leaves=useMemo(()=>{
 const pos:number[]=[],colors:number[]=[],a=new T.Color("#344c0c"),b=new T.Color("#92a744");
 for(let i=0;i<14;i++){const th=i*2.399963,dx=Math.cos(th),dz=Math.sin(th),len=1.65+.70*Math.sin(i*1.17)**2;
 const spine=(u:number)=>new T.Vector3(dx*len*u,3.18+.86*Math.sin(Math.PI*u)-.8*u,dz*len*u);
 for(let j=2;j<25;j++){const u=j/25,p=spine(u),length=(.57*Math.sin(Math.PI*u)+.07)*(1+.12*Math.sin(i+j));for(const s of [-1,1]){
 const end=p.clone().add(new T.Vector3(-dz*s*length+dx*.33,-.30,dx*s*length+dz*.33)),mid=p.clone().lerp(end,.5).add(new T.Vector3(0,.04,0)),p1=spine(u-.02),p2=spine(u+.02),c=a.clone().lerp(b,.18+.57*u+.12*Math.sin(i+j));
 [p1,mid,end,mid,p2,end].forEach((v,k)=>{pos.push(v.x,v.y,v.z);const shade=c.clone().multiplyScalar(k%3===2?1.12:.9);colors.push(shade.r,shade.g,shade.b)})}}}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g},[]);
 const barkProfile=useMemo(()=>Array.from({length:34},(_,k)=>new T.Vector2((.20-.085*k/33)*(k%2?1:.86),k/33*3.13)),[]);
 return <group position={at} scale={scale} raycast={noHit}><mesh material={barkMat} castShadow receiveShadow><latheGeometry args={[barkProfile,24]}/></mesh><mesh geometry={leaves} castShadow receiveShadow><meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.8}/></mesh><mesh position={[0,.01,0]} material={soilMat} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.43,32]}/></mesh></group>;
}
function Fountain({m}:{m:Mats}){
 const rim=useMemo(()=>new T.LatheGeometry([[2.10,.08],[2.26,.08],[2.34,.16],[2.34,.40],[2.31,.46],[2.13,.46],[2.10,.39],[2.10,.08]].map(p=>new T.Vector2(p[0],p[1])),8),[]);
 const bowl=useMemo(()=>new T.LatheGeometry([[.20,.28],[.26,.33],[.21,.75],[.40,.90],[.73,1.06],[.77,1.13],[.76,1.18],[.59,1.17],[.37,1.01],[.21,.90]].map(p=>new T.Vector2(p[0],p[1])),56),[]);
 const jets=useMemo(()=>Array.from({length:9},(_,i)=>{const a=i*TAU/9;return new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:16},(_,j)=>{const t=j/15,r=.13+1.14*t;return new T.Vector3(r*Math.cos(a),1.08+.54*Math.sin(Math.PI*t)-.87*t,r*Math.sin(a))})),18,.014,5,false)}),[]);
 return <group position={[0,COURT_FLOOR,-17.35]}><mesh geometry={rim} material={m.stone} castShadow receiveShadow/><mesh rotation={[-Math.PI/2,0,0]} position={[0,.28,0]} material={waterMat}><circleGeometry args={[2.10,8]}/></mesh><mesh geometry={bowl} material={courtStone} receiveShadow castShadow/><mesh rotation={[-Math.PI/2,0,0]} position={[0,1.14,0]} material={waterMat}><circleGeometry args={[.65,48]}/></mesh>{jets.map((g,i)=><mesh key={i} geometry={g} material={sprayMat}/>)}<mesh position={[0,1.48,0]} material={sprayMat}><cylinderGeometry args={[.017,.026,.64,10]}/></mesh></group>;
}
function Courtyard({m,side,angle}:{m:Mats;side:number;angle:number}){
 const yaw=side*Math.PI/2;if(Math.cos(angle-yaw)<-.3)return null;
 return <group rotation={[0,yaw,0]}>
 <mesh position={[0,COURT_FLOOR-.014,-19.2]} rotation={[-Math.PI/2,0,0]} material={m.floor} receiveShadow raycast={noHit}><planeGeometry args={[23.9,14.2]}/></mesh>
 {Array.from({length:6},(_,i)=><Box key={i} at={[0,FLOOR-(i+.5)*(2.65/6)-.09,-12.1-i*.52]} dim={[23.4,2.65/6+.18,.55]} mat={m.stone}/>)}
 <Palace m={m} side={side}/><Fountain m={m}/>
 {[-1,1].map(s=><group key={s}><CourtyardPalm at={[s*6.6,COURT_FLOOR,-18.3]} scale={1.15}/><CourtyardPalm at={[s*9.3,COURT_FLOOR,-21.0]} scale={.88}/>
 <Box at={[s*7.7,COURT_FLOOR+.22,-20.3]} dim={[4.5,.44,2.2]} mat={m.stone}/><Box at={[s*7.7,COURT_FLOOR+.46,-20.3]} dim={[4.25,.04,1.96]} mat={soilMat}/>
 {Array.from({length:12},(_,i)=><mesh key={i} material={greenMat} castShadow receiveShadow position={[s*7.7+(i%6-2.5)*.64,COURT_FLOOR+.65+(i%3)*.06,-20.3+(Math.floor(i/6)-.5)*.75]}><sphereGeometry args={[.38,12,8]}/></mesh>)}
 </group>)}
 </group>;
}
function InteriorFurniture({m}:{m:Mats}){
 return <group>{[-1,1].map(s=><group key={s}>{[-1,1].map(t=><group key={t}>
 <group position={[s*10.065,0,t*5.795]} rotation={[0,-s*Math.PI/2,0]}><Bench m={m}/></group>
 <group position={[s*10.39,FLOOR,t*9.24]}><Box at={[0,.35,0]} dim={[1.01,.70,1.01]} mat={m.carved}/><Box at={[0,.74,0]} dim={[1.20,.12,1.20]} mat={m.stone}/><Lantern at={[0,1.14,0]} m={m} scale={.42}/></group>
 </group>)}{[-1,1].map(t=><Palms key={t} at={[s*10.48,FLOOR,t*1.50]} m={m} scale={.63}/>)}</group>)}</group>;
}
function Sky(){
 return <mesh raycast={noHit} renderOrder={-100}><sphereGeometry args={[69,48,32]}/><shaderMaterial side={T.BackSide} depthWrite={false} uniforms={{}} vertexShader={`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`} fragmentShader={`
 varying vec3 dir;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
 float fb(vec2 p){return .5*n(p)+.25*n(p*2.03)+.125*n(p*4.13)+.0625*n(p*8.27);}
 void main(){vec3 v=normalize(dir);float h=max(v.y,0.);vec3 c=mix(vec3(.69,.82,.92),vec3(.29,.57,.84),pow(h,.48));vec2 p=v.xz/(max(.19,v.y+.36));float f=fb(p*3.1+vec2(13.4,8.2));float w=smoothstep(.55,.78,f)*(.18+.45*smoothstep(.03,.24,h));c=mix(c,vec3(.92,.95,.97),w);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}/></mesh>;
}

function CornerGarden({sx,sz,m,angle}:{sx:number;sz:number;m:Mats;angle:number}){
 const yaw=Math.atan2(-sx,-sz);
 if(Math.cos(angle-yaw)<-.3)return null;
 return <group position={[sx*18.6,COURT_FLOOR-.22,sz*18.6]} rotation={[0,yaw,0]}>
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
function Wall({turn,m,angle}:{turn:number;m:Mats;angle:number}){
 const yaw=turn*Math.PI/2;
 return <group rotation={[0,yaw,0]} scale={[1.22,1,1.22]} visible={Math.cos(angle-yaw)>-.3}>
 {[-5.75,0,5.75].map(x=><Arch key={x} x={x} wallZ={-9.85} m={m} w={4.5} h={6.8}/>)}
 {[-2.875,2.875].map(x=><group key={x} position={[x,0,-8.93]}><Pier m={m}/>
 <Box at={[0,3.66,0]} dim={[.83,2.58,.11]} mat={m.carved}/>{[-.45,.45].map(side=><Box key={side} at={[side,3.66,.075]} dim={[.09,2.68,.14]} mat={m.stone}/>)}
 <Box at={[0,2.34,.08]} dim={[.98,.14,.15]} mat={m.stone}/><Box at={[0,5.00,.08]} dim={[.98,.14,.15]} mat={m.stone}/></group>)}
 {[-3.1,3.1].map(x=><Lantern key={x} at={[x,1.85,-8.25]} m={m} scale={.65}/>)}
 </group>;
}
export default function ArabicRoom({angle,children,three=false}:{angle:number;children:React.ReactNode;three?:boolean}){
 const {m}=useMats();
 return <>
  <BoardCamera angle={angle} scale={three?THREE_CAMERA_SCALE:.95} showTableRim frameDrop={three?THREE_FRAME_DROP:roundTableFrameDrop}/>
  <color attach="background" args={["#9ec9ed"]}/>
  <Sky/>
  <Environment frames={1} resolution={256}>
   <Lightformer form="rect" position={[6,9,3]} rotation={[-Math.PI/2,0,0]} scale={[10,8,1]} color="#fff4dd" intensity={3.8}/>
   <Lightformer position={[-10,1,0]} rotation={[0,Math.PI/2,0]} color="#a6d6ff" scale={[7,6,1]} intensity={3}/>
   <Lightformer position={[0,2,-13]} color="#b4d7f0" scale={[15,5,1]} intensity={2.2}/>
   <Lightformer position={[3,3,14]} rotation={[0,Math.PI,0]} color="#f0d7b2" scale={[13,6,1]} intensity={1.2}/>
  </Environment>
  <hemisphereLight args={["#efefff","#b39e85",1.45]}/>
  <directionalLight color="#ffe9c9" intensity={1.85} position={[9,11,-7]} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={.5} shadow-camera-far={45} shadow-normalBias={.027} shadow-bias={-.0002}/>
  <directionalLight color="#d5eaff" intensity={.68} position={[-8,6,12]}/>
  <mesh position={[0,FLOOR-.012,0]} rotation={[-Math.PI/2,0,0]} material={m.floor} receiveShadow raycast={noHit}><planeGeometry args={[24.3,24.3]}/></mesh>
  <Box at={[0,(FLOOR+COURT_FLOOR)/2-.02,0]} dim={[24.1,FLOOR-COURT_FLOOR,24.1]} mat={m.stone}/>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}><Box at={[0,FLOOR+.007,9.56]} dim={[18.9,.015,.11]} mat={m.dark} shadow={false}/><Box at={[0,FLOOR+.008,9.77]} dim={[19.4,.015,.032]} mat={m.gold} shadow={false}/></group>)}
  {[0,1,2,3].map(turn=><Wall key={turn} turn={turn} m={m} angle={angle}/>)}
  {[0,1,2,3].map(side=><Courtyard key={side} side={side} m={m} angle={angle}/>)}
  {[-1,1].flatMap(sx=>[-1,1].map(sz=><CornerGarden key={sx+":"+sz} sx={sx} sz={sz} m={m} angle={angle}/>))}
  {[-1,1].flatMap(sx=>[-1,1].map(sz=><CornerPier key={sx+":"+sz} x={sx*11.05} z={sz*11.05} m={m} angle={angle}/>))}
  <InteriorFurniture m={m}/>
  <Table m={m} three={three}/>
  <group scale={[classicBoardScale,1,classicBoardScale]}>{!three&&<Frame m={m}/>} {children}</group>
 </>;
}
