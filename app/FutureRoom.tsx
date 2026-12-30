"use client";
import React, { useLayoutEffect } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {Reflector} from "three/examples/jsm/objects/Reflector.js";
import * as THREE from "three";

const cyan = "#66eaff";
const gold = "#ffda99";
import {Panorama, usePanorama} from "./Panorama";
const tau = Math.PI * 2;


import BoardCamera from "./BoardCamera";
import {THREE_CAMERA_SCALE,THREE_FRAME_DROP,THREE_FRAME_RADIUS} from "./ThreeBoardLayout";
import {RoundTableBody} from "./RoundTableBody";
import {classicBoardScale,roundTableFrameDrop,roundTableSurfaceRadius,roundTableTop} from "./RoundTable";

function LightRing({r,y,color=cyan,width=.018}:{r:number;y:number;color?:string;width?:number}) {
  return <mesh position={[0,y,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
    <torusGeometry args={[r,width,6,144]}/>
    <meshBasicMaterial color={color} toneMapped={false}/>
  </mesh>;
}

export const CityReflection=React.createContext<THREE.Texture|null>(null);

export function applyCityGlass(shader:THREE.WebGLProgramParametersWithUniforms,city:THREE.Texture,piece:boolean,mutedSquare=false){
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
          ${mutedSquare ? "outgoingLight=vec3(.0036,.004,.0046)+(outgoingLight-vec3(.0036,.004,.0046))*.30;" : ""}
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
    metalness={frame?.83:light?.44:.26} roughness={frame||light?.005:.24} clearcoat={frame||light?1:.40} clearcoatRoughness={frame||light?.012:.19}
    envMapIntensity={frame?2.3:light?1.15:.45} ior={1.8}
    customProgramCacheKey={()=>frame?"black-chrome":light?"ice-lacquer":"obsidian-satin-v2"}
    onBeforeCompile={shader=>{
      if (!frame && !light && city) {
        applyCityGlass(shader,city,false,true);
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
    const render=plane.onBeforeRender;
    plane.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
      plane.getReflectionCamera(camera).userData.futuristicReflection=true;
      render.call(plane,renderer,scene,camera,geometry,material,group);
    };
    m.transparent=true;
    m.depthWrite=false;
    m.vertexShader="varying vec2 boardUV;\n"+m.vertexShader.replace("void main() {","void main() { boardUV=position.xy;");
    m.fragmentShader="varying vec2 boardUV;\n"+m.fragmentShader
      .replace("#include <tonemapping_fragment>", "float parity=mod(floor((boardUV.x+4.)/1.)+floor((boardUV.y+4.)/1.),2.); gl_FragColor.a=max(abs(boardUV.x),abs(boardUV.y))>4.0?.035:(parity<.5?.055:.19);\n#include <tonemapping_fragment>");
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

export function Contact({radius=0.5,neutral=false}:{radius?:number;neutral?:boolean}) {
  return <mesh rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
    <planeGeometry args={[radius*2,radius*2]}/>
    <shaderMaterial transparent depthWrite={false}
      vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 v;void main(){gl_FragColor=vec4(${neutral?".015,.015,.015":".005,.015,.04"},.62*(1.-smoothstep(.20,.5,length(v-.5))));}`}/>
  </mesh>;
}

function Lounge({index,city}:{index:number;city:THREE.Texture}) {
  return <group rotation={[0,index*tau/4 + [0,.24,-.18,.12][index],0]}>
    <group position={[-9.5,-3.3,-11.6]}>
      <Contact radius={1.6}/><mesh position={[0,.83,0]}><cylinderGeometry args={[.27,.66,1.66,32]}/><meshStandardMaterial color="#25374b" metalness={.65}/></mesh>
      <mesh position={[0,1.7,0]}><cylinderGeometry args={[1.63,1.57,.14,48]}/><meshPhysicalMaterial color="#081a3a" metalness={.65} roughness={.045} clearcoat={1} clearcoatRoughness={.02}
        onBeforeCompile={shader=>{
          applyCityGlass(shader,city,false);
          shader.fragmentShader=shader.fragmentShader.replace(
            "windows*vec3(.072,.18,.39)*gloss","windows*vec3(.47,.67,.91)*mix(.15,1.,gloss)"
          );
        }}/></mesh>
      <LightRing r={1.6} y={1.67} width={.025}/>
      <mesh position={[0,2.55,0]}><cylinderGeometry args={[.055,.16,1.6,18]}/><meshBasicMaterial color={gold}/></mesh>
      {(index%2 ? [0,1] : [0,1,2]).map(n=><mesh key={n} position={[0,2.74,0]} rotation={[0,n*Math.PI/3,0]} scale={[.38,1,1]}>
        <torusGeometry args={[.94,.035,6,48]}/><meshBasicMaterial color="#ffd083"/>
      </mesh>)}
      <mesh position={[0,2.68,0]}><sphereGeometry args={[.18,20,16]}/><meshBasicMaterial color="#fff4dd"/></mesh>
    </group>
  </group>;
}

const globeReflectionLayer = 8;

const boardProbeLayer = 9;
const globeX = -7.17;
const globeZ = -2.5;
const globeScale = 1.32 * 1.20;
const globeCenterHeight = .825;

function useGlobeBoardReflection(
  board:React.RefObject<THREE.Group|null>,
  frame:React.RefObject<THREE.Group|null>
) {
  const probe = React.useMemo(()=>{
    const target = new THREE.WebGLCubeRenderTarget(256);
    const camera = new THREE.CubeCamera(.1,22,target);
    camera.layers.set(boardProbeLayer);
    camera.position.set(globeX,roundTableTop+globeCenterHeight*globeScale,globeZ);
    return {target,camera,ready:{value:0},signature:""};
  },[]);
  React.useEffect(()=>()=>probe.target.dispose(),[probe]);

  useFrame(({gl,scene})=>{
    if(!board.current || !frame.current)return;
    const surfaces:THREE.Object3D[]=[];
    for(const root of [board.current,frame.current]){
      root.updateWorldMatrix(true,true);
      root.traverseVisible(object=>{
        if(object instanceof THREE.Mesh)surfaces.push(object);
      });
    }
    // Refresh on moves, viewpoint color changes and when the piece models finish loading.
    // Rotating the view simply samples this same world-space reflection from a new angle.
    const signature=surfaces.map(object=>{
      const mesh=object as THREE.Mesh;
      const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
      return [mesh.uuid,...materials.map(material=>material.uuid),...mesh.matrixWorld.elements].join(",");
    }).join("|");
    if(signature===probe.signature)return;

    const included = [...surfaces];
    scene.traverseVisible(object=>{if(object instanceof THREE.Light)included.push(object);});
    const masks=included.map(object=>object.layers.mask);
    const background=scene.background;
    const color=gl.getClearColor(new THREE.Color());
    const alpha=gl.getClearAlpha();
    included.forEach(object=>object.layers.enable(boardProbeLayer));
    try {
      // Only capture board geometry and its lighting. The panorama is sampled
      // separately in the globe shader, and the planar mirrors stay out of this pass.
      scene.background=null;
      gl.setClearColor(0,0);
      probe.camera.update(gl,scene);
      probe.signature=signature;
      probe.ready.value=1;
    } finally {
      scene.background=background;
      gl.setClearColor(color,alpha);
      included.forEach((object,index)=>{object.layers.mask=masks[index];});
    }
  });
  return probe;
}

function GlassEarth({city,boardProbe}:{city:THREE.Texture;boardProbe:ReturnType<typeof useGlobeBoardReflection>}){
  const earth=useLoader(THREE.TextureLoader,"/backgrounds/royal-cosmic-earth-blue-marble.png");
  earth.colorSpace=THREE.SRGBColorSpace;
  function enableReflection(mesh:THREE.Mesh|null){
    mesh?.layers.enable(globeReflectionLayer);
  }
  return <group position={[globeX,roundTableTop,globeZ]} scale={globeScale}>
    <mesh ref={enableReflection} position={[0,.057,0]}>
      <cylinderGeometry args={[.45,.53,.114,48]}/>
      <meshPhysicalMaterial color="#10253a" roughness={.04} metalness={.65} clearcoat={1}/>
    </mesh>
    <mesh ref={enableReflection} position={[0,.155,0]}>
      <cylinderGeometry args={[.095,.19,.15,36]}/>
      <meshPhysicalMaterial color="#386080" roughness={.045} metalness={.65} clearcoat={1}/>
    </mesh>
    <mesh ref={enableReflection} position={[0,globeCenterHeight,0]} rotation={[0,-.83,-.18]}>
      <sphereGeometry args={[.61,64,48]}/>
      <meshPhysicalMaterial map={earth} color="#98caff" emissiveMap={earth} emissive="#6fa9ed"
        emissiveIntensity={.18} roughness={.027} metalness={.24} clearcoat={1}
        clearcoatRoughness={.009} envMapIntensity={1.65}
        onBeforeCompile={shader=>{
          shader.uniforms.globeCity={value:city};
          shader.uniforms.globeBoard={value:boardProbe.target.texture};
          shader.uniforms.globeBoardReady=boardProbe.ready;
          shader.fragmentShader="uniform sampler2D globeCity; uniform samplerCube globeBoard; uniform float globeBoardReady;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
            vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
            vec3 cityLight=texture2D(globeCity,vec2(.46+atan(ray.x,-ray.z)/6.2831853,
              clamp(.41+1.12*(ray.y-.345),.34,.94))).rgb;
            float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
            float cityLuma=dot(cityLight,vec3(.2126,.7152,.0722));
            vec3 reflectedCity=cityLight*mix(.19,1.34,smoothstep(.04,.44,cityLuma));
            vec4 reflectedBoard=textureCube(globeBoard,ray);
            vec3 reflectedScene=mix(reflectedCity,reflectedBoard.rgb/max(.001,reflectedBoard.a),
              reflectedBoard.a*globeBoardReady);
            outgoingLight=mix(outgoingLight*.83,reflectedScene,.36+.58*fresnel);
            #include <opaque_fragment>
          `);
        }}/>
    </mesh>
  </group>;
}

function GlobeMirror(){
  const mirror=React.useMemo(()=>{
    const plane=new Reflector(new THREE.CircleGeometry(roundTableSurfaceRadius,96),{
      textureWidth:1024,textureHeight:1024,clipBias:.001,color:0xffffff,multisample:2
    });
    const material=plane.material as THREE.ShaderMaterial;
    const render=plane.onBeforeRender;
    const clear=new THREE.Color(0);
    plane.onBeforeRender=function(renderer,scene,camera,geometry,mat,group){
      const reflected=plane.getReflectionCamera(camera);
      // The board mirror can see this plane. Skip it on reflected passes.
      if(camera.userData.futuristicReflection)return;
      const background=scene.background, layers=reflected.layers.mask;
      reflected.userData.futuristicReflection=true;
      scene.background=clear;
      reflected.layers.set(globeReflectionLayer);
      try {render.call(plane,renderer,scene,camera,geometry,mat,group);}
      finally {scene.background=background; reflected.layers.mask=layers;}
    };
    material.transparent=true;
    material.depthWrite=false;
    material.blending=THREE.AdditiveBlending;
    material.fragmentShader=material.fragmentShader.replace("#include <tonemapping_fragment>",`
      gl_FragColor=vec4(texture2DProj(tDiffuse,vUv).rgb,.42);
      #include <tonemapping_fragment>
    `);
    plane.rotation.x=-Math.PI/2;
    plane.position.y=roundTableTop+.003;
    plane.raycast=()=>{};
    return plane;
  },[]);
  React.useEffect(()=>()=>{mirror.geometry.dispose();mirror.dispose();},[mirror]);
  return <primitive object={mirror}/>;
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
function Skyline({angle,city,frame,three=false}:{angle:number;city:THREE.Texture;frame:React.RefObject<THREE.Group|null>;three?:boolean}) {
  return <>
    <Panorama map={city} angle={angle} lowerFade glassSill={windowSill}/>
    {/* The upper decorative rims were outside the approved reference frame.
        Full-width mobile orbit exposed them as floating arcs against the sky.
        Keep the real window mullions, floor, table and lamp trim unchanged. */}
    {Array.from({length:24},(_,i)=><group key={i} rotation={[0,(i+.5)*tau/24,0]}>
      <mesh position={[0,.4,-17.85]}><boxGeometry args={[i%4===0 ? .34 : .085,7.6,.24]}/><meshStandardMaterial color="#1e334a" metalness={.6} onBeforeCompile={clipWindowPost}/></mesh>
      {i%4===0 && <mesh position={[.14,.4,-17.71]}><boxGeometry args={[.025,7.6,.015]}/><meshBasicMaterial color={gold} onBeforeCompile={clipWindowPost}/></mesh>}
    </group>)}
    {Array.from({length:4},(_,i)=><Lounge key={i} index={i} city={city}/>)}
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
              // Differentiate the reflection direction to avoid a mip jump at the panorama seam.
              vec2 direction=vec2(-ray.z,ray.x);
              vec2 tangent=vec2(-direction.y,direction.x);
              float angularScale=1./(6.2831853*max(dot(direction,direction),1e-5));
              vec2 dx=vec2(dot(tangent,dFdx(direction))*angularScale,dFdx(v));
              vec2 dy=vec2(dot(tangent,dFdy(direction))*angularScale,dFdy(v));
              vec3 cityLight=textureGrad(skyline,vec2(.46+u,v),dx*1.25,dy*1.25).rgb;
              float d=${three?"max(abs(pos.z),max(abs(.8660254*pos.x+.5*pos.z),abs(.8660254*pos.x-.5*pos.z)))-"+(THREE_FRAME_RADIUS*classicBoardScale*Math.sqrt(3)/2).toFixed(4):"max(abs(pos.x),abs(pos.z))-4.76*1.1"};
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
    {!three&&<RoundedBox args={[9.45*classicBoardScale,.335,9.45*classicBoardScale]} position={[0,-.8325,0]} radius={.047} smoothness={3} raycast={()=>{}}>
      <meshPhysicalMaterial color="#071323" roughness={.23} metalness={.48} clearcoat={.82}/>
    </RoundedBox>}

    <group scale={[classicBoardScale,1,classicBoardScale]}>
      <group ref={frame}>{!three&&<Frame/>}</group>
      {!three&&<Mirror/>}
    </group>
  </>;
}

export default function FutureRoom({angle,children,three=false}:{angle:number;children:React.ReactNode;three?:boolean}) {
  const orbit=THREE.MathUtils.euclideanModulo(angle,tau);
  const city=usePanorama("/backgrounds/city360.png");
  const board=React.useRef<THREE.Group>(null);
  const frame=React.useRef<THREE.Group>(null);
  const boardProbe=useGlobeBoardReflection(board,frame);
  return <>
    <BoardCamera angle={orbit} scale={three?THREE_CAMERA_SCALE:.95} showTableRim frameDrop={three?THREE_FRAME_DROP:roundTableFrameDrop}/>
    <hemisphereLight args={["#deedff","#5278a9",1.58]}/>
    <directionalLight position={[4,10,6]} intensity={2.2} color="#f4fbff"/>
    <directionalLight position={[-7,6,-5]} intensity={1.1} color="#66e4ff"/>
    <pointLight position={[-9.5,-.6,-11.6]} color="#ffb571" intensity={10}/>
    <Skyline angle={orbit} city={city} frame={frame} three={three}/><GlassEarth city={city} boardProbe={boardProbe}/><GlobeMirror/>
    <CityReflection.Provider value={city}><group ref={board} scale={[classicBoardScale,1,classicBoardScale]}>{children}</group></CityReflection.Provider>
  </>;
}
