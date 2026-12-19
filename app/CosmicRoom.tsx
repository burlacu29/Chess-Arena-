"use client";
import React, {useContext, useLayoutEffect, useMemo, useRef} from "react";
import {useLoader, useThree} from "@react-three/fiber";
import {RoundedBox} from "@react-three/drei";
import * as T from "three";
import BoardCamera from "./BoardCamera";
import {usePanorama} from "./Panorama";

const horizon="/backgrounds/royal-cosmic-orbit.png";
const earthMap="/backgrounds/royal-cosmic-earth.png";
const bronze="#d6aa78";
const tableTop=-.686;
export const CosmicReflection=React.createContext<T.Texture|null>(null);

export function cosmicPieceMaterial(dark:boolean,planet:T.Texture){
 const material=new T.MeshPhysicalMaterial({
   color:dark?"#111b29":"#e4f3ff",
   roughness:dark?.055:.035,metalness:dark?.63:.04,
   transmission:dark?0:.72,thickness:.39,ior:1.55,
   clearcoat:1,clearcoatRoughness:.012,
   envMapIntensity:dark?1.27:3.05,
   attenuationColor:new T.Color(dark?"#102138":"#e7f2ff"),attenuationDistance:1.5
 });
 material.customProgramCacheKey=()=>dark?"cosmic-obsidian":"cosmic-clear";
 material.onBeforeCompile=shader=>{
   shader.uniforms.cosmicEnv={value:planet};
   shader.fragmentShader="uniform sampler2D cosmicEnv;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
     vec3 eye=normalize(vViewPosition);
     vec3 r=reflect(-eye,normal);
     vec3 w=inverseTransformDirection(r,viewMatrix);
     vec3 image=texture2D(cosmicEnv,vec2(.5+atan(w.x,-w.z)/6.2831853,clamp(.65+.53*w.y,.005,.995))).rgb;
     float rim=pow(1.-clamp(dot(eye,normal),0.,1.),2.1);
     float soft=exp(-pow((r.x+.43*r.y-.62)*19.,2.));
     float warm=pow(max(0.,dot(w,normalize(vec3(.64,.48,-.59)))),18.);
     outgoingLight*= ${dark?".46":".79"};
     outgoingLight+=image*${dark?"vec3(.58,.78,1.08)":"vec3(.68,.86,1.12)"};
     outgoingLight+=vec3(.67,.84,1.)*(.25*rim+.8*soft)+vec3(1.,.58,.26)*warm*.66;
     #include <opaque_fragment>
   `);
 };
 return material;
}

function CosmicBackdrop({angle,planet}:{angle:number;planet:T.Texture}){
 const ref=useRef<T.ShaderMaterial>(null);
 const invalidate=useThree(s=>s.invalidate);
 const uniforms=useMemo(()=>({horizon:{value:planet},angle:{value:0}}),[planet]);
 useLayoutEffect(()=>{
   if(ref.current)ref.current.uniforms.angle.value=angle;
   invalidate();
 },[angle,invalidate]);
 return <mesh frustumCulled={false} renderOrder={-100} raycast={()=>{}}>
  <planeGeometry args={[2,2]}/>
  <shaderMaterial ref={ref} uniforms={uniforms} depthTest={false} depthWrite={false}
   vertexShader={`
    varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
   `}
   fragmentShader={`
    uniform sampler2D horizon;uniform float angle;varying vec2 uv0;
    void main(){
      float u=.49+.77*(uv0.x-.5)-angle/6.2831853;
      float v=.115+.68*uv0.y;
      vec3 c=texture2D(horizon,vec2(u,v)).rgb;
      float x=abs(uv0.x-.5);
      float window=.493-.090*pow(abs(uv0.y-.45),1.68);
      float border=smoothstep(window-.006,window,x);
      float gleam=exp(-pow((x-window+.002)*790.,2.));
      vec3 frame=vec3(.009,.013,.024)+vec3(.20,.091,.036)*pow(uv0.y,2.);
      c=mix(c,frame,border)+vec3(.59,.30,.116)*gleam*.56;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }
   `}/>
 </mesh>;
}

const surfaceVertex=`
 varying vec3 world,n;
 void main(){
   world=(modelMatrix*vec4(position,1.)).xyz;
   n=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const surfaceFragment=`
 uniform sampler2D planet; uniform vec3 tint; uniform float surface;
 varying vec3 world,n;
 void main(){
   vec3 N=normalize(n), V=normalize(cameraPosition-world);
   vec3 r=reflect(-V,N);
   vec3 reflected=texture2D(planet,vec2(.5+atan(r.x,-r.z)/6.2831853,clamp(.30+.54*r.y,.002,.998))).rgb;
   float f=pow(1.-max(0.,dot(N,V)),2.);
   float asTile=1.-step(1.5,surface);
   float darkEdge=1.-smoothstep(4.79,5.24,max(abs(world.x),abs(world.z)));
   vec3 tileColor=tint*(.78+.36*f)+reflected*(.59+.69*f);
   vec2 glass=(world.xz-vec2(0.,1.06))/vec2(9.55,7.73);
   // Coherent close reflection across the plane, with the right-hand ring
   // highlight fading before the foreground rather than mirroring the pieces.
   vec3 planetFace=texture2D(planet,vec2(.5+glass.x*.44,.65-glass.y*.27)).rgb;
   float ring=abs(length((glass-vec2(-.05,-.16))/vec2(1.13,.77))-.96);
   float right=smoothstep(.15,.83,glass.x)*(1.-smoothstep(.55,.98,glass.y));
   float streak=exp(-ring*ring*680.)+.50*exp(-pow(ring-.038,2.)*1100.);
   vec3 platform=tint*(.10+.23*f)+planetFace*(.63+.58*f)+reflected*.34;
   platform+=vec3(.83,.37,.09)*streak*right*.57;
   float rim=exp(-pow(abs(length(glass)-.996)*105.,2.));
   platform+=vec3(.20,.42,.65)*rim*.44;
   vec3 co=mix(platform*(1.-.60*darkEdge),tileColor,asTile);
   co+=vec3(.12,.22,.35)*f*.27;
   gl_FragColor=vec4(co,1.);
   #include <colorspace_fragment>
 }`;

export function CosmicSquare({light}:{light:boolean}){
 const planet=useContext(CosmicReflection);
 const uniforms=useMemo(()=>({planet:{value:planet},tint:{value:new T.Color(light?"#b8c5d4":"#151e2c")},surface:{value:1}}),[planet,light]);
 return <shaderMaterial uniforms={uniforms} vertexShader={surfaceVertex} fragmentShader={surfaceFragment}/>;
}

function StarCorner(){
 const p=[[-.28,-.48],[.35,-.34],[.10,.26],[-.28,-.48]] as const;
 return <>
  {p.slice(0,-1).map(([x,z],i)=>{
    const [u,v]=p[i+1];
    return <mesh key={i} position={[(x+u)/2,.076,(z+v)/2]} rotation={[0,Math.atan2(x-u,z-v),0]}>
     <boxGeometry args={[.013,.008,Math.hypot(u-x,v-z)]}/>
     <meshBasicMaterial color={bronze}/>
    </mesh>;
  })}
  {p.slice(0,-1).map(([x,z],i)=><mesh key={i} position={[x,.082,z]}>
   <sphereGeometry args={[.025,10,8]}/>
   <meshBasicMaterial color="#f0c992"/>
  </mesh>)}
 </>;
}

function CosmicFrame(){
 return <>
  <RoundedBox args={[9.58,.73,9.58]} position={[0,-.30,0]} radius={.05} smoothness={3} raycast={()=>{}}>
   <meshPhysicalMaterial color="#07101f" roughness={.105} metalness={.49} clearcoat={1} clearcoatRoughness={.012} envMapIntensity={1.8}/>
  </RoundedBox>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
   <mesh position={[0,.072,4.71]} raycast={()=>{}}>
    <boxGeometry args={[9.43,.012,.024]}/>
    <meshStandardMaterial color={bronze} metalness={.66} roughness={.17} emissive="#73451f" emissiveIntensity={.26}/>
   </mesh>
   <group position={[-4.34,0,4.30]}><StarCorner/></group>
   {[-1,1].map(side=><mesh key={side} position={[2.45*side,-.34,4.791]}>
    <boxGeometry args={[3.9,.021,.014]}/><meshStandardMaterial color={bronze} metalness={.63} roughness={.18}/>
   </mesh>)}
   <mesh position={[0,-.34,4.802]} scale={[.17,.125,.032]}><octahedronGeometry/><meshStandardMaterial color={bronze} metalness={.54} roughness={.16}/></mesh>
  </group>)}
 </>;
}

function CrystalTable({planet}:{planet:T.Texture}){
 const uniforms=useMemo(()=>({planet:{value:planet},tint:{value:new T.Color("#293f5d")},surface:{value:2}}),[planet]);
 return <>
  <group position={[0,0,1.06]} scale={[.99,1,.801]}>
   <mesh position={[0,-.923,0]} raycast={()=>{}}>
    <cylinderGeometry args={[9.65,9.52,.47,144]}/>
    <meshPhysicalMaterial color="#7ab5e0" metalness={.44} roughness={.055} clearcoat={1} clearcoatRoughness={.01} envMapIntensity={2.2}/>
   </mesh>
   <mesh position={[0,-.675,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
    <torusGeometry args={[9.60,.027,9,180]}/>
    <meshStandardMaterial color={bronze} metalness={.57} roughness={.15} emissive="#674729" emissiveIntensity={.29}/>
   </mesh>
   <mesh position={[0,-.833,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
    <torusGeometry args={[9.614,.014,7,160]}/>
    <meshBasicMaterial color="#9cc5eb" toneMapped={false}/>
   </mesh>
   <mesh position={[0,tableTop,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
    <circleGeometry args={[9.61,144]}/>
    <shaderMaterial uniforms={uniforms} vertexShader={surfaceVertex} fragmentShader={surfaceFragment}/>
   </mesh>
  </group>
  <mesh position={[0,-2.62,1.06]} raycast={()=>{}}>
   <latheGeometry args={[[new T.Vector2(2.24,0),new T.Vector2(2.43,.25),new T.Vector2(1.54,.55),new T.Vector2(.97,.88),new T.Vector2(1.12,1.16),new T.Vector2(2.05,1.48)],96]}/>
   <meshPhysicalMaterial color="#142033" metalness={.69} roughness={.18} clearcoat={.75} envMapIntensity={1.6}/>
  </mesh>
 </>;
}

function EarthGlobe(){
 const map=useLoader(T.TextureLoader,earthMap);
 map.colorSpace=T.SRGBColorSpace;
 return <group name="Royal Cosmic Earth globe" position={[-6.75,tableTop,-.15]}>
  <mesh position={[0,.055,0]}><cylinderGeometry args={[.52,.62,.11,48]}/><meshStandardMaterial color="#192a42" metalness={.6} roughness={.18}/></mesh>
  <mesh position={[0,.13,0]}><cylinderGeometry args={[.31,.45,.08,48]}/><meshStandardMaterial color={bronze} metalness={.61} roughness={.20}/></mesh>
  <mesh position={[0,.29,0]}><cylinderGeometry args={[.095,.20,.27,24]}/><meshStandardMaterial color={bronze} metalness={.62} roughness={.19}/></mesh>
  <group position={[0,1.05,0]} rotation={[0,-.55,-.31]}>
   <mesh><sphereGeometry args={[.61,56,36]}/><meshPhysicalMaterial map={map} emissiveMap={map} emissive="#d4d8ff" emissiveIntensity={.31} roughness={.075} clearcoat={1} clearcoatRoughness={.015} metalness={.34} envMapIntensity={1.1}/></mesh>
   <mesh><torusGeometry args={[.685,.028,10,88]}/><meshStandardMaterial color={bronze} metalness={.63} roughness={.16}/></mesh>
   <mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.647,.012,8,72]}/><meshStandardMaterial color="#91aecb" metalness={.54} roughness={.18}/></mesh>
  </group>
 </group>;
}

export default function CosmicRoom({angle,children}:{angle:number;children:React.ReactNode}){
 const planet=usePanorama(horizon);
 return <CosmicReflection.Provider value={planet}>
  <BoardCamera angle={angle}/>
  <hemisphereLight args={["#d2e8ff","#3d5675",1.33]}/>
  <directionalLight position={[-6,8,4]} color="#c6e4ff" intensity={2.1}/>
  <directionalLight position={[6,5,-4]} color="#ffd2a1" intensity={2.6}/>
  <CosmicBackdrop angle={angle} planet={planet}/>
  <CrystalTable planet={planet}/>
  <CosmicFrame/>
  <EarthGlobe/>
  {children}
 </CosmicReflection.Provider>;
}
