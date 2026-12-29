"use client";
import {useMemo,useEffect,useRef} from "react";
import {RoundedBox} from "@react-three/drei";
import {useLoader,useThree,useFrame} from "@react-three/fiber";
import * as T from "three";
import {classicBoardScale,roundTableFrameDrop} from "./RoundTable";
import {THREE_FRAME_RADIUS} from "./ThreeBoardLayout";
import {positionBoardCamera} from "./BoardCamera";
import ClassicArmchairs from "./ClassicArmchairs";
import {RoundTableBody} from "./RoundTableBody";
export const classicHearth="/backgrounds/royal-classic-oak-hearth.png";
const surround="/backgrounds/royal-classic-oak-surround.png";

const roomHalfSize = 16;
const floorHeight = -3.2;
const wallHeight = 17;
const walls = [
  {x:0,z:-roomHalfSize,yaw:0},
  {x:roomHalfSize,z:0,yaw:-Math.PI/2},
  {x:0,z:roomHalfSize,yaw:Math.PI},
  {x:-roomHalfSize,z:0,yaw:Math.PI/2},
];

const roomVertex = `
  varying vec3 world;
  void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;

function OakRoom({hearth,room}:{hearth:T.Texture;room:T.Texture}){
 const uniforms=useMemo(()=>{
   // Align the hearth artwork to the approved frontal view once, and keep it
   // on the back wall while the playing camera orbits the room.
   const reference=new T.PerspectiveCamera();
   // The artwork is a fixed world-space material, not a screen image.
   // Recomputing its UV projection on resize distorted the fireplace and wall.
   positionBoardCamera(reference,0,960,960/1.26,{showTableRim:true,frameDrop:roundTableFrameDrop});
   const hearthProjection=new T.Matrix4().multiplyMatrices(reference.projectionMatrix,reference.matrixWorldInverse);
   return {hearth:{value:hearth},room:{value:room},hearthProjection:{value:hearthProjection}};
 },[hearth,room]);
 return <>
  {walls.map(({x,z,yaw})=><mesh key={yaw} position={[x,floorHeight+wallHeight/2,z]}
   rotation={[0,yaw,0]} raycast={()=>{}}>
   <planeGeometry args={[2*roomHalfSize,wallHeight]}/>
   <shaderMaterial uniforms={uniforms} vertexShader={roomVertex}
    fragmentShader={`
      uniform sampler2D hearth,room;
      uniform mat4 hearthProjection;
      varying vec3 world;
      void main(){
        float bearing=atan(world.x,-world.z);
        vec2 roomUV=vec2(.5+bearing/6.2831853,clamp(.30+.068*(world.y+3.2),.30,.93));
        vec3 panel=texture2D(room,roomUV).rgb;
        vec4 projection=hearthProjection*vec4(world,1.);
        vec2 projected=projection.xy/projection.w*.5+.5;
        float panelY=projected.y-.13*sin(3.14159265*projected.y);
        panelY-=.096*(1.-smoothstep(-3.2,.25,world.y));
        float frontX=.50+(projected.x-.5)*1.48/1.72;
        vec3 hearthColor=texture2D(hearth,clamp(vec2(frontX,panelY),.001,.999)).rgb;
        // Remove the photographed books, armillary and plant on the mantel.
        // Their replacements are actual objects anchored on the stone shelf.
        float propMask=smoothstep(.322,.351,frontX)*(1.-smoothstep(.644,.678,frontX))
          *smoothstep(.802,.825,panelY)*(1.-smoothstep(.922,.957,panelY));
        vec3 cleanWood=texture2D(hearth,vec2(frontX,clamp(.944+(panelY-.82)*.36,.944,.995))).rgb;
        hearthColor=mix(hearthColor,cleanWood,propMask);
        // The original wall lantern was part of the photograph. Replace
        // its baked silhouette with oak and project the new sconce light
        // and diamond-lattice shadow onto the actual stationary wall.
        float lanternMask=smoothstep(.702,.724,frontX)*(1.-smoothstep(.793,.821,frontX))
          *smoothstep(.762,.795,panelY);
        vec3 cleanLanternWood=texture2D(hearth,vec2(.687+.020*fract((frontX-.70)*3.),panelY)).rgb;
        hearthColor=mix(hearthColor,cleanLanternWood,lanternMask);
        vec2 lanternD=vec2(world.x-7.22,world.y-1.79);
        float lanternGlow=exp(-dot(lanternD*vec2(.66,.62),lanternD*vec2(.66,.62)));
        float diamond=pow(abs(sin((lanternD.x+lanternD.y)*6.8)*sin((lanternD.x-lanternD.y)*6.8)),.42);
        hearthColor+=vec3(.21,.079,.014)*lanternGlow*(.48+.52*diamond);

        float feather=smoothstep(.005,.11,frontX)*(1.-smoothstep(.89,.995,frontX));
        float hearthCoverage=feather*(1.-smoothstep(.52,.75,abs(atan((projected.x-.5)*1.48))));
        // The photographed chairs are masked because the room has 3D seating.
        float fireplace=1.-smoothstep(.15,.23,abs(frontX-.50));
        float aboveChairs=smoothstep(.63,.82,panelY);
        float backWall=1.-step(.01,abs(world.z+16.));
        float withinHeight=smoothstep(.04,.08,panelY)*(1.-smoothstep(.91,1.,panelY));
        // The fireplace is now a recessed physical structure, not a second painted fireplace.
        float fireplaceCut=smoothstep(.316,.34,frontX)*(1.-smoothstep(.660,.684,frontX))
          *smoothstep(.46,.49,panelY)*(1.-smoothstep(.803,.822,panelY));
        panel=mix(panel,hearthColor,backWall*withinHeight*hearthCoverage*aboveChairs*(1.-fireplaceCut));
        gl_FragColor=vec4(panel,1.);
        #include <colorspace_fragment>
      }`}/>
  </mesh>)}
  <mesh position={[0,floorHeight,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
   <planeGeometry args={[2*roomHalfSize,2*roomHalfSize]}/>
   <shaderMaterial uniforms={uniforms} vertexShader={roomVertex}
    fragmentShader={`
      uniform sampler2D hearth;
      varying vec3 world;
      void main(){
        vec2 planks=vec2(world.x*.21,world.z*.82);
        float row=floor(planks.y);
        planks.x+=.73*fract(sin(row*37.42)*451.19);
        vec2 grain=abs(fract(planks)*2.-1.);
        vec3 oak=texture2D(hearth,mix(vec2(.285,.359),vec2(.358,.420),grain)).rgb;
        float groove=smoothstep(0.,.023,min(fract(planks.y),1.-fract(planks.y)));
        float warmth=exp(-length((world.xz-vec2(0.,-13.))*vec2(.17,.14)));
        vec3 color=oak*(.62+.38*groove)*(.72+.18*warmth)+vec3(.048,.014,.003)*warmth;
        // Soft room-corner and wall-contact occlusion in stationary world space.
        vec2 wallDistance=vec2(16.)-abs(world.xz);
        float corner=exp(-dot(wallDistance,wallDistance)*.047);
        float wallShade=exp(-min(wallDistance.x,wallDistance.y)*.40);
        // Keep the floor grain, but taper the ambient light to near black
        // warm ochre at each fixed room corner and along the curtain hem.
        color*=max(.024,(1.-.955*corner)*(1.-.48*wallShade));
        color=mix(color,vec3(.008,.0034,.001),corner*.27);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`}/>
  </mesh>
 </>;
}

// Reuse the material and flame detail from the approved room photograph.
// This is an actual recessed 3D hearth: pillars, arch, lintels, mantle and
// projecting stone slab have separate depth, side faces and shading.
function croppedTexture(source:T.Texture, rect:[number,number,number,number], width=256,height=256){
 const image=source.image as HTMLImageElement;
 const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext("2d")!;
 ctx.drawImage(image,rect[0]*image.width,rect[1]*image.height,rect[2]*image.width,rect[3]*image.height,0,0,width,height);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 return tex;
}
// A shaded, spatially fixed brick lining behind the real flames.
function FireboxBrickwall(){
 return <mesh position={[0,-1.49,-15.78]} raycast={()=>null}>
  <planeGeometry args={[5.24,2.97]}/>
  <shaderMaterial vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
   fragmentShader={`varying vec2 v;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){vec2 q=v*vec2(8.,7.);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float mortar=smoothstep(.025,.069,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
     float soot=smoothstep(.20,.93,v.y);float heat=exp(-pow((v.x-.5)*2.5,2.)-pow((v.y-.28)*1.45,2.));
     vec3 c=mix(vec3(.021,.013,.008),vec3(.11,.055,.022),heat)*(.72+.28*hash(floor(q)));
     c*=.47+.53*mortar;c*=1.-.66*soot;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`}/>
 </mesh>
}

// True animated 3D flame volumes, each an irregular tapered shell. Their
// silhouettes, depth, occlusion and changing light are visible when orbiting.
function LivingFire(){
 const {invalidate}=useThree();
 const light=useRef<T.PointLight>(null);
 const fireGroup=useRef<T.Group>(null);
 const stoked=useRef(0);
 const lastFrame=useRef(0);
 const nextFrame=useRef<ReturnType<typeof setTimeout>|null>(null);
 const flames=useMemo(()=>{
   const geometry=new T.BufferGeometry(),positions:number[]=[],uvs:number[]=[],indices:number[]=[];
   const steps=20,sides=12;
   for(let y=0;y<=steps;y++){
     const v=y/steps,r=Math.pow(Math.max(.001,1-v),.73)*(.30+.7*Math.sin(Math.PI*v*.90));
     for(let j=0;j<=sides;j++){
       const u=j/sides,theta=u*Math.PI*2;
       positions.push(Math.cos(theta)*r,v,Math.sin(theta)*r);
       uvs.push(u,v);
       if(y<steps&&j<sides){const i=y*(sides+1)+j;indices.push(i,i+1,i+sides+1,i+1,i+sides+2,i+sides+1);}
     }
   }
   geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
   geometry.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
   const configs=[
     [-1.76,-.28,.78,.28],[-1.42,.16,1.26,.31],[-1.08,-.42,1.54,.34],[-.76,.08,1.82,.38],[-.43,-.34,2.04,.42],
     [-.07,.08,2.38,.46],[.28,-.35,2.06,.40],[.63,.18,1.84,.39],[.93,-.31,1.64,.34],[1.27,.14,1.36,.31],[1.60,-.18,.98,.30],
     [-.95,.36,.91,.32],[-.22,.42,1.18,.30],[.56,.40,.96,.29],[1.12,.34,.81,.26]
   ];
   return configs.map(([x,z,h,w],i)=>{
     const u={time:{value:0},seed:{value:i*1.73+.67},heat:{value:1},flameHeight:{value:h},flameWidth:{value:w}};
     const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
       vertexShader:`varying vec2 v;varying float energy;uniform float time,seed,heat,flameHeight,flameWidth;
        void main(){v=uv;float t=time*2.7+seed;
          float flicker=.90+.18*sin(t*1.9)+.12*sin(t*3.1+1.6);
          vec3 pos=position;float y=pos.y;
          pos.x*=flameWidth*(.78+.22*sin(t+5.*y)+.12*sin(12.*y-t));pos.z*=flameWidth*.73;
          pos.x+=y*y*(.28*sin(t*1.2-6.*y)+.13*sin(t*2.8+3.*y)+.07*sin(9.*y-t));
          pos.z+=y*y*.21*cos(t*1.45-y*6.);
          pos.y*=flameHeight*flicker*(.92+.19*heat);
          energy=.83+.17*sin(t*2.1+y*7.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        }`,
       fragmentShader:`varying vec2 v;varying float energy;uniform float time,seed,heat;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        void main(){
          float t=time*2.7+seed;
          float n=noise(vec2(v.x*6.+sin(v.y*4.+t),v.y*7.-t*1.9));
          float wisps=smoothstep(.12,.75,n+.15*sin(v.y*14.-t*2.6));
          float fade=smoothstep(0.,.12,v.y)*(1.-smoothstep(.70+n*.13,1.,v.y));
          vec3 c=mix(vec3(1.,.04,.002),vec3(1.,.39,.025),smoothstep(.12,.68,1.-v.y));
          c=mix(c,vec3(1.,.82,.27),smoothstep(.52,.92,1.-v.y)*(.63+.37*wisps));
          float alpha=fade*(.18+.36*wisps)*energy*(.80+.20*heat);
          gl_FragColor=vec4(c,alpha);
          #include <colorspace_fragment>
        }`});
     return {geometry,material,x,z,h,w,uniforms:u};
   });
 },[]);
 const coal=useMemo(()=>{
   const g=new T.DodecahedronGeometry(1,0),m=new T.MeshStandardMaterial({roughness:.92,emissive:"#a63205",emissiveIntensity:.32});
   const mesh=new T.InstancedMesh(g,m,48);const rand=(i:number,j:number)=>{let v=Math.sin(i*17.27+j*71.7)*43758.5453;return v-Math.floor(v)};
   const obj=new T.Object3D();
   for(let i=0;i<48;i++){obj.position.set((rand(i,1)-.5)*3.95,-2.70+rand(i,2)*.13,-14.94+(rand(i,3)-.5)*.88);obj.rotation.set(rand(i,5)*2,rand(i,6)*4,rand(i,7)*3);obj.scale.set(.055+.10*rand(i,8),.035+.055*rand(i,9),.055+.08*rand(i,10));obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(i%5===0?"#d96a16":i%3===0?"#63260e":"#2d1b14"));}
   mesh.instanceMatrix.needsUpdate=true;return mesh;
 },[]);
 const logMat=useMemo(()=>{const mat=new T.MeshStandardMaterial({color:"#352117",roughness:.94,emissive:"#a42b05",emissiveIntensity:.13});
  mat.onBeforeCompile=(shader)=>{
   shader.vertexShader="varying vec2 barkUV;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nbarkUV=uv;");
   shader.fragmentShader="varying vec2 barkUV;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float lines=sin(barkUV.x*121.+sin(barkUV.y*45.)*1.8);
      float split=pow(max(0.,sin(barkUV.y*42.+sin(barkUV.x*24.))),17.);
      diffuseColor.rgb*=.21+.53*smoothstep(-.6,.65,lines);
      diffuseColor.rgb+=vec3(.24,.045,.006)*split;
   `);
  };return mat;
 },[]);
 // Demand-driven, frame-completion scheduling avoids queuing multiple
 // redraws on slower devices, and gives slower GPUs time for input.
 // Clicking the fire briefly stirs the coals.
 useEffect(()=>{invalidate();return()=>{if(nextFrame.current!==null)clearTimeout(nextFrame.current)}},[invalidate]);
 useEffect(()=>()=>{flames[0].geometry.dispose();flames.forEach(f=>f.material.dispose());coal.geometry.dispose();(coal.material as T.Material).dispose();logMat.dispose();},[flames,coal,logMat]);
 useFrame(({clock},delta)=>{
   const t=clock.elapsedTime;const dt=Math.min(.12,Math.max(0,t-lastFrame.current));lastFrame.current=t;
   stoked.current=Math.max(0,stoked.current-dt*.17);
   const heat=1+stoked.current*.55;
   flames.forEach(f=>{f.uniforms.time.value=t;f.uniforms.heat.value=heat;});
   const pulse=1+.13*Math.sin(t*5.7)+.09*Math.sin(t*12.1+1.1)+.06*Math.sin(t*19.3);
   if(light.current)light.current.intensity=25*pulse*heat;
   (coal.material as T.MeshStandardMaterial).emissiveIntensity=.25+.19*pulse+.12*stoked.current;
   if(nextFrame.current!==null)clearTimeout(nextFrame.current);
   nextFrame.current=setTimeout(()=>{if(!document.hidden)invalidate();else nextFrame.current=setTimeout(invalidate,500);},Math.max(42,Math.min(220,delta*420)));
 });
 return <group name="Live three-dimensional fireplace" ref={fireGroup} onClick={(e)=>{e.stopPropagation();stoked.current=1;invalidate();}}>
   <primitive object={coal}/>
   {/* Charred wood rests on the raised grate in the opening. */}
   {[
    [-.92,-2.47,-14.99,1.95,.18,1.28], [.91,-2.44,-14.99,2.0,.19,-1.28], [0,-2.56,-14.72,2.65,.16,Math.PI/2],
    [-.45,-2.72,-15.31,1.95,.15,1.51],[.72,-2.65,-15.35,1.96,.14,-1.42]
   ].map(([x,y,z,length,r,rot],i)=><group key={i} position={[x,y,z]} rotation={[.04,0,rot]}>
      <mesh material={logMat}><cylinderGeometry args={[r*.94,r,length,15,3]}/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[0,s*length*.505,0]} ><cylinderGeometry args={[r*.8,r*.8,.012,16]}/><meshStandardMaterial color="#5f3c27" roughness={.95}/></mesh>)}
   </group>)}
   {[-1.95,-.98,0,.98,1.95].map(x=><mesh key={x} position={[x,-2.82,-14.86]}><boxGeometry args={[.075,.09,.96]}/><meshPhysicalMaterial color="#211915" metalness={.58} roughness={.43}/></mesh>)}
   {[-2.08,2.08].map(x=><group key={x} position={[x,-2.63,-14.38]}>
     <mesh><cylinderGeometry args={[.043,.065,.63,12]}/><meshPhysicalMaterial color="#3b291a" metalness={.8} roughness={.37}/></mesh>
     <mesh position={[0,.35,0]}><sphereGeometry args={[.09,12,8]}/><meshPhysicalMaterial color="#6e4827" metalness={.75} roughness={.24}/></mesh>
   </group>)}
   {flames.map((f,i)=><mesh key={i} geometry={f.geometry} material={f.material} position={[f.x,-2.70,-15.04+f.z]} renderOrder={4}/>)}
   <pointLight ref={light} position={[0,-1.67,-14.84]} color="#ff841d" intensity={25} distance={8} decay={2}/>
 </group>;
}

// Contact shadows sit on the actual stone, underneath carved books,
// a brass armillary and the potted plant. These objects have real side faces.
function MantelShadow({x,z,radius}:{x:number;z:number;radius:number}){
 return <mesh position={[x,1.116,z]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
  <planeGeometry args={[radius*2.6,radius*1.9]}/>
  <shaderMaterial transparent depthWrite={false} vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
   fragmentShader={`varying vec2 v;void main(){float a=.78*(1.-smoothstep(.13,.5,length(v-.5)));gl_FragColor=vec4(.019,.011,.005,a);}`}/>
 </mesh>
}
function MantelObjects(){
 const brass=()=> <meshPhysicalMaterial color="#b38137" metalness={.79} roughness={.22} clearcoat={.36} />;
 const paper=()=> <meshStandardMaterial color="#cdb28a" roughness={.83}/>;
 const books=["#3c1b15","#282c23","#443015","#3b2420","#1e302d","#53341e"];
 const potProfile=useMemo(()=>[[0,0],[.28,0],[.39,.12],[.44,.37],[.37,.62],[.30,.72],[.34,.77],[.36,.80],[.31,.84]].map(([x,y])=>new T.Vector2(x,y)),[]);
 const leafGeometry=useMemo(()=>{
   const g=new T.BufferGeometry(); const v=[0,0,0,-.095,.075,.014,-.15,.16,.033,-.105,.255,.08,0,.36,.15,.105,.255,.08,.15,.16,.033,.095,.075,.014,0,.16,.085];g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setIndex(Array.from({length:8},(_,i)=>[i,(i+1)%8,8]).flat());g.computeVertexNormals();return g;
 },[]);
 useEffect(()=>()=>leafGeometry.dispose(),[leafGeometry]);
 return <group name="Mantel decoration: real 3D books, armillary and plant">
   <MantelShadow x={-2.67} z={-14.86} radius={1.22}/>
   <MantelShadow x={0} z={-14.84} radius={.72}/>
   <MantelShadow x={2.69} z={-14.84} radius={1.02}/>
   {books.map((color,i)=>{const h=.72+.27*Math.sin(i*.89)+.18*(i%2);return <group key={i} position={[-3.40+i*.33,1.12+h/2,-14.84]} rotation={[0,.035*Math.sin(i),i===5?.13:0]}>
      <RoundedBox args={[.27,h,.61]} radius={.035}><meshPhysicalMaterial color={color} roughness={.44} clearcoat={.22}/></RoundedBox>
      <mesh position={[0,0,-.022]}><boxGeometry args={[.226,h-.075,.50]}/>{paper()}</mesh>
      {[-.33,-.18,.18,.33].map(n=><mesh key={n} position={[0,h*n,.309]}><boxGeometry args={[.246,.023,.019]}/>{brass()}</mesh>)}
      <mesh position={[0,.07,.316]}><boxGeometry args={[.085,.14,.014]}/>{brass()}</mesh>
   </group>})}
   <group position={[0,1.12,-14.83]}>
    <mesh position={[0,.05,0]}><cylinderGeometry args={[.38,.44,.10,32]}/>{brass()}</mesh>
    <mesh position={[0,.22,0]}><cylinderGeometry args={[.07,.19,.30,24]}/>{brass()}</mesh>
    <group position={[0,.84,0]} rotation={[.12,-.14,-.27]}>
      <mesh><sphereGeometry args={[.20,32,20]}/>{brass()}</mesh>
      {[[0,0,0],[Math.PI/2,0,0],[0,Math.PI/2,.27],[.48,.78,.17]].map(([x,y,z],i)=><mesh key={i} rotation={[x,y,z]}><torusGeometry args={[.57-i*.028,.021+(i===0?.009:0),8,56]}/>{brass()}</mesh>)}
      <mesh rotation={[0,0,-.49]}><cylinderGeometry args={[.014,.014,1.30,10]}/>{brass()}</mesh>
      {[-1,1].map(v=><mesh key={v} position={[v*.57,0,0]}><sphereGeometry args={[.048,12,8]}/>{brass()}</mesh>)}
    </group>
   </group>
   <group position={[2.67,1.12,-14.86]}>
    <mesh><latheGeometry args={[potProfile,32]}/><meshPhysicalMaterial color="#79502b" metalness={.67} roughness={.31} clearcoat={.39}/></mesh>
    <mesh position={[0,.83,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.32,24]}/><meshStandardMaterial color="#392a19" roughness={1}/></mesh>
    {Array.from({length:38},(_,i)=>{const a=i*2.399963,span=.18+.49*(i%5)/4,h=.66+.37*Math.sin(i*1.27);return <group key={i} position={[Math.cos(a)*span,.55+h,Math.sin(a)*span*.62]} rotation={[.35*Math.sin(i),a,-.74+.55*Math.sin(i*2)]} scale={.83+.24*Math.cos(i*1.7)}>
      <mesh geometry={leafGeometry}><meshPhysicalMaterial color={["#23371a","#294421","#182d16","#354a23"][i%4]} side={T.DoubleSide} roughness={.43} clearcoat={.17}/></mesh>
      <mesh geometry={leafGeometry} rotation={[0,Math.PI,.4]} scale={.78}><meshPhysicalMaterial color="#263b1d" side={T.DoubleSide} roughness={.6}/></mesh>
    </group>})}
   </group>
   <pointLight position={[1.6,2.8,-13.7]} color="#ffd18d" intensity={8} distance={5}/>
 </group>;
}

// Physical brass wall lantern in the same position as the former
// photographed sconce. Its hexagonal cage, bars, cap and bracket have depth.
function ClassicWallLantern(){
 const rod=(a:[number,number,number],b:[number,number,number],r=.023,key:string)=>{
   const av=new T.Vector3(...a),bv=new T.Vector3(...b),delta=bv.clone().sub(av);
   const midpoint=av.clone().add(bv).multiplyScalar(.5);
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
   return <mesh key={key} position={midpoint} quaternion={q}><cylinderGeometry args={[r,r,delta.length(),8]}/><meshPhysicalMaterial color="#513216" roughness={.29} metalness={.78} clearcoat={.34}/></mesh>;
 };
 const metal=()=> <meshPhysicalMaterial color="#513016" roughness={.30} metalness={.76} clearcoat={.35}/>;
 const brass=()=> <meshPhysicalMaterial color="#ad6b29" roughness={.27} metalness={.76} clearcoat={.42}/>;
 const radius=.45,sides=6,low=-.62,high=.62;
 const corners=Array.from({length:sides},(_,i)=>[Math.cos(i*Math.PI*2/sides+Math.PI/6)*radius,Math.sin(i*Math.PI*2/sides+Math.PI/6)*radius] as [number,number]);
 const bracket=useMemo(()=>new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(0,-.87,-.57),new T.Vector3(0,-1.02,-.40),new T.Vector3(0,-.97,-.06),new T.Vector3(0,-.76,0)
 ]),24,.062,9),[]);
 useEffect(()=>()=>bracket.dispose(),[bracket]);
 return <group name="Royal Classic physical brass wall lantern" position={[7.22,1.79,-15.27]}>
   <mesh position={[0,0,-.63]} scale={[.37,.90,.09]}><sphereGeometry args={[1,24,16]}/>{metal()}</mesh>
   <mesh geometry={bracket}>{brass()}</mesh>
   <mesh position={[0,.84,-.32]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.067,.087,.58,12]}/>{metal()}</mesh>
   <mesh position={[0,0,0]}><cylinderGeometry args={[radius*.91,radius*.91,1.16,6]}/><meshBasicMaterial color="#ffd37c" toneMapped={false}/></mesh>
   <mesh position={[0,0,0]}><cylinderGeometry args={[radius*.98,radius*.98,1.19,6,1,true]}/><meshPhysicalMaterial color="#ffc260" roughness={.26} transparent opacity={.24} metalness={.10} side={T.DoubleSide} depthWrite={false}/></mesh>
   {corners.map(([x,z],i)=>{
     const [xx,zz]=corners[(i+1)%sides];
     const pt=(t:number,y:number):[number,number,number]=>[x+(xx-x)*t,y,z+(zz-z)*t];
     return <group key={i}>
       {rod([x,low,z],[x,high,z],.039,"vertical")}
       {rod([x,low,z],[xx,low,zz],.042,"lower")}
       {rod([x,high,z],[xx,high,zz],.042,"upper")}
       {rod(pt(0,-.60),pt(1,.02),.019,"d0")}
       {rod(pt(0,-.02),pt(1,.60),.019,"d1")}
       {rod(pt(0,.60),pt(1,-.02),.019,"d2")}
       {rod(pt(0,.02),pt(1,-.60),.019,"d3")}
     </group>
   })}
   <mesh position={[0,.69,0]}><cylinderGeometry args={[.37,.51,.14,6]}/>{metal()}</mesh>
   <mesh position={[0,.89,0]}><cylinderGeometry args={[.10,.43,.33,6]}/>{brass()}</mesh>
   <mesh position={[0,1.09,0]}><sphereGeometry args={[.084,14,10]}/>{brass()}</mesh>
   <mesh position={[0,-.71,0]}><cylinderGeometry args={[.48,.29,.17,6]}/>{metal()}</mesh>
   <mesh position={[0,-.85,0]}><cylinderGeometry args={[.24,.09,.16,6]}/>{brass()}</mesh>
   <mesh position={[0,-.98,0]}><sphereGeometry args={[.075,14,10]}/>{brass()}</mesh>
   <pointLight position={[0,0,.09]} color="#ffac46" intensity={20} distance={8} decay={2}/>
 </group>
}

// A real corner yucca: tapered bark trunks and many rigid, sword-shaped,
// subtly curving leaves in rosettes. The porcelain pot and soil have depth.
function ClassicYucca(){
 const leaf=useMemo(()=>{
   const geo=new T.BufferGeometry(),p:number[]=[],uv:number[]=[],idx:number[]=[];
   const steps=12;
   for(let j=0;j<=steps;j++){const t=j/steps,w=.18*Math.pow(Math.sin(Math.PI*t),.68);
     const z=.25*t*t,y=t-.17*t*t*t;
     p.push(-w,y,z,0,y,z+.055*Math.sin(Math.PI*t),w,y,z);
     uv.push(0,t,.5,t,1,t);
     if(j<steps){const k=j*3;idx.push(k,k+1,k+3,k+1,k+4,k+3,k+1,k+2,k+4,k+2,k+5,k+4);}
   }
   geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return geo;
 },[]);
 const pot=useMemo(()=>[[0,0],[.57,0],[.66,.08],[.70,.20],[.81,.82],[.80,1.04],[.87,1.11],[.87,1.20],[.79,1.25],[.72,1.24],[.72,1.14]].map(([x,y])=>new T.Vector2(x,y)),[]);
 const leafMats=useMemo(()=>["#23371b","#374723","#21311b","#1c2a17"].map((color,index)=>{
    const m=new T.MeshPhysicalMaterial({color,roughness:.72,clearcoat:.08,side:T.DoubleSide});
    m.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec2 yucaUV; varying vec3 yucaWorld;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nyucaUV=uv;").replace("#include <project_vertex>","#include <project_vertex>\nyucaWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
      shader.fragmentShader="varying vec2 yucaUV; varying vec3 yucaWorld;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
         float vein=exp(-pow((yucaUV.x-.5)*23.,2.));
         float striations=.76+.24*sin(yucaUV.x*73.+yucaUV.y*5.);
         float tip=smoothstep(.68,1.,yucaUV.y);
         float warmEdge=smoothstep(.25,.96,yucaUV.y)*smoothstep(.1,.8,yucaUV.x);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.128,.082,.020),.32*warmEdge);
         diffuseColor.rgb*=striations*mix(.23,1.05,smoothstep(.03,.81,yucaUV.y))*(1.-.30*tip);
         diffuseColor.rgb+=vec3(.008,.016,.005)*vein*${index===3?".12":"1."};
      `).replace("#include <opaque_fragment>",`
         float cornerLeaf=smoothstep(12.85,16.25,yucaWorld.z);
         float sideLeaf=smoothstep(9.2,11.0,-yucaWorld.x);
         float ambientShade=(1.-.55*cornerLeaf)*(1.-.19*sideLeaf);
         outgoingLight*=ambientShade*${index===3?".67":".73"};
         #include <opaque_fragment>
      `);
    };m.customProgramCacheKey=()=>"classic-yucca-deep-chromium-"+index;return m;
 }),[]);
 useEffect(()=>()=>{leaf.dispose();leafMats.forEach(m=>m.dispose())},[leaf,leafMats]);
 const stems=[{x:-.32,z:.09,h:2.60,r:.17},{x:.33,z:-.22,h:1.92,r:.13},{x:.16,z:.29,h:1.26,r:.10},{x:-.31,z:-.23,h:1.57,r:.105},{x:.04,z:-.05,h:.66,r:.08}];
 return <group name="Potted three-dimensional yucca" position={[-9.65,-3.2,14.35]}>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,.012,0]} raycast={()=>null}>
    <planeGeometry args={[4.2,3.8]}/><shaderMaterial transparent depthWrite={false} vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`} fragmentShader={`varying vec2 v;void main(){float a=.82*(1.-smoothstep(.13,.5,length(v-.5)));gl_FragColor=vec4(.012,.008,.003,a);}`}/>
   </mesh>
   <mesh castShadow receiveShadow><latheGeometry args={[pot,48]}/><meshPhysicalMaterial color="#392a21" metalness={.16} roughness={.45} clearcoat={.44}
      onBeforeCompile={shader=>{
        shader.vertexShader="varying vec3 potPos;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\npotPos=position;");
        shader.fragmentShader="varying vec3 potPos;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          float angle=atan(potPos.x,potPos.z);
          float canopy=.35+.65*smoothstep(.28,1.05,potPos.y);
          float leaves=pow(.5+.5*cos(angle*9.+potPos.y*3.),2.);
          float upperOcclusion=exp(-pow((potPos.y-1.10)*2.5,2.));
          diffuseColor.rgb*=max(.25,.87-.39*canopy*upperOcclusion-.20*leaves*upperOcclusion);
        `).replace("#include <opaque_fragment>",`
          float shadedSide=smoothstep(-.24,.68,potPos.x);
          outgoingLight*=mix(1.,.32,shadedSide);
          #include <opaque_fragment>
        `);
      }} /></mesh>
   {[.21,1.14].map(y=><mesh key={y} rotation={[-Math.PI/2,0,0]} position={[0,y,0]}><torusGeometry args={[y>1?.84:.70,.025,8,48]}/><meshPhysicalMaterial color="#a67944" metalness={.68} roughness={.33}/></mesh>)}
   <mesh position={[0,1.13,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.72,48]}/><meshStandardMaterial color="#292016" roughness={1}/></mesh>
   {stems.map(({x,z,h,r},i)=><group position={[x,1.1,z]} key={i}>
    <mesh position={[0,h/2,0]}><cylinderGeometry args={[r*.84,r,h,14,12]}/><meshStandardMaterial color="#4a3322" roughness={.94}/></mesh>
    {Array.from({length:Math.floor(h/.20)},(_,j)=><mesh key={j} position={[0,.12+j*.2,0]} rotation={[-Math.PI/2,.08*Math.sin(j),0]}><torusGeometry args={[r*(1-.12*j/(h/.2)),.014,5,14]}/><meshStandardMaterial color="#31251b" roughness={.94}/></mesh>)}
    {Array.from({length:54},(_,j)=>{
      const a=j*2.399963+i*.78,layer=j%6;
      const len=(.91+.58*(layer/5)+.22*Math.sin(j*4.2+i))*(i===4?.72:1);
      const tilt=(.20+.28*layer+.16*Math.cos(j*2.7));
      const cornerFacing=Math.cos(a);
      const mat=leafMats[cornerFacing>.60&&layer>1?3:cornerFacing>.12?2:(j+i)%3===0?1:0];
      return <group key={j} position={[.07*Math.sin(a),h-.075-.055*layer,.07*Math.cos(a)]} rotation={[0,a,0]}>
        <mesh geometry={leaf} material={mat} castShadow receiveShadow rotation={[tilt,0,.08*Math.sin(j)]} scale={[.92+.19*Math.sin(j),len,.98]}/>
      </group>
    })}
    {i<2&&Array.from({length:19},(_,j)=>{
      const a=j*2.399963+i;return <group key={"lower-"+j} position={[0,h*.48,.0]} rotation={[0,a,0]}>
        <mesh geometry={leaf} material={leafMats[Math.cos(a)>.42?3:2]} castShadow rotation={[1.10+.35*Math.sin(j),0,.05*Math.cos(j)]} scale={[.77,.68+.23*Math.cos(j*2.4),.9]}/>
      </group>
    })}
   </group>)}
   <pointLight position={[.5,3.2,-1]} color="#ba864b" intensity={2.2} distance={4.5}/>
 </group>
}

function Fireplace3D({hearth}:{hearth:T.Texture}){
 const textures=useMemo(()=>({
  stone:croppedTexture(hearth,[.366,.318,.028,.039],256,256),
  mantle:croppedTexture(hearth,[.410,.217,.035,.041],256,256),
  brick:croppedTexture(hearth,[.425,.298,.035,.092],128,256)
 }),[hearth]);
 useEffect(()=>()=>Object.values(textures).forEach(t=>t.dispose()),[textures]);
 const arch=useMemo(()=>{
  const shape=new T.Shape();
  shape.moveTo(-2.87,-.38);shape.lineTo(-2.87,.57);shape.lineTo(2.87,.57);shape.lineTo(2.87,-.38);
  shape.quadraticCurveTo(0,.38,-2.87,-.38);
  return new T.ExtrudeGeometry(shape,{depth:.91,bevelEnabled:true,bevelThickness:.055,bevelSize:.045,bevelSegments:2,steps:1,curveSegments:32});
 },[]);
 useEffect(()=>()=>arch.dispose(),[arch]);
 // Marble/limestone grain is mapped in world metres, never stretched across
 // a thin mantel or tall pillar. Desaturate the photograph's warm tint so the
 // masonry reads as stone rather than walnut while keeping its natural veins.
 textures.stone.wrapS=textures.stone.wrapT=T.RepeatWrapping;
 textures.mantle.wrapS=textures.mantle.wrapT=T.RepeatWrapping;
 const stone=(color="#a4a19a",mantle=false)=><meshPhysicalMaterial color={color} roughness={mantle?.43:.60} metalness={.035} clearcoat={mantle?.28:.12}
    customProgramCacheKey={()=>"classic-hearth-stone-world-v4"} onBeforeCompile={shader=>{
      shader.uniforms.hearthStone={value:mantle?textures.mantle:textures.stone};
      shader.vertexShader="varying vec3 hearthWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nhearthWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
      shader.fragmentShader="uniform sampler2D hearthStone; varying vec3 hearthWorld;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        vec3 hn=inverseTransformDirection(normalize(cross(dFdx(hearthWorld),dFdy(hearthWorld))),mat4(1.));
        vec3 weights=pow(abs(hn),vec3(3.));weights/=max(.001,weights.x+weights.y+weights.z);
        vec3 tex=texture2D(hearthStone,hearthWorld.yz*.78).rgb*weights.x+
          texture2D(hearthStone,hearthWorld.xz*.78).rgb*weights.y+
          texture2D(hearthStone,hearthWorld.xy*.78).rgb*weights.z;
        float lum=dot(tex,vec3(.2126,.7152,.0722));
        float grain=smoothstep(.007,.13,lum);
        vec3 stoneShade=mix(vec3(.17,.16,.145),vec3(.58,.55,.50),grain);
        // Contact occlusion in the actual architectural recesses.
        // Mantel overhang and pillar lips cast darker, spatially fixed
        // bands; preserve highlight on front-facing stone faces.
        float belowMantel=exp(-pow((hearthWorld.y-.28)/.31,2.));
        float nearJamb=exp(-pow((abs(hearthWorld.x)-2.69)/.29,2.));
        float inside=(1.-smoothstep(-15.60,-14.35,hearthWorld.z));
        float pillarFoot=exp(-pow((hearthWorld.y+2.68)/.31,2.));
        float underFace=smoothstep(.10,.78,-hn.y);
        float sideFace=abs(hn.x);
        float ao=clamp(1.-.39*belowMantel-.29*nearJamb-.20*pillarFoot-.25*underFace-.15*sideFace-.15*inside,.31,1.);
        diffuseColor.rgb*=stoneShade*.63*ao;
      `);
    }}/>;
 const darkStone=()=> <meshStandardMaterial map={textures.brick} color="#4c3425" roughness={.91}/>;
 return <group name="Royal Classic recessed three dimensional fireplace">
   {/* Back mass and masonry lined firebox; the front is genuinely open. */}
   <mesh position={[0,-1.45,-15.89]}><boxGeometry args={[7.65,3.55,.17]}/>{darkStone()}</mesh>
   <FireboxBrickwall/>
   <mesh position={[0,-2.92,-15.04]}><boxGeometry args={[5.45,.16,1.48]}/>{darkStone()}</mesh>
   {[-1,1].map(side=><group key={side}>
     <mesh position={[side*2.74,-1.48,-15.10]}><boxGeometry args={[.25,2.95,1.58]}/>{darkStone()}</mesh>
     <RoundedBox args={[1.12,3.29,1.30]} radius={.065} smoothness={3} position={[side*3.23,-1.22,-15.13]}>{stone()}</RoundedBox>
     <RoundedBox args={[1.36,.26,1.44]} radius={.052} smoothness={3} position={[side*3.23,-2.72,-15.08]}>{stone("#99958c")}</RoundedBox>
     <RoundedBox args={[1.39,.24,1.47]} radius={.052} smoothness={3} position={[side*3.23,.38,-15.08]}>{stone("#aaa69e")}</RoundedBox>
     <RoundedBox args={[1.10,.14,1.42]} radius={.035} position={[side*3.23,.15,-15.04]}>{stone()}</RoundedBox>
   </group>)}
   <mesh geometry={arch} position={[0,0,-15.51]}>{stone("#9fa097")}</mesh>
   {/* Dark iron trim makes the recess read as a real firebox, with no bright
       pinstripe at the intersection of the jamb and stone opening. */}
   {[-1,1].map(side=><RoundedBox key={side} args={[.13,2.52,.14]} radius={.018} position={[side*2.65,-1.69,-14.42]}>
     <meshPhysicalMaterial color="#16120f" metalness={.42} roughness={.35}/>
   </RoundedBox>)}
   <RoundedBox args={[5.34,.12,.17]} radius={.018} position={[0,-2.93,-14.42]}><meshPhysicalMaterial color="#15110e" metalness={.42} roughness={.35}/></RoundedBox>
   <RoundedBox args={[7.86,.42,1.49]} radius={.045} smoothness={3} position={[0,.59,-15.04]}>{stone("#a09d94")}</RoundedBox>
   <RoundedBox args={[8.30,.16,1.70]} radius={.045} smoothness={3} position={[0,.83,-14.99]}>{stone()}</RoundedBox>
   <RoundedBox args={[8.70,.22,1.96]} radius={.065} smoothness={3} position={[0,1.00,-14.83]}>
      {stone("#b7b1a7",true)}
   </RoundedBox>
   {/* The projected hearth slab rests on the actual oak floor. */}
   <RoundedBox args={[8.67,.22,2.23]} radius={.065} smoothness={3} position={[0,-3.09,-14.88]}>{stone("#9e9a90")}</RoundedBox>
   <LivingFire/>
   <MantelObjects/>
 </group>;
}

export default function ClassicStudy({three=false}:{three?:boolean}={}){
 const [hearth,room]=useLoader(T.TextureLoader,[classicHearth,surround]);
 hearth.colorSpace=T.SRGBColorSpace;
 room.colorSpace=T.SRGBColorSpace;
 room.wrapS=T.RepeatWrapping;
 const stone=useLoader(T.TextureLoader,"/backgrounds/royal-marble-natural.png");
 stone.colorSpace=T.SRGBColorSpace;
 stone.anisotropy=8;
 return <>
  <OakRoom hearth={hearth} room={room}/>
  <Fireplace3D hearth={hearth}/>
  <ClassicWallLantern/>
  <ClassicYucca/>
  <ClassicArmchairs reference={hearth}/>
  <RoundTableBody
   slab={<meshPhysicalMaterial map={stone} color="#674936" roughness={.085} metalness={.12} clearcoat={1} clearcoatRoughness={.035}/>}
   support={<meshPhysicalMaterial map={stone} color="#44332b" roughness={.36} metalness={.10} clearcoat={.44}/>}
   foot={<meshPhysicalMaterial map={stone} color="#3c2c22" roughness={.29} metalness={.14}/>}
   surface={
    <shaderMaterial uniforms={{marble:{value:stone},roomMap:{value:room}}}
     vertexShader={`
      varying vec2 p;varying vec3 world;
      void main(){p=position.xy;world=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
     `}
     fragmentShader={`
      varying vec2 p;varying vec3 world;uniform sampler2D marble,roomMap;
      vec3 reflectedRoom(vec3 origin,vec3 ray){
        vec2 dir=mix(vec2(-1.),vec2(1.),step(vec2(0.),ray.xz));
        vec2 wallT=(dir*16.-origin.xz)/(dir*max(abs(ray.xz),vec2(.00001)));
        float t=max(.0,min(wallT.x,wallT.y));
        vec3 hit=origin+ray*t;
        float bearing=atan(hit.x,-hit.z);
        vec2 uv=vec2(.5+bearing/6.2831853,clamp(.30+.068*(hit.y+3.2),.30,.93));
        vec3 reflected=texture2D(roomMap,uv).rgb;
        // A tight reflected area light at the real wall lantern, and the fire
        // below it. Their positions remain fixed as the camera orbits.
        float back=1.-smoothstep(.0,.3,abs(hit.z+16.));
        vec2 d=(hit.xy-vec2(7.22,1.79))*vec2(.85,.55);
        reflected+=vec3(.90,.43,.105)*back*exp(-dot(d,d)*1.8);
        vec2 fire=(hit.xy-vec2(0.,-1.65))*vec2(.42,.75);
        float flames=exp(-dot(fire,fire))*back;
        reflected+=vec3(1.,.32,.055)*flames;
        return reflected;
      }
      void main(){
        vec3 grain=texture2D(marble,p/21.6+.5).rgb;
        vec3 ray=reflect(normalize(world-cameraPosition),vec3(0.,1.,0.));
        float cosTheta=clamp(dot(normalize(cameraPosition-world),vec3(0.,1.,0.)),0.,1.);
        float fresnel=.24+.66*pow(1.-cosTheta,1.8);
        // Polished stone: high-frequency room reflection with only small
        // roughness spread, layered over uninterrupted natural marble veins.
        vec3 mirror=.62*reflectedRoom(world,ray)
         +.19*reflectedRoom(world,normalize(ray+vec3(.012,0.,-.008)))
         +.19*reflectedRoom(world,normalize(ray+vec3(-.012,0.,.008)));
        vec3 c=grain*.59*(1.-.34*fresnel)+mirror*fresnel*1.44;
        // Reflected rectangular footprints of the existing warm overhead
        // lighting. On polished marble the specular edge is crisp, rather
        // than a broad painted glow across the diffuse stone.
        vec2 q=world.xz+ray.xz*6.4/max(.05,ray.y);
        float left=exp(-pow((q.x+5.)*.94,2.))*exp(-pow((q.y+3.)*.25,2.));
        float right=exp(-pow((q.x-4.8)*1.10,2.))*exp(-pow((q.y-3.8)*.31,2.));
        c+=vec3(.69,.43,.21)*(left*.38+right*.29);

        float boardContact=1.-smoothstep(.0,.54,${three?"max(abs(world.z),max(abs(.8660254*world.x+.5*world.z),abs(.8660254*world.x-.5*world.z)))-"+(THREE_FRAME_RADIUS*classicBoardScale*Math.sqrt(3)/2).toFixed(4):"max(abs(world.x),abs(world.z))-"+(4.76*classicBoardScale).toFixed(4)});
        c*=.93-.54*boardContact;
        float rim=smoothstep(6.7,7.58,length(p));
        c+=vec3(.028,.012,.004)*rim*rim;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }
     `}/>
   }>
   <mesh position={[0,-3.19,0]} rotation={[-Math.PI/2,0,0]} renderOrder={-2} raycast={()=>{}}>
    <planeGeometry args={[15.4,15.4]}/>
    <shaderMaterial transparent depthWrite={false}
     vertexShader={`
      varying vec2 shadowUv;
      void main(){shadowUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
     `}
     fragmentShader={`
      varying vec2 shadowUv;
      void main(){
       float edge=max(length(shadowUv-.5)-.30,0.);
       gl_FragColor=vec4(.062,.029,.012,.39*(1.-smoothstep(.006,.17,edge)));
      }`}/>
   </mesh>
  </RoundTableBody>
 </>;
}
