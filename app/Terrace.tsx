"use client";
import React,{useMemo,useLayoutEffect,useRef,useEffect} from "react";
import * as T from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {RoundedBox} from "@react-three/drei";
import {useLoader,useThree,useFrame} from "@react-three/fiber";
import {Contact} from "./FutureRoom";

import {zenCameraScale,roundTableFrameDrop} from "./RoundTable";
import BoardCamera from "./BoardCamera";

function Lamp({post=0,feature=false}:{post?:number;feature?:boolean}){
 return <group>
  {post>0 && <mesh position={[0,post/2,0]}><cylinderGeometry args={[.14,.21,post,12]}/><meshStandardMaterial color={feature?"#3f210f":"#53220d"} roughness={.73}/></mesh>}
  <Contact radius={feature?2.45:1.5}/>
  <group position={[0,post,0]} scale={feature?[1.14,1.08,1.14]:1}>
   {[.12,.33,1.53,1.81].map((y,i)=><mesh key={y} position={[0,y,0]}>
    <boxGeometry args={i===0||i===3?[1.32,.16,1.32]:[1.13,.075,1.13]}/><meshStandardMaterial color={feature?"#342014":"#49200a"} roughness={.65}/></mesh>)}
   <mesh position={[0,1,0]}><boxGeometry args={[.93,1.6,.93]}/><meshBasicMaterial color={feature?"#ffdb83":"#ffe7ab"} toneMapped={false}/></mesh>
   {[0,1,2,3].map(n=><group key={n} rotation={[0,n*Math.PI/2,0]}>
    {[-.5,0].map(x=><mesh key={x} position={[x,1,.5]}><boxGeometry args={[x?.112:.042,1.78,.09]}/><meshStandardMaterial color={feature?"#361a10":"#56220c"} roughness={.58}/></mesh>)}
   </group>)}
   <mesh position={[0,2.1,0]} rotation={[0,Math.PI/4,0]}><cylinderGeometry args={[.17,1.12,.45,4]}/><meshStandardMaterial color={feature?"#392318":"#55240f"} metalness={.40} roughness={.55}/></mesh>
   <mesh position={[0,2.4,0]}><sphereGeometry args={[.115,12,10]}/><meshStandardMaterial color="#b5762b"/></mesh>
   {feature && <>
    {/* Turned casing with deeply shaded panel borders. */}
    {[0,1,2,3].map(n=><group key={"shade"+n} rotation={[0,n*Math.PI/2,0]}>
      <mesh position={[0,1.0,.481]} raycast={()=>null}>
       <planeGeometry args={[.93,1.60]}/>
       <shaderMaterial transparent depthWrite={false}
         vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
         fragmentShader={`varying vec2 v;void main(){float edge=min(min(v.x,1.-v.x),min(v.y,1.-v.y));float shadow=.73*(1.-smoothstep(.0,.18,edge));gl_FragColor=vec4(.072,.030,.009,shadow);}`}/>
      </mesh>
    </group>)}
    {[-1,1].map(s=><React.Fragment key={s}>
     <RoundedBox position={[s*.56,1,.56]} args={[.13,1.74,.13]} radius={.023}><meshPhysicalMaterial color="#3e2415" roughness={.48} clearcoat={.21}/></RoundedBox>
     <RoundedBox position={[s*.56,1,-.56]} args={[.13,1.74,.13]} radius={.023}><meshPhysicalMaterial color="#3e2415" roughness={.48} clearcoat={.21}/></RoundedBox>
    </React.Fragment>)}
    <RoundedBox args={[1.44,.14,1.44]} position={[0,.18,0]} radius={.045}><meshPhysicalMaterial color="#52331b" roughness={.43} clearcoat={.24}/></RoundedBox>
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
  <RoundedBox key={key} position={[x,y,z]} args={[w,h,d]} radius={.07} smoothness={2}>
   <meshPhysicalMaterial color="#59321c" roughness={.36} clearcoat={.38} clearcoatRoughness={.28} envMapIntensity={.13}/>
  </RoundedBox>;
 return <group>
  <Contact radius={2.75}/>
  {timber(0,1,0,3.3,.36,2.94,"seat")}
  {[-1,1].map(s=><group key={s}>
   {timber(s*1.52,1,1.29,.29,2,.30,"front")}
   {timber(s*1.52,1.91,-1.3,.31,3.82,.30,"back")}
   {timber(s*1.52,2,0,.43,.25,3.19,"arm")}
  </group>)}
  {timber(0,3.67,-1.31,3.24,.49,.35,"rail")}
  {Array.from({length:9},(_,i)=>timber((i-4)*.303,2.28,-1.28,.18,2.41,.18,"s"+i))}
  <RoundedBox position={[0,1.43,.07]} args={[2.89,.65,2.62]} radius={.31} smoothness={5}><meshPhysicalMaterial color="#d5b38a" roughness={.90} sheen={.28} sheenColor="#fff2d6" sheenRoughness={.76}/></RoundedBox>
  <RoundedBox position={[0,2.41,-.59]} rotation={[-.22,0,-.075]} args={[2.48,1.96,.89]} radius={.40} smoothness={5}>
   <meshPhysicalMaterial map={cloth} roughness={.91} sheen={.24} sheenColor="#ffe8be" sheenRoughness={.72}/>
  </RoundedBox>
 </group>
}

// Real ground, flower beds, a living hedge and winding stepping stones.
// All geometry is deterministic and repeated symmetrically at the four
// entrance bearings, so the complete scene can rotate through 360 degrees.
function ZenPlantings({garden}:{garden:T.Texture}){
 const shrubs=useMemo(()=>{
   // Each bush has a solid, irregular crown with overlapping 3D leaf
   // clusters and individually folded leaves. No sprites, crossed planes,
   // panoramic billboards or camera-facing meshes.
   const rand=(i:number,j:number)=>{const a=Math.sin(i*127.1+j*311.7)*43758.5453;return a-Math.floor(a);};
   const positions:number[]=[],colors:number[]=[];
   const color=new T.Color();
   const add=(v:T.Vector3,c:T.Color)=>{positions.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);};
   const core=new T.IcosahedronGeometry(1,2);
   const p=core.getAttribute("position");
   const foliage=["#152b12","#24491c","#547c2c","#456121","#819e30","#304318","#788737","#4b3b22"];
   // A compact knotted crown is composed of interlocking lobes.
   for(let l=0;l<7;l++){
     const a=l*2.399963,rad=l===0?0:.45+(l%2)*.10;
     const center=new T.Vector3(Math.cos(a)*rad,.58+.12*Math.sin(l*2.4),Math.sin(a)*rad);
     const scale=new T.Vector3(l===0?.73:.51,l===0?.58:.43,l===0?.73:.55);
     for(let k=0;k<p.count;k++){
       const v=new T.Vector3().fromBufferAttribute(p,k);
       const jitter=.92+.13*Math.sin(v.x*12.7+l*4.4)*Math.cos(v.z*10.4-v.y*8.2);
       v.multiplyScalar(jitter).multiply(scale).add(center);
       color.set(foliage[(l+Math.floor(k/3))%foliage.length]).multiplyScalar(.36+.64*Math.max(0,Math.min(1,v.y)));
       add(v,color);
     }
   }
   core.dispose();
   // Folded, pointed little leaves with a raised central vein. Their
   // orientation follows each crown surface, so every viewpoint sees real
   // occlusion and changing highlights.
   for(let i=0;i<500;i++){
     const a=rand(i,1)*Math.PI*2;
     const h=.14+.99*rand(i,2), lat=(h-.55)/.67;
     const r=(.89+.10*Math.sin(5*a)+.08*Math.sin(9*a+lat*5))*Math.sqrt(Math.max(.12,1-lat*lat));
     const n=new T.Vector3(Math.cos(a),.58*lat,Math.sin(a)).normalize();
     const center=new T.Vector3(Math.cos(a)*r,h,Math.sin(a)*r);
     const u=new T.Vector3(-Math.sin(a),.18*(rand(i,3)-.5),Math.cos(a)).normalize();
     const v=new T.Vector3().crossVectors(n,u).normalize();
     const theta=rand(i,4)*Math.PI*2, side=u.clone().multiplyScalar(Math.cos(theta)).addScaledVector(v,Math.sin(theta));
     const along=v.clone().multiplyScalar(Math.cos(theta)).addScaledVector(u,-Math.sin(theta));
     const length=.10+.11*rand(i,5),width=.046+.040*rand(i,6);
     const points=[
       center.clone().addScaledVector(along,-length*.49),
       center.clone().addScaledVector(side,width).addScaledVector(along,-length*.09),
       center.clone().addScaledVector(along,length*.52),
       center.clone().addScaledVector(side,-width).addScaledVector(along,-length*.09),
       center.clone().addScaledVector(n,.025+.018*rand(i,7))
     ];
     const base=new T.Color(foliage[Math.floor(rand(i,8)*foliage.length)]);
     const shade=.39+.61*Math.min(1,h);
     for(const j of [0,1,4,1,2,4,2,3,4,3,0,4]){
       add(points[j],base.clone().multiplyScalar(shade*(j===4?1.12:j===0?.71:.95)));
     }
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
   geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
   const material=new T.MeshStandardMaterial({roughness:.92,side:T.DoubleSide,vertexColors:true});
   const instances:{x:number,z:number,sx:number,sy:number,sz:number,yaw:number,tint:string}[]=[];
   const tints=["#ffffff","#d6e8ac","#b6c798","#f8eab2","#8ca184","#e8e46f","#cfba71","#a5b27a"];
   // A staggered double row forms a living, volumetric garden boundary.
   for(let k=0;k<220;k++){
     const i=k%110,layer=Math.floor(k/110),a=(i+layer*.50)/110*Math.PI*2,r=27.27+layer*.58;
     const height=.96+.43*rand(k,9)+layer*.17;
     instances.push({x:Math.cos(a)*r,z:Math.sin(a)*r,sx:1.04+.26*rand(k,10),sy:height,sz:.76+.24*rand(k,11),yaw:-a+rand(k,12)*.6,tint:tints[k%tints.length]});
   }
   for(let q=0;q<4;q++)for(let j=0;j<6;j++){
     const side=j%2===0?-1:1,band=Math.floor(j/2),r=21.5+band*2.15+.28*Math.sin(q*7+j*3);
     const a=q*Math.PI/2+side*(.145+.035*band)+.027*Math.sin(j+q);
     const k=q*6+j;instances.push({x:Math.cos(a)*r,z:Math.sin(a)*r,sx:.67+.14*band+.17*rand(k,13),sy:.55+.14*band+.18*rand(k,14),sz:.64+.14*band,yaw:a+rand(k,15),tint:tints[(k+2)%tints.length]});
   }
   // A few organically spaced small bushes between the wooden deck and
   // the outer hedge. All are anchored in the lawn, away from stone paths.
   for(let i=0;i<44;i++){
     const q=Math.floor(i/11),j=i%11,a=q*Math.PI/2+.16+j*.122+.06*(rand(i,15)-.5);
     const r=20.55+5.4*rand(i,16);
     if(Math.abs(Math.atan2(Math.sin(a*4),Math.cos(a*4))/4)*r<1.6)continue;
     const b=.39+.27*rand(i,17);
     instances.push({x:Math.cos(a)*r,z:Math.sin(a)*r,sx:b,sy:b*.83,sz:b*(.78+.22*rand(i,18)),yaw:a+rand(i,19),tint:tints[(i%3===0?5:i%tints.length)]});
   }
   const mesh=new T.InstancedMesh(geometry,material,instances.length),dummy=new T.Object3D();
   instances.forEach((s,i)=>{dummy.position.set(s.x,-.415,s.z);dummy.scale.set(s.sx,s.sy,s.sz);dummy.rotation.set(0,s.yaw,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(s.tint));});
   mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   mesh.frustumCulled=false;return mesh;
 },[]);
 React.useEffect(()=>()=>{shrubs.geometry.dispose();(shrubs.material as T.Material).dispose();},[shrubs]);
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
   const flowerCount=650,petals=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:.71}),flowerCount*5);
   const centers=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:.78}),flowerCount);
   const flowerColors=["#f55a91","#ffb5ce","#e7467e","#df729b","#f9d9c8","#e67ba4","#ff7b99","#e6abcc","#e8ca76"];
   for(let k=0;k<flowerCount;k++){
      const onHedge=k>=460;
      let a=rand(k,6)*Math.PI*2;
      let r=onHedge?26.65+rand(k,7)*.86:20.3+rand(k,7)*6.8;
      if(!onHedge&&k<340){const bed=k%24,q=Math.floor(bed/6),j=bed%6,band=Math.floor(j/2),side=j%2===0?-1:1;
       r=21.5+band*2.15+.28*Math.sin(q*7+j*3)+(rand(k,7)-.5)*1.25;
       a=q*Math.PI/2+side*(.145+.035*band)+.027*Math.sin(j+q)+(rand(k,6)-.5)*.084;
      }
      // Leave each curving stone walk clear of plants.
      if(!onHedge){const local=Math.atan2(Math.sin(a*4),Math.cos(a*4))/4;if(Math.abs(local)*r<1.10)a+=.105;}
      const x=Math.cos(a)*r,z=Math.sin(a)*r,y=onHedge?.55+rand(k,8)*.47:-.12+rand(k,8)*.24;
      const scale=onHedge?.17+.09*rand(k,9):.13+.08*rand(k,9);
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
  <primitive object={shrubs}/>
  <primitive object={grassBlades}/>
  {meshes.map((m,i)=><primitive key={i} object={m}/>)}
 </>;
}

// Bamboo is real cylindrical geometry, with longitudinal fibres and
// natural segment bands. The fence is attached to the stationary terrace.
function BambooFence({radius,gap}:{radius:number;gap:number}){
 const meshes=useMemo(()=>{
   const material=new T.MeshStandardMaterial({roughness:.57,color:"#81502f"});
   material.customProgramCacheKey=()=>"zen-fine-bamboo-cedar-v3";
   material.onBeforeCompile=shader=>{
     shader.vertexShader="varying vec2 bambooUV;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nbambooUV=uv;");
     shader.fragmentShader="varying vec2 bambooUV;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
       float longGrain=.78+.12*sin(bambooUV.x*175.+.32*sin(bambooUV.y*45.))+.07*sin(bambooUV.x*392.+bambooUV.y*2.);
       float node=exp(-pow((fract(bambooUV.y*3.+.16)-.48)*24.,2.));
       float darkNode=exp(-pow((fract(bambooUV.y*3.+.16)-.40)*31.,2.));
       diffuseColor.rgb*=longGrain*(1.-.56*darkNode)+.22*node;
     `);
   };
   const n=20,sections=4,post=new T.InstancedMesh(new T.CylinderGeometry(.065,.080,1,10,1),material,sections*n);
   const railing=new T.InstancedMesh(new T.CylinderGeometry(.049,.053,1,10,1),material,sections*(n-1)*3);
   const joints=new T.InstancedMesh(new T.TorusGeometry(.070,.013,6,12),new T.MeshStandardMaterial({color:"#52321d",roughness:.80}),sections*n*3);
   const d=new T.Object3D(),up=new T.Vector3(0,1,0);let index=0,railIndex=0,ji=0;
   for(let q=0;q<sections;q++)for(let j=0;j<n;j++){
     const a=q*Math.PI/2+gap+(Math.PI/2-2*gap)*j/(n-1);
     const x=radius*Math.cos(a),z=-radius*Math.sin(a),h=2.67+.132*Math.sin(q*4+j*4.4);
     d.position.set(x,-.38+h/2,z);d.rotation.set(0,a,0);d.scale.set(1,h,1);d.updateMatrix();post.setMatrixAt(index++,d.matrix);
     for(const y of [.33,1.14,1.97]){
       d.position.set(x,y,z);d.rotation.set(-Math.PI/2,0,0);d.scale.set(1,1,1);d.updateMatrix();joints.setMatrixAt(ji++,d.matrix);
     }
     if(j<n-1){
       const b=q*Math.PI/2+gap+(Math.PI/2-2*gap)*(j+1)/(n-1);
       const x2=radius*Math.cos(b),z2=-radius*Math.sin(b);
       for(const y of [.31,1.12,1.95]){
         const delta=new T.Vector3(x2-x,0,z2-z);
         d.position.set((x+x2)/2,y,(z+z2)/2);d.quaternion.setFromUnitVectors(up,delta.clone().normalize());d.scale.set(1,delta.length()+.045,1);d.updateMatrix();railing.setMatrixAt(railIndex++,d.matrix);
       }
     }
   }
   for(const m of [post,railing,joints]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;}
   return [post,railing,joints];
 },[radius,gap]);
 React.useEffect(()=>()=>{const materials=new Set<T.Material>();for(const m of meshes){m.geometry.dispose();materials.add(m.material as T.Material);}materials.forEach(m=>m.dispose());},[meshes]);
 return <group name="Rustic bamboo fence">{meshes.map((m,i)=><primitive key={i} object={m}/>)}</group>;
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
  {/* Higher but slender rustic bamboo fence. Real poles, rails and
      node joints with four unchanged clear path openings. */}
  <BambooFence radius={railRadius} gap={gap}/>

 </>;
}

// A small incense altar independent of the chess table. The ceramic bowl
// is about the size of Cosmic's globe. Smoke is a moving, translucent 3D
// plume from each lit stick; it curls and sways continuously.
function IncenseBowl({deck,garden}:{deck:T.Texture;garden:T.Texture}){
 const invalidate=useThree(s=>s.invalidate),nextFrame=useRef<ReturnType<typeof setTimeout>|null>(null);
 const sticks=useMemo(()=>[
   {base:new T.Vector3(-.25,2.38,.04),tip:new T.Vector3(-.49,3.54,.18)},
   {base:new T.Vector3(.05,2.38,-.16),tip:new T.Vector3(.12,3.72,-.31)},
   {base:new T.Vector3(.31,2.38,.14),tip:new T.Vector3(.52,3.42,.25)}
 ].map(a=>({...a,center:a.base.clone().add(a.tip).multiplyScalar(.5),rotation:new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),a.tip.clone().sub(a.base).normalize()),length:a.base.distanceTo(a.tip)})),[]);
 const ceramic=useMemo(()=>[[.0,0],[.47,0],[.57,.055],[.60,.14],[.73,.27],[.91,.54],[1.04,.78],[1.09,.92],[1.06,1.00],[.99,1.00],[.98,.91],[.89,.76],[.71,.51],[.48,.28],[0,.25]].map(([r,y])=>new T.Vector2(r,y)),[]);
 const pedestal=useMemo(()=>{
   const profile=[
     [0,0],[.96,0],[1.08,.04],[1.11,.105],[1.05,.17],[.92,.22],[.79,.24],
     [.75,.30],[.71,.36],[.66,.47],[.63,.65],[.63,.84],[.66,1.02],[.73,1.14],
     [.86,1.22],[.99,1.25],[1.11,1.29],[1.17,1.34],[1.18,1.43],[1.15,1.50],[1.10,1.53],[0,1.53]
   ].map(([r,y])=>new T.Vector2(r,y));
   const g=new T.LatheGeometry(profile,96),p=g.getAttribute("position");
   // Shallow flutes are carved into the real pedestal, not painted lines.
   for(let i=0;i<p.count;i++){
     const y=p.getY(i),rad=Math.hypot(p.getX(i),p.getZ(i)),a=Math.atan2(p.getZ(i),p.getX(i));
     if(rad<.01)continue;
     const w=Math.min(1,Math.max(0,(y-.30)/.18),Math.max(0,(1.24-y)/.18));
     const r=rad*(1-.058*w*(.5+.5*Math.cos(a*16)));
     p.setXYZ(i,Math.cos(a)*r,y,Math.sin(a)*r);
   }
   g.computeVertexNormals();return g;
 },[]);
 const cedarFinish=useMemo(()=>{
   const mat=new T.MeshPhysicalMaterial({map:deck,color:"#9e7955",roughness:.49,clearcoat:.32,clearcoatRoughness:.29,metalness:.025});
   mat.customProgramCacheKey=()=>"zen-incense-cedar-satin-v4";
   mat.onBeforeCompile=shader=>{
     shader.uniforms.smokeGarden={value:garden};
     shader.vertexShader="varying vec3 altarLocal; varying vec3 altarWorld;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\naltarLocal=position;").replace("#include <project_vertex>","#include <project_vertex>\naltarWorld=(modelMatrix*vec4(transformed,1.)).xyz;").replace("#include <uv_vertex>","#include <uv_vertex>\nvMapUv=vec2(uv.x*1.35+.14,uv.y*.64+.17);");
     shader.fragmentShader="varying vec3 altarLocal; varying vec3 altarWorld; uniform sampler2D smokeGarden;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
       vec3 n=normalize(normal),eye=normalize(vViewPosition);
       vec3 r=inverseTransformDirection(reflect(-eye,n),viewMatrix);
       vec3 tree=texture2D(smokeGarden,vec2(fract(.533+3.*atan(r.x,-r.z)/6.2831853),clamp(.65+.26*r.y,.05,.97))).rgb;
       float facing=max(0.,dot(n,eye));
       float fresnel=.09+.26*pow(1.-facing,2.);
       float under=smoothstep(.15,.43,altarLocal.y)*(1.-.43*smoothstep(1.19,1.34,altarLocal.y)*(1.-smoothstep(1.44,1.53,altarLocal.y)));
       float lamp=pow(max(0.,dot(r,normalize(vec3(.60,.54,-.58)))),24.);
       outgoingLight*=.45+.47*under;
       outgoingLight+=tree*fresnel*.12+vec3(.91,.51,.19)*lamp*.075;
       #include <opaque_fragment>
     `);
   };return mat;
 },[deck,garden]);
 useEffect(()=>()=>{pedestal.dispose();cedarFinish.dispose();},[pedestal,cedarFinish]);
 // The same reflected panorama, lilac and pine components as ZenSquare.
 // The opaque green ceramic keeps its dark body and glossy rim at every angle.
 const bowlWood=useLoader(T.TextureLoader,"/backgrounds/royal-zen-sakura.png");
 bowlWood.colorSpace=T.SRGBColorSpace;
 const bowlGlaze=useMemo(()=>{
   const mat=new T.MeshPhysicalMaterial({color:"#4c712c",roughness:.105,metalness:.26,clearcoat:1,clearcoatRoughness:.035});
   mat.customProgramCacheKey=()=>"zen-ceramic-grass-lilac-v1";
   mat.onBeforeCompile=shader=>{
     shader.uniforms.gardenView={value:garden};shader.uniforms.woodView={value:bowlWood};shader.uniforms.floorCedar={value:deck};
     shader.vertexShader="varying float bowlH;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nbowlH=position.y;");
     shader.fragmentShader="varying float bowlH;uniform sampler2D gardenView,woodView,floorCedar;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
       vec3 n=normalize(normal),eye=normalize(vViewPosition);
       vec3 zenRay=inverseTransformDirection(reflect(-eye,n),viewMatrix);
       float zenU=fract(.49+atan(zenRay.x,-zenRay.z)/6.2831853);
       vec3 canopy=texture2D(gardenView,vec2(zenU,clamp(.42+.37*zenRay.y,.02,.98)),2.).rgb;
       vec3 walnut=texture2D(woodView,vec2(.5+zenRay.x*.16,.28+.15*zenRay.z),2.).rgb;
       float lilac=pow(max(0.,cos(zenU*12.566+.85)),12.);
       float pine=pow(max(0.,cos(zenU*12.566-1.15)),10.);
       vec3 tint=canopy*.42+vec3(.13,.048,.29)*lilac+vec3(.016,.16,.058)*pine;
       vec3 reflectedZen=mix(walnut*.13,tint,smoothstep(-.75,.13,zenRay.y));
       float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),2.);
       float foot=smoothstep(.04,.40,bowlH);
       outgoingLight*=.22+.58*foot;
       outgoingLight+=reflectedZen*(.43+.75*fresnel)*(.32+.68*foot);
       outgoingLight+=vec3(.13,.048,.29)*lilac*.59*foot;
       outgoingLight+=vec3(.016,.16,.058)*pine*.55*foot;
       vec3 brownFloor=texture2D(floorCedar,vec2(.5+zenRay.x*.34,.5+zenRay.z*.29)).rgb;
       outgoingLight+=brownFloor*(.14+.26*(1.-smoothstep(-.4,.28,zenRay.y)))*foot;
       #include <opaque_fragment>
     `);
   };return mat;
 },[garden,bowlWood,deck]);
 useEffect(()=>()=>bowlGlaze.dispose(),[bowlGlaze]);
 const smoke=useMemo(()=>{
   // Open cylindrical shells with smooth vertical fading and flowing
   // turbulence, rather than a static image or a face-camera sprite.
   const geometry=new T.CylinderGeometry(1,1,1,18,28,true);geometry.translate(0,.5,0);
   return sticks.map((stick,i)=>{
     const uniforms={time:{value:0},seed:{value:i*2.7}};
     const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,
      vertexShader:`varying vec2 v;varying vec3 smokeNormal;varying vec3 smokeView;uniform float time,seed;
        void main(){v=uv;float h=position.y;float t=time*.74+seed;
          float width=.022+.18*pow(h,1.15)+.09*h*h;
          width*=1.+.26*sin(h*12.-t*1.6+seed);
          vec3 pos=position;pos.xz*=width;
          pos.x+=h*h*(.27*sin(h*9.-t*1.45)+.29*sin(h*4.-t));
          pos.z+=h*h*(.21*cos(h*8.-t*.98)+.18*sin(h*4.+t));
          pos.y*=1.83;
          vec4 mv=modelViewMatrix*vec4(pos,1.);smokeNormal=normalize(normalMatrix*normal);smokeView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`varying vec2 v;varying vec3 smokeNormal,smokeView;uniform float time,seed;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        void main(){float h=v.y;float t=time*.82+seed;
          float w=noise(vec2(v.x*8.+sin(h*7.-t),h*7.-t));
          float fading=smoothstep(.0,.08,h)*(1.-smoothstep(.59,1.,h));
          float soft=pow(abs(dot(normalize(smokeNormal),normalize(smokeView))),.68);
          float strands=.24+.76*smoothstep(.16,.76,w);
          vec3 c=mix(vec3(.39,.42,.41),vec3(.76,.81,.79),.52+.32*w);
          gl_FragColor=vec4(c,.34*fading*strands*soft);
          #include <colorspace_fragment>
        }`});
     return {geometry,material,uniforms,tip:stick.tip};
   });
 },[sticks]);
 useEffect(()=>{invalidate();return()=>{if(nextFrame.current!==null)clearTimeout(nextFrame.current);}},[invalidate]);
 useEffect(()=>()=>{smoke[0].geometry.dispose();smoke.forEach(f=>f.material.dispose());},[smoke]);
 useFrame(({clock},delta)=>{
   const t=clock.elapsedTime;
   for(const plume of smoke)plume.uniforms.time.value=t;
   if(nextFrame.current!==null)clearTimeout(nextFrame.current);
   nextFrame.current=setTimeout(()=>{if(!document.hidden)invalidate();else nextFrame.current=setTimeout(invalidate,500);},Math.max(65,Math.min(240,delta*520)));
 });
 return <group name="Animated incense altar" position={[-10.3,.01,-10.65]}>
   <Contact radius={2.2}/>
   <mesh geometry={pedestal} material={cedarFinish} castShadow receiveShadow/>
   {[{r:1.06,y:.13},{r:.89,y:.23},{r:1.14,y:1.38}].map(({r,y})=><mesh key={y} rotation={[-Math.PI/2,0,0]} position={[0,y,0]}><torusGeometry args={[r,.022,8,72]}/><meshPhysicalMaterial color="#684629" roughness={.63} clearcoat={.22}/></mesh>)}
   <mesh position={[0,1.535,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <circleGeometry args={[1.07,72]}/><meshPhysicalMaterial map={deck} color="#8c6441" roughness={.50} clearcoat={.25} clearcoatRoughness={.32}/>
   </mesh>
   <mesh position={[0,1.537,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <circleGeometry args={[1.065,48]}/><shaderMaterial transparent depthWrite={false}
      vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 v;void main(){float a=.76*(1.-smoothstep(.16,.47,length(v-.5)));gl_FragColor=vec4(.047,.021,.008,a);}`}/>
   </mesh>
   <mesh position={[0,1.54,0]} material={bowlGlaze}><latheGeometry args={[ceramic,72]}/></mesh>
   {[1.77,2.48].map((y,i)=><mesh key={y} rotation={[-Math.PI/2,0,0]} position={[0,y,0]}><torusGeometry args={[i?.999:.71,.028,8,64]}/><meshPhysicalMaterial color="#a17c44" roughness={.37} metalness={.63}/></mesh>)}
   <mesh position={[0,2.33,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.89,48]}/><meshStandardMaterial color="#21180f" roughness={.98}/></mesh>
   {Array.from({length:18},(_,i)=>{const a=i*2.399963,r=.15+.57*Math.sin(i*3.47)**2;return <mesh key={"ash"+i} position={[r*Math.cos(a),2.344,r*Math.sin(a)]} rotation={[.4,i,0]} scale={[.055,.019,.04]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%3===0?"#594839":"#271d15"} roughness={1}/></mesh>})}
   {sticks.map((s,i)=><group key={i}>
     <mesh position={s.center} quaternion={s.rotation}><cylinderGeometry args={[.026,.031,s.length,8]}/><meshStandardMaterial color="#5c3320" roughness={.85}/></mesh>
     <mesh position={s.tip}><sphereGeometry args={[.038,10,7]}/><meshStandardMaterial color="#5c2512" emissive="#ff6a20" emissiveIntensity={1.8} roughness={.85}/></mesh>
   </group>)}
   {smoke.map((f,i)=><mesh key={i} position={f.tip} geometry={f.geometry} material={f.material} renderOrder={8+i} raycast={()=>null}/>)}
 </group>;
}

// Individual staggered cedar boards are clipped to the circular terrace.
// Very small real bevels create occlusion and light edges while keeping
// the approved floor height and the terrace's collision-free silhouette.
function parquetGeometry(){
 const boards:T.BufferGeometry[]=[];
 const radius=17.285,spacing=1/(.085*12);
 const circle=Array.from({length:192},(_,i)=>new T.Vector2(radius*Math.cos(i*Math.PI*2/192),radius*Math.sin(i*Math.PI*2/192)));
 const clip=(poly:T.Vector2[],axis:"x"|"y",limit:number,greater:boolean)=>{
   const out:T.Vector2[]=[];if(!poly.length)return out;
   const inside=(v:T.Vector2)=>greater?v[axis]>=limit:v[axis]<=limit;
   for(let k=0;k<poly.length;k++){
     const a=poly[k],b=poly[(k+1)%poly.length],ai=inside(a),bi=inside(b);
     if(ai)out.push(a.clone());
     if(ai!==bi){const t=(limit-a[axis])/(b[axis]-a[axis]);out.push(a.clone().lerp(b,t));}
   }return out;
 };
 for(let row=-18;row<=17;row++){
   const y0=row*spacing+.024,y1=(row+1)*spacing-.024;
   for(let j=-5;j<=5;j++){
     const offset=(row%3)*1.78,x0=j*5.34+offset+.022,x1=(j+1)*5.34+offset-.022;
     let poly=clip(circle,"y",y0,true);poly=clip(poly,"y",y1,false);
     poly=clip(poly,"x",x0,true);poly=clip(poly,"x",x1,false);
     if(poly.length<3)continue;
     const shape=new T.Shape(poly);
     const g=new T.ExtrudeGeometry(shape,{depth:.054,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:1,steps:1,curveSegments:1});
     boards.push(g);
   }
 }
 const merged=mergeGeometries(boards,false)!;boards.forEach(g=>g.dispose());
 return merged;
}

export default function Terrace({angle,wide}:{angle:number;wide:boolean}){
 const deck=useLoader(T.TextureLoader,"/backgrounds/cedar.png");
 deck.colorSpace=T.SRGBColorSpace;deck.wrapS=deck.wrapT=T.MirroredRepeatWrapping;
 const garden=useLoader(T.TextureLoader,"/backgrounds/sakura-orbit.png");
 garden.colorSpace=T.SRGBColorSpace;
 const planks=useMemo(parquetGeometry,[]);
 useEffect(()=>()=>planks.dispose(),[planks]);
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
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.088,0]}>
   <circleGeometry args={[17.3,160]}/><meshBasicMaterial color="#392316"/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.068,0]} geometry={planks}>
   <shaderMaterial uniforms={{wood:{value:deck}}}
    vertexShader={`varying vec2 p;varying float deckFace;void main(){p=vec2(position.x,-position.y);deckFace=max(0.,normal.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
    fragmentShader={`varying vec2 p;varying float deckFace;uniform sampler2D wood;uniform mat4 modelMatrix;
    void main(){
     vec3 timber=texture2D(wood,p*vec2(.056,.085)+.5).rgb;
     vec3 c=timber*vec3(.67,.85,1.);
     vec3 world=(modelMatrix*vec4(p.x,0.,p.y,1.)).xyz;
     vec2 dir=normalize(cameraPosition.xz-world.xz);
     vec2 lights[2];
     lights[0]=vec2(7.5,3.8);lights[1]=vec2(8.3,-10.8);
     for(int i=0;i<2;i++){
       vec2 q=p-lights[i];
       float s=dot(q,dir);
       float w=length(q-dir*s);
       float spec=exp(-w*w*3.-abs(s-1.6)*.52);
       c+=i==1 ? vec3(1.,.56,.115)*(.90*exp(-length(q)*.54)+spec*(.44+timber.r*4.2)) : vec3(1.,.34,.046)*(.59*exp(-length(q)*.7)+spec*(.24+timber.r*3.));
     }
     // Strong contact and a soft elongated post shadow on the timber; it
     // remains anchored to the lamp, regardless of the viewing direction.
     vec2 postShadow=p-lights[1];
     float shadowContact=exp(-dot(postShadow,postShadow)*2.1);
     vec2 away=normalize(vec2(.63,-.78));
     float along=dot(postShadow,away),across=length(postShadow-away*along);
     float castShadow=exp(-across*across*5.)*smoothstep(-.15,.22,along)*(1.-smoothstep(.72,3.0,along));
     c*=1.-.56*shadowContact-.24*castShadow;
     // Grounded shadow and warm reflection beneath the real incense stand.
     vec2 altar=p-vec2(-10.3,-10.65);
     c*=1.-.46*exp(-dot(altar,altar)*1.15);
     c*=.42+.58*deckFace;
     c*=1.-smoothstep(15.7,17.3,length(p))*.38;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`}/>
  </mesh>
  <GardenTransition deck={deck} garden={garden}/>
  <IncenseBowl deck={deck} garden={garden}/>
  <group scale={1.408} position={[-9.65,.01,2.1]} rotation={[0,1.26,0]}><Chair/></group>
  <group scale={1.408} position={[9.65,.01,-2.1]} rotation={[0,-1.26,0]}><Chair/></group>
  <group position={[8.3,.01,-10.8]}><Lamp post={3.3} feature/></group>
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
