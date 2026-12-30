"use client";
import React, {useContext, useLayoutEffect, useMemo, useRef, useState} from "react";
import {useLoader, useThree} from "@react-three/fiber";
import {RoundedBox} from "@react-three/drei";
import * as T from "three";
import {Reflector} from "three/examples/jsm/objects/Reflector.js";
import BoardCamera from "./BoardCamera";
import {THREE_CAMERA_SCALE,THREE_FRAME_DROP,THREE_FRAME_RADIUS} from "./ThreeBoardLayout";
import {RoundTableBody} from "./RoundTableBody";
import {classicBoardScale,roundTableFrameDrop,roundTableSurfaceRadius,roundTableTop} from "./RoundTable";
import {usePanorama} from "./Panorama";

const horizon="/backgrounds/royal-cosmic-orbit.png";
// Blue Marble: Reto Stöckli, NASA/GSFC (https://svs.gsfc.nasa.gov/2915/).
const earthMap="/backgrounds/royal-cosmic-earth-blue-marble.png";
const bronze="#d6aa78";
const tableTop=roundTableTop;
const obsidian="#010204";
const tableCenter=0;
const tableRadii=[roundTableSurfaceRadius,roundTableSurfaceRadius] as const;
const globeX=-7.02, globeZ=-.15, globeScale=1.32*1.20*.93, globeElevation=.825, globeRadius=.61;
const globeOrientation=[0,-.83,-.18] as const;
export const cosmicPieceReflectionLayer=7;
export const CosmicReflection=React.createContext<T.Texture|null>(null);

const crystalLight = `
 float band(float x, float center, float width){return exp(-pow((x-center)/width,2.));}
 vec3 glints(vec3 R){
   float blue=band(R.x+.35*R.y,-.52,.060)*smoothstep(-.43,.12,R.y);
   float gold=band(R.x-.37*R.y,.55,.050)*smoothstep(-.39,.14,R.y);
   float white=band(R.x+.54*R.y,-.12,.036)*smoothstep(.02,.30,R.y);
   return vec3(.34,.62,1.)*blue+vec3(1.,.62,.33)*gold+vec3(.88,.96,1.)*white;
 }
`;
function polishedTrim(color:string,planet:T.Texture,strength:number,crystalEdge=false){
 const mat=new T.MeshPhysicalMaterial({color,metalness:.77,roughness:.027,clearcoat:1,clearcoatRoughness:.008});
 mat.customProgramCacheKey=()=>crystalEdge?"cosmic-crystal-rim":"cosmic-polished-trim-v2";
 mat.onBeforeCompile=shader=>{
   shader.uniforms.cosmicEnv={value:planet};
   shader.uniforms.cosmicStrength={value:strength};
   if(crystalEdge)shader.vertexShader="varying vec3 rimPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nrimPoint=position;");
   shader.fragmentShader="uniform sampler2D cosmicEnv; uniform float cosmicStrength;\n"+(crystalEdge?"varying vec3 rimPoint;\n":"")+crystalLight+
     shader.fragmentShader.replace("#include <opaque_fragment>",`
       vec3 E=normalize(vViewPosition);
       vec3 R=inverseTransformDirection(reflect(-E,normal),viewMatrix);
       vec3 orb=texture2D(cosmicEnv,vec2(.5+atan(R.x,-R.z)/6.2831853,clamp(.39+.55*R.y,.002,.998))).rgb;
       float f=pow(1.-clamp(dot(E,normal),0.,1.),2.);
       outgoingLight=outgoingLight*.61+cosmicStrength*(orb*(.31+.46*f)+glints(R)*(.68+.55*f));
       ${crystalEdge?`
         float ang=atan(rimPoint.x,rimPoint.z);
         float v=clamp((rimPoint.y+1.463)/.456,0.,1.);
         float cold=band(sin(ang+.56+.22*v),.16,.11)+.53*band(sin(ang+.56+.36*v),-.56,.14);
         float heat=band(sin(ang-.39-.26*v),.20,.10)+.67*band(sin(ang-.27-.14*v),.75,.15);
         float edge=band(v,.16,.11)+band(v,.88,.13);
         outgoingLight+=vec3(.025,.081,.17)*(.48+1.03*edge) +vec3(.15,.43,.93)*cold*(.62+edge)
           + vec3(.96,.43,.15)*heat*(.42+.85*edge);
       `:""}
       #include <opaque_fragment>
     `);
 };
 return mat;
}
export function cosmicPieceMaterial(dark:boolean,planet:T.Texture,nonPawn=true){
 const material=new T.MeshPhysicalMaterial({
   color:dark?obsidian:(nonPawn?"#f5f7fb":"#d6dfe8"),roughness:nonPawn?(dark?.11:.10):.25,metalness:nonPawn?(dark?.34:.28):.12,
   transmission:0,thickness:dark?.68:.34,ior:1.50,specularIntensity:dark?.66:1,
   clearcoat:nonPawn?.92:.46,clearcoatRoughness:nonPawn?.044:.16,envMapIntensity:dark?1.04:1.28,
   attenuationColor:new T.Color(dark?"#102138":"#f6f7ff"),attenuationDistance:1.5
 });
 material.customProgramCacheKey=()=>"cosmic-solid-v4-"+(dark?"obsidian":"white")+(nonPawn?"-rank":"-pawn");
 material.onBeforeCompile=shader=>{
   shader.uniforms.cosmicEnv={value:planet};
   shader.fragmentShader="uniform sampler2D cosmicEnv;\n"+crystalLight+shader.fragmentShader.replace("#include <opaque_fragment>",`
     vec3 eye=normalize(vViewPosition);
     vec3 r=reflect(-eye,normal);
     vec3 w=inverseTransformDirection(r,viewMatrix);
     vec3 image=texture2D(cosmicEnv,vec2(.5+atan(w.x,-w.z)/6.2831853,clamp(.65+.53*w.y,.005,.995))).rgb;
     float rim=pow(1.-clamp(dot(eye,normal),0.,1.),2.1);
     float soft=band(r.x+.43*r.y,.62,.094), opposite=band(r.x-.31*r.y,-.66,.077);
     float key=pow(max(0.,dot(w,normalize(vec3(-.44,.78,.44)))),24.);
     float fill=pow(max(0.,dot(w,normalize(vec3(.58,.68,.46)))),31.);
     float warm=pow(max(0.,dot(w,normalize(vec3(.64,.48,-.59)))),27.);
     outgoingLight*= ${dark?".58":nonPawn?".91":".84"};
     float cosmicAccent=${nonPawn?".76":".22"};
     outgoingLight+=cosmicAccent*image*${dark?"vec3(.044,.053,.066)":"vec3(.43,.48,.55)"};
     outgoingLight+=cosmicAccent*${dark?"vec3(.47,.56,.67)*band(w.x+.48*w.y,-.35,.124)*smoothstep(-.4,.4,w.y)*.13":"glints(w)*.49"};
     outgoingLight+=cosmicAccent*vec3(.71,.86,1.)*key*${dark?".28":".68"};
     outgoingLight+=cosmicAccent*vec3(1.,.72,.44)*fill*${dark?".38":".75"};
     outgoingLight+=cosmicAccent*vec3(.73,.88,1.)*(${dark?".072*pow(rim,2.0)+.13*soft":".45*rim+.69*soft"});
     outgoingLight+=cosmicAccent*vec3(1.,.70,.47)*(.51*opposite+.65*warm)*${dark?".35":".66"};
     #include <opaque_fragment>
   `);
 };
 return material;
}

// This guard intentionally excludes desktop (including a narrow mouse-driven window)
 // and phones in portrait. Nothing in the board/camera is altered.
export const COSMIC_PHONE_LANDSCAPE="(pointer: coarse) and (orientation: landscape) and (max-width: 1100px) and (max-height: 600px)";
export function cosmicLandscapeScale(enabled:boolean,width:number,height:number){
 return enabled&&height>0?Math.max(1,width/height/1.26):1;
}
function useCosmicPhoneLandscape(){
 const [active,setActive]=useState(false);
 React.useEffect(()=>{
  const media=window.matchMedia(COSMIC_PHONE_LANDSCAPE),sync=()=>setActive(media.matches);
  sync();media.addEventListener("change",sync);return()=>media.removeEventListener("change",sync);
 },[]);
 return active;
}
function CosmicBackdrop({angle,planet,phoneLandscape}:{angle:number;planet:T.Texture;phoneLandscape:boolean}){
 const ref=useRef<T.ShaderMaterial>(null);
 const invalidate=useThree(s=>s.invalidate);
 const size=useThree(s=>s.size);
 const scale=cosmicLandscapeScale(phoneLandscape,size.width,size.height);
 const uniforms=useMemo(()=>({horizon:{value:planet},angle:{value:0},horizontalScale:{value:1}}),[planet]);
 useLayoutEffect(()=>{
   if(ref.current){ref.current.uniforms.angle.value=angle;ref.current.uniforms.horizontalScale.value=scale;}
   invalidate();
 },[angle,scale,invalidate]);
 return <mesh frustumCulled={false} renderOrder={-100} raycast={()=>{}}>
  <planeGeometry args={[2,2]}/>
  <shaderMaterial ref={ref} uniforms={uniforms} depthTest={false} depthWrite={false}
   vertexShader={`
    varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
   `}
   fragmentShader={`
    uniform sampler2D horizon;uniform float angle;uniform float horizontalScale;varying vec2 uv0;
    float starSeed(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float stars(vec2 uv,float cells,float density){
      vec2 grid=uv*vec2(cells,cells*.5);
      vec2 id=floor(grid); id.x=mod(id.x,cells);
      vec2 center=.18+.64*vec2(starSeed(id+5.),starSeed(id+17.));
      float dist=length(fract(grid)-center);
      float footprint=max(length(fwidth(grid))*.35,.035);
      float radius=.045+.09*starSeed(id+11.);
      return step(1.-density,starSeed(id))*(1.-smoothstep(max(0.,radius-footprint),radius+footprint,dist))
        *min(1.,radius/footprint);
    }
    void main(){
      float frameX=(uv0.x-.5)*horizontalScale;
      float u=.49+.77*frameX-angle/6.2831853;
      float v=.115+.68*uv0.y;
      vec2 sky=vec2(fract(u),v);
      vec2 source=(sky-.5)/.93+.5;
      vec3 c=texture2D(horizon,clamp(source,.001,.999)).rgb;
      float phase=6.2831853*u;
      float offset=v-(.78+.13*sin(phase)+.028*sin(3.*phase));
      float band=exp(-offset*offset/.006);
      // Keep the star field behind the planet silhouette and its rings.
      float dx=(source.x-.45)/.53;
      float limb=.19+.56*sqrt(max(0.,1.-dx*dx));
      float clearSky=smoothstep(limb+.008,limb+.04,source.y)
        *(1.-smoothstep(.008,.05,max(c.r,max(c.g,c.b))));
      float brightStars=stars(sky,64.,.025+.055*band);
      float starlight=1.35*brightStars+.53*stars(sky,240.,.08+.34*band)+.24*stars(sky,568.,.05+.38*band);
      c+=clearSky*(starlight*vec3(.84,.90,1.)+band*vec3(.011,.014,.027));
      // Reveal extra space at the edges rather than expanding the planet
      // horizontally or duplicating the panorama on the wide phone display.
      if(horizontalScale>1.0){
        float imageMask=1.-smoothstep(.54,.65,abs(frameX));
        vec3 outerSpace=vec3(.002,.004,.009)+starlight*vec3(.64,.77,.94);
        c=mix(outerSpace,c,imageMask);
      }
      float x=abs(uv0.x-.5);
      float window=.495-.136*pow(abs(uv0.y-.43),2.);
      float border=smoothstep(window-.001,window+.004,x);
      float gleam=exp(-pow((x-window+.001)*660.,2.));
      float sideLight=exp(-pow((uv0.y-(uv0.x<.5?.22:.29))*13.,2.))
        +.72*exp(-pow((uv0.y-(uv0.x<.5?.93:.86))*9.,2.));
      vec3 frame=vec3(.005,.008,.015)+vec3(.095,.040,.016)*exp(-pow((x-window-.012)*150.,2.));
      if(horizontalScale<=1.0)c=mix(c,frame,border)+vec3(.93,.50,.23)*gleam*(.37+1.18*sideLight);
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
 uniform float tileDark; uniform vec2 tableR; uniform float zCenter;
 uniform sampler2D earthImage; uniform vec3 earthCenter; uniform float earthRadius;
 uniform mat3 inverseEarthRotation;
 varying vec3 world,n;
 void main(){
   vec3 N=normalize(n), V=normalize(cameraPosition-world), r=reflect(-V,N);
   vec3 reflected=texture2D(planet,vec2(.5+atan(r.x,-r.z)/6.2831853,clamp(.30+.54*r.y,.002,.998))).rgb;
   float f=pow(1.-max(0.,dot(N,V)),2.);
   float asTile=1.-step(1.5,surface);
   float darkEdge=1.-smoothstep(${(4.79*classicBoardScale).toFixed(4)},${(4.79*classicBoardScale+.495).toFixed(4)},max(abs(world.x),abs(world.z)));
   vec3 base=tint*(.48+.38*f);
   vec2 glass=(world.xz-vec2(0.,zCenter))/tableR;
   vec2 ringUV=mat2(.895,-.446,.446,.895)*(glass-vec2(.14,-.50));
   float ring=length(ringUV/vec2(1.42,.47))-.93;
   float fade=1.-smoothstep(.28,.65,glass.y);
   float cool=exp(-pow((ring+.019)*32.,2.));
   float warm=exp(-pow((ring-.035)*49.,2.))+.38*exp(-pow((ring-.069)*61.,2.));
   float goldMix=smoothstep(-.20,.69,glass.x);
   vec3 reflectedRing=(vec3(.074,.21,.45)*cool*(1.-.52*goldMix)
                     +vec3(.64,.29,.085)*warm*(.18+.82*goldMix))*fade;
   float lightZ=.46-.20*world.x-.039*world.x*world.x;
   float streakDist=world.z-lightZ;
   float arcEnd=1.-smoothstep(6.6,9.0,abs(world.x));
   float streak=exp(-pow(streakDist*3.4,2.));
   float streakCore=exp(-pow((streakDist+.045)*11.,2.));
   float streakTail=exp(-pow((streakDist-.19)*7.,2.));
   float heatBlend=smoothstep(-1.9,2.4,world.x);
   vec3 spectrum=mix(vec3(.18,.47,.97),vec3(1.,.51,.19),heatBlend);
   vec3 orbitLight=spectrum*(.27*streak+.34*streakCore+.12*streakTail)*arcEnd;
   vec3 tileColor=base+reflected*(.30+.55*f)+reflectedRing*.26+orbitLight*.86;
   vec3 planetFace=texture2D(planet,vec2(.47+glass.x*.44,.49-glass.y*.27)).rgb;
   float frontFade=mix(.22,1.,1.-smoothstep(.20,.91,glass.y));
   float outerGlass=smoothstep(.43,.88,abs(glass.x));
   vec3 platform=tint*(.085+.15*f)+planetFace*(.43+.94*f+.44*outerGlass)*frontFade
     +reflected*(.29+.58*f)*frontFade+reflectedRing*1.97+orbitLight*.83;
   vec2 glassOrbit=glass-vec2(-.04,-.23);
   float orbitalDist=length(glassOrbit/vec2(1.08,.72))-.90;
   float arcZone=smoothstep(.40,.80,abs(glass.x))*(1.-smoothstep(.41,.87,glass.y));
   float broadGlint=exp(-pow(orbitalDist*18.,2.));
   float fineGlint=exp(-pow((orbitalDist+.011)*73.,2.));
   float secondGlint=exp(-pow((orbitalDist-.047)*94.,2.));
   vec3 ringTint=mix(vec3(.18,.48,1.),vec3(1.,.51,.19),smoothstep(-.40,.52,glass.x));
   platform+=ringTint*(.21*broadGlint+.72*fineGlint+.26*secondGlint)*arcZone;
   float rim=exp(-pow(abs(length(glass)-.996)*210.,2.));
   platform+=vec3(.41,.70,1.)*rim*.88;
   if(asTile<.5){
     float shadowArc=length((glass-vec2(.02,-.26))/vec2(1.19,.79))-.82;
     float eclipse=exp(-pow(shadowArc*13.,2.))*(.21+.53*outerGlass);
     float blackEdge=glass.y-.52+.27*glass.x*glass.x;
     float blackSweep=exp(-pow(blackEdge*11.1,2.));
     float glassVein=exp(-pow((blackEdge+.16)*18.,2.));
     float farFalloff=1.-smoothstep(.85,1.02,abs(glass.x));
     platform=mix(platform,vec3(.001,.002,.005),
                  clamp(eclipse*.66+(.70*blackSweep+.33*glassVein)*farFalloff,0.,.89));
     float knife=exp(-pow((blackEdge-.092)*67.,2.));
     float doubleLine=exp(-pow((blackEdge-.112)*108.,2.));
     float glossFade=farFalloff*(.39+.61*smoothstep(.04,.75,abs(glass.x)));
     platform+=ringTint*(.38*knife+.21*doubleLine)*glossFade;
     vec3 direction=sign(r+vec3(1e-5))*max(abs(r),vec3(1e-5));
     vec3 face0=(vec3(-${(4.79*classicBoardScale).toFixed(4)},-.997,-${(4.79*classicBoardScale).toFixed(4)})-world)/direction;
     vec3 face1=(vec3( ${(4.79*classicBoardScale).toFixed(4)}, .062, ${(4.79*classicBoardScale).toFixed(4)})-world)/direction;
     vec3 lows=min(face0,face1), highs=max(face0,face1);
     float enter=max(max(lows.x,lows.y),lows.z);
     float leave=min(min(highs.x,highs.y),highs.z);
     if(leave>max(.0001,enter)){
       float facet=world.y+max(0.,enter)*r.y;
       float lacquer=exp(-pow((facet-.044)*31.,2.));
       platform=mix(platform,vec3(.003,.005,.010),.76);
       platform+=vec3(.093,.14,.21)*lacquer*(.46+.64*f);
     }
     // Local obsidian reflection: deep glass around the Earth and a restrained
     // matching accent on the right, with narrow highlights at their edges.
     vec2 foot=world.xz-earthCenter.xz;
     float footDist=length(foot);
     float pocket=length((foot-vec2(.05,.70))/vec2(1.14,1.72))/earthRadius;
     float blackAround=exp(-pow((pocket-.87)*2.65,2.));
     float darkRim=exp(-pow((footDist-earthRadius*1.14)/(earthRadius*.40),2.));
     float contact=exp(-pow(footDist/(earthRadius*1.61),2.));
     float rightPocket=length((glass-vec2(.83,.20))/vec2(.18,.22));
     float rightDark=exp(-pow(rightPocket*1.28,2.));
     platform=mix(platform,vec3(.0006,.0014,.0042),
                  clamp(.60*blackAround+.32*contact+.18*darkRim+.51*rightDark,0.,.89));
     float coldEdge=exp(-pow((pocket-1.28)*13.,2.));
     float sideLight=.40+.60*smoothstep(-.84,.7,foot.y/(footDist+.01));
     float rightEdge=exp(-pow((rightPocket-.80)*10.,2.));
     platform+=vec3(.064,.145,.265)*coldEdge*sideLight*(.72+.35*f);
     platform+=vec3(.20,.097,.038)*rightEdge*.29;
     vec3 toEarth=world-earthCenter;
     float proj=dot(toEarth,r);
     float discriminant=proj*proj-dot(toEarth,toEarth)+earthRadius*earthRadius;
     if(discriminant>0. && proj<0.){
       float t=-proj-sqrt(discriminant);
       vec3 earthN=normalize(inverseEarthRotation*(toEarth+t*r));
       vec2 globeUV=vec2(fract(atan(earthN.z,-earthN.x)/6.2831853+1.),
                         .5+asin(clamp(earthN.y,-1.,1.))/3.14159265);
       vec3 mirrorEarth=texture2D(earthImage,globeUV).rgb;
       float limb=smoothstep(0.,earthRadius*earthRadius*.38,discriminant);
       platform=mix(platform,vec3(.002,.004,.010)+mirrorEarth*vec3(.21,.30,.45),
                    limb*(.52+.29*f));
     }
   }
   vec3 co=mix(platform*(1.-.65*darkEdge),tileColor,asTile);
   co+=vec3(.16,.28,.46)*f*.28;
   vec3 blackGlass=tint*.58+reflected*(.047+.056*f)+reflectedRing*.08+orbitLight*.57;
   co=mix(co,blackGlass,tileDark);
   gl_FragColor=vec4(co,1.);
   #include <colorspace_fragment>
 }`;

// In the three-way variant the table reflects a hexagonal solid rather
// than the former square frame. Clip rays against its three pairs of
// vertical faces and its top/bottom planes using a convex-prism slab test.
const hexApothem=(THREE_FRAME_RADIUS*classicBoardScale*Math.sqrt(3)/2).toFixed(5);
const threeSurfaceFragment=surfaceFragment
 .replace(/float darkEdge=1.-smoothstep\([^;]+;/,
   `float darkEdge=1.-smoothstep(${hexApothem},${(Number(hexApothem)+.495).toFixed(5)},max(abs(world.z),max(abs(.8660254*world.x+.5*world.z),abs(.8660254*world.x-.5*world.z))));`)
 .replace(/vec3 face0=\(vec3[\s\S]*?float leave=min\(min\(highs.x,highs.y\),highs.z\);/, `
     float ty0=(-.997-world.y)/direction.y;
     float ty1=(.062-world.y)/direction.y;
     float enter=min(ty0,ty1),leave=max(ty0,ty1);
     for(int k=0;k<3;k++){
       vec2 axis=k==0?vec2(0.,1.):k==1?vec2(.8660254,.5):vec2(.8660254,-.5);
       float origin=dot(world.xz,axis),speed=dot(r.xz,axis);
       if(abs(speed)<.00001){if(abs(origin)>${hexApothem})leave=-1.;}
       else{
         float lo=(-${hexApothem}-origin)/speed,hi=(${hexApothem}-origin)/speed;
         enter=max(enter,min(lo,hi));leave=min(leave,max(lo,hi));
       }
     }
 `);

export function CosmicSquare({light}:{light:boolean}){
 const planet=useContext(CosmicReflection);
 const uniforms=useMemo(()=>({planet:{value:planet},tint:{value:new T.Color(light?"#b2bdcc":obsidian)},
  surface:{value:1},tileDark:{value:light?0:1},tableR:{value:new T.Vector2(...tableRadii)},zCenter:{value:tableCenter}
 }),[planet,light]);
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

function CosmicFrame({planet}:{planet:T.Texture}){
 const frame=useMemo(()=>polishedTrim("#050d19",planet,.61),[planet]);
 const bevel=useMemo(()=>polishedTrim("#a7c7e9",planet,1.22),[planet]);
 React.useEffect(()=>()=>{frame.dispose();bevel.dispose();},[frame,bevel]);
 return <>
  <RoundedBox args={[9.58,.73,9.58]} position={[0,-.30,0]} radius={.05} smoothness={3} raycast={()=>{}}>
   <primitive object={frame} attach="material"/>
  </RoundedBox>
  {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
   <mesh position={[0,.065,4.755]} raycast={()=>{}}>
    <boxGeometry args={[9.52,.021,.036]}/>
    <primitive object={bevel} attach="material"/>
   </mesh>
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

function CosmicPieceMirror(){
 const mirror=useMemo(()=>{
   const plane=new Reflector(new T.PlaneGeometry(7.99,7.99),{
     textureWidth:512,textureHeight:512,clipBias:.001,color:0xffffff,multisample:0
   });
   const material=plane.material as T.ShaderMaterial, render=plane.onBeforeRender, black=new T.Color(0);
   plane.onBeforeRender=function(renderer,scene,camera,geometry,mat,group){
     const reflected=plane.getReflectionCamera(camera);
     const originalLayers=reflected.layers.mask, originalBackground=scene.background;
     reflected.layers.set(cosmicPieceReflectionLayer);
     scene.background=black;
     try { render.call(plane,renderer,scene,camera,geometry,mat,group); }
     finally { reflected.layers.mask=originalLayers; scene.background=originalBackground; }
   };
   material.transparent=true;
   material.depthWrite=false;
   material.blending=T.AdditiveBlending;
   material.fragmentShader=material.fragmentShader.replace("#include <tonemapping_fragment>",`
     gl_FragColor.rgb=texture2DProj(tDiffuse,vUv).rgb;
     gl_FragColor.a=.145;
     #include <tonemapping_fragment>
   `);
   plane.rotation.x=-Math.PI/2;
   plane.position.y=.081;
   plane.raycast=()=>{};
   return plane;
 },[]);
 React.useEffect(()=>()=>{mirror.geometry.dispose();mirror.dispose();},[mirror]);
 return <primitive object={mirror}/>;
}

// A solid spacecraft observation deck only for a coarse phone in landscape.
 // No transparency, atmospheric fade, fog or screen-space blur: a real metal
 // surface, panel joints, narrow integrated lighting and grounded pedestal.
const cosmicDeckFloor=-3.238;
const cosmicDeckRadius=13.65;
// Fixed in the same world-space axis and radius as the observation deck.
// The visible rear arc follows camera azimuth (the deck stays circular).
function CosmicLandscapeWindow({angle}:{angle:number}){
 const radius=cosmicDeckRadius-.20,opening=Math.PI/3,lower=cosmicDeckFloor+.25,upper=4.5;
 const path=(height:number,r=radius)=>new T.CatmullRomCurve3(Array.from({length:41},(_,i)=>{
  const a=-opening+2*opening*i/40;return new T.Vector3(r*Math.sin(a),height,-r*Math.cos(a));
 }));
 const rails=useMemo(()=>({bottom:path(lower),top:path(upper),light:path(lower+.11,radius-.10)}),[]);
 return <group name="Cosmic world-space symmetric observation window" rotation={[0,angle,0]}>
  <mesh raycast={()=>{}}><tubeGeometry args={[rails.bottom,80,.145,10,false]}/><meshPhysicalMaterial color="#263b4c" metalness={.62} roughness={.32} clearcoat={.45}/></mesh>
  <mesh raycast={()=>{}}><tubeGeometry args={[rails.top,80,.16,10,false]}/><meshPhysicalMaterial color="#223544" metalness={.64} roughness={.34} clearcoat={.38}/></mesh>
  <mesh raycast={()=>{}}><tubeGeometry args={[rails.light,80,.025,7,false]}/><meshStandardMaterial color="#477d9a" emissive="#245577" emissiveIntensity={.22} roughness={.42}/></mesh>
  {[-1,1].map(side=>{
   const a=side*opening,x=radius*Math.sin(a),z=-radius*Math.cos(a),y=(lower+upper)/2,h=upper-lower;
   return <group key={side}>
    <group position={[x,y,z]} rotation={[0,-a,0]}>
     <RoundedBox args={[.34,h+.30,.46]} radius={.07} smoothness={3} raycast={()=>{}}><meshPhysicalMaterial color="#293b4a" metalness={.64} roughness={.32} clearcoat={.48}/></RoundedBox>
     <mesh position={[-side*.105,0,.224]} raycast={()=>{}}><boxGeometry args={[.028,h-.13,.022]}/><meshStandardMaterial color="#6597b4" emissive="#286384" emissiveIntensity={.28}/></mesh>
     {[lower-y+.20,upper-y-.20].map(v=><RoundedBox key={v} args={[.49,.22,.59]} position={[0,v,0]} radius={.04} smoothness={2} raycast={()=>{}}><meshPhysicalMaterial color="#1b2b38" metalness={.56} roughness={.42}/></RoundedBox>)}
    </group>
    {/* Short, dark curved wall sectors close the edges of the window, all
        sitting on the same circular floor instead of a screen-space border. */}
    {[0,1,2,3].map(i=>{
     const span=Math.PI/24,phi=side*(opening+span*(i+.5)),w=radius*span+.028;
     return <group key={i} position={[radius*Math.sin(phi),(cosmicDeckFloor+upper)/2,-radius*Math.cos(phi)]} rotation={[0,-phi,0]}>
      <RoundedBox args={[w,upper-cosmicDeckFloor,.235]} radius={.045} smoothness={2} raycast={()=>{}}><meshPhysicalMaterial color={i%2?"#172735":"#192a38"} roughness={.48} metalness={.48}/></RoundedBox>
      <mesh position={[0,-2.62,.132]} raycast={()=>{}}><boxGeometry args={[w-.11,.037,.022]}/><meshStandardMaterial color="#416479" emissive="#244759" emissiveIntensity={.18}/></mesh>
      <mesh position={[-side*(w/2-.06),0,.132]} raycast={()=>{}}><boxGeometry args={[.041,upper-cosmicDeckFloor-.18,.022]}/><meshStandardMaterial color="#203442" roughness={.5} metalness={.38}/></mesh>
     </group>;
    })}
   </group>;
  })}
 </group>;
}
function CosmicLandscapeDeck(){
 const floorY=cosmicDeckFloor;
 return <group name="Cosmic landscape floor and contact support">
  {/* A low, physically modelled deck edge gives the surface actual thickness. */}
  <mesh position={[0,floorY-.13,0]} raycast={()=>{}}>
   <cylinderGeometry args={[13.65,13.82,.25,160]}/>
   <meshPhysicalMaterial color="#101d2c" roughness={.48} metalness={.55} clearcoat={.24}/>
  </mesh>
  <mesh position={[0,floorY,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
   <circleGeometry args={[13.65,160]}/>
   <shaderMaterial
    vertexShader={`varying vec2 local;void main(){local=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
    fragmentShader={`
      varying vec2 local;
      const float tau=6.28318530718;
      float narrowLine(float d,float halfWidth){
        float aa=max(fwidth(d),.012);
        return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
      }
      void main(){
       float r=length(local);
       float angle=atan(local.y,local.x);
       float sector=(angle/tau+.5)*24.;
       float spoke=(fract(sector+.5)-.5)*tau*r/24.;
       // Brushed metal panels with narrow recessed seams and bevel shoulders.
       float joint=min(min(min(abs(r-9.15),abs(r-10.12)),min(abs(r-11.05),abs(r-11.96))),abs(r-12.72));
       float seam=max(narrowLine(joint,.028),narrowLine(spoke,.024));
       float bevel=max(narrowLine(joint-.055,.018),narrowLine(spoke-.048,.014));
       float ring=floor(r/2.);
       float panelVariation=fract(sin(floor(sector+.5)*17.31+ring*61.37)*43758.54);
       float brush=.5+.5*sin(r*138.+sin(angle*22.)*.28);
       float key=.5+.5*cos(angle-.8);
       // The opaque floor is dark behind the table but catches a broad,
       // hard-surface reflection from the observation windows.
       float contact=smoothstep(7.10,8.05,r);
       float penumbra=smoothstep(8.9,12.25,r);
       vec3 metal=vec3(.011,.020,.032)*(0.76+.18*panelVariation+.12*brush);
       metal+=vec3(.012,.021,.032)*key*(.45+.55*penumbra);
       metal*=.30+.70*contact;
       metal*=.42+.58*penumbra;
       metal*=1.-.70*seam;
       metal+=vec3(.015,.024,.034)*bevel*(.3+.7*penumbra);
       // Realistic thin, interrupted inlaid deck lights; no bloom or haze.
       float strip=narrowLine(r-13.32,.026)*(1.-narrowLine(spoke,.17));
       float innerStrip=narrowLine(r-11.21,.018)*(1.-narrowLine(spoke,.38));
       // Recessed cable channel, tiny maintenance vents and inset lug marks.
       float recess=narrowLine(r-12.34,.075)*(1.-narrowLine(spoke,.33));
       float vent=(1.-smoothstep(.20,.24,abs(r-11.53)))*(1.-smoothstep(.19,.22,abs(spoke)))*narrowLine(fract(r*22.)-.5,.10);
       float lug=1.-smoothstep(.035,.058,length(vec2(r-12.13,abs(spoke)-.11)));
       float trace=narrowLine(r-10.46,.012)*(1.-narrowLine(spoke,.52));
       metal*=1.-.52*recess-.33*vent;
       metal+=lug*vec3(.025,.035,.044)*penumbra+trace*vec3(.006,.021,.029)*penumbra;
       metal+=strip*vec3(.025,.105,.15)+innerStrip*vec3(.010,.04,.06)*penumbra;
       gl_FragColor=vec4(max(metal,vec3(0.)),1.);
       #include <colorspace_fragment>
      }`}/>
  </mesh>
  {/* Low-profile deck service insets, physically raised by a few cm. */}
  {Array.from({length:16},(_,i)=>{
   const a=i*Math.PI/8,r=12.38;
   return <group key={i} position={[r*Math.sin(a),floorY+.025,-r*Math.cos(a)]} rotation={[0,-a,0]}>
    <RoundedBox args={[.71,.045,.30]} radius={.018} smoothness={2} raycast={()=>{}}><meshPhysicalMaterial color="#172631" roughness={.44} metalness={.54}/></RoundedBox>
    {[-.24,.24].map(x=><mesh key={x} position={[x,.025,0]} raycast={()=>{}}><boxGeometry args={[.045,.013,.17]}/><meshStandardMaterial color="#507f96" emissive="#2b5b75" emissiveIntensity={.18}/></mesh>)}
   </group>;
  })}
  {/* Low brushed-metal plinth meets the original pedestal at the floor. */}
  <mesh position={[0,-3.11,0]} raycast={()=>{}}>
   <cylinderGeometry args={[6.93,7.36,.25,128]}/>
   <meshPhysicalMaterial color="#203749" roughness={.38} metalness={.48} clearcoat={.38}/>
  </mesh>
  <mesh position={[0,-3.18,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
   <torusGeometry args={[7.28,.028,8,128]}/>
   <meshStandardMaterial color="#4d6780" roughness={.35} metalness={.42}/>
  </mesh>
 </group>;
}
function CrystalTable({planet,three=false,phoneLandscape=false}:{planet:T.Texture;three?:boolean;phoneLandscape?:boolean}){
 const map=useLoader(T.TextureLoader,earthMap);
 map.colorSpace=T.SRGBColorSpace;
 const glassRim=useMemo(()=>polishedTrim("#5b82af",planet,2.34,true),[planet]);
 const brightRim=useMemo(()=>polishedTrim("#d9eaff",planet,1.91),[planet]);
 const foot=useMemo(()=>polishedTrim("#182a40",planet,1.38),[planet]);
 React.useEffect(()=>()=>{glassRim.dispose();brightRim.dispose();foot.dispose();},[glassRim,brightRim,foot]);
 const uniforms=useMemo(()=>({
   planet:{value:planet},tint:{value:new T.Color("#263b54")},surface:{value:2},tileDark:{value:0},
   tableR:{value:new T.Vector2(...tableRadii)},zCenter:{value:tableCenter},
   earthImage:{value:map},earthCenter:{value:new T.Vector3(globeX,tableTop+globeElevation*globeScale,globeZ)},
   earthRadius:{value:globeRadius*globeScale},
   inverseEarthRotation:{value:new T.Matrix3().setFromMatrix4(
     new T.Matrix4().makeRotationFromEuler(new T.Euler(...globeOrientation))
   ).transpose()},
 }),[planet,map]);
 return <>
  <RoundTableBody
   slab={<primitive object={glassRim} attach="material"/>}
   support={phoneLandscape?<meshPhysicalMaterial color="#21384d" roughness={.33} metalness={.45} clearcoat={.55}/>:<primitive object={foot} attach="material"/>}
   foot={<meshPhysicalMaterial color="#182a40" roughness={.25} metalness={.56} clearcoat={.8}/>}
   surface={<shaderMaterial uniforms={uniforms} vertexShader={surfaceVertex} fragmentShader={three?threeSurfaceFragment:surfaceFragment}/>}
  >
   {[[-1.010,7.56,.024],[-1.074,7.626,.013],[-1.435,7.571,.020]].map(([y,r,w])=>
    <mesh key={y} position={[0,y,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
      <torusGeometry args={[r,w,9,192]}/>
      <primitive object={brightRim} attach="material"/>
    </mesh>)}
  </RoundTableBody>
  {!three&&<RoundedBox args={[9.45*classicBoardScale,.335,9.45*classicBoardScale]} position={[0,-.8325,0]} radius={.047} smoothness={3} raycast={()=>{}}>
    <meshPhysicalMaterial color="#080f1c" roughness={.20} metalness={.52} clearcoat={.87}/>
  </RoundedBox>}
 </>;
}

function EarthGlobe(){
 const map=useLoader(T.TextureLoader,earthMap);
 map.colorSpace=T.SRGBColorSpace;
 return <group name="Royal Cosmic Earth globe" position={[globeX,tableTop,globeZ]} scale={globeScale}>
  <mesh position={[0,.041,0]}><cylinderGeometry args={[.45,.53,.082,48]}/><meshPhysicalMaterial color="#10253a" metalness={.24} roughness={.26} clearcoat={.6}/></mesh>
  <mesh position={[0,.143,0]}><cylinderGeometry args={[.095,.19,.15,36]}/><meshStandardMaterial color="#385066" metalness={.45} roughness={.22}/></mesh>
  <group position={[0,globeElevation,0]} rotation={globeOrientation}>
   <mesh>
    <sphereGeometry args={[globeRadius,64,48]}/>
    <meshPhysicalMaterial map={map} color="#dcecff" emissiveMap={map} emissive="#a4c6ff" emissiveIntensity={.42}
      metalness={0} roughness={.43} clearcoat={.25} clearcoatRoughness={.23} specularIntensity={.38}/>
   </mesh>
   <mesh renderOrder={3} raycast={()=>{}}>
    <sphereGeometry args={[.622,64,48]}/>
    <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending}
     vertexShader={`
      varying vec3 earthNormal;
      varying vec3 earthEye;
      void main(){
       vec4 v=modelViewMatrix*vec4(position,1.);
       earthNormal=normalize(normalMatrix*normal);
       earthEye=normalize(-v.xyz);
       gl_Position=projectionMatrix*v;
      }`}
     fragmentShader={`
      varying vec3 earthNormal;
      varying vec3 earthEye;
      void main(){
       float rim=pow(1.-clamp(dot(normalize(earthNormal),normalize(earthEye)),0.,1.),4.);
       gl_FragColor=vec4(.17,.43,.90,rim*.46);
       #include <colorspace_fragment>
      }`}/>
   </mesh>
  </group>
 </group>;
}

export default function CosmicRoom({angle,children,three=false}:{angle:number;children:React.ReactNode;three?:boolean}){
 const planet=usePanorama(horizon);
 const phoneLandscape=useCosmicPhoneLandscape();
 return <CosmicReflection.Provider value={planet}>
  <BoardCamera angle={angle} scale={three?THREE_CAMERA_SCALE:.95} showTableRim frameDrop={three?THREE_FRAME_DROP:roundTableFrameDrop}/>
  <hemisphereLight args={["#d2e8ff","#3d5675",1.33]}/>
  <directionalLight position={[-6,8,4]} color="#c6e4ff" intensity={2.1}/>
  <directionalLight position={[6,5,-4]} color="#ffd2a1" intensity={2.6}/>
  <CosmicBackdrop angle={angle} planet={planet} phoneLandscape={phoneLandscape}/>
  {phoneLandscape&&<><CosmicLandscapeDeck/><CosmicLandscapeWindow angle={angle}/></>}
  <CrystalTable planet={planet} three={three} phoneLandscape={phoneLandscape}/>
  <EarthGlobe/>
  <group scale={[classicBoardScale,1,classicBoardScale]}>{!three&&<><CosmicFrame planet={planet}/><CosmicPieceMirror/></>}{children}</group>
 </CosmicReflection.Provider>;
}
