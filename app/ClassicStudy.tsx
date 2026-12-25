"use client";
import {useMemo,useEffect} from "react";
import {RoundedBox} from "@react-three/drei";
import {useLoader,useThree} from "@react-three/fiber";
import * as T from "three";
import {classicBoardScale,roundTableFrameDrop} from "./RoundTable";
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
 const {width,height}=useThree(state=>state.size);
 const uniforms=useMemo(()=>{
   // Align the hearth artwork to the approved frontal view once, and keep it
   // on the back wall while the playing camera orbits the room.
   const reference=new T.PerspectiveCamera();
   positionBoardCamera(reference,0,width,height,{showTableRim:true,frameDrop:roundTableFrameDrop});
   const hearthProjection=new T.Matrix4().multiplyMatrices(reference.projectionMatrix,reference.matrixWorldInverse);
   return {hearth:{value:hearth},room:{value:room},hearthProjection:{value:hearthProjection}};
 },[hearth,room,width,height]);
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
function Fireplace3D({hearth}:{hearth:T.Texture}){
 const textures=useMemo(()=>({
  stone:croppedTexture(hearth,[.366,.318,.028,.039],256,256),
  mantle:croppedTexture(hearth,[.410,.217,.035,.041],256,256),
  fire:croppedTexture(hearth,[.421,.291,.158,.171],512,512),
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
   <mesh position={[0,-1.49,-15.76]} raycast={()=>{}}><planeGeometry args={[5.22,2.95]}/><meshBasicMaterial map={textures.fire} toneMapped={false}/></mesh>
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
   <pointLight position={[0,-1.14,-15.0]} color="#ff7825" intensity={15} distance={5.5} decay={2}/>
 </group>;
}

export default function ClassicStudy(){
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
  <ClassicArmchairs reference={hearth}/>
  <RoundTableBody
   slab={<meshPhysicalMaterial map={stone} color="#674936" roughness={.22} metalness={.21} clearcoat={.91}/>}
   support={<meshPhysicalMaterial map={stone} color="#44332b" roughness={.36} metalness={.10} clearcoat={.44}/>}
   foot={<meshPhysicalMaterial map={stone} color="#3c2c22" roughness={.29} metalness={.14}/>}
   surface={
    <shaderMaterial uniforms={{marble:{value:stone}}}
     vertexShader={`
      varying vec2 p;varying vec3 world;
      void main(){p=position.xy;world=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
     `}
     fragmentShader={`
      varying vec2 p;varying vec3 world;uniform sampler2D marble;
      float warmReflection(vec2 origin,float spread){
        vec2 eye=normalize(cameraPosition.xz-world.xz);
        vec2 d=world.xz-origin;
        float streak=dot(d,vec2(-eye.y,eye.x));
        return exp(-streak*streak*spread)*exp(-dot(d,d)*.031);
      }
      void main(){
        vec3 c=texture2D(marble,p/21.6+.5).rgb*.66;
        c+=vec3(.95,.44,.10)*warmReflection(vec2(6.6,-7.2),.85)*.48;
        c+=vec3(.98,.36,.065)*warmReflection(vec2(.2,-8.4),.15)*.27;
        float boardContact=1.-smoothstep(.0,.54,max(abs(world.x),abs(world.z))-${(4.76*classicBoardScale).toFixed(4)});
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
