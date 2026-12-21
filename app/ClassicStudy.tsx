"use client";
import {useMemo} from "react";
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
        float aboveChairs=smoothstep(.70,.77,panelY);
        float backWall=1.-step(.01,abs(world.z+16.));
        float withinHeight=smoothstep(.04,.08,panelY)*(1.-smoothstep(.91,1.,panelY));
        panel=mix(panel,hearthColor,backWall*withinHeight*hearthCoverage*max(fireplace,aboveChairs));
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
