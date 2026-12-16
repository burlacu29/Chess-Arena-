"use client";
import {useMemo,useRef} from "react";
import {useFrame} from "@react-three/fiber";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";


const radius=13, half=radius*Math.tan(Math.PI/8);
const wood="#482217",ink="#1d1010",brass="#c88a42",silk="#ffc366";

function bay(id:number){
 const parts:T.BufferGeometry[]=[];
 function place(g:T.BufferGeometry,x:number,y:number,z:number,c:string){
   const b=g.index?g.toNonIndexed():g;
   b.translate(x,y,z);
   const count=b.getAttribute("position").count;
   const color=new T.Color(c), rgb=new Float32Array(count*3);
   for(let j=0;j<count;j++)color.toArray(rgb,j*3);
   b.setAttribute("color",new T.BufferAttribute(rgb,3));
   b.setAttribute("finish",new T.BufferAttribute(new Float32Array(count).fill(
     c===brass?1:c===silk?2:c===wood?3:c===hide?4:0),1));
   b.deleteAttribute("uv");
   parts.push(b);
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c=wood){
   place(new T.BoxGeometry(w,h,d),x,y,z,c);
 }
 function column(x:number,y:number,z:number,r:number,h:number,c=brass,b=r){
   place(new T.CylinderGeometry(r,b,h,24),x,y,z,c);
 }
 function ball(x:number,y:number,z:number,r:number,c=brass){
   place(new T.SphereGeometry(r,14,10),x,y,z,c);
 }
 const hide="#894322", piping="#462112",iron="#241a15";
 function soft(x:number,y:number,z:number,w:number,h:number,d:number,r:number,c:string){
   place(new RoundedBoxGeometry(w,h,d,3,r),x,y,z,c);
 }
 // Rough plaster between hewn oak posts, with a dado of inset planks.
 box(0,.35,-.12,half*2+.02,7,.24,"#73543b");
 for(let i=-8;i<=8;i++)box(i*.623,-2.16,.068,.607,1.77,.13,wood);
 for(const y of [-2.86,-1.28]){
   box(0,y,.145,10.64,.18,.27);
   box(0,y+.105,.15,10.64,.043,.31,piping);
 }
 for(const s of [-1,1]){
   box(s*5.14,.3,.19,.4,6.8,.41);
   for(const y of [-1.12,1.6])box(s*5.14,y,.2,.44,.105,.46,iron);
 }
 function clubChair(x:number){
   const first=parts.length;
   // Carved feet, rolled arms and a curved, buttoned leather back.
   for(const s of [-1,1]){
     for(const z of [.63,2.1])column(x+s*1.25,-2.66,z,.145,.69,wood,.098);
     soft(x+s*1.417,-1.15,1.46,.53,1.68,1.95,.258,hide);
     const roll=new T.CylinderGeometry(.331,.331,1.97,36).rotateX(Math.PI/2);
     place(roll,x+s*1.42,-.42,1.51,hide);
     place(new T.TorusGeometry(.298,.024,7,36),x+s*1.42,-.42,2.498,piping);
     for(let j=0;j<14;j++){
       const a=j*Math.PI/7;
       ball(x+s*1.42+.261*Math.sin(a),-.42+.261*Math.cos(a),2.505,.023);
     }
   }
   soft(x,-2.12,1.51,3.31,.53,2.02,.16,piping);
   soft(x,-1.62,1.61,2.43,.56,1.81,.24,hide);
   soft(x,-1.65,1.61,2.45,.039,1.83,.019,piping);
   soft(x,-.29,.657,3.46,3.35,.733,.365,piping);
   const cushion=new RoundedBoxGeometry(3.32,3.18,.71,30,.35);
   const pos=cushion.attributes.position;
   for(let j=0;j<pos.count;j++){
     const u=pos.getX(j),v=pos.getY(j);
     let z=pos.getZ(j)+.116*u*u;
     if(pos.getZ(j)>0){
       const a=Math.sin(Math.PI*(u/.648+v/.53));
       const b=Math.sin(Math.PI*(u/.648-v/.53));
       z+=.129*Math.pow(Math.abs(a*b),.42);
     }
     pos.setZ(j,z);
   }
   cushion.computeVertexNormals();
   place(cushion,x,-.29,.72,hide);
   for(let row=-3;row<=4;row++)for(let j=-2;j<=2;j++){
     const dx=(j+(row%2)*.5)*.648;
     if(Math.abs(dx)<1.32)ball(x+dx,-.29+row*.265,1.095+.116*dx*dx,.044,piping);
   }
   // Keep the seat and rolled arms clear of the circular slab.
   for(const g of parts.slice(first))g.scale(1,1,.86);
 }
 function lantern(){
   box(0,.69,.19,.19,1.76,.36,iron);
   box(0,1.51,.63,.115,.126,1.14,iron);
   place(new T.TorusGeometry(.161,.029,8,24),0,1.32,1.01,brass);
   column(0,1.029,1.01,.115,.28,iron,.545);
   column(0,.32,1.01,.36,1.15,silk);
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4;
     column(.407*Math.cos(a),.32,1.01+.407*Math.sin(a),.027,1.17,iron);
   }
   for(const y of [-.29,.93]){
     column(0,y,1.01,.48,.093,iron);
     column(0,y+.049,1.01,.478,.026);
   }
   column(0,-.409,1.01,.339,.157,iron,.129);
   ball(0,-.536,1.01,.079);
 }
 function hearth(){
   box(0,-1,.29,5.75,3.9,.55,iron);
   box(0,-1.65,.59,3.52,2.66,.08,"#100908");
   for(const s of [-1,1])for(let i=0;i<6;i++)
     soft(s*2.35,-2.68+i*.62,.65,1.18,.605,.83,.063,"#705442");
   for(let i=-2;i<=2;i++)soft(i*.707,.477,.68,.682,.84,.76,.045,"#836149");
   box(0,1.024,.72,6.48,.29,1.48);
   box(0,.842,.72,6.34,.08,1.39,piping);
   for(let j=-3;j<=3;j++){
     const y=-2.56+(j+3)*.295;
     place(new T.CylinderGeometry(.161,.166,2.59,14).rotateZ(Math.PI/2+.065*Math.sin(j)),0,y,.82,wood);
   }
   for(let j=-4;j<=4;j++)column(j*.365,-1.81,1.27,.039,1.99,iron);
   box(0,-.83,1.27,3.32,.084,.085,iron);
 }
 if(id===4){
   clubChair(-3.13);clubChair(3.13);lantern();
 }else if(id===6){
   hearth();
 }else if(id===1||id===3||id===7){
   // Heavy umber fabric, gathered against the oak jambs.
   const cloth=new T.PlaneGeometry(9.86,6.68,260,36);
   const p=cloth.attributes.position;
   for(let j=0;j<p.count;j++){
     const u=p.getX(j),v=p.getY(j);
     p.setZ(j,.51+.156*Math.cos(9*u+.72*Math.sin(u*2.22)+v*.115));
   }
   cloth.computeVertexNormals();
   place(cloth,0,.26,0,"#49261b");
 }else{
   for(const s of [-1,1]){
     box(3.7*s,.5,.18,.27,7,.33);
     place(new T.BoxGeometry(.24,3.9,.29).rotateZ(-s*.81),s*2.29,1.81,.21,wood);
   }
 }
 return mergeGeometries(parts);
}

const vertex=`
attribute float finish;
varying vec3 p,n,albedo,eye;
varying float kind;
void main(){
 p=position;n=normal;kind=finish;albedo=color;
 vec4 v=modelViewMatrix*vec4(position,1.);
 eye=(-v.xyz)*mat3(modelViewMatrix);
 gl_Position=projectionMatrix*v;
}`;
const fragment=`
varying vec3 p,n,albedo,eye;
varying float kind;
uniform float section;
float hash(vec2 q){
 vec3 a=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 q){
 vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 N=normalize(n),V=normalize(eye);
 vec3 delta=vec3(0.,.32,1.01)-p;
 float lit=section==4.?1.:0.;
 float dist=length(delta);
 vec3 L=normalize(mix(vec3(-2.,1.4,1.4),delta+vec3(0.,.6,1.1),lit));
 float direct=max(0.,dot(N,L));
 float pool=lit*6.8/(.65+dist*dist);
 float spill=section==3.?exp((p.x-5.4)*.43):section==5.?exp((-p.x-5.4)*.43):0.;
 float ambient=.14+.25*direct+.51*spill;
 vec2 uv=p.xy+p.z*vec2(.31,.67);
 float grit=noise(uv*104.);
 float patina=noise(uv*3.)*.45+noise(uv*12.)*.32+noise(uv*38.)*.23;
 float textureFactor=.49+.94*patina+.18*(grit-.5);
 if(kind==3.)textureFactor=.35+noise(vec2(uv.x*59.,uv.y*2.)+patina*4.)*.88;
 float top=smoothstep(-2.8,.5,p.y);
 vec3 c=albedo*(ambient+pool*(.16+.84*direct))*vec3(1.,.76,.51)*textureFactor*(.38+.62*top);
 float spec=max(dot(N,normalize(L+V)),0.);
 if(kind==4.){
   float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
   c=albedo*(.46+.47*direct+pool*direct)*(.73+.4*patina+.18*grit);
   c+=vec3(1.,.57,.28)*(.26*pow(spec,29.)+.069*pow(spec,6.)+.14*rim)*(.43+grit);
   c*=.53+.47*top;
 }
 if(kind==1.)c+=vec3(.68,.35,.12)*(.24+pow(spec,16.));
 if(kind==2.)c=vec3(1.7,.83,.26)*(.76+.26*N.z)+vec3(1.,.73,.45)*exp(-6.*dist*dist);
 c+=vec3(.72,.27,.046)*exp(-2.6*dist*dist)*lit;
 if(section==6.&&abs(p.x)<1.75&&p.y<.03&&p.z<1.17){
   float glow=exp(-p.x*p.x*.67-(p.y+1.25)*(p.y+1.25)*1.8);
   c+=vec3(1.,.24,.031)*glow*(.25+.75*noise(uv*7.));
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
function Alcove({index}:{index:number}){
 const geometry=useMemo(()=>bay(index),[index]);
 const uniforms=useMemo(()=>({section:{value:index}}),[index]);
 return <group rotation={[0,index*Math.PI/4,0]}>
   <mesh geometry={geometry} position={[0,0,-radius]}>
    <shaderMaterial vertexColors uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}/>
   </mesh>
 </group>;
}
export default function ClassicSalon(){
 const room=useRef<T.Group>(null);
 const eye=useMemo(()=>new T.Vector3(),[]);
 useFrame(({camera})=>{
   if(!room.current)return;
   room.current.worldToLocal(eye.copy(camera.position));
   room.current.children.forEach((section,i)=>{
     const a=i*Math.PI/4;
     section.visible=-eye.x*Math.sin(a)-eye.z*Math.cos(a)<radius;
   });
 });
 return <group ref={room}>{Array.from({length:8},(_,i)=><Alcove key={i} index={i}/>)}</group>;
}
