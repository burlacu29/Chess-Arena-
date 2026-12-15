"use client";
import React,{useMemo,useLayoutEffect,useRef} from "react";
import * as T from "three";
import {RoundedBox} from "@react-three/drei";
import {useLoader,useThree} from "@react-three/fiber";
import {Contact} from "./FutureRoom";

function Orbit({angle}:{angle:number}){
 const {camera,size,invalidate}=useThree();
 useLayoutEffect(()=>{
   if(!(camera instanceof T.PerspectiveCamera))return;
   const elevation=.51;
   // A longer lens reduces perspective changes while keeping the board framing.
   const distance=54;
   const radius=distance*Math.cos(elevation);
   camera.position.set(radius*Math.sin(angle),distance*Math.sin(elevation),radius*Math.cos(angle));
   camera.lookAt(0,0,0);
   camera.fov=2*Math.atan(Math.max(6.6,8.55*size.height/size.width)/distance)*180/Math.PI;
   camera.setViewOffset(size.width,size.height,0,-.021*size.height,size.width,size.height);
   camera.updateProjectionMatrix();invalidate();
 },[angle,camera,size,invalidate]);
 return null;
}

function Lamp({post=0}:{post?:number}){
 return <group>
  {post>0 && <mesh position={[0,post/2,0]}><cylinderGeometry args={[.14,.21,post,12]}/><meshStandardMaterial color="#53220d"/></mesh>}
  <Contact radius={1.5}/>
  <group position={[0,post,0]}>
   {[.12,.33,1.53,1.81].map((y,i)=><mesh key={y} position={[0,y,0]}>
    <boxGeometry args={i===0||i===3?[1.32,.16,1.32]:[1.13,.075,1.13]}/><meshStandardMaterial color="#49200a"/></mesh>)}
   <mesh position={[0,1,0]}><boxGeometry args={[.93,1.6,.93]}/><meshBasicMaterial color="#ffe7ab" toneMapped={false}/></mesh>
   {[0,1,2,3].map(n=><group key={n} rotation={[0,n*Math.PI/2,0]}>
    {[-.5,0].map(x=><mesh key={x} position={[x,1,.5]}><boxGeometry args={[x?.112:.042,1.78,.09]}/><meshStandardMaterial color="#56220c"/></mesh>)}
   </group>)}
   <mesh position={[0,2.1,0]} rotation={[0,Math.PI/4,0]}><cylinderGeometry args={[.17,1.12,.45,4]}/><meshStandardMaterial color="#55240f" metalness={.48}/></mesh>
   <mesh position={[0,2.4,0]}><sphereGeometry args={[.115,12,10]}/><meshStandardMaterial color="#b5762b"/></mesh>
   <pointLight position={[0,1,0]} color="#ff9e38" intensity={30} distance={7}/>
   <sprite position={[0,1,0]} scale={[3.4,3.4,1]}>
    <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending}
     vertexShader={`varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*3.4;p.z+=.84;gl_Position=projectionMatrix*p;}`}
     fragmentShader={`varying vec2 v;void main(){gl_FragColor=vec4(1.,.51,.08,.56*pow(max(0.,1.-length(v-.5)*2.),2.));}`}/>
   </sprite>
  </group>
 </group>
}

function Chair(){
 const photo=useLoader(T.TextureLoader,"/backgrounds/sakura-reference.png");
 const cloth=useMemo(()=>{
   const t=photo.clone();t.colorSpace=T.SRGBColorSpace;
   t.offset.set(.043,.478);t.repeat.set(.078,.127);t.needsUpdate=true;return t;
 },[photo]);
 React.useEffect(()=>()=>cloth.dispose(),[cloth]);
 const timber=(x:number,y:number,z:number,w:number,h:number,d:number,key:string)=>
  <RoundedBox key={key} position={[x,y,z]} args={[w,h,d]} radius={.052} smoothness={2}>
   <meshPhysicalMaterial color="#7a3615" roughness={.38} clearcoat={.4}/>
  </RoundedBox>;
 return <group>
  <Contact radius={2.75}/>
  {timber(0,1,0,3.3,.28,2.94,"seat")}
  {[-1,1].map(s=><group key={s}>
   {timber(s*1.52,1,1.29,.21,2,.22,"front")}
   {timber(s*1.52,1.91,-1.3,.23,3.82,.22,"back")}
   {timber(s*1.52,2,0,.32,.17,3.19,"arm")}
  </group>)}
  {timber(0,3.67,-1.31,3.24,.39,.26,"rail")}
  {Array.from({length:9},(_,i)=>timber((i-4)*.303,2.28,-1.28,.13,2.41,.13,"s"+i))}
  <RoundedBox position={[0,1.3,.07]} args={[2.89,.38,2.62]} radius={.17}><meshStandardMaterial color="#deb886"/></RoundedBox>
  <RoundedBox position={[0,2.35,-.76]} rotation={[-.22,0,-.075]} args={[2.42,1.88,.5]} radius={.245}>
   <meshStandardMaterial map={cloth} roughness={.91}/>
  </RoundedBox>
 </group>
}

export default function Terrace({angle}:{angle:number}){
 const {size}=useThree();
 const deck=useLoader(T.TextureLoader,"/backgrounds/cedar.png");
 deck.colorSpace=T.SRGBColorSpace;deck.wrapS=deck.wrapT=T.MirroredRepeatWrapping;
 const garden=useLoader(T.TextureLoader,"/backgrounds/sakura-orbit.png");
 garden.colorSpace=T.SRGBColorSpace;
 const uniforms=useMemo(()=>({garden:{value:garden},angle:{value:0},aspect:{value:1}}),[garden]);
 const bg=useRef<T.ShaderMaterial>(null);
 useLayoutEffect(()=>{if(bg.current){
   bg.current.uniforms.angle.value=angle;
   bg.current.uniforms.aspect.value=size.width/size.height;
 }},[angle,size.width,size.height]);
 return <group position={[0,-3.2,0]}>
  <Orbit angle={angle}/>
  <mesh raycast={()=>null} frustumCulled={false} renderOrder={-100}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial ref={bg} depthWrite={false} uniforms={uniforms}
     vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`}
     fragmentShader={`varying vec2 v;uniform sampler2D garden;uniform float angle,aspect;
     void main(){
       // Match the 3:1 source aspect, allowing for the seam overlap.
       float zoom=min(1.45,2.35/aspect);
       // Project horizontal rays onto a cylindrical panorama. Filter across the wrap
       // using continuous coordinates so the mip level never jumps at 360 degrees.
       float x=aspect*(v.x-.5);
       float longitude=atan(.65*x)/.65;
       float t=fract(.533+longitude*zoom/(3.*.94)-angle/6.2831853);
       float y=clamp(.99+(v.y-1.)*zoom,.001,.999);
       // Cover the curved trunk with shrubs from the same panorama, keeping the blossoms.
       float u=.94*t;
       vec2 du=vec2(dFdx(longitude)*zoom/3.,0.);
       vec2 dv=vec2(0.,dFdy(y));
       vec3 c=textureGrad(garden,vec2(u,y),du,dv).rgb;
       float mask=smoothstep(.115,.166,u)*(1.-smoothstep(.405,.50,u));
       float edge=.795+.025*sin(75.*u)+.018*sin(131.*u);
       mask*=1.-smoothstep(edge-.025,edge+.045,y);
       vec3 shrubs=texture2D(garden,vec2(.49+.85*(u-.115),.08+.73*y)).rgb;
       c=mix(c,shrubs,mask);
       if(t<.06)c=mix(textureGrad(garden,vec2(.94+.94*t,y),du,dv).rgb,c,smoothstep(0.,.06,t));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]}>
   <circleGeometry args={[13,128]}/>
   <shaderMaterial uniforms={{wood:{value:deck}}}
    vertexShader={`varying vec2 p;void main(){p=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
    fragmentShader={`varying vec2 p;uniform sampler2D wood;uniform mat4 modelMatrix;
    void main(){
     vec3 timber=texture2D(wood,p*vec2(.056,.085)+.5).rgb;
     vec3 c=timber*vec3(.67,.85,1.);
     vec3 world=(modelMatrix*vec4(p.x,0.,p.y,1.)).xyz;
     vec2 dir=normalize(cameraPosition.xz-world.xz);
     vec2 lights[4];
     lights[0]=vec2(-7.35,-9.);lights[1]=vec2(6.9,-9.);
     lights[2]=vec2(7.5,1.55);lights[3]=vec2(1.3,-10.65);
     for(int i=0;i<4;i++){
       vec2 q=p-lights[i];
       float s=dot(q,dir);
       float w=length(q-dir*s);
       float spec=exp(-w*w*3.-abs(s-1.6)*.52);
       c+=vec3(1.,.34,.046)*(.59*exp(-length(q)*.7)+spec*(.24+timber.r*3.));
     }
     c*=1.-smoothstep(11.,13.,length(p))*.89;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`}/>
  </mesh>
  <group scale={1.28} position={[-8.75,.01,2.1]} rotation={[0,1.26,0]}><Chair/></group>
  <group scale={1.28} position={[8.3,.01,-5.7]} rotation={[0,-.72,0]}><Chair/></group>
  <group position={[1.3,.01,-10.65]}><Lamp post={3.6}/></group>
  <group position={[-7.35,.01,-9]}><Lamp/></group>
  <group position={[6.9,.01,-9]}><Lamp/></group>
  <group position={[7.5,.01,1.55]}><Lamp/></group>
 </group>
}
// Seigaiha arcs cut into the timber, with a five-petal crest at the centre.
function carvedPanel(){
 const panel=new T.PlaneGeometry(10.24,1.42,640,88);
 const points=panel.attributes.position;
 const colors=[];
 for(let i=0;i<points.count;i++){
   const x=points.getX(i), y=points.getY(i);
   const radius=Math.hypot(x,y);
   let relief=0;
   for(let row=0;row<4;row++){
     const dy=y+.96-row*.44;
     const dx=x-.66*row;
     const d=Math.hypot(dx-1.32*Math.round(dx/1.32),dy);
     if(dy>=0 && d<.72){
       relief=.5+.5*Math.cos(2*Math.PI*d/.18);
       break;
     }
   }
   if(radius<.68){
     const theta=Math.atan2(y,x);
     const petal=.44+.095*Math.sin(5*theta);
     relief=radius<petal ? Math.sqrt(1-(radius/petal)**2) : 0;
     if(radius<.125) relief=.5+.5*Math.cos(radius*25);
     if(radius>.55) relief=.5+.5*Math.cos(60*(radius-.62));
   }
   const grain=Math.sin(75*y+2*Math.sin(x*3+y*5))*.06;
   points.setZ(i,.056*relief);
   const c=new T.Color().setScalar(.36+.92*relief);
   colors.push(...c.multiplyScalar(1+grain).toArray());
 }
 panel.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 panel.computeVertexNormals();
 return panel;
}

export function LowTableBase(){
 const panel=useMemo(carvedPanel,[]);
 return <group position={[0,-3.2,0]}>
   <group position={[0,.012,0]}><Contact radius={10}/></group>
   <RoundedBox args={[10.6,2.16,10.6]} radius={.085} position={[0,1.08,0]}>
     <meshPhysicalMaterial color="#482815" clearcoat={.25} roughness={.4}/>
   </RoundedBox>
   {[[.13,10.98,.26],[.32,10.76,.12],[1.88,10.82,.12],[2.04,11.24,.21]].map(([y,w,h])=>
     <RoundedBox key={y} args={[w,h,w]} position={[0,y,0]} radius={.045}>
       <meshPhysicalMaterial color="#482815" clearcoat={.25} roughness={.4}/>
     </RoundedBox>)}
   {[0,1,2,3].map(n=><group key={n} rotation={[0,n*Math.PI/2,0]}>
     <mesh geometry={panel} position={[0,1.1,5.305]}>
       <meshStandardMaterial color="#54301b" vertexColors envMapIntensity={.14} roughness={.47}/>
     </mesh>
     {[-1,1].map(side=><mesh key={side} position={[side*5.18,1.1,5.32]}>
       <boxGeometry args={[.09,1.46,.08]}/><meshPhysicalMaterial color="#482815" clearcoat={.25} roughness={.4}/>
     </mesh>)}
   </group>)}
 </group>
}
