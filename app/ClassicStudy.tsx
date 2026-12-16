"use client";
import ClassicSalon from "./ClassicSalon";
import {useLoader} from "@react-three/fiber";
import * as T from "three";

export default function ClassicStudy(){
 const stone=useLoader(T.TextureLoader,"/backgrounds/royal-marble-natural.png");
 stone.colorSpace=T.SRGBColorSpace;
 stone.anisotropy=8;
 return <group>
  <ClassicSalon/>
  <mesh position={[0,-1.28,0]}>
    <cylinderGeometry args={[10.8,10.72,.53,160]}/><meshStandardMaterial color="#331c0c"/>
  </mesh>
  <mesh position={[0,-1.005,0]} rotation={[-Math.PI/2,0,0]}>
   <circleGeometry args={[10.8,160]}/>
   <shaderMaterial uniforms={{marble:{value:stone}}}
    vertexShader={`varying vec2 p;varying vec3 world;
      void main(){p=position.xy;world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`}
    fragmentShader={`varying vec2 p;varying vec3 world;uniform sampler2D marble;
      void main(){
       vec3 c=texture2D(marble,p/21.6+.5).rgb;
       vec2 eye=normalize(cameraPosition.xz-world.xz);
       for(int i=0;i<4;i++){
         vec2 lamp=vec2(i<2?-8.:8.,mod(float(i),2.)<.5?-11.:11.);
         vec2 d=vec2(p.x,-p.y)-lamp;
         float w=length(d-eye*dot(d,eye));
         c+=vec3(1.,.43,.10)*(1.16*exp(-w*w*5.)+.31*exp(-w*w*.55))*exp(-length(d)*.18);
       }
       vec2 fireDelta=vec2(13.,0.)-vec2(p.x,-p.y);
       float streak=length(fireDelta-eye*dot(fireDelta,eye));
       c+=vec3(1.,.31,.064)*exp(-streak*streak*.32)*exp(-length(fireDelta)*.27)*1.12;
       vec2 edge=abs(p)-4.79;
       c*=.32+.68*smoothstep(0.,.61,length(max(edge,0.)));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
      }`}/>
  </mesh>
 </group>
}
