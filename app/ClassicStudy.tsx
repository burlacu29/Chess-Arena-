"use client";
import {useLayoutEffect,useMemo,useRef} from "react";
import {useLoader,useThree} from "@react-three/fiber";
import * as T from "three";
import ClassicArmchairs from "./ClassicArmchairs";
import {RoundTableBody} from "./RoundTableBody";
export const classicHearth="/backgrounds/royal-classic-oak-hearth.png";
const surround="/backgrounds/royal-classic-oak-surround.png";

function OakRoom({angle}:{angle:number}){
 const [hearth,room]=useLoader(T.TextureLoader,[classicHearth,surround]);
 hearth.colorSpace=T.SRGBColorSpace;
 room.colorSpace=T.SRGBColorSpace;
 room.wrapS=T.RepeatWrapping;
 const invalidate=useThree(s=>s.invalidate);
 const mat=useRef<T.ShaderMaterial>(null);
 const uniforms=useMemo(()=>({hearth:{value:hearth},room:{value:room},yaw:{value:0}}),[hearth,room]);
 useLayoutEffect(()=>{
   if(mat.current)mat.current.uniforms.yaw.value=angle;
   invalidate();
 },[angle,invalidate]);
 return <mesh frustumCulled={false} renderOrder={-100} raycast={()=>{}}>
  <planeGeometry args={[2,2]}/>
  <shaderMaterial ref={mat} uniforms={uniforms} depthTest={false} depthWrite={false}
   vertexShader={`
    varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
   `}
   fragmentShader={`
    uniform sampler2D hearth,room;
    uniform float yaw;
    varying vec2 uv0;
    void main(){
      // Each pixel follows a fixed direction in the room. The hearth slides
      // out of view instead of the whole frame switching between two photos.
      float unwrapped=atan((uv0.x-.5)*1.48)-yaw;
      float bearing=atan(sin(unwrapped),cos(unwrapped));
      float y=uv0.y;
      float panelY=y-.13*sin(3.14159265*y);
      float frontX=.50+tan(clamp(bearing,-.78,.78))/1.72;
      vec2 frontUV=vec2(frontX,panelY);
      // Match the wall/floor join in the two sources before blending.
      float roomY=y<.63?mix(.065,.30,y/.63):mix(.30,.925,(y-.63)/.37);
      vec2 roomUV=vec2(.5+bearing/6.2831853,roomY);
      vec3 h=texture2D(hearth,clamp(frontUV,.001,.999)).rgb;
      vec3 r=texture2D(room,roomUV).rgb;
      float feather=smoothstep(.005,.11,frontX)*(1.-smoothstep(.89,.995,frontX));
      float hearthCoverage=feather*(1.-smoothstep(.52,.75,abs(bearing)));
      // The lower side panels contain photographed chairs. Use the
      // empty surround there and render the armchairs as world geometry.
      float fireplace=1.-smoothstep(.15,.23,abs(frontX-.50));
      float aboveChairs=smoothstep(.70,.77,panelY);
      gl_FragColor=vec4(mix(r,h,hearthCoverage*max(fireplace,aboveChairs)),1.);
      #include <colorspace_fragment>
    }
   `}/>
 </mesh>;
}

export default function ClassicStudy({angle}:{angle:number}){
 const stone=useLoader(T.TextureLoader,"/backgrounds/royal-marble-natural.png");
 stone.colorSpace=T.SRGBColorSpace;
 stone.anisotropy=8;
 return <>
  <OakRoom angle={angle}/>
  <ClassicArmchairs/>
  <RoundTableBody
   slab={<meshPhysicalMaterial map={stone} color="#674936" roughness={.22} metalness={.21} clearcoat={.91}/>}
   support={<meshPhysicalMaterial map={stone} color="#44332b" roughness={.36} metalness={.10} clearcoat={.44}/>}
   foot={<meshPhysicalMaterial map={stone} color="#3c2c22" roughness={.29} metalness={.14}/>}
   surface={
    <shaderMaterial uniforms={{marble:{value:stone}}}
     vertexShader={`
      varying vec2 p;varying vec3 world;
      void main(){p=position.xy;world=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
     `}
     fragmentShader={`
      varying vec2 p;varying vec3 world;uniform sampler2D marble;
      float warmReflection(vec2 origin,float spread){
        vec2 eye=normalize(cameraPosition.xz-world.xz);
        vec2 d=world.xz-origin;
        float streak=dot(d,vec2(-eye.y,eye.x));
        return exp(-streak*streak*spread)*exp(-dot(d,d)*.031);
      }
      void main(){
        vec3 c=texture2D(marble,p/21.6+.5).rgb*.66;
        c+=vec3(.95,.44,.10)*warmReflection(vec2(6.6,-7.2),.85)*.48;
        c+=vec3(.98,.36,.065)*warmReflection(vec2(.2,-8.4),.15)*.27;
        float boardContact=1.-smoothstep(.0,.54,max(abs(world.x),abs(world.z))-5.236);
        c*=.93-.54*boardContact;
        float rim=smoothstep(6.7,7.58,length(p));
        c+=vec3(.028,.012,.004)*rim*rim;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }
     `}/>
   }>
   <mesh position={[0,-3.22,0]} rotation={[-Math.PI/2,0,0]} renderOrder={-2} raycast={()=>{}}>
    <planeGeometry args={[15.4,15.4]}/>
    <shaderMaterial transparent depthWrite={false}
     vertexShader={`
      varying vec2 shadowUv;
      void main(){shadowUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
     `}
     fragmentShader={`
      varying vec2 shadowUv;
      void main(){
       float edge=max(length(shadowUv-.5)-.30,0.);
       gl_FragColor=vec4(.062,.029,.012,.39*(1.-smoothstep(.006,.17,edge)));
      }`}/>
   </mesh>
  </RoundTableBody>
 </>;
}
