"use client";
import {useEffect,useMemo,useRef} from "react";
import {useFrame,useThree} from "@react-three/fiber";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";


const radius=14.25, half=radius*Math.tan(Math.PI/8);
const wood="#784127",ink="#1d1010",brass="#c88a42",silk="#ffc366";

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
 const hide="#81261e", piping="#462112",iron="#241a15";
 function soft(x:number,y:number,z:number,w:number,h:number,d:number,r:number,c:string){
   place(new RoundedBoxGeometry(w,h,d,3,r),x,y,z,c);
 }
 // Rough plaster between hewn oak posts, with a dado of inset planks.
 box(0,.35,-.12,half*2+.04,7,.24,"#543628");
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
   const seam="#4c2418";
   // Continuous upholstered shell. The rolled edge and the inner cushion
   // overlap the shell, so the back stays closed from every direction.
   function welt(w:number,h:number,r:number,y:number,z:number){
     const path=new T.Shape();
     const a=w/2,b=h/2;
     path.moveTo(-a+r,-b);
     path.lineTo(a-r,-b);path.absarc(a-r,-b+r,r,-Math.PI/2,0,false);
     path.lineTo(a,b-r);path.absarc(a-r,b-r,r,0,Math.PI/2,false);
     path.lineTo(-a+r,b);path.absarc(-a+r,b-r,r,Math.PI/2,Math.PI,false);
     path.lineTo(-a,-b+r);path.absarc(-a+r,-b+r,r,Math.PI,1.5*Math.PI,false);
     const points=path.getPoints(8).map(v=>new T.Vector3(v.x,v.y,0));
     points.pop();
     place(new T.TubeGeometry(new T.CatmullRomCurve3(points,true),112,.021,6,true),0,y,z,seam);
   }
   for(const s of [-1,1]){
     for(const z of [-1.04,1.04]){
       column(s*1.35,-2.74,z,.144,.52,wood,.098);
       column(s*1.35,-2.93,z,.116,.048);
     }
   }
   soft(0,-2.25,0,3.38,.58,2.77,.19,hide);
   soft(0,-2.43,0,3.34,.09,2.77,.044,seam);
   soft(0,-.69,-1.05,3.43,3.56,.69,.34,hide);
   // Reclined cushion with a gently convex face for the leather highlights.
   const back=new RoundedBoxGeometry(3.19,2.51,.64,6,.31);
   back.rotateX(-.098);
   place(back,0,-.24,-.81,hide);

   soft(0,-1.65,.37,2.32,.68,2.28,.29,hide);
   welt(2.05,.44,.2,-1.65,1.476);
   for(const s of [-1,1]){
     soft(s*1.41,-1.46,.06,.65,1.91,2.71,.31,hide);
     soft(s*1.4,-.54,-.71,.61,2.59,.98,.30,hide);
     soft(s*1.41,-.57,.14,.77,.71,2.77,.35,hide);
     for(let j=0;j<9;j++)
       ball(s*1.41,-.98-j*.142,1.423,.025);
     place(new T.TorusGeometry(.24,.019,8,36),s*1.41,-.57,1.517,seam);
   }
   const yaw=id===5?.21:-.21;
   for(const g of parts.slice(first)){
     g.translate(0,3,0).scale(1,1.06,1.30).rotateY(yaw).translate(x,-3,1.75);
   }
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
   // Symmetric stone jambs on the same centreline as the flue and grate.
   box(0,.42,.31,8.1,6.8,.6,"#342721");
   box(0,.32,.68,5.52,3.58,.16,"#100805");
   for(const sign of [-1,1]){
     for(let j=0;j<8;j++){
       const y=-2.61+j*.784;
       soft(sign*3.41,y,.94,1.34,.755,1.12,.064,j%2?"#695042":"#523e33");
     }
     box(sign*3.38,1.84,1.33,.78,.48,.78,wood);
   }
   for(let j=-2;j<=2;j++)soft(j*1.087,1.95,1.02,1.064,.63,.95,.046,"#685142");
   soft(0,2.41,1.24,8.93,.36,1.98,.054,wood);
   box(0,2.16,1.22,8.66,.14,1.68,piping);
   for(let i=-1;i<=1;i++)soft(i*1.83,-2.27,1.03,1.8,1.54,1.76,.055,"#4d392f");
   box(0,-1.36,1.36,8.7,.42,2.06,"#514039");
   for(let j=-2;j<=2;j++){
     place(new T.CylinderGeometry(.173,.21,2.28,16).rotateZ(Math.PI/2+j*.144),j*.55,-.86+.04*j*j,1.45+.12*j,wood);
   }
   for(let j=-6;j<=6;j++){
     column(j*.391,-.787,2,.033,.82,iron);
     ball(j*.391,-.366,2,.055,iron);
   }
   box(0,-.68,2,4.88,.063,.085,iron);
 }
 // A continuous wainscot, fluted timbers and mitred corner posts.
 for(const sign of [-1,1]){
   box(sign*5.53,.15,.13,.77,6.4,.3,wood);
   box(sign*5.32,.15,.27,.067,6.4,.125,piping);
 }
 // Oak lining to the sides of the chimney and behind the chairs.
 if(id===5||id===6||id===7){
   for(let i=-9;i<=9;i++){
     if(id===6&&Math.abs(i)<7)continue;
     soft(i*.58,.56,.091,.572,4.14,.167,.022,wood);
   }
   for(const y of [-1.22,2.53])box(0,y,.19,10.88,.113,.19,piping);
 }
 if(id===6)hearth();
 else if(id===4){
   lantern();
   for(const sign of [-1,1]){
     for(let k=0;k<7;k++)box(sign*(1.91+k*.45),.72,.095,.438,4.42,.18,wood);
     for(const y of [-.94,1.89])box(sign*3.26,y,.224,3.09,.168,.17,piping);
     for(const x of [1.65,4.86])box(sign*x,.7,.24,.21,4.4,.265,wood);
     place(new T.BoxGeometry(.167,4.08,.14).rotateZ(-sign*.797),sign*3.26,.49,.247,wood);
     for(const y of [-.94,1.89])for(const x of [1.91,4.6])ball(sign*x,y,.319,.048,iron);
   }
 }else if(id===7||id===5){
   // Recess the lining behind the deep chairs. Return panels close the corners.
   for(const g of parts)g.translate(0,0,-.87);
   for(const side of [-1,1])box(side*(half-.05),.3,-.4,.15,6.8,1.02,wood);
   clubChair(id===5?-3.03:3.03);
   const sign=id===5?1:-1;
   const curtain=new T.PlaneGeometry(4.6,6.6,140,18);
   const verts=curtain.attributes.position;
   for(let i=0;i<verts.count;i++){
     const x=verts.getX(i);
     verts.setZ(i,.44+.124*Math.cos(x*9+.45*Math.sin(3*x)+verts.getY(i)*.12));
   }
   curtain.computeVertexNormals();
   place(curtain,sign*2.7,.27,0,"#42241d");
 }else{
   for(const sign of [-1,1]){
     box(3.7*sign,.5,.18,.27,7,.33);
     place(new T.BoxGeometry(.24,3.9,.29).rotateZ(-sign*.81),sign*2.29,1.81,.21,wood);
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
uniform float section,seconds;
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
 float ambient=.22+.34*direct+.43*spill;
 float pulse=.86+.09*sin(5.3*seconds)+.06*sin(9.7*seconds)+.045*sin(16.1*seconds);
 float fromFire=section==6.?1.:section==5.?exp(-.19*(p.x+5.9)):section==7.?exp(.19*(p.x-5.9)):0.;
 float drift=.07*sin(4.1*seconds)+.04*sin(7.3*seconds);
 float shadowMask=1.;
 if(section==7.||section==5.){
   float side=section==5.?-1.:1.;
   vec2 q=vec2(p.x-side*(3.03+drift),p.y+.54);
   float seat=1.-smoothstep(.88,1.19,length(q/vec2(2.2,2.08)));
   shadowMask*=1.-.82*seat*(1.-smoothstep(.25,.85,p.z));
 }
 if(section==4.)shadowMask*=.48+.52*smoothstep(.02,.29,abs(abs(p.x)-1.95));
 if(section==6.)shadowMask*=1.-.73*smoothstep(1.77,2.15,p.y);
 ambient+=fromFire*pulse*(.66+.48*direct);
 ambient+=.14*pulse*(.28+direct);
 vec2 uv=p.xy+p.z*vec2(.31,.67);
 float grit=noise(uv*104.);
 float patina=noise(uv*3.)*.45+noise(uv*12.)*.32+noise(uv*38.)*.23;
 float textureFactor=.49+.94*patina+.18*(grit-.5);
 float fibres=uv.x*51.+noise(uv*vec2(4.,.67))*5.+sin(uv.y*2.)*.55;
 if(kind==3.)textureFactor=.62+.28*noise(vec2(fibres,p.y*.91))+.15*sin(fibres*2.)+.07*grit;
 float top=smoothstep(-2.8,.5,p.y);
 vec3 c=albedo*(ambient+pool*(.16+.84*direct))*vec3(1.,.76,.51)*textureFactor*(.38+.62*top);
 float spec=max(dot(N,normalize(L+V)),0.);
 vec3 reflected=reflect(-V,N);
 float ribbon=exp(-pow(abs(reflected.x-.47)*12.,2.))*smoothstep(-.4,.85,reflected.z);
 float sky=pow(max(0.,dot(reflected,normalize(vec3(-.48,.65,.59)))),18.);
 float sheen=pow(max(0.,1.-abs(dot(N,V))),3.);
 float hearthSide=section==5.?-1.:1.;
 vec3 fireDir=normalize(vec3(hearthSide*.9,.14,.42));
 float fireSpec=pow(max(0.,dot(reflected,fireDir)),14.);
 float flicker=pulse*(.84+.16*sin(seconds*5.+uv.x*3.+uv.y*1.6));
 c+=vec3(1.,.73,.46)*(.11*pow(spec,14.)+.17*sky+.07*ribbon+.16*sheen)*textureFactor;
 if(kind==3.)c+=vec3(.39,.19,.085)*(.12*textureFactor+.46*pow(spec,32.)+.3*ribbon+.27*fireSpec*fromFire);
 c+=vec3(1.,.34,.08)*flicker*(.10+fromFire)*(.06+.36*fireSpec+.13*sheen);
 if(kind==4.){
   float pore=.73+.27*grit;
   // Chair-space occlusion where the arms and seat meet the back.
   float u=(p.x-3.03*hearthSide)*.978+hearthSide*.208*(p.z-1.75);
   float across=abs(u);
   float back=p.z+hearthSide*.208*u;
   float crease=smoothstep(.02,.25,abs(p.y+1.23));
   float corners=smoothstep(.65,1.12,across)*(1.-smoothstep(1.13,1.47,across));
   float occlusion=(1.-.73*corners*(1.-smoothstep(-.64,.42,p.y)))*(.4+.6*crease);
   float facingFire=clamp(.48+.42*hearthSide*u+.32*dot(N,fireDir),.0,1.);
   float hot=pow(max(0.,dot(reflected,normalize(fireDir+vec3(0.,drift,.0)))),5.);
   c=albedo*(.21+.30*direct+.58*facingFire*flicker)*(.62+.52*patina+.16*grit);
   c+=vec3(1.,.72,.52)*pore*(.77*sky+.85*ribbon+1.28*pow(spec,64.)+.48*sheen);
   c+=vec3(1.,.33,.075)*flicker*(1.12*fireSpec+.39*hot+.13*facingFire*facingFire);
   c*=occlusion*(.35+.65*top)*(.66+.34*smoothstep(.45,1.25,back));
 }
 if(kind==1.)c+=vec3(.68,.35,.12)*(.24+pow(spec,16.));
 if(kind==2.)c=vec3(1.7,.83,.26)*(.76+.26*N.z)+vec3(1.,.73,.45)*exp(-6.*dist*dist);
 c+=vec3(.72,.27,.046)*exp(-2.6*dist*dist)*lit;
 c*=shadowMask;
 if(section==6.){
   vec2 f=vec2(p.x,p.y+.98);
   float warmth=exp(-.15*f.x*f.x-.42*f.y*f.y);
   c+=vec3(.58,.124,.013)*warmth*pulse*shadowMask;
   // Advect several octaves of noise up the recessed fireback.
   if(abs(p.x)<2.72&&p.y<1.63&&p.y> -1.16&&p.z>.74&&p.z<.79){
     vec2 st=vec2(f.x*1.83,f.y*1.12-seconds*1.85);
     float plume=noise(st)+.53*noise(st*2.17+3.)+.26*noise(st*4.6);
     float u=f.x+.22*sin(3.3*f.y+seconds*2.1)+.34*(plume-.89);
     float height=1.79-.23*u*u+.48*sin(5.4*u+plume)+.28*sin(11.*u+seconds);
     float heat=smoothstep(-.29,.86,height-f.y+1.42*(plume-.91));
     heat*=1.-smoothstep(1.74,2.58,f.y);
     c=vec3(.029,.008,.002)+vec3(.37,.053,.002)*warmth*pulse;
     c+=vec3(2.7,.35,.006)*heat*heat+vec3(1.4,1.,.21)*pow(heat,7.);
   }
   if(kind==3.&&p.y<-.22&&abs(p.x)<2.57)c+=vec3(1.,.122,.005)*pow(noise(uv*12.),4.)*pulse;
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
function Alcove({index}:{index:number}){
 const geometry=useMemo(()=>bay(index),[index]);
 const uniforms=useMemo(()=>({section:{value:index},seconds:{value:0}}),[index]);
 useFrame(({clock})=>{uniforms.seconds.value=clock.elapsedTime;});
 return <group rotation={[0,index*Math.PI/4,0]}>
   <mesh geometry={geometry} position={[0,0,-radius]}>
    <shaderMaterial vertexColors uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}/>
   </mesh>
 </group>;
}
export default function ClassicSalon(){
 const invalidate=useThree(state=>state.invalidate);
 useEffect(()=>{
   const timer=setInterval(invalidateFrame,80);
   function invalidateFrame(){if(!document.hidden)invalidate();}
   return ()=>clearInterval(timer);
 },[invalidate]);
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
 return <>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-3,0]}>
   <planeGeometry args={[34,34]}/>
   <shaderMaterial vertexShader={`varying vec2 coord;varying vec3 world;
    void main(){world=(modelViewMatrix*vec4(position,1.)).xyz*mat3(modelViewMatrix);coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
    fragmentShader={`varying vec2 coord;varying vec3 world;
    void main(){
      vec2 p=coord;
      vec2 view=normalize(vec2(-world.x,world.y));
      float row=floor(p.x*1.22);
      float plank=fract(p.x*1.22);
      float end=fract(p.y*.178+fract(row*.618));
      float seed=fract(row*.7123);
      float fibre=plank*47.+1.72*sin(p.y*1.1+row)+.81*sin(p.y*2.7+plank*12.);
      float grain=.8+.093*sin(fibre)+.064*cos(fibre*2.47)+.14*seed;
      float joint=smoothstep(.001,.017,min(plank,1.-plank))*smoothstep(.0,.003,min(end,1.-end));
      float light=exp(-.073*(p.x-12.)*(p.x-12.)-.047*p.y*p.y);
      float shadow=smoothstep(.85,2.38,length(vec2(p.x-10.87,abs(p.y)-6.61)));
      float streak=p.y+(p.x-13.)*view.y/(.1+abs(view.x))+.19*sin(fibre);
      float fire=exp(-.34*streak*streak)*smoothstep(4.,12.,p.x);
      vec3 c=(vec3(.071,.032,.016)+vec3(.19,.084,.032)*light)*grain;
      c+=vec3(1.,.4,.095)*fire*(.59+.36*grain+.26*sin(fibre*.66));
      c+=vec3(.135,.077,.038)*light*pow(abs(view.x),4.)*(.46+.33*sin(fibre*.25));
      c*=(.28+.72*joint)*(.025+.975*shadow);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}/>
 </mesh>
 <group ref={room}>{Array.from({length:8},(_,i)=><Alcove key={i} index={i}/>)}</group></>;
}
