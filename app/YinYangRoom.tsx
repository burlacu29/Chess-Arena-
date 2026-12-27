"use client";
import React,{useMemo} from "react";
import * as T from "three";
import {useLoader} from "@react-three/fiber";
import {Environment,Lightformer,RoundedBox} from "@react-three/drei";
import BoardCamera from "./BoardCamera";
import {THREE_CAMERA_SCALE,THREE_FRAME_DROP} from "./ThreeBoardLayout";
import {RoundTableBody} from "./RoundTableBody";
import {classicBoardScale,roundTableFrameDrop,roundTableSurfaceRadius,roundTableScale} from "./RoundTable";

type Palette={wall:string;wood:string;trim:string;accent:string;light:string;shade:string;ceramic:string;dark:string;ivory:string;floor:string;};
const monochrome:Palette={wall:"#9aaabd",wood:"#353535",trim:"#d0d0d0",accent:"#a2a2a2",light:"#ffffff",shade:"#e2e2e2",ceramic:"#f3f3f3",dark:"#0b0b0b",ivory:"#f2f2f2",floor:"#bcbcbc"};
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
function Bar({a,b,width=.105,depth=.12,color}:{a:[number,number];b:[number,number];width?:number;depth?:number;color:string}){
 const dx=b[0]-a[0],dy=b[1]-a[1];
 return <mesh position={[(a[0]+b[0])/2,(a[1]+b[1])/2,0]} rotation={[0,0,Math.atan2(dy,dx)]}>
  <boxGeometry args={[Math.hypot(dx,dy),width,depth]}/><meshStandardMaterial color={color} roughness={.45}/>
 </mesh>
}
function Lattice({p,variant}:{p:Palette;variant:number}){
 return <group>
  <RoundedBox args={[5.0,8.65,.18]} radius={.07}><meshStandardMaterial color="#e2eff8" emissive="#a6d8ff" emissiveIntensity={.28} roughness={.61}/></RoundedBox>
  {[-2.35,2.35].map(x=><mesh key={x} position={[x,0,.16]}><boxGeometry args={[.21,8.62,.24]}/><meshStandardMaterial color={p.wood}/></mesh>)}
  {[-4.22,4.22].map(y=><mesh key={y} position={[0,y,.16]}><boxGeometry args={[4.7,.21,.24]}/><meshStandardMaterial color={p.wood}/></mesh>)}
  <group position={[0,0,.15]}>
    {[-1.58,0,1.58].map(x=><Bar key={x} a={[x,-4.05]} b={[x,4.05]} color={p.wood}/>)}
    {[-3.0,-1.,1.,3.].map(y=><group key={y}>
      <Bar a={[-2.23,y]} b={[2.23,y]} color={p.wood}/>
      {[-1.58,0,1.58].map((x,i)=><group key={i}>
        <Bar a={[x-.53,y]} b={[x,y+.56]} color={p.wood}/>
        <Bar a={[x,y+.56]} b={[x+.53,y]} color={p.wood}/>
        <Bar a={[x+.53,y]} b={[x,y-.56]} color={p.wood}/>
        <Bar a={[x,y-.56]} b={[x-.53,y]} color={p.wood}/>
      </group>)}
    </group>)}
  </group>
 </group>
}
function Lantern({p,variant}:{p:Palette;variant:number}){
 const profile=useMemo(()=>[[.14,-1.16],[.58,-1.0],[.85,-.60],[.99,0],[.84,.62],[.57,1.02],[.13,1.19]].map(([r,y])=>new T.Vector2(r,y)),[]);
 const ribs=useMemo(()=>Array.from({length:10},(_,i)=>new T.TubeGeometry(new T.CatmullRomCurve3(profile.map(q=>new T.Vector3((q.x+.025)*Math.cos(i*tau/10),q.y,(q.x+.025)*Math.sin(i*tau/10)))),28,.023,6,false)),[profile]);
 return <group>
  <mesh><latheGeometry args={[profile,64]}/><meshPhysicalMaterial color={p.shade} emissive={variant===2?"#e23b14":p.light} emissiveIntensity={variant===2?.62:.35} roughness={.73} clearcoat={.18}/></mesh>
  {ribs.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color={p.trim} metalness={.42} roughness={.3}/></mesh>)}
  {[-1.09,1.13].map(y=><mesh key={y} position={[0,y,0]}><cylinderGeometry args={[.42,.42,.13,32]}/><meshStandardMaterial color={p.wood}/></mesh>)}
  <mesh position={[0,1.98,0]}><cylinderGeometry args={[.028,.028,1.6,8]}/><meshStandardMaterial color={p.trim}/></mesh>
  <mesh position={[0,-1.5,0]}><cylinderGeometry args={[.054,.13,.65,12]}/><meshStandardMaterial color={p.trim}/></mesh>
  <pointLight color={p.light} intensity={24} distance={13} decay={2}/>
 </group>
}
// The moon window is on the west wall. Its broad sky reflection wraps
// around curved surfaces while the narrower highlight follows the viewer.
export const yinWindowGlaze = `
  vec3 windowNormal=inverseTransformDirection(normal,viewMatrix);
  vec3 windowRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float daylight=smoothstep(-.45,.85,-windowNormal.x);
  float glint=smoothstep(.25,.95,-windowRay.x)*(1.-smoothstep(.42,.91,abs(windowRay.y)));
  outgoingLight*=mix(vec3(1.),vec3(.39,.75,1.),daylight*.85);
  outgoingLight+=vec3(.048,.29,.64)*(glint+.24*daylight);
`;
function glazeFurniture(shader:T.WebGLProgramParametersWithUniforms){
 shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",yinWindowGlaze+"\n#include <opaque_fragment>");
}
const porcelainFinish={color:"#f4f1ed",roughness:.085,metalness:.09,clearcoat:1,clearcoatRoughness:.025,onBeforeCompile:glazeFurniture};
function Vase({p,variant}:{p:Palette;variant:number}){
 const profile=useMemo(()=>[[.30,0],[.60,.07],[.67,.24],[.79,.65],[.82,1.02],[.69,1.38],[.41,1.65],[.27,1.92],[.29,2.35],[.43,2.47],[.42,2.58],[.28,2.58],[.25,2.47]].map(([r,y])=>new T.Vector2(r,y)),[]);
 return <group scale={[1.18,1.08,1.18]}>
  <mesh><latheGeometry args={[profile,96]}/><meshPhysicalMaterial {...porcelainFinish}/></mesh>
  {[.15,.32,1.48,2.39].map((y,i)=><mesh key={i} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[[.65,.7,.61,.36][i],.025,8,64]}/><meshStandardMaterial onBeforeCompile={glazeFurniture} color={variant===3?"#345a65":p.trim} metalness={.35}/></mesh>)}
  {Array.from({length:5},(_,i)=><group key={i} rotation={[0,i*tau/5,0]}>
    <mesh position={[0,.92,.82]}><torusGeometry args={[.22,.025,7,32]}/><meshStandardMaterial onBeforeCompile={glazeFurniture} color={variant===3?"#345a65":p.trim} metalness={.3}/></mesh>
    <mesh position={[0,1.12,.76]} rotation={[0,0,Math.PI/4]}><boxGeometry args={[.17,.17,.025]}/><meshStandardMaterial onBeforeCompile={glazeFurniture} color={variant===3?"#345a65":p.trim}/></mesh>
  </group>)}
 </group>
}
function Pedestal({p,variant}:{p:Palette;variant:number}){
 return <group>
  <mesh position={[0,.017,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[4.0,3.8]}/><shaderMaterial transparent depthWrite={false} vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`} fragmentShader={`varying vec2 v;void main(){gl_FragColor=vec4(.015,.015,.015,.47*(1.-smoothstep(.20,.50,length(v-.5))));}`}/></mesh>
  <RoundedBox args={[3.1,.34,2.55]} radius={.11} position={[0,1.68,0]}><meshPhysicalMaterial {...porcelainFinish}/></RoundedBox>
  <RoundedBox args={[2.75,.28,2.2]} radius={.05} position={[0,1.46,0]}><meshPhysicalMaterial {...porcelainFinish} color="#cdd4db"/></RoundedBox>
  {[-1,1].flatMap(x=>[-1,1].map(z=><mesh key={x+":"+z} position={[x*1.06,.72,z*.78]}><boxGeometry args={[.30,1.45,.32]}/><meshPhysicalMaterial {...porcelainFinish}/></mesh>))}
  <RoundedBox args={[2.75,.16,2.1]} radius={.03} position={[0,.29,0]}><meshPhysicalMaterial {...porcelainFinish}/></RoundedBox>
  <group position={[0,1.85,0]}><Vase p={p} variant={variant}/></group>
 </group>
}
// A single lateral moon window with real recessed frame, angular glazing
// bars and a grayscale landscape visible behind the glass. It is fixed to
// its wall, so the player discovers it during the normal 360-degree orbit.
function MoonWindow({p}:{p:Palette}){
 const texture=useMemo(()=>{
  const canvas=document.createElement("canvas");canvas.width=canvas.height=1024;const c=canvas.getContext("2d")!;
  const g=c.createLinearGradient(0,0,0,1024);g.addColorStop(0,"#cbe8fb");g.addColorStop(.52,"#f4faff");g.addColorStop(1,"#aec5d3");c.fillStyle=g;c.fillRect(0,0,1024,1024);
  // Distant white sky and layered ink-gray mountain silhouettes.
  c.beginPath();c.arc(700,230,77,0,Math.PI*2);c.fillStyle="#ffffff";c.fill();
  for(let i=0;i<5;i++){
   c.beginPath();c.moveTo(0,1024);
   for(let x=0;x<=1024;x+=5){
     const y=520+i*88-92*Math.sin(x*.009+i*.73)-54*Math.sin(x*.019+i*1.78)-16*Math.sin(x*.044+i);
     c.lineTo(x,y);
   }
   c.lineTo(1024,1024);c.closePath();
   c.fillStyle=["#d9e8ef","#bdcfd9","#a5bac6","#8b9fa9","#636f78"][i];c.globalAlpha=.80;c.fill();
  }
  c.globalAlpha=1;
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
 },[]);
 React.useEffect(()=>()=>texture.dispose(),[texture]);
 return <group>
  {/* Deep circular wood/stone reveal and actual glazed opening. */}
  <mesh position={[0,0,.03]} rotation={[Math.PI/2,0,0]}>
    <cylinderGeometry args={[3.89,3.89,.32,96]}/><meshPhysicalMaterial color={p.wood} roughness={.3} clearcoat={.52}/>
  </mesh>
  <mesh position={[0,0,.22]}><circleGeometry args={[3.57,96]}/><meshBasicMaterial map={texture}/></mesh>
  <mesh position={[0,0,.245]}><circleGeometry args={[3.57,96]}/>
    <meshPhysicalMaterial color="#ffffff" transparent opacity={.075} depthWrite={false} roughness={.07} clearcoat={1}/>
  </mesh>
  <mesh position={[0,0,.29]}><torusGeometry args={[3.72,.17,12,96]}/><meshPhysicalMaterial color={p.wood} roughness={.22} clearcoat={.66}/></mesh>
  <mesh position={[0,0,.35]}><torusGeometry args={[3.53,.042,8,96]}/><meshStandardMaterial color={p.trim} roughness={.21} metalness={.42}/></mesh>
  <group position={[0,0,.34]}>
   {[-2.25,0,2.25].map(x=>{const h=Math.sqrt(3.50*3.50-x*x);return <Bar key={x} a={[x,-h]} b={[x,h]} width={.115} depth={.14} color={p.wood}/>;})}
   {[-2.1,0,2.1].map(y=>{const w=Math.sqrt(3.50*3.50-y*y);return <Bar key={y} a={[-w,y]} b={[w,y]} width={.105} depth={.14} color={p.wood}/>;})}
   <Bar a={[-.70,0]} b={[0,.70]} color={p.trim}/><Bar a={[0,.70]} b={[.70,0]} color={p.trim}/>
   <Bar a={[.70,0]} b={[0,-.70]} color={p.trim}/><Bar a={[0,-.70]} b={[-.70,0]} color={p.trim}/>
  </group>
  <pointLight position={[0,.25,1.30]} intensity={8} distance={8} color="#ffffff" decay={2}/>
 </group>
}
function Wall({turn,p,variant,wood,angle}:{turn:number;p:Palette;variant:number;wood:T.Texture;angle:number}){
 return <group rotation={[0,turn*Math.PI/2,0]} visible={-22.11*Math.cos(angle-turn*Math.PI/2)<15.8}>
  <group position={[0,0,-16]}>
   <mesh position={[0,5.3,0]} raycast={()=>null}><planeGeometry args={[32,17]}/><meshStandardMaterial color={p.wall} roughness={.86}/></mesh>
   <mesh position={[0,-1.72,.05]} raycast={()=>null}><planeGeometry args={[32,2.95]}/><meshPhysicalMaterial color="#795743" map={wood} roughness={.55}/></mesh>
   {[-13.5,-5.7,5.7,13.5].map(x=><RoundedBox key={x} args={[.44,15.2,.46]} radius={.08} position={[x,4.3,.28]}><meshPhysicalMaterial color="#674836" map={wood} roughness={.37}/></RoundedBox>)}
   {[-.19,9.8,11.3].map(y=><RoundedBox key={y} args={[31.8,.25,.25]} radius={.04} position={[0,y,.20]}><meshStandardMaterial color={p.wood}/></RoundedBox>)}
   {[-9.55,9.55].map(x=><group key={x} position={[x,1.8,.37]} scale={[1,.78,1]}><Lattice p={p} variant={variant}/></group>)}
   <group position={[0,.62,.47]} scale={.61}>
    {turn===1?<MoonWindow p={p}/>:<>
      <RoundedBox args={[9.9,10.05,.31]} radius={.09}><meshPhysicalMaterial color={variant===2?"#713c22":"#ad9381"} roughness={.47} clearcoat={.32}/></RoundedBox>
      <group name="Carved ebony medallion surround">
        {[[3.81,.16,.38],[4.02,.23,.26],[4.26,.085,.29]].map(([r,t,z])=><mesh key={r} position={[0,0,z]}>
          <torusGeometry args={[r,t,18,144]}/><meshPhysicalMaterial color="#372a24" map={wood} bumpMap={wood} bumpScale={.045} roughness={.19} clearcoat={.95} clearcoatRoughness={.085}/>
        </mesh>)}
      </group>
      <group position={[0,0,.28]}><YinDisk radius={3.64} p={p}/></group>
      {[-1,1].flatMap(x=>[-1,1].map(y=><group key={x+":"+y} position={[x*4.25,y*4.33,.24]} rotation={[0,0,(x===y?1:-1)*Math.PI/4]}><mesh><boxGeometry args={[.66,.66,.07]}/><meshStandardMaterial color={p.trim} metalness={.42}/></mesh><mesh position={[0,0,.05]}><boxGeometry args={[.38,.38,.07]}/><meshStandardMaterial color={p.accent}/></mesh></group>))}
    </>}
   </group>
   {[-7.45,7.45].map(x=><group key={x} position={[x*.84,2.0,1.3]} scale={.79}><Lantern p={p} variant={variant}/></group>)}
   {[-8.75,8.75].map(x=><group key={x} position={[x,-3.18,2.45]}><Pedestal p={p} variant={variant}/></group>)}
  </group>
 </group>
}
// Project the four walls' paired lattice windows into the polished surfaces.
function reflectLattice(shader:T.WebGLProgramParametersWithUniforms){
 shader.vertexShader="varying vec3 lacquerWorld;\n"+shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nlacquerWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
 shader.fragmentShader="varying vec3 lacquerWorld;\n"+shader.fragmentShader.replace("#include <opaque_fragment>", `
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec2 wall=sign(ray.xz)*16.;
   vec2 travel=(wall-lacquerWorld.xz)/(ray.xz+vec2(.00001));
   vec3 hit=lacquerWorld+ray*min(travel.x,travel.y);
   float horizontal=travel.x<travel.y?hit.z:hit.x;
   float dx=abs(abs(horizontal)-9.55);
   float pane=(1.-smoothstep(2.1,2.9,dx))*(1.-smoothstep(3.2,6.8,abs(hit.y-1.8)));
   float bars=smoothstep(.02,.09,abs(fract((horizontal+.79)/1.58)-.5));
   outgoingLight+=vec3(.18,.48,.86)*pane*(.32+.68*bars);
   #include <opaque_fragment>
 `);
}
function YinSurface({p,stone}:{p:Palette;stone:T.Texture}){
 return <meshPhysicalMaterial color="#ffffff" roughness={.085} clearcoat={1} clearcoatRoughness={.022} metalness={.17}
  customProgramCacheKey={()=>"yin-stone-"+p.dark}
  onBeforeCompile={shader=>{
   reflectLattice(shader);
   shader.uniforms.stoneMap={value:stone};shader.uniforms.yinDark={value:new T.Color(p.dark)};shader.uniforms.yinIvory={value:new T.Color(p.ivory)};
   shader.vertexShader="varying vec2 yinV;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nyinV=position.xy/"+(roundTableSurfaceRadius/roundTableScale).toFixed(5)+";");
   shader.fragmentShader="varying vec2 yinV;uniform sampler2D stoneMap;uniform vec3 yinDark,yinIvory;\n"+taijiGLSL+"\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    float yshape=yinShape(yinV);
    vec3 vein=texture2D(stoneMap,yinV*.48+.5).rgb;
    float lum=dot(vein,vec3(.2126,.7152,.0722));
    vec3 dark=yinDark*(.75+.25*lum)+vein*.25;
    vec3 pale=yinIvory*(.96-.34*smoothstep(.04,.31,lum));
    pale*=mix(vec3(1.),vec3(.74,.90,1.),smoothstep(-.25,.78,-yinV.x)*.70);
    diffuseColor.rgb=mix(pale,dark,yshape);
   `);
  }}/>
}
function YinFrame({p}:{p:Palette}){
 return <>
  <RoundedBox args={[9.58,.73,9.58]} position={[0,-.30,0]} radius={.056}><meshPhysicalMaterial color={p.wood} roughness={.075} clearcoat={1} metalness={.32}/></RoundedBox>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
    {[4.03,4.55,4.72].map(r=><mesh key={r} position={[0,.071,r]}><boxGeometry args={[r*2,.008,.027]}/><meshStandardMaterial color={p.trim} metalness={.54} roughness={.2}/></mesh>)}
    <mesh position={[4.32,.074,4.32]} rotation={[0,Math.PI/4,0]}><boxGeometry args={[.84,.012,.030]}/><meshStandardMaterial color={p.trim}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*2.52,-.30,4.79]}><boxGeometry args={[3.55,.026,.015]}/><meshStandardMaterial color={p.trim} metalness={.62} roughness={.2}/></mesh>)}
    <group position={[0,-.30,4.805]}><YinDisk radius={.225} p={p}/></group>
  </group>)}
 </>;
}
export function YinSquare({light}:{light:boolean}){
 return <meshPhysicalMaterial color={light?"#e1e1e1":"#111111"} roughness={.045} clearcoat={1} clearcoatRoughness={.012} metalness={light?.23:.42} envMapIntensity={1.5} onBeforeCompile={reflectLattice}/>;
}
export default function YinYangRoom({angle,children,three=false}:{angle:number;children:React.ReactNode;three?:boolean}){
 const variant=1;
 const p=monochrome;
 const [woodSource,stoneSource]=useLoader(T.TextureLoader,["/backgrounds/cedar.png","/backgrounds/royal-marble-natural.png"]);
 const [wood,stone]=useMemo(()=>[neutralTexture(woodSource),neutralTexture(stoneSource)],[woodSource,stoneSource]);
 React.useEffect(()=>()=>{wood.dispose();stone.dispose();},[wood,stone]);
 return <>
  <BoardCamera angle={angle} scale={three?THREE_CAMERA_SCALE:.95} showTableRim frameDrop={three?THREE_FRAME_DROP:roundTableFrameDrop}/>
  <Environment frames={1} resolution={256}>
    <Lightformer form="circle" position={[-15.5,.62,0]} rotation={[0,Math.PI/2,0]} scale={4.4} color="#87c7ff" intensity={4}/>
    {[0,1,2,3].map(turn=><group key={turn} rotation={[0,turn*Math.PI/2,0]}>
      {[-9.55,9.55].map(x=><Lightformer key={x} position={[x,1.8,-15.6]} scale={[4.7,6.6,1]} color="#a4d5ff" intensity={2.2}/>)}
    </group>)}
  </Environment>
  <directionalLight position={[-15,5,0]} intensity={1.22} color="#99cfff"/>
  <hemisphereLight args={["#e8f5ff","#666666",1.38]}/>
  <directionalLight position={[4,10,6]} intensity={1.86} color="#ffffff"/>
  <directionalLight position={[-6,7,-4]} intensity={1.2} color={p.light}/>
  <ambientLight intensity={.288}/>
  {[0,1,2,3].map(turn=><Wall key={turn} turn={turn} p={p} variant={variant} wood={wood} angle={angle}/>)}
  <mesh position={[0,-3.2,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}><planeGeometry args={[34,34]}/><meshPhysicalMaterial color={p.floor} map={null} roughness={.54} clearcoat={.35}
      customProgramCacheKey={()=>"yin-floor-"+variant}
      onBeforeCompile={shader=>{
       shader.uniforms.floorStone={value:stone};
       shader.vertexShader="varying vec2 floorP;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nfloorP=position.xy;");
       shader.fragmentShader="varying vec2 floorP;uniform sampler2D floorStone;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        vec2 g=floorP/vec2(2.6,2.6);
        vec2 d=min(fract(g),1.-fract(g));
        float seam=smoothstep(.003,.018,min(d.x,d.y));
        vec3 tile=texture2D(floorStone,floorP*.048+.5).rgb;
        float lum=dot(tile,vec3(.2126,.7152,.0722));
        diffuseColor.rgb*=(.73+.27*seam)*(.95-.23*smoothstep(.04,.38,lum));
       `);
      }}/></mesh>
  <RoundTableBody slab={<meshPhysicalMaterial {...porcelainFinish}/>}
    support={<meshPhysicalMaterial {...porcelainFinish} color="#e0e1e2"/>} foot={<meshPhysicalMaterial color={p.trim} metalness={.57} roughness={.24}/>}
    surface={<YinSurface p={p} stone={stone}/>} >
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.995,0]}><torusGeometry args={[roundTableSurfaceRadius/roundTableScale-.045,.035,8,160]}/><meshPhysicalMaterial color={p.trim} roughness={.2} metalness={.56}/></mesh>
  </RoundTableBody>
  <group scale={[classicBoardScale,1,classicBoardScale]}>{!three&&<YinFrame p={p}/>} {children}</group>
 </>;
}
