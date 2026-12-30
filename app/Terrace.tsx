"use client";
import React,{useMemo,useLayoutEffect,useRef,useEffect} from "react";
import * as T from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {RoundedBox} from "@react-three/drei";
import {useLoader,useThree,useFrame} from "@react-three/fiber";
import {Contact} from "./FutureRoom";

import {zenCameraScale,roundTableFrameDrop} from "./RoundTable";
import BoardCamera from "./BoardCamera";
import {THREE_CAMERA_SCALE,THREE_FRAME_DROP} from "./ThreeBoardLayout";
import {ZEN_GARDEN_GRADIENT_GLSL,ZEN_GARDEN_VERTICAL_GLSL,ZEN_GARDEN_SEAM} from "./ZenPanoramaProjection";

const lanternFinish = {color:"#21150f", roughness:.24, metalness:.29, clearcoat:.85, clearcoatRoughness:.10};

function Lamp({post=0,feature=false}:{post?:number;feature?:boolean}){
 return <group>
  {post>0 && <mesh position={[0,post/2,0]}><cylinderGeometry args={[.14,.21,post,12]}/><meshStandardMaterial color={feature?zenInkTimber:"#53220d"} roughness={.73}/></mesh>}
  <Contact radius={feature?2.45:1.5}/>
  {feature&&post>0&&<group name="Turned dark timber lantern foot">
    <mesh castShadow receiveShadow>
      <latheGeometry args={[[[0,0],[.55,0],[.62,.045],[.62,.125],[.59,.18],[.47,.22],[.44,.28],[.51,.34],[.50,.40],[.38,.46],[.28,.54],[.23,.66],[.22,.72],[.18,.74],[0,.74]].map(([r,y])=>new T.Vector2(r,y)),64]}/>
      <meshPhysicalMaterial {...lanternFinish}/>
    </mesh>
    {[{r:.60,y:.11},{r:.48,y:.35},{r:.25,y:.62}].map(({r,y})=><mesh key={y} rotation={[-Math.PI/2,0,0]} position={[0,y,0]}>
      <torusGeometry args={[r,.022,10,64]}/><meshPhysicalMaterial color="#1b100b" roughness={.22} metalness={.32} clearcoat={.90} clearcoatRoughness={.095}/>
    </mesh>)}
  </group>}

  <group position={[0,post,0]} scale={feature?[1.14,1.08,1.14]:1}>
   {[.12,.33,1.53,1.81].map((y,i)=><mesh key={y} position={[0,y,0]}>
    <boxGeometry args={i===0||i===3?[1.32,.16,1.32]:[1.13,.075,1.13]}/><meshStandardMaterial color={feature?"#342014":"#49200a"} roughness={.65}/></mesh>)}
   <mesh position={[0,1,0]}><boxGeometry args={[.93,1.6,.93]}/><meshBasicMaterial color={feature?"#ffd48a":"#ffe7ab"} toneMapped={false}/></mesh>
   {[0,1,2,3].map(n=><group key={n} rotation={[0,n*Math.PI/2,0]}>
    {[-.5,0].map(x=><mesh key={x} position={[x,1,.5]}><boxGeometry args={[x?.112:.042,1.78,.09]}/><meshStandardMaterial color={feature?"#361a10":"#56220c"} roughness={.58}/></mesh>)}
   </group>)}
   <mesh position={[0,2.1,0]} rotation={[0,Math.PI/4,0]}><cylinderGeometry args={[.17,1.12,.45,4]}/>{feature ? <meshPhysicalMaterial {...lanternFinish}/> : <meshStandardMaterial color="#55240f" metalness={.40} roughness={.55}/>}</mesh>
   <mesh position={[0,2.4,0]}><sphereGeometry args={[.115,12,10]}/>{feature ? <meshPhysicalMaterial {...lanternFinish}/> : <meshStandardMaterial color="#b5762b"/>}</mesh>
   {feature && <>
    {/* Turned casing with deeply shaded panel borders. */}
    {[0,1,2,3].map(n=><group key={"shade"+n} rotation={[0,n*Math.PI/2,0]}>
      <mesh position={[0,1.0,.481]} raycast={()=>null}>
       <planeGeometry args={[.93,1.60]}/>
       <shaderMaterial transparent depthWrite={false}
         vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
         fragmentShader={`varying vec2 v;void main(){float edge=min(min(v.x,1.-v.x),min(v.y,1.-v.y));float shadow=.73*(1.-smoothstep(.0,.18,edge));float core=.31*exp(-dot((v-.5)*vec2(4.0,2.4),(v-.5)*vec2(4.0,2.4)));float a=shadow+core*(1.-shadow);vec3 c=mix(vec3(.072,.030,.009),vec3(1.,.43,.10),core*(1.-shadow)/max(.001,a));gl_FragColor=vec4(c,a);}`}/>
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

// A rounded rectangular timber cross section swept along a genuine
// gentle three-dimensional bend. The bevels catch the raised lantern light.
function curvedChairRail(points:T.Vector3[],width:number,height:number){
 const curve=new T.CatmullRomCurve3(points),ring:T.Vector2[]=[];
 const radius=Math.min(.10,width*.30,height*.40);
 for(let c=0;c<4;c++){
   const a=c*Math.PI/2, cx=Math.cos(a+Math.PI/4)*(width/2-radius)*Math.SQRT2, cy=Math.sin(a+Math.PI/4)*(height/2-radius)*Math.SQRT2;
   for(let j=0;j<=4;j++){const t=a+j*Math.PI/8;ring.push(new T.Vector2(cx+radius*Math.cos(t),cy+radius*Math.sin(t)));}
 }
 const pos:number[]=[],idx:number[]=[],segments=28,N=ring.length;
 for(let i=0;i<=segments;i++){
   const t=i/segments,center=curve.getPoint(t),axis=curve.getTangent(t).normalize();
   const side=new T.Vector3().crossVectors(new T.Vector3(0,1,0),axis).normalize();
   const up=new T.Vector3().crossVectors(axis,side).normalize();
   ring.forEach(q=>{const v=center.clone().addScaledVector(side,q.x).addScaledVector(up,q.y);pos.push(v.x,v.y,v.z);});
   if(i<segments)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N;idx.push(a,b,a+N,b,b+N,a+N);}
 }
 for(const i of [0,segments]){const k=i*N,center=curve.getPoint(i/segments),ci=pos.length/3;pos.push(center.x,center.y,center.z);for(let j=0;j<N;j++){const next=(j+1)%N;if(i===0)idx.push(ci,k+next,k+j);else idx.push(ci,k+j,k+next);}}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}

const zenInkTimber="#2c1a12";
const zenChairX=11.15,zenChairZ=2.1,zenChairScale=1.408,zenChairTurn=1.26;

// The carved overlapping arcs beneath the main chess table, scaled to the
// smaller furniture. A surface relief shader retains the 3D furniture shape.
const zenRattanReliefGLSL=`
 float zenRattan(vec2 q){
   float baseRow=floor(q.y/.44);
   float relief=0.;
   for(int i=2;i>=0;i--){
     float row=baseRow-float(i);
     float dy=q.y-row*.44;
     float dx=q.x-.66*row;
     float d=length(vec2(dx-1.32*floor(dx/1.32+.5),dy));
     if(dy>=0.&&d<.72){relief=.5+.5*cos(6.2831853*d/.18);break;}
   }
   return relief;
 }
 float zenRattanTriplanar(vec3 p,vec3 n,float scale){
   vec3 w=pow(abs(normalize(n)),vec3(5.));w/=max(.0001,w.x+w.y+w.z);
   return w.x*zenRattan(p.zy*scale)+w.y*zenRattan(p.zx*scale)+w.z*zenRattan(p.xy*scale);
 }
`;
const zenRattanBumpGLSL=`
  // Fine raised arcs change the light and shadow with the viewing angle.
  vec3 rattanDX=dFdx(-vViewPosition),rattanDY=dFdy(-vViewPosition);
  vec3 rattanR1=cross(rattanDY,normal),rattanR2=cross(normal,rattanDX);
  float rattanDet=dot(rattanDX,rattanR1);
  vec3 rattanGradient=sign(rattanDet)*(dFdx(rattanRelief)*rattanR1+dFdy(rattanRelief)*rattanR2);
  normal=normalize(abs(rattanDet)*normal-.0045*rattanGradient);
`;

function Chair(){
 const photo=useLoader(T.TextureLoader,"/backgrounds/sakura-reference.png");
 const cloth=useMemo(()=>{
   const t=photo.clone();t.colorSpace=T.SRGBColorSpace;
   t.offset.set(.043,.478);t.repeat.set(.078,.127);t.needsUpdate=true;return t;
 },[photo]);
 React.useEffect(()=>()=>cloth.dispose(),[cloth]);
 const chairWood=useMemo(()=>[false,true].flatMap(woven=>["x","y","z"].map(axis=>{
   const mat=new T.MeshPhysicalMaterial({color:"#59321c",roughness:.22,clearcoat:.87,clearcoatRoughness:.12,envMapIntensity:.22});
   mat.customProgramCacheKey=()=>"zen-chair-framed-panels-v1-"+axis+"-"+woven;
   const longitudinal=axis==="x"?"chairLocal.yzx":axis==="y"?"chairLocal.xzy":"chairLocal.xyz";
   const grainNormal=axis==="x"?"chairLocalNormal.yzx":axis==="y"?"chairLocalNormal.xzy":"chairLocalNormal.xyz";
   mat.onBeforeCompile=shader=>{
     shader.vertexShader="varying vec3 chairWorld;varying vec3 chairLocal;varying vec3 chairLocalNormal;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nchairWorld=(modelMatrix*vec4(transformed,1.)).xyz;chairLocal=position;chairLocalNormal=normal;");
     shader.fragmentShader=`varying vec3 chairWorld;varying vec3 chairLocal;varying vec3 chairLocalNormal;${zenRattanReliefGLSL}`+
       shader.fragmentShader.replace("#include <color_fragment>",`
       #include <color_fragment>
       ${woven?`float rattanRelief=zenRattanTriplanar(${longitudinal},${grainNormal},1.60);
       diffuseColor.rgb*=.64+.57*rattanRelief;`:`vec3 g=${longitudinal};
       float grain=.5+.5*sin((g.x+g.y*.48)*32.+1.8*sin(g.z*3.1+g.x*5.)+.46*sin(g.z*9.));
       float streak=.5+.5*sin(g.x*87.+g.y*31.+.70*sin(g.z*4.4));
       diffuseColor.rgb*=.81+.22*grain+.07*streak;`}
     `).replace("#include <normal_fragment_maps>",`
       #include <normal_fragment_maps>
       ${woven?zenRattanBumpGLSL:""}
     `).replace("#include <opaque_fragment>",`
       vec3 n=normalize(normal),eye=normalize(vViewPosition);
       vec3 ray=inverseTransformDirection(reflect(-eye,n),viewMatrix);
       vec3 wn=inverseTransformDirection(n,viewMatrix);
       vec3 toLamp=vec3(7.344,2.16776,-9.556)-chairWorld;
       float falloff=1./(1.+.006*dot(toLamp,toLamp));
       vec3 lamp=normalize(toLamp);
       float spec=pow(max(0.,dot(ray,lamp)),30.);
       float edge=pow(1.-clamp(dot(n,eye),0.,1.),1.8)*smoothstep(-.1,.65,dot(wn,lamp));
       float darkBevel=pow(1.-clamp(dot(n,eye),0.,1.),1.35)*(1.-smoothstep(-.55,.40,dot(wn,lamp)));
       outgoingLight*=1.-.52*darkBevel;
       outgoingLight+=vec3(.98,.54,.15)*falloff*(spec*.70+edge*.31);
       // Controlled pale reflection in the lacquer, not the wood diffuse colour.
       float skylight=pow(max(0.,dot(ray,normalize(vec3(-.2,.9,.42)))),24.);
       outgoingLight+=vec3(.22,.15,.085)*skylight;
       #include <opaque_fragment>
     `);
   };return mat;
 })),[]);
 const rails=useMemo(()=>[
   ...[-1,1].map(s=>curvedChairRail([new T.Vector3(s*1.52,2.02,-1.59),new T.Vector3(s*1.60,2.08,-.78),new T.Vector3(s*1.65,2.10,.20),new T.Vector3(s*1.58,2.04,1.56)],.56,.29)),
   curvedChairRail([new T.Vector3(-1.62,3.68,-1.29),new T.Vector3(-.84,3.78,-1.38),new T.Vector3(0,3.84,-1.43),new T.Vector3(.84,3.78,-1.38),new T.Vector3(1.62,3.68,-1.29)],.37,.48)
 ],[]);
 useEffect(()=>()=>{chairWood.forEach(m=>m.dispose());rails.forEach(g=>g.dispose());},[chairWood,rails]);
 const timber=(x:number,y:number,z:number,w:number,h:number,d:number,key:string,woven=false)=>
  <RoundedBox key={key} position={[x,y,z]} args={[w,h,d]} radius={.07} smoothness={2} material={chairWood[(woven?3:0)+(w>h&&w>d?0:h>=d?1:2)]}/>;
 return <group>
  <Contact radius={2.75}/>
  {/* A woven seat deck lies inside the four solid polished timber rails. */}
  {timber(0,1,0,3.02,.29,2.67,"woven-seat",true)}
  {[-1,1].map(s=><React.Fragment key={"seat-frame"+s}>
   {timber(0,1,s*1.38,3.3,.36,.19,"seat-rim"+s)}
   {timber(s*1.55,1,0,.20,.36,2.77,"seat-side"+s)}
  </React.Fragment>)}
  {[-1,1].map(s=><group key={s}>
   {timber(s*1.52,1,1.29,.29,2,.30,"front")}
   {timber(s*1.52,1.91,-1.3,.31,3.82,.30,"back")}
   {/* Narrow inset panel beneath each curved solid armrest. */}
   {timber(s*1.52,1.50,0,.145,.59,2.22,"woven-side",true)}
   {timber(s*1.52,1.17,0,.24,.14,2.48,"lower-side-trim")}
   {timber(s*1.52,1.84,0,.24,.13,2.46,"upper-side-trim")}
  </group>)}
  {rails.map((g,i)=><mesh key={"curve"+i} geometry={g} material={chairWood[i===2?0:2]}/>)}
  {timber(0,2.37,-1.38,2.73,2.52,.17,"woven-back",true)}
  {timber(0,1.12,-1.34,2.95,.18,.27,"back-lower-trim")}
  <RoundedBox position={[0,1.43,.07]} args={[2.89,.65,2.62]} radius={.31} smoothness={5}><meshPhysicalMaterial color="#d5b38a" roughness={.90} sheen={.28} sheenColor="#fff2d6" sheenRoughness={.76}/></RoundedBox>
  <RoundedBox position={[0,2.41,-.59]} rotation={[-.22,0,-.075]} args={[2.48,1.96,.89]} radius={.40} smoothness={5}>
   <meshPhysicalMaterial map={cloth} roughness={.91} sheen={.24} sheenColor="#ffe8be" sheenRoughness={.72}/>
  </RoundedBox>
 </group>
}

// Shared bearing for the four stationary garden walks and their stair landings.
function zenWalkBend(r:number){
 const j=Math.max(0,(r-21.22)/.78);
 return .022*Math.sin(j*.55)+j*.0045;
}
function zenWalkDistance(a:number,r:number){
 const t=a-zenWalkBend(r);
 return Math.abs(Math.atan2(Math.sin(t*4),Math.cos(t*4))/4)*r;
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
     if(zenWalkDistance(a,r)<1.7)continue;
     const k=q*6+j;instances.push({x:Math.cos(a)*r,z:Math.sin(a)*r,sx:.67+.14*band+.17*rand(k,13),sy:.55+.14*band+.18*rand(k,14),sz:.64+.14*band,yaw:a+rand(k,15),tint:tints[(k+2)%tints.length]});
   }
   // A few organically spaced small bushes between the wooden deck and
   // the outer hedge. All are anchored in the lawn, away from stone paths.
   for(let i=0;i<44;i++){
     const q=Math.floor(i/11),j=i%11,a=q*Math.PI/2+.16+j*.122+.06*(rand(i,15)-.5);
     const r=20.55+5.4*rand(i,16);
     if(zenWalkDistance(a,r)<1.70)continue;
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
      const r=Math.sqrt(20.08**2+rand(k,1)*(27.5**2-20.08**2)),a=rand(k,2)*Math.PI*2;
      if(zenWalkDistance(a,r)<1.10)continue;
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
   // Actual cut slate flagstones, with chipped corners, bevels and
   // a raised top distinct from the dark mortar and the grass.
   const outline=new T.Shape();
   const stoneOutline=[[-.42,-.50],[.35,-.49],[.50,-.34],[.49,.34],[.35,.49],[-.37,.50],[-.50,.34],[-.49,-.32]];
   stoneOutline.forEach(([x,y],i)=>i?outline.lineTo(x,y):outline.moveTo(x,y));outline.closePath();
   const slabGeometry=new T.ExtrudeGeometry(outline,{depth:.085,bevelEnabled:true,bevelThickness:.022,bevelSize:.034,bevelSegments:2,steps:1,curveSegments:1});
   slabGeometry.rotateX(-Math.PI/2);slabGeometry.computeVertexNormals();
   const slate=new T.MeshStandardMaterial({roughness:.89,metalness:.015});
   slate.customProgramCacheKey=()=>"zen-carved-stone-paving-v1";
   slate.onBeforeCompile=shader=>{
     shader.vertexShader="varying vec3 slateLocal;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nslateLocal=position;");
     shader.fragmentShader="varying vec3 slateLocal;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
       #include <color_fragment>
       vec2 st=slateLocal.xz;
       float fleck=fract(sin(dot(floor(st*vec2(165.,110.)),vec2(127.1,311.7)))*43758.5453);
       float layers=.5+.5*sin(st.x*14.+st.y*24.+sin(st.y*13.)*.8);
       float fissure=pow(.5+.5*sin(st.y*31.+st.x*11.+sin(st.x*18.)*2.),18.);
       float bevel=smoothstep(.024,.095,slateLocal.y);
       diffuseColor.rgb*=mix(.48,.95,bevel)*(.75+.19*layers+.18*fleck-.09*fissure);
     `);
   };
   const rows=8,stones=new T.InstancedMesh(slabGeometry,slate,4*rows);
   const colors=["#776f61","#91897b","#7c766c","#68675e","#a19987","#837a6c"];
   for(let q=0;q<4;q++)for(let j=0;j<rows;j++){
     const k=q*rows+j,r=21.22+j*.78;
     const a=q*Math.PI/2+zenWalkBend(r);
     set(stones,k,Math.cos(a)*r,-.390,Math.sin(a)*r,1.66+.19*rand(k,1),1.,.63+.05*rand(k,2),Math.PI/2-a+(rand(k,4)-.5)*.11,colors[k%colors.length]);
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
      if(!onHedge&&zenWalkDistance(a,r)<1.38)a+=.115;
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
   const material=new T.MeshStandardMaterial({roughness:.60,color:zenInkTimber});
   material.customProgramCacheKey=()=>"zen-slim-bamboo-ink-v6";
   material.onBeforeCompile=shader=>{
     shader.vertexShader="varying vec2 bambooUV;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nbambooUV=uv;");
     shader.fragmentShader="varying vec2 bambooUV;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
       float longGrain=.92+.075*sin(bambooUV.x*175.+.32*sin(bambooUV.y*45.))+.035*sin(bambooUV.x*392.+bambooUV.y*2.);
       float node=exp(-pow((fract(bambooUV.y*3.+.16)-.48)*24.,2.));
       float darkNode=exp(-pow((fract(bambooUV.y*3.+.16)-.40)*31.,2.));
       diffuseColor.rgb*=longGrain*(1.-.26*darkNode)+diffuseColor.rgb*.14*node;
     `);
   };
   const n=20,sections=4,post=new T.InstancedMesh(new T.CylinderGeometry(.143,.1755,1,18,1),material,sections*n);
   const railing=new T.InstancedMesh(new T.CylinderGeometry(.10725,.117,1,16,1),material,sections*(n-1)*3);
   const joints=new T.InstancedMesh(new T.TorusGeometry(.1547,.026,8,20),new T.MeshStandardMaterial({color:zenInkTimber,roughness:.80}),sections*n*3);
   const d=new T.Object3D(),up=new T.Vector3(0,1,0);let index=0,railIndex=0,ji=0;
   for(let q=0;q<sections;q++)for(let j=0;j<n;j++){
     const a=q*Math.PI/2+gap+(Math.PI/2-2*gap)*j/(n-1);
     const x=radius*Math.cos(a),z=-radius*Math.sin(a),h=3.04+.132*Math.sin(q*4+j*4.4);
     d.position.set(x,-.068+(h-.312)/2,z);d.rotation.set(0,a,0);d.scale.set(1,h-.312,1);d.updateMatrix();post.setMatrixAt(index++,d.matrix);
     for(const y of [.38,1.30,2.24]){
       d.position.set(x,y,z);d.rotation.set(-Math.PI/2,0,0);d.scale.set(1,1,1);d.updateMatrix();joints.setMatrixAt(ji++,d.matrix);
     }
     if(j<n-1){
       const b=q*Math.PI/2+gap+(Math.PI/2-2*gap)*(j+1)/(n-1);
       const x2=radius*Math.cos(b),z2=-radius*Math.sin(b);
       for(const y of [.36,1.28,2.22]){
         const delta=new T.Vector3(x2-x,0,z2-z);
         d.position.set((x+x2)/2,y,(z+z2)/2);d.quaternion.setFromUnitVectors(up,delta.clone().normalize());d.scale.set(1,delta.length()+.14,1);d.updateMatrix();railing.setMatrixAt(railIndex++,d.matrix);
       }
     }
   }
   for(const m of [post,railing,joints]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;}
   return [post,railing,joints];
 },[radius,gap]);
 React.useEffect(()=>()=>{const materials=new Set<T.Material>();for(const m of meshes){m.geometry.dispose();materials.add(m.material as T.Material);}materials.forEach(m=>m.dispose());},[meshes]);
 return <group name="Rustic bamboo fence">{meshes.map((m,i)=><primitive key={i} object={m}/>)}</group>;
}

function GardenStairs({deck}:{deck:T.Texture}){
 const timber=useMemo(()=>{
   const material=new T.MeshStandardMaterial({map:deck,color:zenInkTimber,roughness:.72});
   material.customProgramCacheKey=()=>"zen-deck-stair-timber-v1";
   material.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`
       float grain=dot(texture2D(map,vMapUv*vec2(1.7,.67)).rgb,vec3(.40,.47,.13));
       float avg=dot(texture2D(map,vMapUv*vec2(1.7,.67),3.).rgb,vec3(.40,.47,.13));
       diffuseColor.rgb*=clamp(1.+.44*(grain-avg)/(avg+.013),.63,1.42);
     `);
   };return material;
 },[deck]);
 useEffect(()=>()=>timber.dispose(),[timber]);
 return <group name="Four timber stairways from terrace to paving">
   {[0,1,2,3].map(q=>{
     const a=q*Math.PI/2;
     return <group key={q} position={[Math.cos(a)*20.19,0,Math.sin(a)*20.19]} rotation={[0,Math.PI/2-a,0]}>
       {/* The two real treads descend from the deck top to lawn level. */}
       <RoundedBox args={[2.42,.285,.58]} radius={.028} position={[0,-.2725,0]} material={timber} castShadow receiveShadow/>
       <RoundedBox args={[2.55,.14,.56]} radius={.023} position={[0,-.345,.49]} material={timber} castShadow receiveShadow/>
       <mesh position={[0,-.126,.285]} material={timber}><boxGeometry args={[2.38,.043,.045]}/></mesh>
       <mesh position={[0,-.273,.768]} material={timber}><boxGeometry args={[2.51,.039,.045]}/></mesh>
       {/* Continue the fence at its actual corner, tapering the handrails
           inward on the stair landing toward the flagstone walk. */}
       {[-1,1].map(side=>{
         const points=[new T.Vector3(side*19.64*Math.sin(.095),1.28,19.64*Math.cos(.095)-20.19),
                       new T.Vector3(side*1.15,1.10,-.02),new T.Vector3(side*1.13,.825,.755)];
         const lower=[points[0].clone().setY(.36),points[1].clone().setY(.52),points[2].clone().setY(.36)];
         return <group key={side}>
           {points.slice(1).map((p,i)=>{
             const base=i===0?-.13:-.275,h=p.y-base;
             return <group key={i} position={[p.x,base,p.z]}>
               <RoundedBox args={[.145,h,.145]} position={[0,h*.5,0]} radius={.018} material={timber} castShadow/>
               <RoundedBox args={[.194,.065,.194]} position={[0,h+.012,0]} radius={.018} material={timber}/>
               <RoundedBox args={[.198,.078,.198]} position={[0,.041,0]} radius={.012} material={timber}/>
             </group>;
           })}
           {[points,lower].map((row,band)=>row.slice(1).map((end,i)=>{
             const start=row[i],delta=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5);
             const orient=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),delta.clone().normalize());
             return <RoundedBox key={band+"-"+i} args={[band?.105:.165,band?.082:.12,delta.length()+.085]}
               position={mid} quaternion={orient} radius={.025} material={timber} castShadow/>;
           }))}
         </group>;
       })}

     </group>;
   })}
 </group>;
}

// The garden now reaches the terrace edge without a continuous cedar
// border below the freestanding bamboo fence.
function GardenTransition({deck,garden}:{deck:T.Texture;garden:T.Texture}){
 const groundPhoto=useLoader(T.TextureLoader,"/backgrounds/niwaki.png");
 groundPhoto.colorSpace=T.SRGBColorSpace;
 const lawnUniforms=useMemo(()=>({groundPhoto:{value:groundPhoto}}),[groundPhoto]);
 const gap=.095,railRadius=19.64;
 return <>
  {/* Only the vertical edge of the wooden terrace remains; the path
      openings are free and the grass extends under the bamboo. */}
  <mesh position={[0,-.251,0]} raycast={()=>null}>
    <cylinderGeometry args={[19.99,19.99,.328,208,1,true]}/>
    <meshStandardMaterial color={zenInkTimber} roughness={.67} side={T.DoubleSide}/>
  </mesh>
  <mesh position={[0,-.415,0]} rotation={[-Math.PI/2,0,0]} renderOrder={-2} raycast={()=>null}>
   {/* 25.68 × 1.10 = 28.248: garden boundary another 10% farther away.
       Opaque green grass is continuous across the entire orbit. */}
   <ringGeometry args={[19.98,28.248,240,16]}/>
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
       float j=max(0.,(r-21.22)/.78);
       float theta=atan(-lawn.y,lawn.x)-(.022*sin(j*.55)+j*.0045);
       float pathDist=abs(atan(sin(theta*4.),cos(theta*4.))*.25*r);
       float trail=(1.-smoothstep(.87,1.12+.09*noise(lawn*4.),pathDist))*(1.-smoothstep(27.1,28.10,r));
       vec3 gravel=mix(vec3(.036,.031,.023),vec3(.125,.107,.079),noise(lawn*vec2(35.,27.)));
       c=mix(c,gravel,trail*.85);
       c*=.71+.29*smoothstep(19.98,20.78,r);
       c*=1.-.37*smoothstep(26.4,28.25,r);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
      }`}/>
  </mesh>
  <ZenPlantings garden={garden}/>
  <GardenStairs deck={deck}/>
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
   {base:new T.Vector3(-.25,2.49,.04),tip:new T.Vector3(-.49,3.65,.18)},
   {base:new T.Vector3(.05,2.49,-.16),tip:new T.Vector3(.12,3.83,-.31)},
   {base:new T.Vector3(.31,2.49,.14),tip:new T.Vector3(.52,3.53,.25)}
 ].map(a=>({...a,center:a.base.clone().add(a.tip).multiplyScalar(.5),rotation:new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),a.tip.clone().sub(a.base).normalize()),length:a.base.distanceTo(a.tip)})),[]);
 const ceramic=useMemo(()=>{
   const profile=[[0,0],[.80,0],[.91,.025],[.97,.085],[.985,.15],[.985,.56],[.978,.61],[.99,.65],[.99,.81],[1.015,.87],[1.02,.92],[1.005,.98],[.95,1.04],[.88,1.085],[.62,1.095],[.49,1.057],[.45,1.025],[.45,.96],[.42,.91],[0,.91]].map(([r,y])=>new T.Vector2(r,y));
   const g=new T.LatheGeometry(profile,144),p=g.getAttribute("position");
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),z=p.getZ(i),y=p.getY(i),rad=Math.hypot(x,z);
     if(rad<.01)continue;
     const a=Math.atan2(z,x);
     const ridge=.5+.5*Math.cos(a*36.);
     const side=.035*ridge*Math.min(1,Math.max(0,(y-.04)/.09));
     const radial=rad-side*(rad>.88?1:.1);
     const lidRib=y>.98?.045*ridge*Math.min(1,Math.max(0,(rad-.49)/.20)):0.;
     p.setXYZ(i,Math.cos(a)*radial,y-lidRib,Math.sin(a)*radial);
   }
   g.computeVertexNormals();return g;
 },[]);
 useEffect(()=>()=>ceramic.dispose(),[ceramic]);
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
 // The incense pedestal is turned furniture, not a continuation of the
 // parquet. Match the chess table's walnut body and satin-polished finish.
 const cedarFinish=useMemo(()=>{
   const material=new T.MeshPhysicalMaterial({
     color:"#482815",roughness:.22,clearcoat:.80,clearcoatRoughness:.12,envMapIntensity:.30
   });
   material.customProgramCacheKey=()=>"zen-altar-rattan-relief-wide-v3";
   material.onBeforeCompile=shader=>{
     shader.vertexShader="varying vec3 altarLocal;varying vec3 altarWorld;varying vec3 altarNormal;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\naltarLocal=position;altarWorld=(modelMatrix*vec4(transformed,1.)).xyz;altarNormal=normal;");
     shader.fragmentShader=`varying vec3 altarLocal;varying vec3 altarWorld;varying vec3 altarNormal;${zenRattanReliefGLSL}`+shader.fragmentShader.replace("#include <color_fragment>",`
       #include <color_fragment>
       // The cylindrical pedestal uses the same miniature arc pattern
       // wrapped around the actual turned surface.
       vec3 p=altarLocal;
       float az=atan(p.z,p.x);
       float rattanRelief=mix(zenRattan(vec2(az*2.49,p.y)*1.65),zenRattan(p.xz*4.95),smoothstep(.65,.94,abs(normalize(altarNormal).y)));
       diffuseColor.rgb*=.64+.57*rattanRelief;
     `).replace("#include <normal_fragment_maps>",`
       #include <normal_fragment_maps>
       ${zenRattanBumpGLSL}
     `).replace("#include <opaque_fragment>",`
       vec3 n=normalize(normal),eye=normalize(vViewPosition);
       vec3 reflected=inverseTransformDirection(reflect(-eye,n),viewMatrix);
       vec3 worldN=inverseTransformDirection(n,viewMatrix);
       vec3 toLamp=vec3(7.344,2.16776,-9.556)-altarWorld;
       float falloff=1./(1.+.008*dot(toLamp,toLamp));
       float light=pow(max(0.,dot(reflected,normalize(toLamp))),30.);
       float soft=pow(max(0.,dot(reflected,normalize(vec3(.35,.8,.42)))),12.);
       outgoingLight+=vec3(.59,.29,.095)*falloff*light+vec3(.135,.076,.032)*soft;
       #include <opaque_fragment>
     `);
   };return material;
 },[]);
 // The exposed circular top uses the exact walnut slab finish of ZenTable
 // (same source texture, pigment, lacquer, luminance and light response).
 // Only the pedestal below retains carved rattan.
 const bowlWood=useLoader(T.TextureLoader,"/backgrounds/royal-zen-sakura.png");
 bowlWood.colorSpace=T.SRGBColorSpace;
 const altarTopFinish=useMemo(()=>{
   const wood=bowlWood.clone();
   wood.colorSpace=T.SRGBColorSpace;
   wood.repeat.set(1,1);wood.offset.set(0,0);wood.needsUpdate=true;
   const mat=new T.MeshPhysicalMaterial({map:wood,color:"#59321c",roughness:.19,clearcoat:.83,clearcoatRoughness:.08,envMapIntensity:.23});
   mat.customProgramCacheKey=()=>"zen-altar-walnut-satin-match-v4";
   mat.onBeforeCompile=shader=>{
     shader.uniforms.altarGarden={value:garden};
     shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`
       vec3 slab=texture2D(map,vMapUv).rgb;
       float grain=dot(slab,vec3(.34,.52,.14));
       diffuseColor.rgb*=.41+2.35*grain;
     `);
     shader.fragmentShader="varying vec3 zenSlabWorld; varying vec2 zenSlabDisk; uniform sampler2D altarGarden;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
       vec3 n=normalize(normal),eye=normalize(vViewPosition);
       vec3 reflected=inverseTransformDirection(reflect(-eye,n),viewMatrix);
       vec3 toLamp=vec3(7.344,2.16776,-9.556)-zenSlabWorld;
       float falloff=1./(1.+.008*dot(toLamp,toLamp));
       float gloss=pow(max(0.,dot(reflected,normalize(toLamp))),30.);
       float sky=pow(max(0.,dot(reflected,normalize(vec3(-.2,.9,.42)))),28.);
       // Reflected garden moves with the viewer, not with painted wood.
       float az=fract(.49+atan(reflected.x,-reflected.z)/6.2831853);
       vec3 landscape=texture2D(altarGarden,vec2(az,clamp(.42+.37*reflected.y,.02,.98)),1.).rgb;
       float lacquer=.48+.42*pow(1.-clamp(dot(n,eye),0.,1.),2.);
       // Preserve the chess table's walnut colour; reflect the garden's
       // brightness pattern through neutral warm lacquer instead of its red hues.
       float landscapeLuma=dot(landscape,vec3(.2126,.7152,.0722));
       vec3 reflectedWalnut=vec3(.75,.64,.50)*landscapeLuma;
       outgoingLight=outgoingLight*(1.-.19*lacquer)+reflectedWalnut*.19*lacquer;
       outgoingLight+=vec3(.53,.27,.078)*falloff*gloss+vec3(.17,.11,.061)*sky;
       // Soft bowl contact and a directional shadow away from the raised lantern.
       vec2 p=zenSlabDisk*3.;
       float contact=exp(-dot(p,p)*.98);
       vec2 bowlShadowPos=p+vec2(.82,-.06);
       float castShadow=exp(-dot(bowlShadowPos*vec2(.64,1.26),bowlShadowPos*vec2(.64,1.26)));
       outgoingLight*=1.-.36*contact-.24*castShadow;
       // The surface remains visibly lacquered walnut right up to its rim.
       outgoingLight*=1.-.12*smoothstep(.86,1.10,length(zenSlabDisk));
       #include <opaque_fragment>
     `);
     shader.vertexShader="varying vec3 zenSlabWorld; varying vec2 zenSlabDisk;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nzenSlabWorld=(modelMatrix*vec4(transformed,1.)).xyz;zenSlabDisk=position.xy;");
     shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`
       #include <uv_vertex>
       // The circular disk samples the corresponding slab grain region.
       // Its local y becomes negative world z after the horizontal rotation.
       float t=(-position.y/2.20+.5);
       float d=t/(2.03-1.03*t);
       vMapUv=vec2(.5+position.x/2.20*(.45+.49*d),.625-.558*d);
     `);
   };return mat;
 },[bowlWood,garden]);
 useEffect(()=>()=>{pedestal.dispose();cedarFinish.dispose();altarTopFinish.map?.dispose();altarTopFinish.dispose();},[pedestal,cedarFinish,altarTopFinish]);
 // Dark red polished glass-like ceramic and narrow raised facets.
 const bowlGlaze=useMemo(()=>{
   const mat=new T.MeshPhysicalMaterial({color:"#46100c",roughness:.055,metalness:.33,clearcoat:1,clearcoatRoughness:.022});
   mat.customProgramCacheKey=()=>"zen-dark-red-lacquer-ribbed-cylinder-v3";
   mat.onBeforeCompile=shader=>{
     shader.uniforms.gardenView={value:garden};shader.uniforms.woodView={value:bowlWood};shader.uniforms.floorCedar={value:deck};
     shader.vertexShader="varying float bowlH;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nbowlH=position.y;");
     shader.fragmentShader="varying float bowlH;uniform sampler2D gardenView,woodView,floorCedar;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
       vec3 n=normalize(normal),eye=normalize(vViewPosition);
       vec3 zenRay=inverseTransformDirection(reflect(-eye,n),viewMatrix);
       float zenU=fract(.49+atan(zenRay.x,-zenRay.z)/6.2831853);
       vec3 canopy=texture2D(gardenView,vec2(zenU,clamp(.42+.37*zenRay.y,.02,.98)),2.).rgb;
       vec3 walnut=texture2D(woodView,vec2(.5+zenRay.x*.16,.28+.15*zenRay.z),2.).rgb;
       float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),2.);
       float foot=smoothstep(.04,.40,bowlH);
       float flowerLum=dot(canopy,vec3(.48,.35,.17));
       float reflectedRed=pow(max(0.,cos(zenU*12.566+.85)),9.);
       vec3 brownFloor=texture2D(floorCedar,vec2(.5+zenRay.x*.34,.5+zenRay.z*.29)).rgb;
       float woodLum=dot(brownFloor,vec3(.48,.35,.17));
       vec3 redRef=mix(vec3(.44,.040,.015)*woodLum,vec3(.68,.085,.044)*flowerLum,smoothstep(-.75,.13,zenRay.y));
       outgoingLight*=.20+.44*foot;
       outgoingLight+=redRef*(.67+.94*fresnel)*(.32+.68*foot);
       outgoingLight+=vec3(.55,.059,.022)*reflectedRed*.58*foot;
       float lid=smoothstep(.83,1.08,bowlH);
       outgoingLight+=vec3(.32,.058,.018)*lid*(.35+.65*fresnel);
       float gloss=pow(max(0.,dot(zenRay,normalize(vec3(.28,.84,.46)))),28.);
       outgoingLight+=vec3(.76,.33,.15)*gloss;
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
          gl_FragColor=vec4(c,.41*fading*strands*soft);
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
   <Contact radius={5.5}/>
   <group scale={[3,1,3]}>
   <mesh geometry={pedestal} material={cedarFinish} castShadow receiveShadow/>
   {[{r:1.06,y:.13},{r:.89,y:.23},{r:1.14,y:1.38}].map(({r,y})=><mesh key={y} rotation={[-Math.PI/2,0,0]} position={[0,y,0]} material={cedarFinish}><torusGeometry args={[r,.022,8,72]}/></mesh>)}
   <mesh position={[0,1.535,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null} material={altarTopFinish}>
      <circleGeometry args={[1.10,96]}/>
   </mesh>
   </group>
   <mesh position={[0,1.537,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <circleGeometry args={[1.065,48]}/><shaderMaterial transparent depthWrite={false}
      vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 v;void main(){float a=.76*(1.-smoothstep(.16,.47,length(v-.5)));gl_FragColor=vec4(.047,.021,.008,a);}`}/>
   </mesh>
   <group position={[0,1.54*(1-.78),0]} scale={.78}>
   <mesh position={[0,1.54,0]} geometry={ceramic} material={bowlGlaze}/>
   {[2.15,2.39].map((y,i)=><mesh key={y} rotation={[-Math.PI/2,0,0]} position={[0,y,0]}><torusGeometry args={[i?.988:.976,.016,10,96]}/><meshPhysicalMaterial color="#46100c" roughness={.065} metalness={.32} clearcoat={1} clearcoatRoughness={.025}/></mesh>)}
   <mesh position={[0,2.475,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.415,48]}/><meshStandardMaterial color="#21180f" roughness={.98}/></mesh>
   {Array.from({length:18},(_,i)=>{const a=i*2.399963,r=.06+.32*Math.sin(i*3.47)**2;return <mesh key={"ash"+i} position={[r*Math.cos(a),2.486,r*Math.sin(a)]} rotation={[.4,i,0]} scale={[.055,.019,.04]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%3===0?"#594839":"#271d15"} roughness={1}/></mesh>})}
   {sticks.map((s,i)=><group key={i}>
     <mesh position={s.center} quaternion={s.rotation}><cylinderGeometry args={[.030,.036,s.length,8]}/><meshStandardMaterial color="#5c3320" roughness={.85}/></mesh>
     <mesh position={s.tip}><sphereGeometry args={[.038,10,7]}/><meshStandardMaterial color="#5c2512" emissive="#ff6a20" emissiveIntensity={1.8} roughness={.85}/></mesh>
   </group>)}
   {smoke.map((f,i)=><mesh key={i} position={f.tip} geometry={f.geometry} material={f.material} renderOrder={8+i} raycast={()=>null}/>)}
   </group>
 </group>;
}

// Individual staggered cedar boards are clipped to the circular terrace.
// Very small real bevels create occlusion and light edges while keeping
// the approved floor height and the terrace's collision-free silhouette.
function parquetGeometry(){
 const boards:T.BufferGeometry[]=[];
 const radius=19.99,spacing=1/(.085*12);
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
 for(let row=-21;row<=20;row++){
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

export default function Terrace({angle,wide,three=false}:{angle:number;wide:boolean;three?:boolean}){
 const deck=useLoader(T.TextureLoader,"/backgrounds/cedar.png");
 deck.colorSpace=T.SRGBColorSpace;deck.wrapS=deck.wrapT=T.MirroredRepeatWrapping;
 const garden=useLoader(T.TextureLoader,"/backgrounds/sakura-orbit.png");
 garden.colorSpace=T.SRGBColorSpace;
 const renderer=useThree(state=>state.gl);
 // Keep the approved source image and its UV placement. Give the backdrop
 // its own high-quality anisotropic filtering; reflections/foliage unchanged.
 const backdrop=useMemo(()=>{const map=garden.clone();map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.max(1,Math.min(8,renderer.capabilities.getMaxAnisotropy()));map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;return map;},[garden,renderer]);
 useEffect(()=>()=>backdrop.dispose(),[backdrop]);
 const planks=useMemo(parquetGeometry,[]);
 useEffect(()=>()=>planks.dispose(),[planks]);
 const uniforms=useMemo(()=>({garden:{value:backdrop},inverseProjection:{value:new T.Matrix4()},cameraWorld:{value:new T.Matrix4()}}),[backdrop]);
 return <group position={[0,-3.2,0]}>
  {/* In normal play use the exact Futuristic lens, orbit radius and frame.
       Translate the camera and target together to account for the minute
       difference in the grid plane height. Leave the full terrace view intact. */}
   <BoardCamera terrace={wide} angle={angle} scale={wide?zenCameraScale:three?THREE_CAMERA_SCALE:.95}
     showTableRim={!wide} frameDrop={wide?0:three?THREE_FRAME_DROP:roundTableFrameDrop}
     verticalShift={wide?0:.08*(zenCameraScale-1)} lockZoomFraming/>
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
       ${ZEN_GARDEN_VERTICAL_GLSL}
       // Cover the curved trunk with shrubs from the same panorama, keeping the blossoms.
       float u=.94*t;
       ${ZEN_GARDEN_GRADIENT_GLSL}
       vec3 c=textureGrad(garden,vec2(u,y),du,dv).rgb;
       float mask=smoothstep(.115,.166,u)*(1.-smoothstep(.405,.50,u));
       float edge=.795+.025*sin(75.*u)+.018*sin(131.*u);
       mask*=1.-smoothstep(edge-.025,edge+.045,y);
       vec3 shrubs=textureGrad(garden,vec2(.49+.85*(u-.115),.08+.73*y),du*vec2(.85,.73),dv*vec2(.85,.73)).rgb;
       c=mix(c,shrubs,mask);
       if(t<${ZEN_GARDEN_SEAM.toFixed(3)})c=mix(textureGrad(garden,vec2(.94+.94*t,y),du,dv).rgb,c,smoothstep(0.,${ZEN_GARDEN_SEAM.toFixed(3)},t));
       // Keep the entire sharp source panorama. There is deliberately no
       // hazy colour overlay or transparency at the grass/hedge boundary.
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.088,0]}>
   <circleGeometry args={[20.005,192]}/><meshBasicMaterial color={zenInkTimber}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.068,0]} geometry={planks}>
   <shaderMaterial uniforms={{wood:{value:deck},inkTimber:{value:new T.Color(zenInkTimber)}}}
    vertexShader={`varying vec2 p;varying float deckFace;void main(){p=vec2(position.x,-position.y);deckFace=max(0.,normal.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
    fragmentShader={`varying vec2 p;varying float deckFace;uniform sampler2D wood;uniform vec3 inkTimber;uniform mat4 modelMatrix;
    void main(){
     vec2 timberUV=p*vec2(.056,.085)+.5;
     vec3 timber=texture2D(wood,timberUV).rgb;
     // Use one dark timber pigment, with only luminance variation in its fine grain.
     // No amber planks or second colour; the natural grain remains visible.
     float luma=dot(timber,vec3(.40,.47,.13));
     float meanLuma=dot(texture2D(wood,timberUV,4.).rgb,vec3(.40,.47,.13));
     float grain=clamp(1.+.45*(luma-meanLuma)/(meanLuma+.013),.63,1.42);
     vec3 c=inkTimber*grain;
     vec3 world=(modelMatrix*vec4(p.x,0.,p.y,1.)).xyz;
     vec2 dir=normalize(cameraPosition.xz-world.xz);
     const vec2 lamp=vec2(8.3,-10.8);
     vec2 q=p-lamp;
     float s=dot(q,dir);
     float w=length(q-dir*s);
     float spec=exp(-w*w*.95-abs(s-1.6)*.43);
     c+=inkTimber*(.38*exp(-length(q)*.54)+spec*.24);
     // Chair shadows are painted by world-space geometry coordinates, not
     // screen space; the four leg contacts and soft projected seat remain
     // fixed on the cedar floor while moving around the terrace.
     for(int k=0;k<2;k++){
       float side=k==0?-1.:1.;
       vec2 center=vec2(side*${zenChairX},-side*${zenChairZ});
       float turn=-side*${zenChairTurn};
       float co=cos(turn),si=sin(turn);
       mat2 toLocal=mat2(co,si,-si,co);
       vec2 local=toLocal*(p-center)/${zenChairScale};
       float contact=exp(-dot(local/vec2(1.70,1.52),local/vec2(1.70,1.52))*1.6);
       float feet=0.;
       for(int a=0;a<4;a++){
         vec2 foot=local-vec2(a<2?-1.52:1.52,mod(float(a),2.)<.5?-1.30:1.29);
         feet=max(feet,exp(-dot(foot,foot)*9.));
       }
       vec2 awayChair=normalize(center-lamp);
       vec2 castLocal=toLocal*(p-center-awayChair*1.7)/${zenChairScale};
       float projected=exp(-dot(castLocal/vec2(2.15,2.4),castLocal/vec2(2.15,2.4))*1.55);
       c*=1.-clamp(.24*projected+.43*contact+.47*feet,0.,.79);
     }
     // Strong contact and a soft elongated post shadow on the timber; it
     // remains anchored to the lamp, regardless of the viewing direction.
     vec2 postShadow=p-lamp;
     float shadowContact=exp(-dot(postShadow,postShadow)*2.1);
     vec2 away=normalize(vec2(.63,-.78));
     float along=dot(postShadow,away),across=length(postShadow-away*along);
     float castShadow=exp(-across*across*5.)*smoothstep(-.15,.22,along)*(1.-smoothstep(.72,3.8,along));
     c*=1.-.56*shadowContact-.24*castShadow;
     // Grounded shadow and warm reflection beneath the real incense stand.
     vec2 altar=p-vec2(-10.3,-10.65);
     c*=1.-.46*exp(-dot(altar,altar)*.145);
     c*=.72+.28*deckFace;
     c*=1.-smoothstep(18.4,19.99,length(p))*.23;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`}/>
  </mesh>
  <GardenTransition deck={deck} garden={garden}/>
  <IncenseBowl deck={deck} garden={garden}/>
  <group scale={zenChairScale} position={[-zenChairX,.01,zenChairZ]} rotation={[0,zenChairTurn,0]}><Chair/></group>
  <group scale={zenChairScale} position={[zenChairX,.01,-zenChairZ]} rotation={[0,-zenChairTurn,0]}><Chair/></group>
  <group position={[8.3,.01,-10.8]}><Lamp post={4.65} feature/></group>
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
     <meshPhysicalMaterial color="#482815" clearcoat={.78} clearcoatRoughness={.10} roughness={.21}/>
   </RoundedBox>
   {[[.13,10.98,.26],[.32,10.76,.12],[1.88,10.82,.12],[2.04,11.24,.21]].map(([y,w,h])=>
     <RoundedBox key={y} args={[w,h,w]} position={[0,y,0]} radius={.045}>
       <meshPhysicalMaterial color="#482815" clearcoat={.78} clearcoatRoughness={.10} roughness={.21}/>
     </RoundedBox>)}
   {[0,1,2,3].map(n=><group key={n} rotation={[0,n*Math.PI/2,0]}>
     <mesh geometry={panel} position={[0,1.1,5.305]}>
       <meshPhysicalMaterial color="#54301b" vertexColors envMapIntensity={.19} roughness={.29} clearcoat={.55} clearcoatRoughness={.14}/>
     </mesh>
     {[-1,1].map(side=><mesh key={side} position={[side*5.18,1.1,5.32]}>
       <boxGeometry args={[.09,1.46,.08]}/><meshPhysicalMaterial color="#482815" clearcoat={.78} clearcoatRoughness={.10} roughness={.21}/>
     </mesh>)}
   </group>)}
 </group>
}
