"use client";
import React,{useMemo,useLayoutEffect,useRef} from "react";
import * as T from "three";
import {RoundedBox} from "@react-three/drei";
import {useLoader,useThree} from "@react-three/fiber";
import {Contact} from "./FutureRoom";

import {zenCameraScale,roundTableFrameDrop} from "./RoundTable";
import BoardCamera from "./BoardCamera";

function Lamp({post=0,feature=false}:{post?:number;feature?:boolean}){
 return <group>
  {post>0 && <mesh position={[0,post/2,0]}><cylinderGeometry args={[.14,.21,post,12]}/><meshStandardMaterial color="#53220d"/></mesh>}
  <Contact radius={feature?2.45:1.5}/>
  <group position={[0,post,0]} scale={feature?[1.14,1.08,1.14]:1}>
   {[.12,.33,1.53,1.81].map((y,i)=><mesh key={y} position={[0,y,0]}>
    <boxGeometry args={i===0||i===3?[1.32,.16,1.32]:[1.13,.075,1.13]}/><meshStandardMaterial color="#49200a"/></mesh>)}
   <mesh position={[0,1,0]}><boxGeometry args={[.93,1.6,.93]}/><meshBasicMaterial color={feature?"#ffdb83":"#ffe7ab"} toneMapped={false}/></mesh>
   {[0,1,2,3].map(n=><group key={n} rotation={[0,n*Math.PI/2,0]}>
    {[-.5,0].map(x=><mesh key={x} position={[x,1,.5]}><boxGeometry args={[x?.112:.042,1.78,.09]}/><meshStandardMaterial color="#56220c"/></mesh>)}
   </group>)}
   <mesh position={[0,2.1,0]} rotation={[0,Math.PI/4,0]}><cylinderGeometry args={[.17,1.12,.45,4]}/><meshStandardMaterial color="#55240f" metalness={.48}/></mesh>
   <mesh position={[0,2.4,0]}><sphereGeometry args={[.115,12,10]}/><meshStandardMaterial color="#b5762b"/></mesh>
   {feature && <>
    {[-1,1].map(s=><React.Fragment key={s}>
     <RoundedBox position={[s*.56,1,.56]} args={[.13,1.74,.13]} radius={.023}><meshPhysicalMaterial color="#673912" roughness={.31} clearcoat={.38}/></RoundedBox>
     <RoundedBox position={[s*.56,1,-.56]} args={[.13,1.74,.13]} radius={.023}><meshPhysicalMaterial color="#673912" roughness={.31} clearcoat={.38}/></RoundedBox>
    </React.Fragment>)}
    <RoundedBox args={[1.44,.14,1.44]} position={[0,.18,0]} radius={.045}><meshPhysicalMaterial color="#805022" roughness={.31} clearcoat={.45}/></RoundedBox>
   </>}
   <pointLight position={[0,1,0]} color={feature?"#ffc04c":"#ff9e38"} intensity={feature?44:30} distance={feature?17:7}/>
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
   <meshPhysicalMaterial color="#59321c" roughness={.36} clearcoat={.38} clearcoatRoughness={.28} envMapIntensity={.13}/>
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

// Real ground, flower beds, a living hedge and winding stepping stones.
// All geometry is deterministic and repeated symmetrically at the four
// entrance bearings, so the complete scene can rotate through 360 degrees.
function ZenPlantings({garden}:{garden:T.Texture}){
 const hedge=useMemo(()=>{
   // Overlapping photographed shrub silhouettes with real depth. The actual
   // garden's leafy lower canopy supplies detail, without a stretched ring.
   const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{garden:{value:garden}},
     vertexShader:`varying vec2 hUV;varying float seed;void main(){hUV=uv;seed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
     fragmentShader:`
       varying vec2 hUV;varying float seed;uniform sampler2D garden;
       float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
       void main(){
        vec2 p=(hUV-vec2(.5,.36))/vec2(.51,.68);
        float wav=.045*sin(hUV.x*49.+seed*6.28)+.035*sin(hUV.x*95.+hUV.y*51.);
        if(length(p)>1.+wav)discard;
        vec2 src=vec2(.31+seed*.28+.15*hUV.x,.035+.28*hUV.y);
        vec3 c=texture2D(garden,src).rgb;
        c*=.77+.23*smoothstep(0.,.70,hUV.y);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
       }`});
   const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,220);
   const dummy=new T.Object3D();
   for(let k=0;k<220;k++){
      const i=k%110,layer=Math.floor(k/110),a=(i+layer*.50)/110*Math.PI*2;
      const r=27.55+layer*.53;
      const height=.83+.25*Math.sin(i*12.73+layer*2.7)+layer*.20;
      dummy.position.set(Math.cos(a)*r,-.415+height*.48,Math.sin(a)*r);
      dummy.rotation.set(0,Math.atan2(-Math.cos(a),-Math.sin(a)),0);
      dummy.scale.set(2.1,Math.max(.66,height),1);
      dummy.updateMatrix();mesh.setMatrixAt(k,dummy.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;return mesh;
 },[garden]);
 React.useEffect(()=>()=>{hedge.geometry.dispose();(hedge.material as T.Material).dispose();},[hedge]);
 const beds=useMemo(()=>{
   // Rounded low planting islands, not a row of identical spheres. Crossed
   // leafy photographic silhouettes keep their natural texture at every angle.
   const bushes=new T.InstancedMesh(hedge.geometry.clone(),(hedge.material as T.ShaderMaterial).clone(),4*6*5);
   const dummy=new T.Object3D();
   let index=0;
   for(let q=0;q<4;q++)for(let j=0;j<6;j++){
     const side=j%2===0?-1:1,band=Math.floor(j/2);
     const r=21.5+band*2.15+.28*Math.sin(q*7+j*3);
     const a=q*Math.PI/2+side*(.145+.035*band)+.027*Math.sin(j+q);
     const x=Math.cos(a)*r,z=Math.sin(a)*r;
     for(let k=0;k<5;k++){
       const t=k*Math.PI*2/5+j*1.14;
       const h=.55+band*.10+.19*Math.sin(q*9+j*5+k*3);
       dummy.position.set(x+Math.cos(t)*.18,-.415+h*.46,z+Math.sin(t)*.18);
       dummy.rotation.set(0,t,0);dummy.scale.set(1.05+band*.22+.23*Math.cos(k*3+j),h,1);
       dummy.updateMatrix();bushes.setMatrixAt(index++,dummy.matrix);
     }
   }
   bushes.instanceMatrix.needsUpdate=true;bushes.frustumCulled=false;return bushes;
 },[hedge]);
 React.useEffect(()=>()=>{beds.geometry.dispose();(beds.material as T.Material).dispose();},[beds]);
 const grassBlades=useMemo(()=>{
   // Fine, individually curved blades in loose tufts, with shaded roots and
   // naturally varied tips. Real depth rather than a smooth green plane.
   const positions:number[]=[],colors:number[]=[];
   for(let j=0;j<5;j++){
     const a=j*2.39996;const dx=Math.cos(a),dz=Math.sin(a);
     const h=.08+.15*(.5+.5*Math.sin(j*2.7));const w=.035+.009*Math.cos(j*2.3);
     const bend=.045+.035*Math.sin(j*1.7);
     const x=Math.sin(j*4)*.045,z=Math.cos(j*3)*.045;
     const verts=[[x-dz*w,0,z+dx*w],[x+dz*w,0,z-dx*w],[x+dx*bend*.45-dz*w*.7,h*.52,z+dz*bend*.45+dx*w*.7],[x+dx*bend*.45+dz*w*.7,h*.52,z+dz*bend*.45-dx*w*.7],[x+dx*bend,h,z+dz*bend]];
     for(const i of [0,1,2,1,3,2,2,3,4]){
       positions.push(...verts[i]);const v=i<2?.37:i===4?1:.70;colors.push(v,v,v);
     }
   }
   const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
   geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
   const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
   const count=34500,mesh=new T.InstancedMesh(geometry,material,count),dummy=new T.Object3D();
   const rand=(i:number,j:number)=>{const a=Math.sin(i*127.1+j*311.7)*43758.5453;return a-Math.floor(a);};
   const tones=["#49602a","#526d31","#3f5729","#657b36","#6e843b","#344b24","#7b8843"];
   for(let i=0,k=0;i<count;k++){
      const r=Math.sqrt(19.8**2+rand(k,1)*(27.5**2-19.8**2)),a=rand(k,2)*Math.PI*2;
      const center=.033*Math.sin((r-20.12)/.83*.55)+(r-20.12)/.83*.008;
      const local=Math.atan2(Math.sin((a-center)*4),Math.cos((a-center)*4))/4;
      if(Math.abs(local)*r<.61)continue;
      const h=.65+rand(k,3)*.86;
      dummy.position.set(Math.cos(a)*r,-.413,Math.sin(a)*r);
      dummy.rotation.set(0,rand(k,4)*Math.PI*2,0);dummy.scale.set(h,h,h);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,new T.Color(tones[Math.floor(rand(k,5)*tones.length)]));i++;
   }
   mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   mesh.frustumCulled=false;return mesh;
 },[]);
 React.useEffect(()=>()=>{grassBlades.geometry.dispose();(grassBlades.material as T.Material).dispose();},[grassBlades]);
 const meshes=useMemo(()=>{
   const rand=(i:number,j:number)=>{const a=Math.sin(i*127.1+j*311.7)*43758.5453;return a-Math.floor(a);};
   const dummy=new T.Object3D();
   const set=(mesh:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number,color:string,pitch=0)=>{
     dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(pitch,yaw,0);dummy.updateMatrix();
     mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(color));
   };
   const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.90}),4*9);
   const colors=["#56564e","#777268","#817b6e","#5c5b52","#827a6a"];
   for(let q=0;q<4;q++)for(let j=0;j<9;j++){
     const k=q*9+j,r=20.12+j*.83;
     const a=q*Math.PI/2+.033*Math.sin(j*.55)+j*.008;
     set(stones,k,Math.cos(a)*r,-.365,Math.sin(a)*r,.34+.16*rand(k,1),.085+.035*rand(k,2),.42+.18*rand(k,3),-a+rand(k,4)*1.05,colors[k%colors.length]);
   }
   const flowerCount=420,petals=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:.71}),flowerCount*5);
   const centers=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:.78}),flowerCount);
   const flowerColors=["#dc8ac2","#f0ded0","#b861a5","#f3d982","#efb3cd"];
   for(let k=0;k<flowerCount;k++){
      const onHedge=k>=340;
      let a=rand(k,6)*Math.PI*2;
      let r=onHedge?27.02+rand(k,7)*.20:20.3+rand(k,7)*6.8;
      if(!onHedge&&k<280){const bed=k%24,q=Math.floor(bed/6),j=bed%6,band=Math.floor(j/2),side=j%2===0?-1:1;
       r=21.5+band*2.15+.28*Math.sin(q*7+j*3)+(rand(k,7)-.5)*1.25;
       a=q*Math.PI/2+side*(.145+.035*band)+.027*Math.sin(j+q)+(rand(k,6)-.5)*.084;
      }
      // Leave each curving stone walk clear of plants.
      if(!onHedge){const local=Math.atan2(Math.sin(a*4),Math.cos(a*4))/4;if(Math.abs(local)*r<1.10)a+=.105;}
      const x=Math.cos(a)*r,z=Math.sin(a)*r,y=onHedge?-.12+rand(k,8)*.78:-.255+rand(k,8)*.12;
      const scale=onHedge?.14+.08*rand(k,9):.10+.06*rand(k,9);
      const color=flowerColors[k%flowerColors.length];
      for(let j=0;j<5;j++){
       const t=j/5*Math.PI*2+rand(k,10);
       set(petals,k*5+j,x+Math.cos(t)*scale*.68,y,z+Math.sin(t)*scale*.68,scale*.68,scale*.22,scale*.47,-t,color);
      }
      set(centers,k,x,y+.015,z,scale*.32,scale*.23,scale*.32,0,"#d4a84e");
   }
   for(const m of [stones,petals,centers]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.frustumCulled=false;}
   return [stones,petals,centers];
 },[]);
 React.useEffect(()=>()=>{for(const m of meshes){m.geometry.dispose();(m.material as T.Material).dispose();}},[meshes]);
 return <>
  <primitive object={hedge}/>
  <primitive object={grassBlades}/>
  <primitive object={beds}/>
  {meshes.map((m,i)=><primitive key={i} object={m}/>)}
 </>;
}

// Two continuous cedar steps create a walkable transition between the
// existing terrace and the recessed garden. All rings are centred on the
// same orbit axis; the four open railing entrances are rotationally symmetric.
function GardenTransition({deck,garden}:{deck:T.Texture;garden:T.Texture}){
 const stepMaterial=(tint:string)=><meshPhysicalMaterial map={deck} color={tint} roughness={.44} clearcoat={.38}
   customProgramCacheKey={()=>"zen-step-cedar-"+tint} onBeforeCompile={shader=>{
     shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
       vMapUv=position.xy*vec2(.056,.085)+.5;
     `);
   }}/>;
 const groundPhoto=useLoader(T.TextureLoader,"/backgrounds/niwaki.png");
 groundPhoto.colorSpace=T.SRGBColorSpace;
 const lawnUniforms=useMemo(()=>({groundPhoto:{value:groundPhoto}}),[groundPhoto]);
 const gap=.095,railRadius=19.64;
 return <>
  {[
   {inner:17.24,outer:18.80,y:-.19,height:.19,tint:"#9c7047"},
   {inner:18.77,outer:19.72,y:-.38,height:.19,tint:"#90623b"}
  ].map((step,i)=><group key={i}>
    <mesh position={[0,step.y,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <ringGeometry args={[step.inner,step.outer,208,3]}/>{stepMaterial(step.tint)}
    </mesh>
    <mesh position={[0,step.y+step.height/2,0]} raycast={()=>null}>
      <cylinderGeometry args={[step.inner,step.inner,step.height,208,1,true]}/>
      <meshStandardMaterial color="#4b2b18" map={deck} roughness={.60} side={T.DoubleSide}/>
    </mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,step.y+.009,0]}>
      <torusGeometry args={[step.outer,.045,7,208]}/><meshPhysicalMaterial color="#81512c" roughness={.45} clearcoat={.30}/>
    </mesh>
  </group>)}
  <mesh position={[0,-.415,0]} rotation={[-Math.PI/2,0,0]} renderOrder={-2} raycast={()=>null}>
   {/* 25.68 × 1.10 = 28.248: garden boundary another 10% farther away.
       Opaque green grass is continuous across the entire orbit. */}
   <ringGeometry args={[19.68,28.248,240,12]}/>
   <shaderMaterial uniforms={lawnUniforms}
    vertexShader={`varying vec2 lawn;void main(){lawn=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
    fragmentShader={`
      varying vec2 lawn;uniform sampler2D groundPhoto;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
       float r=length(lawn);
       float broad=.58*noise(lawn*.55)+.42*noise(lawn*1.4);
       float grain=noise(lawn*vec2(23.,31.));
       vec2 tile=fract(lawn*.37+vec2(noise(lawn*.85),noise(lawn*.91)));
       vec3 photo=texture2D(groundPhoto,vec2(.27+.12*tile.x,.015+.082*tile.y)).rgb;
       float detail=clamp(dot(photo,vec3(.30,.59,.11))*5.2,.15,1.);
       vec3 c=mix(vec3(.026,.054,.010),vec3(.113,.176,.031),broad);
       c*=.43+.75*detail+.30*grain;
       // Narrow worn soil between the stepping stones, with irregular
       // margins rather than an artificial uniform stripe.
       float j=(r-20.12)/.83;
       float theta=atan(-lawn.y,lawn.x)-(.033*sin(j*.55)+j*.008);
       float pathDist=abs(atan(sin(theta*4.),cos(theta*4.))*.25*r);
       float trail=1.-smoothstep(.38,.60+.15*noise(lawn*4.),pathDist);
       vec3 gravel=mix(vec3(.068,.056,.035),vec3(.19,.168,.113),noise(lawn*vec2(35.,27.)));
       c=mix(c,gravel,trail*.85);
       c*=.69+.31*smoothstep(19.72,20.45,r);
       c*=1.-.37*smoothstep(26.4,28.25,r);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
      }`}/>
  </mesh>
  <ZenPlantings garden={garden}/>
  {/* Fine bamboo railing on the outer timber step, with four actual
      openings for entry from the garden. */}
  {[0,1,2,3].map(q=><group key={q}>
   <mesh rotation={[-Math.PI/2,0,q*Math.PI/2+gap]} position={[0,-.12,0]}>
    <torusGeometry args={[railRadius,.064,8,58,Math.PI/2-2*gap]}/>
    <meshStandardMaterial color="#836b42" roughness={.68}/>
   </mesh>
   {Array.from({length:12},(_,i)=>{
    const a=q*Math.PI/2+gap+(Math.PI/2-2*gap)*i/11;
    return <mesh key={i} position={[railRadius*Math.cos(a),-.25,-railRadius*Math.sin(a)]}>
     <cylinderGeometry args={[.067,.084,.33,8]}/>
     <meshStandardMaterial color="#776344" roughness={.8}/>
    </mesh>;
   })}
  </group>)}
 </>;
}

export default function Terrace({angle,wide}:{angle:number;wide:boolean}){
 const deck=useLoader(T.TextureLoader,"/backgrounds/cedar.png");
 deck.colorSpace=T.SRGBColorSpace;deck.wrapS=deck.wrapT=T.MirroredRepeatWrapping;
 const garden=useLoader(T.TextureLoader,"/backgrounds/sakura-orbit.png");
 garden.colorSpace=T.SRGBColorSpace;
 const uniforms=useMemo(()=>({garden:{value:garden},inverseProjection:{value:new T.Matrix4()},cameraWorld:{value:new T.Matrix4()}}),[garden]);
 return <group position={[0,-3.2,0]}>
  {/* In normal play use the exact Futuristic lens, orbit radius and frame.
       Translate the camera and target together to account for the minute
       difference in the grid plane height. Leave the full terrace view intact. */}
   <BoardCamera terrace={wide} angle={angle} scale={wide?zenCameraScale:.95}
     showTableRim={!wide} frameDrop={wide?0:roundTableFrameDrop}
     verticalShift={wide?0:.08*(zenCameraScale-1)}/>
  {/* The distant garden is a fixed world-space cylinder. We trace camera
      rays to its far boundary, so no panorama UV is animated by the orbit.
      The terrace, grass, hedge, foliage and path remain stationary. */}
  <mesh raycast={()=>null} frustumCulled={false} renderOrder={-100}
    onBeforeRender={(_renderer,_scene,camera)=>{uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);uniforms.cameraWorld.value.copy(camera.matrixWorld);}}>
    <planeGeometry args={[2,2]}/>
    <shaderMaterial depthWrite={false} uniforms={uniforms}
     vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`}
     fragmentShader={`varying vec2 v;uniform sampler2D garden;uniform mat4 inverseProjection,cameraWorld;
     void main(){
       vec4 nearPoint=inverseProjection*vec4(v*2.-1.,-1.,1.);
       vec3 ray=normalize(mat3(cameraWorld)*(nearPoint.xyz/nearPoint.w));
       vec3 origin=cameraWorld[3].xyz;
       const float ring=26.30;
       float a=max(.0001,dot(ray.xz,ray.xz));
       float b=dot(origin.xz,ray.xz),cc=dot(origin.xz,origin.xz)-ring*ring;
       float disc=b*b-a*cc;
       float travel=(-b+sqrt(max(0.,disc)))/a;
       vec3 hit=origin+ray*max(travel,0.);
       // At the outer edge of the wide view use the same fixed sky direction.
       if(disc<0.||travel<0.)hit=vec3(ray.x*ring,origin.y+ray.y*ring,ray.z*ring);
       float longitude=atan(hit.x,-hit.z);
       float continuous=.533+3.*longitude/6.2831853;
       float t=fract(continuous);
       float y=clamp(.79+(hit.y+3.20)*.058,.001,.999);
       // Cover the curved trunk with shrubs from the same panorama, keeping the blossoms.
       float u=.94*t;
       vec2 du=vec2(.94*dFdx(continuous),0.);
       vec2 dv=vec2(.94*dFdy(continuous),dFdy(y));
       vec3 c=textureGrad(garden,vec2(u,y),du,dv).rgb;
       float mask=smoothstep(.115,.166,u)*(1.-smoothstep(.405,.50,u));
       float edge=.795+.025*sin(75.*u)+.018*sin(131.*u);
       mask*=1.-smoothstep(edge-.025,edge+.045,y);
       vec3 shrubs=texture2D(garden,vec2(.49+.85*(u-.115),.08+.73*y)).rgb;
       c=mix(c,shrubs,mask);
       if(t<.06)c=mix(textureGrad(garden,vec2(.94+.94*t,y),du,dv).rgb,c,smoothstep(0.,.06,t));
       // Keep the entire sharp source panorama. There is deliberately no
       // hazy colour overlay or transparency at the grass/hedge boundary.
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]}>
   <circleGeometry args={[17.3,160]}/>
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
     lights[2]=vec2(7.5,3.8);lights[3]=vec2(8.3,-10.8);
     for(int i=0;i<4;i++){
       vec2 q=p-lights[i];
       float s=dot(q,dir);
       float w=length(q-dir*s);
       float spec=exp(-w*w*3.-abs(s-1.6)*.52);
       c+=i==3 ? vec3(1.,.56,.115)*(.90*exp(-length(q)*.54)+spec*(.44+timber.r*4.2)) : vec3(1.,.34,.046)*(.59*exp(-length(q)*.7)+spec*(.24+timber.r*3.));
     }
     // Strong contact and a soft elongated post shadow on the timber; it
     // remains anchored to the lamp, regardless of the viewing direction.
     vec2 postShadow=p-lights[3];
     float shadowContact=exp(-dot(postShadow,postShadow)*2.1);
     vec2 away=normalize(vec2(.63,-.78));
     float along=dot(postShadow,away),across=length(postShadow-away*along);
     float castShadow=exp(-across*across*5.)*smoothstep(-.15,.22,along)*(1.-smoothstep(.72,2.4,along));
     c*=1.-.56*shadowContact-.24*castShadow;
     c*=1.-smoothstep(15.7,17.3,length(p))*.38;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`}/>
  </mesh>
  <GardenTransition deck={deck} garden={garden}/>
  <group scale={1.28} position={[-8.75,.01,2.1]} rotation={[0,1.26,0]}><Chair/></group>
  <group scale={1.28} position={[8.75,.01,-2.1]} rotation={[0,-1.26,0]}><Chair/></group>
  <group position={[8.3,.01,-10.8]}><Lamp post={2.5} feature/></group>
  <group position={[-7.35,.01,-9]}><Lamp/></group>
  <group position={[6.9,.01,-9]}><Lamp/></group>
  <group position={[7.5,.01,3.8]}><Lamp/></group>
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
