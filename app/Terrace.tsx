"use client";
import React,{useMemo} from "react";
import * as T from "three";
import {RoundedBox} from "@react-three/drei";
import {useLoader} from "@react-three/fiber";
import {Contact} from "./FutureRoom";

function Lantern(){
 return <group>
  {[.15,1.8].map(y=><mesh key={y} position={[0,y,0]}><boxGeometry args={[1.3,.24,1.3]}/><meshStandardMaterial color="#53290d"/></mesh>)}
  <mesh position={[0,1,0]}><boxGeometry args={[.91,1.41,.91]}/><meshBasicMaterial color="#ffe7a4" toneMapped={false}/></mesh>
  {[-.5,.5].flatMap(x=>[-.5,.5].map(z=><mesh key={x+','+z} position={[x,1,z]}><boxGeometry args={[.12,1.55,.12]}/><meshStandardMaterial color="#642909"/></mesh>))}
  <mesh position={[0,2.12,0]} rotation={[0,Math.PI/4,0]}><coneGeometry args={[1.28,.78,4]}/><meshStandardMaterial color="#301408"/></mesh>
  <pointLight color="#ff9a32" position={[0,1,0]} intensity={9} distance={6}/>
  <Contact radius={1.6}/>
 </group>
}

// Seeded clusters of leaves and sakura petals, batched into a single draw.
function Planting(){
 const plants=useMemo(()=>{
  let seed=812;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const m=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x8097aa,roughness:1,envMapIntensity:0,flatShading:true}),48000);
  const o=new T.Object3D();
  for(let i=0;i<240;i++){
   const a=Math.floor(i/60)*Math.PI/2;
   const side=i%2?1:-1;
   const x=side*(6.4+rand()*3.4), z=-9.65+rand()*1.25;
   const pink=i%5<2;
   const h=(pink?2.45:1.55)+rand()*1.45;
   for(let j=0;j<200;j++){
    const t=rand()*6.283, v=rand();
    const d=pink?.34*Math.sqrt(rand())*(1.-v*.8):rand()*1.18;
    const y=pink?v*1.14:v*.85-.7*d*d;
    const px=x+Math.sin(t)*d+v*.22*side, pz=z+Math.cos(t)*d;
    o.position.set(px*Math.cos(a)-pz*Math.sin(a),h+y,px*Math.sin(a)+pz*Math.cos(a));
    o.rotation.set(rand()-.5,t,rand()-.5);
    const s=(.55+rand())*(pink?.057:.124);
    o.scale.set(s*(pink?1:1.9),s*.39,s);
    o.updateMatrix();
    m.setMatrixAt(i*200+j,o.matrix);
    m.setColorAt(i*200+j,new T.Color().setHSL(pink?.737+rand()*.052:.315+rand()*.085,pink?.71:.78,(pink?.56:.045)+rand()*(pink?.28:.15)+y*.058,T.SRGBColorSpace));
   }
  }
  return m;
 },[]);
 return <primitive object={plants}/>;
}

export default function Terrace({wood,angle}:{wood:T.Texture;angle:number}){
 const garden=useLoader(T.TextureLoader,"/backgrounds/niwaki.png");
 garden.colorSpace=T.SRGBColorSpace;
 const uniforms=useMemo(()=>({garden:{value:garden},azimuth:{value:0}}),[garden]);
 const backdrop=React.useRef<T.ShaderMaterial>(null);
 React.useLayoutEffect(()=>{if(backdrop.current) backdrop.current.uniforms.azimuth.value=angle},[angle]);
 return <group position={[0,-4,0]}>
  {/* Perspective-correct distant scenery behind the physical railing and flower beds. */}
  <mesh raycast={()=>null} frustumCulled={false} renderOrder={-100}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial ref={backdrop} depthWrite={false} uniforms={uniforms}
     vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`}
     fragmentShader={`
      varying vec2 v;
      uniform sampler2D garden;
      uniform float azimuth;
      void main(){
       float u=.49+.64*(v.x-.5)-azimuth/6.2831853;
       float y=clamp((v.y-.40)*1.57,.001,.999);
       vec3 c=texture2D(garden,vec2(fract(u)*.93,y)).rgb;
       float t=fract(u);
       if(t<.07)c=mix(texture2D(garden,vec2(.93+t,y)).rgb,c,smoothstep(0.,.07,t));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
      }`}/>
  </mesh>
  {Array.from({length:24},(_,i)=><mesh key={i} position={[0,-.11,i-11.5]}>
    <boxGeometry args={[24,.22,.968]}/>
    <meshStandardMaterial map={wood} color={["#605e53","#725f4c","#564f49","#706558"][i%4]} roughness={.49} onBeforeCompile={shader=>{
     shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`
       #include <uv_vertex>
       vMapUv=vec2(.5+position.x*.015,.24+.09*sin(modelMatrix[3].z*2.)+.043*position.z);
     `);
    }}/>
  </mesh>)}
  <group position={[0,.015,0]} scale={[1,1,.97]}><Contact radius={8.9}/></group>
  {[-4.92,4.92].flatMap(x=>[-4.92,4.92].map(z=>
    <group key={x+','+z} position={[x,0,z]}>
      <RoundedBox args={[.86,3,.86]} radius={.065} position={[0,1.5,0]}><meshStandardMaterial color="#301607"/></RoundedBox>
      <mesh position={[0,.17,0]}><boxGeometry args={[.92,.34,.92]}/><meshStandardMaterial color="#27130d"/></mesh>
      <group position={[0,.024,0]}><Contact radius={1.65}/></group>
    </group>))}
  {[0,1,2,3].map(n=><group key={n} rotation={[0,n*Math.PI/2,0]}>
    <mesh position={[0,2.59,-4.92]}><boxGeometry args={[9.9,.75,.42]}/><meshStandardMaterial color="#331307"/></mesh>
    <group position={[-7.1,.01,-5.75]}><Lantern/></group>
    <group position={[6.1,.01,-7.65]}><Lantern/></group>
    <mesh position={[0,1,-9.9]}><boxGeometry args={[23,.19,.3]}/><meshStandardMaterial color="#673316"/></mesh>
    <mesh position={[0,.42,-9.9]}><boxGeometry args={[23,.14,.23]}/><meshStandardMaterial color="#673413"/></mesh>
    {Array.from({length:28},(_,i)=><mesh key={i} position={[(i-13.5)*.81,.69,-9.9]}><boxGeometry args={[.09,.55,.09]}/><meshStandardMaterial color="#8c512b"/></mesh>)}
    {[-9.9,-5.7,0,5.7].map(x=><mesh key={x} position={[x,.64,-9.9]}><boxGeometry args={[.35,1.28,.35]}/><meshStandardMaterial color="#6a3616"/></mesh>)}
  </group>)}
  <Planting/>
 </group>
}
