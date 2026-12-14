"use client";
import React, { useLayoutEffect, useMemo } from "react";
import { useLoader, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

const cyan = "#66eaff";
const gold = "#ffda99";
const sky = "/backgrounds/skyline.webp";
const tau = Math.PI * 2;

function Orbit({angle}:{angle:number}) {
  const {camera,size,invalidate} = useThree();
  useLayoutEffect(()=>{
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const elevation = Math.PI * 30 / 180;
    const radius = 23.4 * Math.cos(elevation);
    camera.position.set(radius*Math.sin(angle),23.4*Math.sin(elevation),radius*Math.cos(angle));
    camera.lookAt(0,0,0);
    camera.setViewOffset(size.width,size.height,0,-.05*size.height,size.width,size.height);
    invalidate();
  },[angle,camera,size,invalidate]);
  return null;
}

function LightRing({r,y,color=cyan,width=.018}:{r:number;y:number;color?:string;width?:number}) {
  return <mesh position={[0,y,0]} rotation={[-Math.PI/2,0,0]}>
    <torusGeometry args={[r,width,6,144]}/><meshBasicMaterial color={color} toneMapped={false}/>
  </mesh>;
}

function Frame() {
  return <>
    <RoundedBox args={[9.58,.73,9.58]} position={[0,-.30,0]} radius={.058} smoothness={3}>
      <meshStandardMaterial color="#405668" metalness={.52} roughness={.4}/>
    </RoundedBox>
    {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
      {[4.03,4.59,4.72].map(r=><mesh key={r} position={[0,.071,r]}>
        <boxGeometry args={[r*2,.008,r===4.03 ? .033 : .022]}/>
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
    <group position={[9.7,-3.3,-11.2]} rotation={[0,-.48,0]}>
      <Contact radius={2.6}/><mesh position={[0,.26,0]}><cylinderGeometry args={[1.3,1.08,.52,36]}/><meshStandardMaterial color="#263244" metalness={.8}/></mesh>
      <RoundedBox args={[3.4,.85,2.4]} position={[0,.74,0]} radius={.4}><meshStandardMaterial color="#28364d"/></RoundedBox>
      <RoundedBox args={[3.55,2.15,.84]} position={[0,1.4,-.92]} rotation={[-.26,0,0]} radius={.4}><meshStandardMaterial color="#34496a"/></RoundedBox>
      {[-1,1].map(n=><RoundedBox key={n} args={[.54,1.2,2.3]} position={[1.52*n,1.05,0]} radius={.25}><meshStandardMaterial color="#25354b"/></RoundedBox>)}
      <RoundedBox args={[1.35,1.12,.42]} position={[.46,1.57,-.32]} rotation={[-.26,0,-.25]} radius={.2}><meshStandardMaterial color={["#17789d","#2b6079","#987456","#455585"][index]}/></RoundedBox>
    </group>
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

function Skyline() {
  const original = useLoader(THREE.TextureLoader,sky);
  const scene = useThree(s=>s.scene);
  const [city,env] = useMemo(()=>{
    const map=original.clone();
    map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=THREE.MirroredRepeatWrapping;
    map.repeat.set(-4,1);
    map.offset.x=2.485;
    map.needsUpdate=true;
    const reflection=original.clone();
    reflection.mapping=THREE.EquirectangularReflectionMapping;
    reflection.colorSpace=THREE.SRGBColorSpace;
    reflection.needsUpdate=true;
    return [map,reflection];
  },[original]);
  useLayoutEffect(()=>{
    const prev=scene.environment;
    scene.environment=env;
    return ()=>{scene.environment=prev;city.dispose();env.dispose();};
  },[scene,city,env]);
  return <>
    <mesh position={[0,-1.65,0]}>
      <cylinderGeometry args={[23,23,9.3,160,1,true]}/>
      <meshBasicMaterial side={THREE.BackSide} map={city} toneMapped={false}/>
    </mesh>
    <mesh position={[0,-3.34,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[18,128]}/><meshStandardMaterial color="#192233" metalness={.3} roughness={.66}/>
    </mesh>
    <LightRing r={17.8} y={-3.23} width={.055}/>
    <LightRing r={17.82} y={4} color={gold} width={.058}/>
    <LightRing r={17.77} y={3.86} color="#354961" width={.09}/>
    {Array.from({length:24},(_,i)=><group key={i} rotation={[0,(i+.5)*tau/24,0]}>
      <mesh position={[0,.4,-17.85]}><boxGeometry args={[i%4===0 ? .34 : .085,7.6,.24]}/><meshStandardMaterial color="#1e334a" metalness={.6}/></mesh>
      {i%4===0 && <mesh position={[.14,.4,-17.71]}><boxGeometry args={[.025,7.6,.015]}/><meshBasicMaterial color={gold}/></mesh>}
    </group>)}
    {Array.from({length:4},(_,i)=><Lounge key={i} index={i}/>)}
    <mesh position={[0,-1.035,0]}>
      <cylinderGeometry args={[9.65,9.52,.69,144]}/>
      <meshPhysicalMaterial color="#162c44" roughness={.2} metalness={.6} clearcoat={.95} clearcoatRoughness={.14}/>
    </mesh>
    <mesh position={[0,-.68,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[9.64,144]}/>
      <shaderMaterial uniforms={{skyline:{value:city}}}
        vertexShader={`
          varying vec3 pos;
          void main(){
            pos=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
          }`}
        fragmentShader={`
          varying vec3 pos;
          uniform sampler2D skyline;
          void main(){
            vec3 ray=reflect(normalize(pos-cameraPosition),vec3(0.,1.,0.));
            float u=atan(ray.x,-ray.z)/6.2831853;
            float v=clamp(.15+.45*(ray.y-.4),.01,.36);
            vec3 light=vec3(0.);
            for(int i=-4;i<=4;i++){
              light+=texture2D(skyline,vec2(.485+u*4.,v+float(i)*.024)).rgb/9.;
            }
            float d=max(abs(pos.x),abs(pos.z))-4.76;
            float gloss=pow(max(0.,cos(u*25.13+.68)),22.);
            float lamps=pow(max(0.,cos(u*25.13-1.42)),60.);
            vec3 c=vec3(.006,.015,.031)+.095*light+gloss*vec3(.002,.09,.16)+lamps*vec3(.085,.046,.017);
            gl_FragColor=vec4(c*(.21+.79*smoothstep(0.,.75,d)),1.);
            #include <colorspace_fragment>
          }`}/>
    </mesh>
    <LightRing r={9.57} y={-.67} width={.034}/>
    <LightRing r={9.48} y={-.675} color="#546c8a"/>

    <Frame/>
  </>;
}

export default function FutureRoom({angle,children}:{angle:number;children:React.ReactNode}) {
  return <>
    <Orbit angle={angle}/>
    <hemisphereLight args={["#deedff","#5278a9",1.58]}/>
    <directionalLight position={[4,10,6]} intensity={2.2} color="#f4fbff"/>
    <directionalLight position={[-7,6,-5]} intensity={1.1} color="#66e4ff"/>
    <pointLight position={[-9.5,-.6,-11.6]} color="#ffb571" intensity={10}/>
    <Skyline/>
    {children}
  </>;
}
