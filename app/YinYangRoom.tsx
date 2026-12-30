"use client";
import React,{useMemo} from "react";
import * as T from "three";
import {useLoader} from "@react-three/fiber";
import {Environment,Lightformer,RoundedBox} from "@react-three/drei";
import BoardCamera from "./BoardCamera";
import {THREE_CAMERA_SCALE,THREE_FRAME_DROP} from "./ThreeBoardLayout";
import {classicBoardScale,roundTableFrameDrop} from "./RoundTable";

type Palette={wall:string;wood:string;trim:string;accent:string;light:string;shade:string;ceramic:string;dark:string;ivory:string;floor:string;};
const monochrome:Palette={wall:"#9aaabd",wood:"#353535",trim:"#d0d0d0",accent:"#a2a2a2",light:"#ffffff",shade:"#e2e2e2",ceramic:"#f3f3f3",dark:"#0b0b0b",ivory:"#f2f2f2",floor:"#92918e"};
// Do not tint a coloured texture grey: convert independent copies to neutral
// luminance so no Classic/Futuristic/Zen texture hue leaks into this theme.
function neutralTexture(source:T.Texture){
 const im=source.image as HTMLImageElement;
 const c=document.createElement("canvas");c.width=im.width;c.height=im.height;
 const g=c.getContext("2d")!;g.drawImage(im,0,0);
 const d=g.getImageData(0,0,c.width,c.height);
 for(let i=0;i<d.data.length;i+=4){const y=Math.round(.2126*d.data[i]+.7152*d.data[i+1]+.0722*d.data[i+2]);d.data[i]=d.data[i+1]=d.data[i+2]=y;}
 g.putImageData(d,0,0);
 const out=new T.CanvasTexture(c);out.colorSpace=T.SRGBColorSpace;out.anisotropy=8;
 out.wrapS=source.wrapS;out.wrapT=source.wrapT;return out;
}
const tau=Math.PI*2;
const taijiGLSL=`
 float yinShape(vec2 p){
   float base=step(0.,p.x);
   if(length(p-vec2(0.,.5))<.5)base=1.;
   if(length(p+vec2(0.,.5))<.5)base=0.;
   if(length(p-vec2(0.,.5))<.115)base=0.;
   if(length(p+vec2(0.,.5))<.115)base=1.;
   return base;
 }`;
function YinDisk({radius,p,rotate=0}:{radius:number;p:Palette;rotate?:number}){
 return <group rotation={[0,0,rotate]}>
  <mesh position={[0,0,.03]} rotation={[Math.PI/2,0,0]}>
   <cylinderGeometry args={[radius+.11,radius+.11,.15,96]}/><meshPhysicalMaterial color={p.wood} roughness={.3} clearcoat={.75}/>
  </mesh>
  <mesh position={[0,0,.12]}>
   <circleGeometry args={[radius,96]}/>
   <shaderMaterial uniforms={{ink:{value:new T.Color(p.dark)},ivory:{value:new T.Color(p.ivory)}}}
    vertexShader={`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
    fragmentShader={`uniform vec3 ink,ivory;varying vec2 v;${taijiGLSL}
     void main(){float s=yinShape(v);vec3 c=mix(ivory,ink,s);float rim=1.-smoothstep(.88,1.,length(v));c*=.78+.22*rim;float sheen=exp(-pow((v.x+.30)*8.,2.))*exp(-pow(v.y*1.6,2.));c+=vec3(.11)*sheen;gl_FragColor=vec4(c,1.);#include <colorspace_fragment>
     }`.replace(";#include",";\n#include")}/>
  </mesh>
  <mesh position={[0,0,.13]}><torusGeometry args={[radius+.025,.045,10,96]}/><meshPhysicalMaterial color={p.trim} metalness={.62} roughness={.18}/></mesh>
 </group>
}
export const yinWindowGlaze = `
  vec3 windowNormal=inverseTransformDirection(normal,viewMatrix);
  vec3 windowRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float daylight=smoothstep(-.45,.85,-windowNormal.x);
  float glint=smoothstep(.25,.95,-windowRay.x)*(1.-smoothstep(.42,.91,abs(windowRay.y)));
  outgoingLight*=mix(vec3(1.),vec3(.77,.88,1.),daylight*.52);
  outgoingLight+=vec3(.035,.12,.23)*(glint+.22*daylight);
`;
function reflectLattice(shader:T.WebGLProgramParametersWithUniforms){
 shader.vertexShader="varying vec3 lacquerWorld;\n"+shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nlacquerWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
 shader.fragmentShader="varying vec3 lacquerWorld;\n"+shader.fragmentShader.replace("#include <opaque_fragment>", `
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec2 wall=sign(ray.xz)*15.45;
   vec2 travel=(wall-lacquerWorld.xz)/(ray.xz+vec2(.00001));
   vec3 hit=lacquerWorld+ray*min(travel.x,travel.y);
   float horizontal=travel.x<travel.y?hit.z:hit.x;
   float dx=abs(abs(horizontal)-9.0);
   float pane=(1.-smoothstep(2.85,3.5,dx))*(1.-smoothstep(2.6,4.8,abs(hit.y-.45)));
   float bars=smoothstep(.02,.09,abs(fract((horizontal+.79)/1.58)-.5));
   outgoingLight+=vec3(.048,.116,.16)*pane*(.38+.62*bars);
   #include <opaque_fragment>
 `);
}
function YinFrame({p}:{p:Palette}){
 return <>
  <RoundedBox args={[9.58,.85,9.58]} position={[0,-.36,0]} radius={.056}><meshPhysicalMaterial color="#16191d" roughness={.025} clearcoat={1} clearcoatRoughness={.008} metalness={.58} envMapIntensity={2.2} onBeforeCompile={reflectLattice}/></RoundedBox>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
    {[4.03,4.55,4.72].map(r=><mesh key={r} position={[0,.071,r]}><boxGeometry args={[r*2,.008,.027]}/><meshPhysicalMaterial color={p.trim} metalness={.75} roughness={.04} clearcoat={1} clearcoatRoughness={.012} envMapIntensity={1.8}/></mesh>)}
    <mesh position={[4.32,.074,4.32]} rotation={[0,Math.PI/4,0]}><boxGeometry args={[.84,.012,.030]}/><meshStandardMaterial color={p.trim}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*2.52,-.36,4.79]}><boxGeometry args={[3.55,.026,.015]}/><meshPhysicalMaterial color={p.trim} metalness={.75} roughness={.04} clearcoat={1} clearcoatRoughness={.012} envMapIntensity={1.8}/></mesh>)}
    <group position={[0,-.36,4.805]}><YinDisk radius={.225} p={p}/></group>
  </group>)}
 </>;
}
export function YinSquare({light}:{light:boolean}){
 return <meshPhysicalMaterial color={light?"#e1e1e1":"#111111"} roughness={.045} clearcoat={1} clearcoatRoughness={.012} metalness={light?.23:.42} envMapIntensity={1.5} onBeforeCompile={reflectLattice}/>;
}

type Pos=[number,number,number];
type Mats={wood:T.Texture;woodV:T.Texture;stone:T.Texture};
const GOLD="#c2a05c",JADE="#47715a",CEDAR="#d2af8d",IVORY="#d1c6b0";
function Cedar({m,tint=CEDAR}:{m:Mats;tint?:string}){return <meshPhysicalMaterial color={tint} map={m.wood} bumpMap={m.wood} bumpScale={.028} roughness={.24} metalness={.08} clearcoat={.85} clearcoatRoughness={.09} envMapIntensity={1.1}/>;}
function Brass({dark=false}:{dark?:boolean}){return <meshPhysicalMaterial color={dark?"#765124":GOLD} metalness={.76} roughness={.22} clearcoat={.75}/>;}
function Marble({m,color=IVORY}:{m:Mats;color?:string}){return <meshPhysicalMaterial color={color} bumpMap={m.stone} bumpScale={.045} roughness={.33} metalness={.07} clearcoat={.58}/>;}
function Box({size,position=[0,0,0],radius=.045,children,rotation=[0,0,0]}:{size:Pos;position?:Pos;radius?:number;children:React.ReactNode;rotation?:Pos}){return <RoundedBox args={size} radius={radius} smoothness={3} position={position} rotation={rotation} castShadow receiveShadow>{children}</RoundedBox>;}
function Tube({points,r=.035,children}:{points:Pos[];r?:number;children:React.ReactNode}){
 const geom=useMemo(()=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(14,points.length*5),r,8,false),[points,r]);
 React.useEffect(()=>()=>geom.dispose(),[geom]);return <mesh geometry={geom}>{children}</mesh>;
}
function Petal({angle=0,scale=1,z=0}:{angle?:number;scale?:number;z?:number}){
 const geom=useMemo(()=>{const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(-.45,.24,-.42,.64,0,1.05);s.bezierCurveTo(.42,.64,.45,.24,0,0);return new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:3,steps:1,curveSegments:12})},[]);
 React.useEffect(()=>()=>geom.dispose(),[geom]);return <group position={[0,0,z]} rotation={[0,0,angle]} scale={scale}><mesh geometry={geom}><Brass/></mesh><Tube points={[[0,.07,.13],[-.04,.35,.15],[0,.84,.105]]} r={.022}><Brass dark/></Tube></group>;
}
function Lotus({scale=1}:{scale?:number}){return <group scale={scale}>{[-1.28,-.85,-.43,0,.43,.85,1.28].map((a,i)=><Petal key={a} angle={a} z={Math.abs(a)*.075} scale={i===3?1.1:.88}/>)}<mesh position={[0,.03,.18]} scale={[.64,.20,.28]}><sphereGeometry args={[1,24,16]}/><Brass dark/></mesh></group>;}
function Wheel(){return <group>{[.54,.70].map(r=><mesh key={r}><torusGeometry args={[r,.045,10,64]}/><Brass/></mesh>)}{Array.from({length:8},(_,i)=><group key={i} rotation={[0,0,i*tau/8]}><mesh position={[0,.39,0]}><boxGeometry args={[.044,.63,.055]}/><Brass/></mesh><mesh position={[0,.76,0]}><sphereGeometry args={[.056,12,8]}/><Brass/></mesh></group>)}<mesh><sphereGeometry args={[.15,20,16]}/><Brass dark/></mesh></group>;}
function Column({m,x}:{m:Mats;x:number}){return <group position={[x,-3.2,.30]} scale={[1,.88,1]}>
 <Box size={[1.16,.22,1.16]} position={[0,.10,0]} radius={.07}><Marble m={m}/></Box>
 <mesh position={[0,.38,0]} castShadow receiveShadow><cylinderGeometry args={[.47,.56,.45,48]}/><Marble m={m}/></mesh>
 {Array.from({length:8},(_,i)=><mesh key={i} position={[.48*Math.sin(i*tau/8),.37,.48*Math.cos(i*tau/8)]} scale={[.13,.21,.13]}><sphereGeometry args={[1,14,10]}/><Marble m={m} color="#858b83"/></mesh>)}
 <mesh position={[0,.65,0]}><cylinderGeometry args={[.48,.5,.13,48]}/><meshPhysicalMaterial color={JADE} roughness={.21} metalness={.28}/></mesh>
 <mesh position={[0,3.8,0]} castShadow receiveShadow><cylinderGeometry args={[.37,.47,6.12,56]}/><Cedar m={m} tint="#bd895d"/></mesh>
 {Array.from({length:12},(_,i)=><mesh key={i} position={[.38*Math.sin(i*tau/12),3.7,.38*Math.cos(i*tau/12)]}><cylinderGeometry args={[.026,.041,5.95,8]}/><Cedar m={m} tint="#e8aa73"/></mesh>)}
 {[.73,6.73].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.43,.045,10,48]}/><Brass/></mesh>)}
 {[[1.05,.17,.94,6.86],[1.3,.19,1.05,7.08],[1.51,.23,1.14,7.30]].map(([w,h,d,y])=><Box key={y} size={[w,h,d]} position={[0,y,0]}><Cedar m={m}/></Box>)}
 <group position={[0,7.12,.52]} scale={.33}><Lotus/></group>
 </group>;}
function Lattice({m,width,height}:{m:Mats;width:number;height:number}){
 const bars=useMemo(()=>{const r:{p:Pos;s:Pos}[]=[];for(const x of [-width/2,width/2]){
 r.push({p:[x,0,0],s:[.16,height,.22]});for(let j=0;j<13;j++){const y=-height/2+.24+j*(height-.48)/12;r.push({p:[x+Math.sign(-x)*.21,y,0],s:[.46,.13,.18]},{p:[x+Math.sign(-x)*.38,y+.10,0],s:[.12,.24,.18]});}}
 for(const y of [-height/2,height/2]){r.push({p:[0,y,0],s:[width,.16,.22]});for(let j=0;j<11;j++){const x=-width/2+.30+j*(width-.60)/10;r.push({p:[x,y+Math.sign(-y)*.19,0],s:[.12,.46,.18]},{p:[x+.10,y+Math.sign(-y)*.36,0],s:[.24,.12,.18]});}}return r},[width,height]);
 const ref=React.useRef<T.InstancedMesh>(null);React.useLayoutEffect(()=>{const o=new T.Object3D();bars.forEach(({p,s},i)=>{o.position.set(...p);o.scale.set(...s);o.updateMatrix();ref.current?.setMatrixAt(i,o.matrix)});if(ref.current)ref.current.instanceMatrix.needsUpdate=true},[bars]);
 return <group><instancedMesh ref={ref} args={[undefined,undefined,bars.length]} castShadow receiveShadow><boxGeometry/><Cedar m={m}/></instancedMesh>
 {[-1,1].map(s=><group key={s} position={[s*(width/2-.36),height/2-.25,.12]}><mesh><boxGeometry args={[.53,.08,.08]}/><Brass/></mesh><mesh position={[s*.22,-.13,0]}><boxGeometry args={[.08,.32,.08]}/><Brass/></mesh></group>)}</group>;
}
function Lantern(){return <group><mesh position={[0,.87,0]}><coneGeometry args={[.7,.31,12]}/><Brass dark/></mesh><mesh><cylinderGeometry args={[.48,.49,1.28,12]}/><meshPhysicalMaterial color="#f0d7a1" emissive="#ffc16b" emissiveIntensity={.6} roughness={.56}/></mesh>{[-.62,.65].map(y=><mesh key={y} position={[0,y,0]}><cylinderGeometry args={[.57,.57,.085,12]}/><Brass/></mesh>)}{Array.from({length:8},(_,i)=><group key={i} rotation={[0,tau*i/8,0]}><mesh position={[0,0,.50]}><boxGeometry args={[.048,1.25,.04]}/><Brass dark/></mesh>{[-.40,.40].map(y=><mesh key={y} position={[.10,y,.48]}><boxGeometry args={[.23,.035,.035]}/><Brass dark/></mesh>)}</group>)}
 <mesh position={[0,1.65,0]}><cylinderGeometry args={[.02,.02,1.55,9]}/><Brass dark/></mesh><mesh position={[0,-.78,0]}><cylinderGeometry args={[.055,.03,.23,12]}/><Brass/></mesh><pointLight color="#ffbe63" intensity={4.5} distance={5}/></group>;}
function Bamboo({m}:{m:Mats}){const stems=[[-.36,-.16,.12,3.7],[.10,.25,-.11,4.2],[.35,-.3,.03,3.35],[-.20,.12,.22,4.0]];return <group>
 <mesh position={[0,.25,0]}><cylinderGeometry args={[.68,.48,.5,40]}/><Marble m={m} color="#a6aca5"/></mesh><mesh position={[0,.48,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.63,.085,12,48]}/><meshPhysicalMaterial color="#66856c" roughness={.29}/></mesh><mesh position={[0,.46,0]}><cylinderGeometry args={[.56,.54,.04,32]}/><meshStandardMaterial color="#3a2a19" roughness={1}/></mesh>
 {stems.map(([x,z,lean,h],i)=><group key={i} position={[x,.48,z]} rotation={[0,0,lean*.36]}><mesh position={[0,h/2,0]}><cylinderGeometry args={[.044,.066,h,12]}/><meshStandardMaterial color={i%2?"#78943c":"#506d2b"} roughness={.62}/></mesh>{Array.from({length:7},(_,j)=><group key={j} position={[0,h*(j+1)/8,0]} rotation={[0,(i+j)*2.1,0]}><mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.063,.017,7,12]}/><meshStandardMaterial color="#898f50"/></mesh><Tube points={[[0,0,0],[.28,.16,0],[.5,.20,.08]]} r={.013}><meshStandardMaterial color="#526f30"/></Tube>
 {[0,1,2].map(k=><mesh key={k} position={[.24+k*.13,.14+k*.02,.065]} rotation={[.14*k,0,-.65+k*.08]} scale={[.23,.045,.009]}><sphereGeometry args={[1,12,6]}/><meshStandardMaterial color={k%2?"#7da043":"#405e28"} side={T.DoubleSide}/></mesh>)}</group>)}</group>)}</group>;}
function Buddha(){return <group>
 <mesh position={[0,.23,0]}><cylinderGeometry args={[1.18,1.25,.20,64]}/><Brass/></mesh><mesh position={[0,.4,0]} scale={[1.2,.23,.95]}><sphereGeometry args={[1,32,20]}/><Brass dark/></mesh>
 {Array.from({length:16},(_,i)=><group key={i} rotation={[0,i*tau/16,0]}><mesh position={[0,.30,.97]} rotation={[.45,0,0]} scale={[.23,.36,.15]}><sphereGeometry args={[1,18,12]}/><Brass/></mesh></group>)}
 {[-1,1].map(s=><mesh key={s} position={[s*.50,.68,.03]} rotation={[0,s*.22,-s*.2]} scale={[.64,.24,.52]}><sphereGeometry args={[1,32,20]}/><Brass/></mesh>)}
 <mesh position={[0,.90,.05]} scale={[.63,.39,.45]}><sphereGeometry args={[1,40,28]}/><Brass/></mesh><mesh position={[0,1.25,-.03]} scale={[.52,.62,.37]}><sphereGeometry args={[1,40,28]}/><Brass/></mesh>
 {[-1,1].map(s=><group key={s}><mesh position={[s*.49,1.31,-.02]} rotation={[0,0,s*.35]} scale={[.20,.44,.23]}><sphereGeometry args={[1,30,18]}/><Brass/></mesh><mesh position={[s*.36,1.00,.24]} rotation={[.32,0,s*.85]} scale={[.18,.34,.19]}><sphereGeometry args={[1,24,16]}/><Brass/></mesh><mesh position={[s*.12,.91,.37]} rotation={[0,0,s*.20]} scale={[.25,.10,.15]}><sphereGeometry args={[1,24,16]}/><Brass/></mesh></group>)}
 {[0,1,2].map(i=><Tube key={i} points={[[-.45,.83+i*.10,.27],[-.19,.77+i*.12,.40],[.12,.86+i*.1,.38],[.43,1.20+i*.1,.22]]} r={.027}><Brass dark/></Tube>)}
 <mesh position={[0,1.77,-.02]}><cylinderGeometry args={[.19,.25,.23,32]}/><Brass/></mesh><mesh position={[0,2.06,0]} scale={[.32,.42,.29]}><sphereGeometry args={[1,40,28]}/><Brass/></mesh>
 {[-1,1].map(s=><group key={s}><mesh position={[s*.32,1.98,.02]} rotation={[0,0,-s*.15]} scale={[.085,.19,.09]}><sphereGeometry args={[1,20,12]}/><Brass/></mesh><Tube points={[[s*.045,2.09,.276],[s*.14,2.07,.27],[s*.23,2.10,.22]]} r={.016}><Brass dark/></Tube><Tube points={[[s*.06,2.16,.28],[s*.14,2.17,.27],[s*.23,2.15,.22]]} r={.012}><Brass dark/></Tube></group>)}
 <mesh position={[0,2.025,.285]} scale={[.051,.105,.07]}><sphereGeometry args={[1,20,16]}/><Brass/></mesh><Tube points={[[-.10,1.945,.265],[0,1.933,.29],[.10,1.945,.265]]} r={.011}><Brass dark/></Tube>
 {Array.from({length:7},(_,r)=>{const theta=(r+1)*Math.PI/15;const n=Math.max(5,Math.round(20*Math.sin(theta)));return Array.from({length:n},(_,i)=>{const a=i*tau/n;return <mesh key={r+":"+i} position={[.32*Math.sin(theta)*Math.cos(a),2.16+.38*Math.cos(theta),.30*Math.sin(theta)*Math.sin(a)]}><sphereGeometry args={[.066,10,8]}/><Brass/></mesh>})})}
 <mesh position={[0,2.60,0]} scale={[.11,.19,.11]}><sphereGeometry args={[1,18,14]}/><Brass/></mesh></group>;}

function Vase({m,dark}:{m:Mats;dark:boolean}){const profile=useMemo(()=>[[.28,0],[.54,.10],[.68,.34],[.76,.70],[.72,1.05],[.5,1.34],[.25,1.47],[.23,1.65],[.36,1.75],[.37,1.8],[.27,1.8],[.25,1.70]].map(([r,y])=>new T.Vector2(r,y)),[]);return <group>
 <mesh castShadow receiveShadow><latheGeometry args={[profile,64]}/><meshPhysicalMaterial color={dark?"#11120f":"#ece6d8"} metalness={.22} roughness={.12} clearcoat={1} clearcoatRoughness={.06} envMapIntensity={1.35}/></mesh>
 {[.18,1.77].map((y,i)=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[i?.36:.57,.025,9,48]}/><Brass/></mesh>)}
 {Array.from({length:4},(_,i)=><group key={i} rotation={[0,i*tau/4,0]}><group position={[0,.56,.76]} scale={.32}><Lotus/></group></group>)}<Box size={[1.85,.13,1.85]} position={[0,-.09,0]}><Marble m={m}/></Box></group>;}
function Bench({m}:{m:Mats}){return <group><Box size={[3.65,.20,1.12]} position={[0,.62,0]}><Cedar m={m}/></Box><Box size={[3.44,.14,1.03]} position={[0,.46,0]}><Cedar m={m}/></Box>{[-1,1].flatMap(x=>[-1,1].map(z=><group key={x+":"+z} position={[x*1.45,.22,z*.40]}><mesh scale={[.19,.30,.19]}><sphereGeometry args={[1,24,16]}/><Cedar m={m}/></mesh></group>))}{[-1.08,0,1.08].map(x=><Box key={x} size={[.98,.15,.87]} position={[x,.80,0]} radius={.07}><meshStandardMaterial color="#b69c67" roughness={.91}/></Box>)}<group position={[0,.46,.57]} scale={.17}><Lotus/></group></group>;}
function Jade({m}:{m:Mats}){return <meshPhysicalMaterial color="#65806b" bumpMap={m.stone} bumpScale={.018} roughness={.24} metalness={.16} clearcoat={.85} clearcoatRoughness={.09}/>;}
function GoldLine({a,b,width=.035,depth=.03}:{a:Pos;b:Pos;width?:number;depth?:number}){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5);
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),delta.clone().normalize());
 return <mesh position={mid} quaternion={q}><boxGeometry args={[delta.length(),width,depth]}/><Brass/></mesh>;
}
function Meander({width=1,height=.65}:{width?:number;height?:number}){
 const pts:Pos[]=[[-width/2,-height/2,0],[-width/2,height/2,0],[width/2,height/2,0],[width/2,-height/2,0],[-.17*width,-height/2,0],[-.17*width,.12*height,0],[.17*width,.12*height,0]];
 return <group>{pts.slice(1).map((b,i)=><GoldLine key={i} a={pts[i]} b={b} width={.045} depth={.045}/>)}</group>;
}
function CarvedStonePetal({m,angle=0,scale=1}:{m:Mats;angle?:number;scale?:number}){
 const geom=useMemo(()=>{let s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(-.30,.16,-.36,.62,0,.92);s.bezierCurveTo(.36,.62,.30,.16,0,0);return new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.055,bevelThickness:.045,bevelSegments:3,steps:1,curveSegments:16})},[]);
 React.useEffect(()=>()=>geom.dispose(),[geom]);
 return <group rotation={[0,0,angle]} scale={scale}><mesh geometry={geom}><Marble m={m} color="#c2b9a5"/></mesh><Tube points={[[0,.07,.11],[0,.4,.14],[0,.79,.12]]} r={.021}><Marble m={m} color="#a79981"/></Tube></group>;
}
function JadeCartouche({m,w=1.65,h=.48}:{m:Mats;w?:number;h?:number}){
 return <group>
  <Box size={[w+.13,h+.14,.105]} radius={.09}><Brass dark/></Box>
  <Box size={[w,h,.09]} radius={.08} position={[0,0,.06]}><Jade m={m}/></Box>
  {[-1,1].map(s=><Tube key={s} points={[[s*w*.4,0,.121],[s*w*.22,h*.19,.14],[s*w*.10,-h*.13,.14],[0,h*.03,.14]]} r={.028}><meshPhysicalMaterial color="#8da38a" roughness={.28}/></Tube>)}
 </group>;
}
function Shrine({m,p}:{m:Mats;p:Palette}){return <group name="Deep timber and warm bronze Buddha niche">
 <Box size={[9.0,6.65,.50]} position={[0,.12,-.14]} radius={.04}><Cedar m={m} tint="#b29073"/></Box>
 {/* Broad layered panel and a recessed warm niche, with actual jamb depth. */}
 {[-1,1].map(s=><group key={s} position={[s*3.43,.30,.20]}>
   <Box size={[1.70,5.75,.48]} radius={.045}><Marble m={m} color="#a89b84"/></Box>
   <Box size={[1.91,.16,.58]} position={[0,2.89,0]}><Cedar m={m}/></Box>
   <Box size={[1.91,.16,.58]} position={[0,-2.89,0]}><Cedar m={m}/></Box>
   <group position={[0,.30,.33]} scale={.88}><Lotus/></group>
 </group>)}
 <Box size={[5.12,5.14,.42]} position={[0,.10,.27]}><Cedar m={m} tint="#805c3c"/></Box>
 <Box size={[3.95,4.22,.14]} position={[0,-.14,.51]}><meshPhysicalMaterial color="#76512b" roughness={.45} metalness={.24} bumpMap={m.stone} bumpScale={.09}/></Box>
 {[-1,1].map(s=><group key={s} position={[s*2.15,.05,.80]}>
   <Box size={[.38,4.78,.76]} radius={.055}><Cedar m={m}/></Box>
   {[2.25,-2.24].map(y=><Box key={y} size={[.58,.22,.93]} position={[0,y,0]}><Cedar m={m}/></Box>)}
   <Box size={[.073,4.25,.04]} position={[-s*.16,0,.43]}><Brass/></Box>
   <group position={[-s*.53,1.77,.44]} rotation={[0,0,s*.60]}><Meander width={.96} height={.61}/></group>
 </group>)}
 <Box size={[5.18,.34,1.02]} position={[0,2.42,.70]}><Cedar m={m}/></Box>
 <Box size={[4.71,.19,1.05]} position={[0,2.18,.76]}><Brass dark/></Box>
 <Tube points={Array.from({length:25},(_,i)=>[-2.65*Math.cos(i*Math.PI/24),2.22+1.23*Math.sin(i*Math.PI/24),.83] as Pos)} r={.17}><Cedar m={m}/></Tube>
 <Tube points={Array.from({length:25},(_,i)=>[-2.45*Math.cos(i*Math.PI/24),2.23+1.08*Math.sin(i*Math.PI/24),1.00] as Pos)} r={.037}><Brass/></Tube>
 <group position={[0,2.88,.97]} scale={.77}><Wheel/></group>
 <Box size={[4.65,.24,1.56]} position={[0,-1.92,.82]}><Marble m={m} color="#7a736b"/></Box>
 <Box size={[4.34,.19,1.37]} position={[0,-1.67,.83]}><Cedar m={m}/></Box>
 {/* Buddha kept small in the broad recess, as in the approved concept. */}
 <group position={[0,-1.54,.88]} scale={.83}><Buddha/></group>
 <pointLight position={[0,.85,1.1]} intensity={6.0} color="#ffca72" distance={5.5} decay={2}/>
 {/* Traditional altar rail with inset carved jade panels and posts. */}
 <group position={[0,-2.22,1.78]}>
  <Box size={[5.15,.14,.27]} position={[0,-.06,0]}><Cedar m={m}/></Box>
  <Box size={[5.15,.15,.27]} position={[0,.53,0]}><Cedar m={m}/></Box>
  {[-2.50,-.83,.83,2.50].map(x=><group key={x}><Box size={[.16,.83,.26]} position={[x,.22,0]}><Cedar m={m}/></Box><mesh position={[x,.68,0]}><sphereGeometry args={[.13,18,14]}/><Brass dark/></mesh></group>)}
  {[-1.65,0,1.65].map(x=><group key={x} position={[x,.23,.055]}><JadeCartouche m={m} w={1.31} h={.34}/></group>)}
 </group>
 <Box size={[7.65,.32,2.54]} position={[0,-2.99,1.05]}><Marble m={m} color="#74706b"/></Box>
 <Box size={[7.27,.30,2.04]} position={[0,-2.68,.78]}><Marble m={m} color="#888178"/></Box>
 <Box size={[6.85,.29,1.56]} position={[0,-2.38,.56]}><Marble m={m} color="#9d9488"/></Box>
 </group>;}
// The altar is a genuine recessed chamber behind the main colonnade.
// Its floor continues from the pavilion, with side jambs and roof depth.
function RecessedShrine({m,p}:{m:Mats;p:Palette}){
 const depth=5.45,back=-depth,floorLength=depth+.40,floorCenter=-floorLength/2-.11;
 return <group name="Recessed altar chamber with uninterrupted floor depth">
  <Box size={[9.52,.31,floorLength]} position={[0,-3.365,floorCenter]} radius={.035}><Marble m={m} color="#75808a"/></Box>
  <mesh position={[0,-3.2,floorCenter]} rotation={[-Math.PI/2,0,0]} receiveShadow raycast={()=>null}>
   <planeGeometry args={[9.48,floorLength]}/><FloorFinish m={m}/>
  </mesh>
  {[-1,1].map(side=><group key={side} position={[side*4.68,0,-depth/2]}>
   <Box size={[.38,6.65,depth+.33]} position={[0,.12,0]} radius={.04}><Cedar m={m} tint="#987c65"/></Box>
   <Box size={[.075,4.62,depth-.76]} position={[-side*.23,-.16,0]}><Marble m={m} color="#928d84"/></Box>
   {[0,1,2].map(j=><group key={j} position={[-side*.28,0,-depth*.34+j*depth*.34]}>
    <Box size={[.27,5.75,.28]} position={[0,.02,0]}><Cedar m={m}/></Box>
    <Box size={[.39,.18,.44]} position={[0,-2.77,0]}><Cedar m={m}/></Box>
    <Box size={[.36,.18,.42]} position={[0,2.77,0]}><Cedar m={m}/></Box>
   </group>)}
   {[-2.58,2.53].map(y=><Box key={y} size={[.44,.15,depth+.11]} position={[-side*.08,y,0]}><Cedar m={m}/></Box>)}
  </group>)}
  <Box size={[9.55,.29,depth+.36]} position={[0,3.54,-depth/2]}><Cedar m={m} tint="#a58d74"/></Box>
  {Array.from({length:6},(_,j)=><Box key={j} size={[.26,.23,depth+.2]} position={[(j-2.5)*1.48,3.28,-depth/2]}><Cedar m={m}/></Box>)}
  <Box size={[9.55,.28,.45]} position={[0,3.32,-depth+.05]}><Cedar m={m}/></Box>
  <Box size={[9.50,6.65,.35]} position={[0,.11,back-.28]}><Cedar m={m} tint="#8c735e"/></Box>
  {/* Uniform scale around the floor contact, not a distorted statue. This
      keeps the deeper shrine's arch and wheel visible beneath the roof. */}
  <group position={[0,-3.2,back+.03]} scale={.86}><group position={[0,3.2,0]}><Shrine m={m} p={p}/></group></group>
 </group>;
}
function WindowFrame({m,w=5.8,h=5.1}:{m:Mats;w?:number;h?:number}){return <group>
  {[-1,1].map(s=><Box key={s} size={[.37,h+.49,.36]} position={[s*(w/2+.19),0,.05]}><Cedar m={m}/></Box>)}
  {[-1,1].map(s=><Box key={s} size={[w+.77,.37,.38]} position={[0,s*(h/2+.17),.06]}><Cedar m={m}/></Box>)}
  <Lattice m={m} width={w} height={h}/>
  {[-1,1].flatMap(s=>[-1,1].map(t=><group key={s+":"+t} position={[s*(w/2-.28),t*(h/2-.29),.14]} rotation={[0,0,(t>0?Math.PI:0)]}><Meander width={.48} height={.46}/></group>))}
  <Box size={[w+.64,.24,.62]} position={[0,-h/2-.41,0]}><Cedar m={m}/></Box>
  <Box size={[w+.53,.55,.37]} position={[0,-h/2-.79,.08]}><Cedar m={m}/></Box>
  {[-1.8,0,1.8].map(x=><Box key={x} size={[1.46,.39,.12]} radius={.035} position={[x,-h/2-.79,.30]}><Cedar m={m} tint="#bd9b7c"/></Box>)}
 </group>;}
function ThickColumn({m,x,z=0}:{m:Mats;x:number;z?:number}){
 return <group position={[x,-3.2,z]}>
 <Box size={[1.67,.20,1.67]} radius={.11} position={[0,.10,0]}><Marble m={m} color="#b7ad9c"/></Box>
 <mesh position={[0,.35,0]}><cylinderGeometry args={[.73,.79,.34,64]}/><Marble m={m} color="#c6bca9"/></mesh>
 <mesh position={[0,.64,0]} scale={[.82,.38,.82]}><sphereGeometry args={[1,40,28]}/><Marble m={m} color="#b8ad99"/></mesh>
 {Array.from({length:12},(_,i)=><group key={i} rotation={[0,i*tau/12,0]}><group position={[0,.37,.76]} scale={.60}><CarvedStonePetal m={m}/></group></group>)}
 <mesh position={[0,.98,0]}><cylinderGeometry args={[.76,.81,.19,56]}/><Jade m={m}/></mesh>
 <mesh position={[0,1.10,0]}><cylinderGeometry args={[.68,.75,.10,56]}/><Brass dark/></mesh>
 <mesh position={[0,4.35,0]} castShadow receiveShadow><cylinderGeometry args={[.53,.67,6.44,64]}/><meshPhysicalMaterial color="#d6b69b" map={m.woodV} bumpMap={m.woodV} bumpScale={.05} roughness={.24} metalness={.06} clearcoat={.78}/></mesh>
 <mesh position={[0,7.53,0]}><cylinderGeometry args={[.73,.55,.20,56]}/><Brass dark/></mesh>
 {[[1.31,.24,1.31,7.70],[1.68,.24,1.48,7.91],[1.90,.26,1.65,8.15]].map(([w,h,d,y])=><Box key={y} size={[w,h,d]} position={[0,y,0]}><Cedar m={m}/></Box>)}
 {[-1,1].map(s=><group key={s} position={[s*.56,7.72,.60]}><Meander width={.44} height={.46}/></group>)}
 </group>;
}
function Bracket({m}:{m:Mats}){return <group>{[[1.34,.38,.60],[1.06,.32,.72],[.78,.26,.88]].map(([w,h,d],i)=><Box key={i} size={[w,h,d]} position={[0,-i*.25,i*.13]}><Cedar m={m}/></Box>)}<group position={[0,-.2,.39]}><Meander width={.57} height={.49}/></group></group>;}
// Physical mitered roof: adjacent rotated roof strips meet edge-to-edge.
function MiteredSoffit({m}:{m:Mats}){
 const geom=useMemo(()=>{const c=new T.Shape();c.moveTo(-15.95,-.5);c.lineTo(15.95,-.5);c.lineTo(9.25,6.20);c.lineTo(-9.25,6.20);c.closePath();return new T.ExtrudeGeometry(c,{depth:.28,bevelEnabled:false,steps:1});},[]);
 React.useEffect(()=>()=>geom.dispose(),[geom]);
 return <group><mesh geometry={geom} position={[0,5.51,0]} rotation={[Math.PI/2,0,0]} castShadow receiveShadow><meshStandardMaterial color="#a18368" map={m.wood} roughness={.62}/></mesh>
 <Box size={[17.40,.33,.51]} position={[0,5.08,5.80]}><Cedar m={m}/></Box>
 {Array.from({length:15},(_,j)=>{const x=(j-7)*2.02,len=Math.min(6.46,15.10-Math.abs(x));return <Box key={j} size={[.27,.37,len]} position={[x,5.07,-.32+len/2]}><Cedar m={m} tint="#ac8767"/></Box>;})}
 {[-9.25,-4.75,4.75,9.25].map(x=>{const len=Math.min(5.0,14.4-Math.abs(x));return <group key={x} position={[x,4.60,len/2]}><Box size={[.65,.53,len]}><Cedar m={m}/></Box><group position={[0,-.35,len/2-.48]} rotation={[0,Math.PI/2,0]}><Bracket m={m}/></group></group>;})}
 </group>;
}
function CornerStructure({m,angle}:{m:Mats;angle:number}){
 return <>{[-1,1].flatMap(sx=>[-1,1].map(sz=>{const x=sx*14.85,z=sz*14.85,near=22.11*(Math.sin(angle)*sx+Math.cos(angle)*sz)>16.0;return <group key={sx+":"+sz} visible={!near}><ThickColumn m={m} x={x} z={z}/>
 <Box size={[1.40,.28,1.40]} position={[sx*15.0,-3.06,sz*15.0]}><Marble m={m}/></Box>
 {[[.50,4.33,1.25],[.21,4.09,1.55],[.27,4.73,1.68],[.20,4.99,1.78]].map(([h,y,w])=><Box key={y} size={[w,h,w]} position={[sx*15.18,y,sz*15.18]}><Cedar m={m}/></Box>)}</group>;}))}</>;
}

function Wall({turn,angle,m,p}:{turn:number;angle:number;m:Mats;p:Palette}){
 const shrine=turn===0||turn===2;
 return <group rotation={[0,turn*Math.PI/2,0]} visible={-22.11*Math.cos(angle-turn*Math.PI/2)<15.1}>
  <group position={[0,0,-15.45]} name={shrine?"Temple altar wall":"Temple lateral open gallery"}>
   <Box size={[29.76,.25,1.25]} position={[0,-3.08,.02]} radius={.07}><Marble m={m}/></Box>
   {[-4.75,4.75].map(x=><ThickColumn m={m} x={x} key={x}/>)}
   {[-9.65,9.65].map(x=><group key={x} position={[x,.14,.78]}><WindowFrame m={m} w={7.85} h={5.85}/></group>)}
   {[[29.12,.50,1.25,4.33],[28.82,.21,1.55,4.09],[28.69,.27,1.68,4.73],[28.59,.20,1.78,4.99]].map(([w,h,d,y])=><Box key={y} size={[w,h,d]} position={[0,y,.27]}><Cedar m={m}/></Box>)}
   {[-9.65,-4.75,4.75,9.65].map(x=><group key={x} position={[x,3.91,.65]}><Bracket m={m}/></group>)}
   <MiteredSoffit m={m}/>
   <group name="Extended cedar upper wall">
    <Box size={[29.8,4.1,.78]} position={[0,7.23,-.15]}><Cedar m={m} tint="#9b7559"/></Box>
    <Box size={[29.9,.26,1.10]} position={[0,5.35,.20]}><Cedar m={m}/></Box>
    {[-12,-8,-4,0,4,8,12].map(x=><Box key={x} size={[.27,3.7,.26]} position={[x,7.25,.34]}><Cedar m={m} tint="#634733"/></Box>)}
   </group>
   {shrine?<RecessedShrine m={m} p={p}/>:<group>
     <group position={[0,.18,.7]}><WindowFrame m={m} w={8.0} h={5.9}/></group>
     <group position={[0,-3.16,2.31]} scale={1.45}><Bench m={m}/></group>
   </group>}
   {[-7.5,7.5].map(x=><group key={x} position={[x,2.46,2.0]} scale={.78}><Lantern/></group>)}
   {shrine&&[-6.60,6.60].map((x,i)=><group key={x} position={[x,-3.02,1.65]} scale={1.16}><Vase m={m} dark={i===0}/></group>)}
   {[-11.3,11.3].map(x=><group key={x} position={[x,-2.80,-.5]}><Box size={[2.20,.43,1.74]} position={[0,-.21,0]}><Marble m={m}/></Box><group scale={.97}><Bamboo m={m}/></group></group>)}
  </group>
 </group>;
}
function CurvedLeg({m,mirror=false}:{m:Mats;mirror?:boolean}){
 const geom=useMemo(()=>{let sh=new T.Shape();sh.moveTo(-.1,0);sh.lineTo(1.02,0);sh.lineTo(1.02,.16);sh.bezierCurveTo(.78,.28,.66,.48,.68,.76);sh.bezierCurveTo(.71,1.00,1.0,1.17,1.08,1.45);sh.lineTo(1.08,1.66);sh.lineTo(-.05,1.66);sh.bezierCurveTo(.12,1.40,.12,1.24,-.01,1.11);sh.bezierCurveTo(-.35,.86,-.27,.46,-.20,.25);sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.91,bevelEnabled:true,bevelThickness:.13,bevelSize:.10,bevelSegments:4,steps:1,curveSegments:22})},[]);
 React.useEffect(()=>()=>geom.dispose(),[geom]);return <group scale={[mirror?-1:1,1,1]}><mesh geometry={geom} castShadow receiveShadow><Cedar m={m}/></mesh><Tube points={[[.10,.27,1.06],[.30,.50,1.06],[.22,.76,1.06],[.10,.94,1.06],[.26,1.10,1.06],[.52,.98,1.06]]} r={.047}><Brass dark/></Tube></group>;
}
function TempleTable({m,three}:{m:Mats;three:boolean}){
 const size=three?13.5:14.15;
 return <group name="Hand-carved traditional altar table">
  <Box size={[size,.42,size]} position={[0,-1.21,0]} radius={.22}><Cedar m={m} tint="#d4ae88"/></Box>
  <Box size={[size-.20,.15,size-.20]} position={[0,-1.47,0]} radius={.10}><Cedar m={m} tint="#b98f68"/></Box>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
   <mesh position={[0,-1.12,size/2+.01]}><boxGeometry args={[size-.50,.032,.024]}/><Brass dark/></mesh>
   <Box size={[size-1.42,.97,.31]} position={[0,-1.97,size/2-.66]} radius={.12}><Cedar m={m} tint="#b38b63"/></Box>
   <Box size={[size-1.82,.70,.14]} position={[0,-1.96,size/2-.46]} radius={.07}><Cedar m={m} tint="#876343"/></Box>
   <Box size={[size-1.72,.09,.19]} position={[0,-1.52,size/2-.45]}><Brass dark/></Box>
   <Box size={[size-1.88,.075,.16]} position={[0,-2.41,size/2-.48]}><Brass dark/></Box>
   <group position={[0,-2.30,size/2-.35]} scale={.74}><Lotus/></group>
   {[-1,1].map(s=><group key={s}>
     <group position={[s*3.87,-1.95,size/2-.34]}><JadeCartouche m={m} w={2.25} h={.52}/></group>
     <group position={[s*5.45,-1.95,size/2-.35]}><Meander width={.67} height={.66}/></group>
     <Tube points={[[s*.65,-2.13,size/2-.32],[s*1.27,-1.82,size/2-.32],[s*2.13,-1.79,size/2-.32],[s*2.57,-1.98,size/2-.32],[s*2.31,-2.18,size/2-.32],[s*2.03,-2.11,size/2-.32]]} r={.055}><Brass/></Tube>
     <Tube points={[[s*1.10,-2.24,size/2-.33],[s*1.64,-2.29,size/2-.33],[s*2.13,-2.19,size/2-.33]]} r={.034}><Brass dark/></Tube>
   </group>)}
   <Box size={[size-2.40,.31,.60]} position={[0,-2.92,size/2-1.20]} radius={.10}><Cedar m={m}/></Box>
   <group position={[0,-2.91,size/2-.86]}><JadeCartouche m={m} w={1.75} h={.22}/></group>
  </group>)}
  {[-1,1].flatMap(x=>[-1,1].map(z=><group key={x+":"+z} position={[x*(size/2-1.05)-.36,-3.07,z*(size/2-1.1)-.50]} rotation={[0,z<0?Math.PI:0,0]}>
    <CurvedLeg m={m} mirror={x===-1}/><Box size={[1.50,.24,1.50]} position={[.35,.03,.43]} radius={.10}><Cedar m={m}/></Box>
  </group>))}
  <Box size={[three?10.9:12.20,.35,three?10.9:12.20]} position={[0,three?-.83:-.96,0]} radius={.07}><Cedar m={m} tint="#a08562"/></Box>
 </group>;
}
// Real fixed world-space mountain relief: no repeated photographs on window planes.
function hsh(x:number,z:number){const n=Math.sin(x*127.1+z*311.7+19.3)*43758.5453123;return n-Math.floor(n);}
function ns(x:number,z:number){const ix=Math.floor(x),iz=Math.floor(z),f=x-ix,g=z-iz,u=f*f*(3-2*f),v=g*g*(3-2*g);return T.MathUtils.lerp(T.MathUtils.lerp(hsh(ix,iz),hsh(ix+1,iz),u),T.MathUtils.lerp(hsh(ix,iz+1),hsh(ix+1,iz+1),u),v);}
function fb(x:number,z:number){return ns(x,z)*.56+ns(x*2.08+32,z*2.08-17)*.28+ns(x*4.12-16,z*4.12+9)*.11+ns(x*8.15+90,z*8.15+28)*.05;}
function mountainousHeight(x:number,z:number){
 const r=Math.hypot(x,z),a=Math.atan2(x,z),broad=fb(x*.067,z*.067),narrow=fb(x*.22-7,z*.22+9);
 const rise=Math.min(1,Math.max(0,(r-23.4)/6.7));
 const ridges=[{c:34+4*Math.sin(a*3+1.3)+1.4*Math.cos(a*7),w:7.2,h:10.1+6*broad},{c:48+5*Math.sin(a*4-.15)+2.4*Math.cos(a*8),w:8.6,h:14.1+6*broad},{c:61+3.1*Math.sin(a*5+2.6),w:10,h:18.2+6*broad}];
 const peak=Math.max(...ridges.map(q=>q.h*Math.exp(-Math.pow((r-q.c)/q.w,2))));
 return -20.4-.42*(r-23.35)+rise*(peak+(narrow-.52)*4+(Math.abs(ns(x*.095+13,z*.095-11)-.5)-.24)*2.1);
}
function terrainAtmosphere(shader:T.WebGLProgramParametersWithUniforms){
 shader.vertexShader="varying vec3 terrainWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nterrainWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
 shader.fragmentShader="varying vec3 terrainWorld;\n"+shader.fragmentShader.replace("#include <opaque_fragment>", `
 float d=length(cameraPosition-terrainWorld);
 float lum=dot(outgoingLight,vec3(.2126,.7152,.0722));
 vec3 blueStone=vec3(lum*.48,lum*.76,lum*1.12);
 outgoingLight=mix(outgoingLight,blueStone,.94);
 // Lower valleys retain more pale cool mist; high ridges are clearer.
 float valley=1.-smoothstep(-28.,-12.,terrainWorld.y);
 float distant=smoothstep(38.,88.,d);
 float veil=clamp(.10+.26*valley+.32*distant,0.,.70);
 outgoingLight=mix(outgoingLight,vec3(.25,.42,.59),veil);
 #include <opaque_fragment>
 `);
}
function MountainGeometry(){
 const texSource=useLoader(T.TextureLoader,"/backgrounds/yin-forest-terrain.jpg");
 const texture=useMemo(()=>{let t=texSource.clone();t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return t},[texSource]);
 const geom=useMemo(()=>{
  const angular=288,radial=72,r0=23.35,r1=65.0,pos:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[];
  const base=new T.Color("#9eafbf"),dark=new T.Color("#56718b"),bright=new T.Color("#ced4db");
  for(let i=0;i<=radial;i++)for(let j=0;j<=angular;j++){
   const r=r0+(r1-r0)*i/radial,a=j*tau/angular,x=r*Math.sin(a),z=r*Math.cos(a),y=mountainousHeight(x,z);
   pos.push(x,y,z);uv.push(x/8.5,z/8.5);const v=fb(x*.13,z*.13),c=base.clone().lerp(v>.5?bright:dark,Math.abs(v-.5)*1.1);c.lerp(new T.Color("#a3b8c9"),T.MathUtils.smoothstep(r,43,65)*.3);colors.push(c.r,c.g,c.b);
   if(i<radial&&j<angular){const a0=i*(angular+1)+j,b0=a0+angular+1;indices.push(a0,b0,a0+1,b0,b0+1,a0+1);}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
 },[]);
 React.useEffect(()=>()=>{geom.dispose();texture.dispose()},[geom,texture]);
 return <group name="Continuous modeled landscape and forest, not photographic window panels">
 <mesh geometry={geom} raycast={()=>null}><meshStandardMaterial map={texture} vertexColors roughness={.96} metalness={0} envMapIntensity={.15} onBeforeCompile={terrainAtmosphere}/></mesh>
 </group>;
}
function NaturalSky(){return <mesh name="Natural blue sky dome with high thin clouds" renderOrder={-100} raycast={()=>null}><sphereGeometry args={[58,64,40]}/><shaderMaterial side={T.BackSide} depthWrite={false} depthTest={false} vertexShader={'varying vec3 worldD;void main(){worldD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'}
 fragmentShader={`
 varying vec3 worldD;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
 float fbm(vec2 p){float f=0.,a=.5;for(int i=0;i<5;i++){f+=a*noise(p);p=p*2.06+vec2(11.2,7.3);a*=.5;}return f;}
 void main(){vec3 d=normalize(worldD);float h=clamp((d.y+.32)*1.25,0.,1.);vec3 c=mix(vec3(.34,.61,.85),vec3(.065,.24,.63),smoothstep(.0,.85,h));vec2 p=d.xz/(max(.05,h)+.44);p=vec2(p.x*3.1,p.y*8.4);float n=fbm(p+vec2(fbm(p*.56)*1.9,fbm(p*.67+12.)*.8));float cirrus=smoothstep(.58,.77,n)*smoothstep(.03,.16,h)*(1.-smoothstep(.57,.94,h));c=mix(c,vec3(.90,.94,.97),cirrus*.72);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}/></mesh>;}
function Panorama(){return <><NaturalSky/><MountainGeometry/></>;}
// Temple's outer cedar gallery closes the open sky in every orientation.
// Keep the modeled mountain relief, original shrine and board unchanged.
function YinLandscapeEnclosure({m,angle}:{m:Mats;angle:number}){
 return <group name="Enclosed traditional timber gallery beyond the temple windows">
  <mesh position={[0,-24,0]} rotation={[-Math.PI/2,0,0]} receiveShadow raycast={()=>null}><planeGeometry args={[114,114]}/><meshStandardMaterial color="#777d80" roughness={.95}/></mesh>
  {[0,1,2,3].map(turn=><group key={turn} rotation={[0,turn*Math.PI/2,0]}>
   <mesh position={[0,7,-54]} raycast={()=>null}><boxGeometry args={[109,63,.9]}/><meshStandardMaterial color="#a18a70" map={m.wood} roughness={.78}/></mesh>
   <mesh position={[0,5.2,-53.44]} raycast={()=>null}><boxGeometry args={[108,.48,.65]}/><meshStandardMaterial color="#6e5442" map={m.wood} roughness={.69}/></mesh>
   {Array.from({length:11},(_,i)=><mesh key={i} position={[(i-5)*10,5,-53.3]} raycast={()=>null}><boxGeometry args={[.68,25,.75]}/><meshStandardMaterial color="#624337" map={m.wood} roughness={.7}/></mesh>)}
  </group>)}
  {/* A second recessed gallery answers the open lattice bays; the distant
      mountain geometry remains behind this real timber-and-stone architecture. */}
  {[0,1,2,3].map(turn=><group key={turn} rotation={[0,turn*Math.PI/2,0]} visible={-22.11*Math.cos(angle-turn*Math.PI/2)<15.1}>
   <mesh position={[0,.5,-23.8]} raycast={()=>null}><boxGeometry args={[48,13,.48]}/><meshStandardMaterial color="#b4a18b" roughness={.86}/></mesh>
   <mesh position={[0,-4.75,-23.48]} raycast={()=>null}><boxGeometry args={[48,2.4,.60]}/><meshStandardMaterial color="#82766a" map={m.stone} roughness={.83}/></mesh>
   <mesh position={[0,4.7,-23.45]} raycast={()=>null}><boxGeometry args={[48,.45,.65]}/><meshStandardMaterial color="#72513d" map={m.wood} roughness={.68}/></mesh>
   {Array.from({length:9},(_,i)=><group key={i} position={[(i-4)*5.5,.3,-23.35]}>
    <mesh raycast={()=>null}><boxGeometry args={[.45,8.5,.67]}/><meshStandardMaterial color="#78543e" map={m.wood} roughness={.72}/></mesh>
    <mesh position={[0,4.15,.12]} raycast={()=>null}><boxGeometry args={[.85,.36,.83]}/><meshStandardMaterial color="#624433" map={m.wood} roughness={.65}/></mesh>
   </group>)}
  </group>)}
  <MountainGeometry/>
 </group>;
}

// Floor-only cool sky glaze; board/piece materials keep the existing shader.
function FloorFinish({m}:{m:Mats}){
 return <meshPhysicalMaterial color="#84919f" roughness={.105} clearcoat={.91} clearcoatRoughness={.045} metalness={.09} envMapIntensity={.71}
  customProgramCacheKey={()=>"yin-floor-blue-sky-polished-v6"}
  onBeforeCompile={shader=>{
   reflectLattice(shader);
   shader.uniforms.floorStone={value:m.stone};
   shader.vertexShader="varying vec2 floorP;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nfloorP=position.xy;");
   shader.fragmentShader="varying vec2 floorP;uniform sampler2D floorStone;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    vec2 g=floorP/vec2(2.45,2.45);
    vec2 d=min(fract(g),1.-fract(g));
    float edge=min(d.x,d.y);
    float seam=smoothstep(.006,.014,edge);
    vec2 cell=floor(g);
    float variation=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
    vec2 uv=fract(g)*.72+.12+vec2(.065*variation);
    float lum=dot(texture2D(floorStone,uv).rgb,vec3(.2126,.7152,.0722));
    float fine=dot(texture2D(floorStone,fract(uv*3.1)).rgb,vec3(.2126,.7152,.0722));
    float bevel=smoothstep(.014,.028,edge)-smoothstep(.028,.045,edge);
    diffuseColor.rgb*=(.40+.60*seam)*(.42+.64*lum+.23*fine+.09*variation)+.055*bevel;
   `);
   shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
    float skyWash=clamp(.10+.30*pane*(.45+.55*bars)+.09*smoothstep(.05,.70,ray.y),0.,.55);
    outgoingLight=mix(outgoingLight,outgoingLight*vec3(.71,.91,1.23),skyWash);
    outgoingLight+=vec3(.018,.049,.10)*pane*(.35+.65*bars);
    #include <opaque_fragment>
   `);
  }}/>;
}
export default function YinYangRoom({angle,children,three=false}:{angle:number;children:React.ReactNode;three?:boolean}){
 const p={...monochrome,trim:"#c2a05c",floor:"#84919f"};
 const [woodSource,stoneSource]=useLoader(T.TextureLoader,["/backgrounds/yin-cedar-grain.jpg","/backgrounds/yin-gray-stone.jpg"]);
 const m=useMemo(()=>{const wood=woodSource.clone();wood.colorSpace=T.SRGBColorSpace;wood.anisotropy=8;wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.needsUpdate=true;const woodV=wood.clone();woodV.center.set(.5,.5);woodV.rotation=Math.PI/2;woodV.needsUpdate=true;const stone=neutralTexture(stoneSource);return {wood,woodV,stone}},[woodSource,stoneSource]);
 React.useEffect(()=>()=>{m.wood.dispose();m.woodV.dispose();m.stone.dispose()},[m]);
 return <><BoardCamera angle={angle} scale={three?THREE_CAMERA_SCALE:.95} showTableRim frameDrop={three?THREE_FRAME_DROP:roundTableFrameDrop}/>
 <Environment frames={1} resolution={256}>{[0,1,2,3].map(turn=><group key={turn} rotation={[0,turn*Math.PI/2,0]}>{[-9.0,9.0].map(x=><Lightformer key={x} position={[x,1.8,-15.0]} scale={[5.4,5.9,1]} color="#d0e7f4" intensity={.90}/>)}</group>)}<Lightformer position={[0,9,0]} rotation={[Math.PI/2,0,0]} scale={12} color="#ffdfb6" intensity={.82}/></Environment>
 <hemisphereLight args={["#ebf2fa","#88694f",1.20]}/><directionalLight position={[4,10,6]} intensity={1.65} color="#fff0d6" castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-bias={-.0002}/><directionalLight position={[-10,7,-4]} intensity={.61} color="#c3d9f3"/><ambientLight intensity={.24}/>
 <color attach="background" args={["#a18a70"]}/><YinLandscapeEnclosure m={m} angle={angle}/>{[0,1,2,3].map(turn=><Wall key={turn} turn={turn} angle={angle} m={m} p={p}/>)}

  <CornerStructure m={m} angle={angle}/>
  {[-1,1].flatMap(sx=>[-1,1].map(sz=>{
    const near=22.11*(Math.sin(angle)*sx+Math.cos(angle)*sz)>11.5;
    return <group key={sx+":"+sz} visible={!near}><ThickColumn m={m} x={sx*8.9} z={sz*11.8}/></group>;
  }))}
  <Box size={[31.12,.31,31.12]} position={[0,-3.365,0]} radius={.05}><Marble m={m} color="#817b70"/></Box>
  <mesh position={[0,-3.2,0]} rotation={[-Math.PI/2,0,0]} receiveShadow raycast={()=>null}><planeGeometry args={[31.12,31.12]}/><FloorFinish m={m}/></mesh>

 <TempleTable m={m} three={three}/><group scale={[classicBoardScale,1,classicBoardScale]}>{!three&&<YinFrame p={p}/>} {children}</group></>;
}
