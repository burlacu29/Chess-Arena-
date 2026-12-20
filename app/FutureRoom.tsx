"use client";
import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {Reflector} from "three/examples/jsm/objects/Reflector.js";
import * as THREE from "three";

const cyan = "#66eaff";
const gold = "#ffda99";
import {Panorama, usePanorama} from "./Panorama";
const tau = Math.PI * 2;
export const futuristicBoardScale = 1.1;

import BoardCamera from "./BoardCamera";
import {RoundTableBody} from "./RoundTableBody";
import {roundTableFrameDrop,roundTableSurfaceRadius,roundTableTop} from "./RoundTable";

function LightRing({r,y,color=cyan,width=.018}:{r:number;y:number;color?:string;width?:number}) {
  return <mesh position={[0,y,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
    <torusGeometry args={[r,width,6,144]}/>
    <meshBasicMaterial color={color} toneMapped={false}/>
  </mesh>;
}

export const CityReflection=React.createContext<THREE.Texture|null>(null);

export function applyCityGlass(shader:THREE.WebGLProgramParametersWithUniforms,city:THREE.Texture,piece:boolean){
        shader.uniforms.cityMap={value:city};
        shader.fragmentShader="uniform sampler2D cityMap;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float u=atan(reflected.x,-reflected.z)/6.2831853;
          float cityV=clamp(.41+1.12*(reflected.y-.345),.34,.94);
          vec3 windows=texture2D(cityMap,vec2(.46+u,cityV)).rgb;
          float luminance=dot(windows,vec3(.2126,.7152,.0722));
          float gloss=smoothstep(.035,.54,luminance);
          float blue=pow(abs(cos(u*25.13+.47)),64.);
          outgoingLight=vec3(.0036,.004,.0046)+windows*vec3(.072,.18,.39)*gloss
            +vec3(.001,.01,.044)*blue;
          ${piece ? `
            outgoingLight=max(outgoingLight-vec3(.0036,.004,.0046),vec3(0.))*smoothstep(.28,.78,luminance)*.32;
            // Narrow softbox reflections on the curved glass.
            vec3 r=reflect(-normalize(vViewPosition),normal);
            float stripe=exp(-pow(abs(abs(r.x+.18*r.y)-.61)*48.,2.));
            float glint=exp(-pow(abs(r.y-.74)*54.,2.));
            float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
            outgoingLight+=vec3(.29,.73,1.35)*stripe+vec3(.85,1.2,1.7)*glint+vec3(.006,.046,.16)*edge*edge;
          ` : ""}
          #include <opaque_fragment>
        `);
}

export function GlassFinish({frame=false,light=false}:{frame?:boolean;light?:boolean}) {
  const city=React.useContext(CityReflection);
  return <meshPhysicalMaterial color={frame?"#020203":light?"#b6d6ef":"#010102"}
    metalness={frame?.83:.44} roughness={.005} clearcoat={1} clearcoatRoughness={.012}
    envMapIntensity={frame?2.3:1.15} ior={1.8}
    customProgramCacheKey={()=>frame?"black-chrome":light?"ice-lacquer":"obsidian-lacquer"}
    onBeforeCompile={shader=>{
      if (!frame && !light && city) {
        applyCityGlass(shader,city,false);
        return;
      }
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float band = dot(ray,normalize(vec3(.94,.16,-.25)));
        float shade = smoothstep(.055,.105,abs(band-.22));
        float bar = exp(-pow(abs(band-.075)*60.,2.)) + .5*exp(-pow(abs(band-.11)*120.,2.));
        float pool = exp(-pow(abs(band+.06)*12.,2.));
        float edge = pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight *= mix(${frame?"0.005":"0.47"},1.,shade);
        outgoingLight *= ${frame?"0.006":light?"1.48":"0.012"};
        float glint=exp(-pow(abs(band+.26)*62.,2.));
        outgoingLight += ${frame?"vec3(.006,.16,.85)":"vec3(.84,.92,1.)"}*(bar*bar+glint*.37 + pool*.038 + edge*.43)*${frame?"1.6":light?"0.85":"0.18"};
        #include <opaque_fragment>
      `);
    }}/>;
}

// A single reflected camera provides moving silhouettes across all 64 tiles.
function Mirror() {
  const mirror=React.useMemo(()=>{
    const plane=new Reflector(new THREE.PlaneGeometry(9.43,9.43),{
      textureWidth:768,textureHeight:768,clipBias:.001,color:0x808080,multisample:0
    });
    const m=plane.material as THREE.ShaderMaterial;
    m.transparent=true;
    m.depthWrite=false;
    m.vertexShader="varying vec2 boardUV;\n"+m.vertexShader.replace("void main() {","void main() { boardUV=position.xy;");
    m.fragmentShader="varying vec2 boardUV;\n"+m.fragmentShader
      .replace("#include <tonemapping_fragment>", "gl_FragColor.a=max(abs(boardUV.x),abs(boardUV.y))>4.0?.055:.19;\n#include <tonemapping_fragment>");
    plane.rotation.x=-Math.PI/2;
    plane.position.y=.082;
    plane.raycast=()=>{};
    return plane;
  },[]);
  React.useEffect(()=>()=>{mirror.geometry.dispose();mirror.dispose()},[mirror]);
  return <primitive object={mirror}/>;
}

function Frame() {
  return <>
    <RoundedBox args={[9.58,.73,9.58]} position={[0,-.30,0]} radius={.058} smoothness={3}>
      <GlassFinish frame/>
    </RoundedBox>
    {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
      {[4.03,4.59,4.72].map(r=><mesh key={r} position={[0,.071,r]}>
        <boxGeometry args={[r*2,.008,r===4.03 ? .045 : .032]}/>
        <meshBasicMaterial color={r===4.72?"#dce7ff":cyan} toneMapped={false}/>
      </mesh>)}
      <mesh position={[4.31,.074,4.31]} rotation={[0,Math.PI/4,0]}>
        <boxGeometry args={[.82,.012,.027]}/><meshBasicMaterial color={cyan}/>
      </mesh>
      {[-1,1].map(side=><mesh key={side} position={[side*2.52,-.30,4.793]}>
        <boxGeometry args={[3.96,.028,.012]}/><meshBasicMaterial color={cyan} toneMapped={false}/>
      </mesh>)}
      {[-1,0,1].map(n=><mesh key={n} position={[n*.15,-.29,4.8]} rotation={[0,0,-n*.65]} scale={[.123,n ? .17 : .23,.08]}><octahedronGeometry/>
        <meshStandardMaterial color="#bbfaff" metalness={.55} roughness={.1} flatShading/>
      </mesh>)}
    </group>)}
  </>;
}

export function Contact({radius=0.5}:{radius?:number}) {
  return <mesh rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
    <planeGeometry args={[radius*2,radius*2]}/>
    <shaderMaterial transparent depthWrite={false}
      vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 v;void main(){gl_FragColor=vec4(.005,.015,.04,.62*(1.-smoothstep(.20,.5,length(v-.5))));}`}/>
  </mesh>;
}

function Lounge({index}:{index:number}) {
  return <group rotation={[0,index*tau/4 + [0,.24,-.18,.12][index],0]}>
    <group position={[-9.5,-3.3,-11.6]}>
      <Contact radius={1.6}/><mesh position={[0,.83,0]}><cylinderGeometry args={[.27,.66,1.66,32]}/><meshStandardMaterial color="#25374b" metalness={.65}/></mesh>
      <mesh position={[0,1.7,0]}><cylinderGeometry args={[1.63,1.57,.14,48]}/><meshStandardMaterial color="#617b97" metalness={.7}/></mesh>
      <LightRing r={1.6} y={1.67} width={.025}/>
      <mesh position={[0,2.55,0]}><cylinderGeometry args={[.055,.16,1.6,18]}/><meshBasicMaterial color={gold}/></mesh>
      {(index%2 ? [0,1] : [0,1,2]).map(n=><mesh key={n} position={[0,2.74,0]} rotation={[0,n*Math.PI/3,0]} scale={[.38,1,1]}>
        <torusGeometry args={[.94,.035,6,48]}/><meshBasicMaterial color="#ffd083"/>
      </mesh>)}
      <mesh position={[0,2.68,0]}><sphereGeometry args={[.18,20,16]}/><meshBasicMaterial color="#fff4dd"/></mesh>
    </group>
  </group>;
}

// A miniature skyline in smoked glass, clear of the board at every angle.
function GlassSpire({city}:{city:THREE.Texture}){
  // Match the Cosmic globe's 1.93248-unit diameter to the sculpture's width.
  const scale = 1.93248 / 1.97;
  function smokedGlass(shader:THREE.WebGLProgramParametersWithUniforms){
    applyCityGlass(shader,city,false);
    shader.fragmentShader=shader.fragmentShader.replace(
      "windows*vec3(.072,.18,.39)*gloss",
      "windows*mix(vec3(.032,.065,.096),vec3(.54,.79,.96),gloss)*.59"
    );
  }
  return <group position={[-7.17,roundTableTop,-2.5]} rotation={[0,-.18,0]} scale={scale}>
      <RoundedBox args={[1.97,.16,1.02]} radius={.07} position={[0,.08,0]}>
        <meshPhysicalMaterial color="#03091b" metalness={.75} roughness={.012} clearcoat={1} onBeforeCompile={smokedGlass}/>
      </RoundedBox>
      <RoundedBox args={[1.88,.022,.96]} radius={.01} position={[0,.14,0]}>
        <meshBasicMaterial color="#5facdc"/>
      </RoundedBox>
      {[.51,.94,1.52,1.22,.81,.45].map((h,i)=>
        <group key={i} position={[(i-2.5)*.291,.16,0]} rotation={[0,0,-.15]}>
          <RoundedBox args={[.226,h,.53]} radius={.018} position={[0,h/2,0]}>
            <meshPhysicalMaterial color="#03122e" clearcoat={1} roughness={.012} metalness={.68} onBeforeCompile={smokedGlass}/>
          </RoundedBox>
          <mesh position={[-.102,h/2,.27]}><boxGeometry args={[.017,h,.012]}/><meshBasicMaterial color="#519ed4"/></mesh>
          <mesh position={[0,h,.0]}><boxGeometry args={[.225,.014,.53]}/><meshBasicMaterial color="#95dcff"/></mesh>
        </group>)}
  </group>;
}

const windowSill=.705;
function clipWindowPost(shader:THREE.WebGLProgramParametersWithUniforms){
 shader.uniforms.windowSill={value:windowSill};
 shader.vertexShader="varying vec4 windowClip;\n"+shader.vertexShader.replace(
   "#include <project_vertex>","#include <project_vertex>\nwindowClip=gl_Position;"
 );
 shader.fragmentShader="varying vec4 windowClip; uniform float windowSill;\n"+shader.fragmentShader.replace(
   "#include <opaque_fragment>",
   "if(.5+.5*windowClip.y/windowClip.w<windowSill) discard;\n#include <opaque_fragment>"
 );
}
function Skyline({angle,city}:{angle:number;city:THREE.Texture}) {
  return <>
    <Panorama map={city} angle={angle} lowerFade glassSill={windowSill}/>
    <LightRing r={17.82} y={4} color={gold} width={.058}/>
    <LightRing r={17.77} y={3.86} color="#354961" width={.09}/>
    {Array.from({length:24},(_,i)=><group key={i} rotation={[0,(i+.5)*tau/24,0]}>
      <mesh position={[0,.4,-17.85]}><boxGeometry args={[i%4===0 ? .34 : .085,7.6,.24]}/><meshStandardMaterial color="#1e334a" metalness={.6} onBeforeCompile={clipWindowPost}/></mesh>
      {i%4===0 && <mesh position={[.14,.4,-17.71]}><boxGeometry args={[.025,7.6,.015]}/><meshBasicMaterial color={gold} onBeforeCompile={clipWindowPost}/></mesh>}
    </group>)}
    {Array.from({length:4},(_,i)=><Lounge key={i} index={i}/>)}
    <RoundTableBody
      slab={<meshPhysicalMaterial color="#162c44" roughness={.2} metalness={.6} clearcoat={.95} clearcoatRoughness={.14}/>}
      support={<meshPhysicalMaterial color="#162c44" roughness={.25} metalness={.54} clearcoat={.83}/>}
      foot={<meshPhysicalMaterial color="#142237" roughness={.22} metalness={.56} clearcoat={.82}/>}
      surface={
        <shaderMaterial uniforms={{skyline:{value:city},tableRadius:{value:roundTableSurfaceRadius}}}
          vertexShader={`
            varying vec3 pos;
            void main(){
              pos=(modelMatrix*vec4(position,1.)).xyz;
              gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
            }`}
          fragmentShader={`
            varying vec3 pos;
            uniform sampler2D skyline;
            uniform float tableRadius;
            void main(){
              vec3 ray=reflect(normalize(pos-cameraPosition),vec3(0.,1.,0.));
              float u=atan(ray.x,-ray.z)/6.2831853;
              // Sample the inverted skyline sharply across the navy glass.
              float v=clamp(.41+1.12*(ray.y-.345),.34,.94);
              vec3 cityLight=texture2D(skyline,vec2(.46+u,v)).rgb;
              float d=max(abs(pos.x),abs(pos.z))-4.76*1.1;
              float rim=length(pos.xz)/tableRadius;
              float beam=pow(abs(cos(u*25.13+.47)),64.);
              float line=pow(abs(cos(u*25.13+.38)),700.);
              // Suppress sky midtones while preserving the sharp, bright city lights.
              float luminance=dot(cityLight,vec3(.2126,.7152,.0722));
              float highlights=smoothstep(.04,.44,luminance);
              vec3 c=vec3(.0005,.002,.009)+vec3(.0002,.002,.008)*pow(rim,3.);
              c+=cityLight*mix(vec3(.032,.065,.096),vec3(.54,.79,.96),highlights);
              c+=vec3(.001,.008,.023)*beam+vec3(.013,.05,.106)*line;
              c+=vec3(.008,.1,.39)*exp(-abs(rim-.967)*150.);
              float falloff=smoothstep(.15,2.7,d);
              vec3 glass=c*mix(.045,.59,falloff);
              glass+=vec3(.001,.043,.115)*exp(-abs(d-.08)*6.);
              gl_FragColor=vec4(glass,1.);
              #include <colorspace_fragment>
            }`}/>
      }>
      <LightRing r={7.61} y={roundTableTop+.010} width={.026}/>
      <LightRing r={7.54} y={roundTableTop+.005} color="#546c8a"/>
    </RoundTableBody>
    {/* Adapts the thinner board profile to the common tabletop without
        moving or scaling the playing surface. */}
    <RoundedBox args={[9.45*futuristicBoardScale,.335,9.45*futuristicBoardScale]} position={[0,-.8325,0]} radius={.047} smoothness={3} raycast={()=>{}}>
      <meshPhysicalMaterial color="#071323" roughness={.23} metalness={.48} clearcoat={.82}/>
    </RoundedBox>

    <group scale={[futuristicBoardScale,1,futuristicBoardScale]}><Frame/><Mirror/></group>
  </>;
}

export default function FutureRoom({angle,children}:{angle:number;children:React.ReactNode}) {
  const orbit=THREE.MathUtils.euclideanModulo(angle,tau);
  const city=usePanorama("/backgrounds/city360.png");
  return <>
    <BoardCamera angle={orbit} showTableRim frameDrop={roundTableFrameDrop}/>
    <hemisphereLight args={["#deedff","#5278a9",1.58]}/>
    <directionalLight position={[4,10,6]} intensity={2.2} color="#f4fbff"/>
    <directionalLight position={[-7,6,-5]} intensity={1.1} color="#66e4ff"/>
    <pointLight position={[-9.5,-.6,-11.6]} color="#ffb571" intensity={10}/>
    <Skyline angle={orbit} city={city}/><GlassSpire city={city}/>
    <CityReflection.Provider value={city}><group scale={[futuristicBoardScale,1,futuristicBoardScale]}>{children}</group></CityReflection.Provider>
  </>;
}
