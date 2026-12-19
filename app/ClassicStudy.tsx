"use client";
import {useLayoutEffect,useMemo,useRef} from "react";
import {useLoader,useThree} from "@react-three/fiber";
import * as T from "three";

export const classicHearth="/backgrounds/royal-classic-oak-hearth.png";
const surround="/backgrounds/royal-classic-oak-surround.png";
const tablePosition=1.06, tableX=.99, tableZ=.801;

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
      float a=atan(sin(yaw),cos(yaw));
      float side=smoothstep(.18,.72,abs(a));
      float panelY=uv0.y-.13*sin(3.14159265*uv0.y);
      vec2 frontUV=vec2(.535+(uv0.x-.5)/.93+.25*a,panelY);
      vec2 roomUV=vec2(.5+(-a+atan((uv0.x-.5)*1.48))/6.2831853,.095+.81*uv0.y);
      vec3 h=texture2D(hearth,clamp(frontUV,.001,.999)).rgb;
      vec3 r=texture2D(room,roomUV).rgb;
      gl_FragColor=vec4(mix(h,r,side),1.);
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
  {/* Same top outline, depth scale and slab thickness as Royal Futuristic.
      The top sits under the deeper Classic board frame, not inside it. */}
  <group position={[0,0,tablePosition]} scale={[tableX,1,tableZ]}>
   <mesh position={[0,-1.239,0]}>
    <cylinderGeometry args={[9.65,9.52,.47,144]}/>
    <meshPhysicalMaterial color="#312016" roughness={.3} metalness={.25} clearcoat={.75}/>
   </mesh>
   <mesh position={[0,-1,0]} rotation={[-Math.PI/2,0,0]}>
    <circleGeometry args={[9.64,144]}/>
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
        float boardContact=1.-smoothstep(.0,.54,max(abs(world.x),abs(world.z))-4.76);
        c*=.93-.54*boardContact;
        float rim=smoothstep(8.7,9.64,length(p));
        c+=vec3(.028,.012,.004)*rim*rim;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }
     `}/>
   </mesh>
  </group>
 </>;
}
