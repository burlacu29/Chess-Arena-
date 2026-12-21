"use client";
import "./royal-library.css";
import Terrace, {LowTableBase} from "./Terrace";
import {usePanorama} from "./Panorama";
import FutureRoom, { Contact, GlassFinish, CityReflection } from "./FutureRoom";
import CosmicRoom, { CosmicReflection, CosmicSquare, cosmicPieceMaterial, cosmicPieceReflectionLayer } from "./CosmicRoom";
import MatchMenu, { useMatch } from "./MatchMenu";
import ChessArenaMenu from "./ChessArenaMenu";

import ClassicStudy, {classicHearth} from "./ClassicStudy";


import RoyalArchitecture3D from "./RoyalArchitecture3D";

import { Color as ChessBackdropColor } from "three";

import * as React from "react";



import { useLoader, useThree } from "@react-three/fiber";

/* Fundalul vechi dezactivat */

import * as THREE from "three";
import { Suspense, useMemo } from "react";
import { useGLTF } from "@react-three/drei";

import { royalZen } from "./styles/royalZen";

import { useState } from "react";
import { Chess } from "chess.js";
import { Canvas } from "@react-three/fiber";
import BoardCamera from "./BoardCamera";
import {standardBoardScale,zenCameraScale,classicBoardScale,roundTableFrameDrop} from "./RoundTable";
import { Text, RoundedBox } from "@react-three/drei";
import { useFrame as useRoomFrame } from "@react-three/fiber";

type Square = import("chess.js").Square;

const names: Record<string, string> = {
p: "P", r: "R", n: "N", b: "B", q: "Q", k: "K"
};






const CHESS_MODELS: Record<string, string> = {
  k: "01_king",
  q: "03_queen",
  b: "05_bishop",
  n: "07_knight",
  r: "09_rook",
  p: "11_pawn",
};

const pieceBaseY = .09;

function PremiumModel({ url, zen = false, classic = false, crystal = false, cosmic = false, nonPawn = false }: { url: string; zen?:boolean; classic?: boolean; crystal?: boolean; cosmic?:boolean; nonPawn?:boolean }) {
  const city=React.useContext(CityReflection);
  const planet=React.useContext(CosmicReflection);
  const gardenMaps=React.useContext(ZenMaps);
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.material = Array.isArray(object.material)
          ? object.material.map((m) => m.clone())
          : object.material.clone();
        if (classic) {
            object.material = new THREE.MeshPhysicalMaterial({
              color: url.includes("light") ? "#b48046" : "#100b08", roughness: .035, clearcoat: 1, clearcoatRoughness:.018, metalness:.23
            });
            const pale = url.includes("light");
            object.material.customProgramCacheKey = () => pale ? "beige" : "obsidian";
            object.material.onBeforeCompile = (shader:any) => {
              shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
                float facing = max(dot(normal,normalize(vViewPosition)),0.);
                vec3 r = reflect(-normalize(vViewPosition),normal);
                float softbox=pow(max(0.,dot(r,normalize(vec3(-.72,.38,.55)))),26.);
                float strip=exp(-pow(abs(r.x-.66)*15.,2.))*smoothstep(-.4,.4,r.z);
                outgoingLight += vec3(1.,.69,.36)*(1.02*softbox+.46*strip);
                ${pale ? "outgoingLight *= .045+.955*smoothstep(.08,.57,facing);" : ""}
                #include <opaque_fragment>
              `);
            };
          }
          object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    const bounds = new THREE.Box3().setFromObject(copy);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 0.85 / Math.max(size.x, size.z, 0.001);
    copy.position.set(-center.x, -bounds.min.y, -center.z);
    const holder = new THREE.Group();
    if (crystal || zen || cosmic) {
      copy.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if(cosmic && planet){
            obj.material=cosmicPieceMaterial(url.includes("_dark"),planet);
            obj.layers.enable(cosmicPieceReflectionLayer);
            return;
          }
          if (crystal) {
            const dark=url.includes("_dark");
            obj.material=new THREE.MeshPhysicalMaterial({
              color: dark ? (nonPawn ? "#04080f" : "#071019") : "#c4d9ea",
              roughness: nonPawn ? .095 : .16,
              metalness: nonPawn ? (dark ? .48 : .45) : (dark ? .37 : .16),
              clearcoat: nonPawn ? 1 : .92,
              clearcoatRoughness: nonPawn ? .04 : .09,
              envMapIntensity: dark ? 1.12 : .9,
            });
            if (nonPawn && city) {
              obj.material.onBeforeCompile = shader => {
                shader.uniforms.pieceCityMap = {value:city};
                shader.uniforms.pieceTopRange = {
                  value: new THREE.Vector2(pieceBaseY, size.y * scale * .836 * standardBoardScale)
                };
                shader.vertexShader = "varying float pieceWorldY;\n" + shader.vertexShader.replace(
                  "#include <project_vertex>",
                  "#include <project_vertex>\npieceWorldY=(modelMatrix*vec4(transformed,1.)).y;"
                );
                shader.fragmentShader = "uniform sampler2D pieceCityMap; uniform vec2 pieceTopRange; varying float pieceWorldY;\n"
                  + shader.fragmentShader.replace("#include <opaque_fragment>", `
                  vec3 eye = normalize(vViewPosition);
                  vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
                  vec2 cityUV = vec2(.46+atan(ray.x,-ray.z)/6.2831853,
                    clamp(.41+1.12*(ray.y-.345),.34,.94));
                  vec3 cityLight = texture2D(pieceCityMap, cityUV).rgb;
                  // Broader blue streaks on the curves, modulated by the actual city lights.
                  float windows = smoothstep(.045,.56,dot(cityLight,vec3(.2126,.7152,.0722)));
                  float lateral = smoothstep(.16,.85,abs(ray.x));
                  float heightOffset = ray.y-.28;
                  float skylineBand = exp(-12.*heightOffset*heightOffset);
                  float edge = pow(1.-clamp(dot(normal,eye),0.,1.),2.);
                  float reflection = lateral * skylineBand * (.34+.66*windows);
                  // Keep highlights on crowns, rook battlements, bishop caps and knight heads.
                  // The city sample stays at window height even when the surface reflects upward.
                  float heightOnPiece = (pieceWorldY-pieceTopRange.x)/max(.001,pieceTopRange.y);
                  float upper = smoothstep(.49,.81,heightOnPiece);
                  vec3 upperCity = texture2D(pieceCityMap,vec2(cityUV.x,.49+.13*clamp(ray.y,0.,1.))).rgb;
                  float upperWindows = smoothstep(.035,.55,dot(upperCity,vec3(.2126,.7152,.0722)));
                  float upperSide = smoothstep(-.22,.84,abs(ray.x)+.31*ray.y);
                  float topReflection = upper * upperSide * (.31+.69*upperWindows);
                  ${dark ? `
                    outgoingLight *= .69;
                    outgoingLight += vec3(.006,.045,.30) * reflection;
                    outgoingLight += vec3(.006,.045,.30) * topReflection * .28;
                    outgoingLight *= mix(1.,.72,upper);
                    outgoingLight += vec3(.012,.064,.20) * edge * lateral * windows * .40;
                  ` : `
                    vec3 silverShade = mix(vec3(.34,.48,.68),vec3(.79,.90,1.),topReflection);
                    outgoingLight *= mix(vec3(.74,.82,.94),silverShade,upper);
                    outgoingLight += vec3(.16,.36,.67) * reflection;
                    outgoingLight += vec3(.16,.36,.67) * topReflection * .24;
                  `}
                  // Keep the white catchlight on the head, with a side glint for the knight profile.
                  vec3 frontReflection = reflect(-eye,normal);
                  float crown = smoothstep(${url.includes("_knight") ? ".63,.84" : ".74,.94"},heightOnPiece);
                  float faceGlint = pow(max(0.,dot(frontReflection,normalize(vec3(-.25,.56,.79)))),32.);
                  float sideGlint = pow(max(0.,dot(frontReflection,normalize(vec3(.63,.39,.67)))),28.);
                  float topGlint = pow(max(0.,dot(frontReflection,normalize(vec3(.03,.94,.33)))),36.);
                  float edgeGlint = pow(1.-clamp(dot(normal,eye),0.,1.),9.);
                  float crownWhite = crown * (1.45*faceGlint+.96*sideGlint+.65*topGlint+.32*edgeGlint);
                  float baseBand = 1.-smoothstep(.20,.38,heightOnPiece);
                  float baseWhite = baseBand * (1.85*faceGlint+.72*edgeGlint);
                  // A white backlight catches the silhouette while preserving the face color.
                  float grazing = 1.-clamp(dot(normal,eye),0.,1.);
                  float backlitEdge = smoothstep(.60,.97,grazing);
                  float upperNormal = smoothstep(-.40,.56,normal.y);
                  float contourWhite = backlitEdge * (.48+.42*upperNormal+.25*crown);
                  outgoingLight += vec3(1.,.992,.98) * (crownWhite+baseWhite+contourWhite);
                  #include <opaque_fragment>
                `);
              };
              obj.material.customProgramCacheKey = () => (dark ? "futuristic-city-cobalt" : "futuristic-city-silver") + (url.includes("_knight") ? "-knight" : "");
            }
            return;
          }
          obj.material = new THREE.MeshPhysicalMaterial({
            color: zen ? (url.includes("_dark") ? "#12141b" : "#eed8b6") : url.includes("_dark") ? "#000000" : "#e6f4ff",
            transmission: zen ? 0 : url.includes("_dark") ? .12 : .68, thickness: zen ? 0 : .42, metalness: zen ? .29 : .06, ior: zen ? 1.65 : 1.68, specularIntensity: 1,
            roughness: zen ? .075 : .006,
            clearcoat: 1,
            clearcoatRoughness: zen ? .022 : .008,
            envMapIntensity: zen ? .65 : 4.8
          });
          const dark=url.includes("_dark");
          if (zen && gardenMaps) {
            obj.material.customProgramCacheKey=()=>dark?"zen-piece-ink":"zen-piece-ivory";
            obj.material.onBeforeCompile=(shader:THREE.WebGLProgramParametersWithUniforms)=>reflectGarden(shader,gardenMaps,true,!dark);
            return;
          }
          obj.material.customProgramCacheKey=()=>dark?"sapphire":"pearl";
          obj.material.onBeforeCompile=(shader:THREE.WebGLProgramParametersWithUniforms)=>{
            shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
              vec3 reflection=reflect(-normalize(vViewPosition),normal);
              float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
              float panel=abs(reflection.x+.18*reflection.y);
              float strip=exp(-pow(abs(panel-.61)*26.,2.));
              float sparkle=exp(-pow(abs(reflection.y-.74)*25.,2.));
              float black=smoothstep(.03,.13,abs(reflection.y+.2));
              outgoingLight*=mix(.12,1.,black)*(1.-rim*.66);
              outgoingLight*=${dark?"0.012":"1."};
              outgoingLight+=vec3(.82,.93,1.)*(5.2*strip+sparkle*2.7)
                +${dark?"vec3(.052,.057,.068)":"vec3(.52,.73,.92)"}*rim*1.35;
              #include <opaque_fragment>
            `);
          };
        }
      });
    }
    holder.add(copy);
    holder.scale.setScalar(scale);
    return holder;
  }, [scene, classic, crystal, zen, cosmic, planet, gardenMaps, nonPawn, city]);
  return <primitive object={model} />;
}

function Piece({ type, color, x, z, onClick, styleMode = 'classic' }: {
  type: string;
  color: string;
  x: number;
  z: number;
  onClick: () => void;
 styleMode?: string;
}) {
  const futuristic = styleMode === "futuristic";
  const cosmic = styleMode === "cosmic";
  const glassPieceWidth = .836 * (futuristic ? standardBoardScale / classicBoardScale : zenCameraScale);
  const knightYaw = futuristic && type === "n" ? (color === "w" ? Math.PI/2 : -Math.PI/2) : 0;
  const base = CHESS_MODELS[type];
  const number = Number(base.slice(0, 2)) + (color === "b" ? 1 : 0);
  const filename = String(number).padStart(2, "0") + base.slice(2);
  const url = "/models/chess/" + filename + "_" +
    (color === "w" ? "light" : "dark") + ".glb";

  return (
    <group position={[x, pieceBaseY, z]} rotation={[0, knightYaw, 0]}
      scale={futuristic || cosmic ? [glassPieceWidth,.836*standardBoardScale,glassPieceWidth] : styleMode === "classic" ? [.836*standardBoardScale/classicBoardScale,.836,.836*standardBoardScale/(classicBoardScale*.87)] : styleMode==="zen" ? .836 : 1}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}>
      {(futuristic || cosmic) && <Contact radius={.63}/>}
      <Suspense fallback={null}>
        <PremiumModel url={url} classic={styleMode==="classic"} zen={styleMode==="zen"} crystal={futuristic} cosmic={cosmic} nonPawn={futuristic && type !== "p"} />
      </Suspense>
    </group>
  );
}


// CHESS_ARENA_REAL_3D_MARBLE
function RoyalClassic3DMarble() {
  const texture = useLoader(
    THREE.TextureLoader,
    ""
  );

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.5, 2.5);
  texture.anisotropy = 8;

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.905, 0]}
      receiveShadow
    >
      <planeGeometry args={[28, 28]} />
      <meshStandardMaterial
        map={texture}
        color="#47352C"
        roughness={0.25}
        metalness={0.15}
      />
    </mesh>
  );
}


// ROYAL_CLASSIC_CAMERA_DEPTH_V1
function RoyalClassicCameraDepth() {
  useRoomFrame(({ camera, gl }) => {
    const room = gl.domElement.closest<HTMLElement>(".royal-classic-room");
    if (!room) return;

    const angle = Math.atan2(camera.position.x, camera.position.z);
    const x = Math.max(-6, Math.min(6, -angle * 5));

    room.style.setProperty("--classic-shift", x.toFixed(2) + "%");
  });

  return null;
}

const ZenMaps=React.createContext<THREE.Texture[] | null>(null);
function ZenGarden({children}:{children:React.ReactNode}) {
  usePanorama("/backgrounds/terrace360.png");
  const maps=useLoader(THREE.TextureLoader,["/backgrounds/sakura-orbit.png","/backgrounds/royal-zen-sakura.png"]);
  maps.forEach(map=>map.colorSpace=THREE.SRGBColorSpace);
  return <ZenMaps.Provider value={maps}>{children}</ZenMaps.Provider>;
}

function reflectGarden(shader:THREE.WebGLProgramParametersWithUniforms,maps:THREE.Texture[],piece:boolean,light:boolean){
  shader.uniforms.gardenView={value:maps[0]};
  shader.uniforms.woodView={value:maps[1]};
  shader.fragmentShader="uniform sampler2D gardenView, woodView;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 zenRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float zenU=fract(.49+atan(zenRay.x,-zenRay.z)/6.2831853);
    vec3 canopy=texture2D(gardenView,vec2(zenU,clamp(.42+.37*zenRay.y,.02,.98)),2.).rgb;
    vec3 walnut=texture2D(woodView,vec2(.5+zenRay.x*.16,.28+.15*zenRay.z),2.).rgb;
    float lilac=pow(max(0.,cos(zenU*12.566+.85)),12.);
    float pine=pow(max(0.,cos(zenU*12.566-1.15)),10.);
    vec3 tint=canopy*.42+vec3(.13,.048,.29)*lilac+vec3(.016,.16,.058)*pine;
    vec3 reflectedZen=mix(walnut*.13,tint,smoothstep(-.75,.13,zenRay.y));
    float glossZen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight=outgoingLight*${light?"0.85":"0.4"}+reflectedZen*${piece?"(.49+glossZen)":"(.34+.4*glossZen)"};
    #include <opaque_fragment>
  `);
}

function ZenSquare({light}:{light:boolean}){
  const maps=React.useContext(ZenMaps)!;
  return <meshPhysicalMaterial color={light?"#e3cfaf":"#17151c"} roughness={.24} metalness={.23}
    clearcoat={.55} clearcoatRoughness={.14} envMapIntensity={.15}
    customProgramCacheKey={()=>light?"zen-ivory":"zen-ink"}
    onBeforeCompile={shader=>reflectGarden(shader,maps,false,light)}/>;
}

function ZenTable({children,angle,wide}:{children:React.ReactNode;angle:number;wide:boolean}) {
  const source = useLoader(THREE.TextureLoader, "/backgrounds/royal-zen-sakura.png");
  const wood = useMemo(()=>{
    const texture=source.clone();
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.repeat.set(1,1);
    texture.offset.set(0,0);
    texture.needsUpdate=true;
    return texture;
  },[source]);
  React.useEffect(()=>()=>wood.dispose(),[wood]);
  return <group>
    <Terrace angle={angle} wide={wide}/>
    {/* The camera orbits this stationary table. */}
    <group>
    <group scale={[standardBoardScale/zenCameraScale,1,standardBoardScale/zenCameraScale]}><LowTableBase/>
    <RoundedBox args={[11.65,.46,11.65]} radius={.21} position={[0,-.813,0]}>
    <meshPhysicalMaterial map={wood} color="#59321c" roughness={.36} clearcoat={.38} clearcoatRoughness={.28} envMapIntensity={.13}
      onBeforeCompile={shader=>{
        // Keep the original slab grain and highlights, tint only its luminance.
        shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`
          vec3 slab=texture2D(map,vMapUv).rgb;
          float grain=dot(slab,vec3(.34,.52,.14));
          diffuseColor.rgb*=.41+2.35*grain;
        `);
        shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`
          #include <uv_vertex>
          float t = (position.z / 11.65 + .5);
          float d = t / (2.03 - 1.03*t);
          vMapUv = vec2(.5 + position.x/11.65*(.45+.49*d), .625-.558*d);
          if(position.y<.2) vMapUv.y=.052+.065*(position.y-.2);
        `);
      }}/>
  </RoundedBox></group>
    {children}
    </group>
  </group>;
}

function ClassicReflections() {
  const invalidate = useThree(state => state.invalidate);
  const sheen = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const c = canvas.getContext("2d")!;
    function light(x:number,y:number,w:number,h:number,angle:number,a:number) {
      c.save();
      c.translate(x,y);
      c.rotate(angle);
      c.scale(w,h);
      const gradient = c.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0, "rgba(255,209,139,"+a+")");
      gradient.addColorStop(.45, "rgba(255,183,94,"+a*.46+")");
      gradient.addColorStop(1,"rgba(255,166,75,0)");
      c.fillStyle = gradient;
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
    light(80,460,184,900,-.21,.05);
    light(52,435,28,720,-.21,.12);
    light(185,510,32,590,-.21,.085);
    light(485,30,265,580,.13,.115);
    light(860,410,96,840,.26,.085);
    light(975,380,34,720,.26,.085);
    const marble = new Image();
    marble.onload = () => { c.globalAlpha=.225;c.drawImage(marble,355,470,940,440,0,0,1024,1024); tex.needsUpdate=true; invalidate(); };
    marble.src=classicHearth;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  React.useEffect(() => () => sheen.dispose(), [sheen]);
  return <>
    <mesh position={[0,.083,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <planeGeometry args={[9.45,9.45]}/>
      <meshBasicMaterial transparent map={sheen} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending}/>
    </mesh>
    <mesh position={[0,.084,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <planeGeometry args={[9.44,9.44]}/>
      <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`varying vec3 point;
          void main(){point=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`}
        fragmentShader={`varying vec3 point;
          void main(){
            vec3 ray=reflect(normalize(point-cameraPosition),vec3(0.,1.,0.));
            vec2 q=point.xz+ray.xz*7.5/ray.y;
            float gleam=0.;
            for(int i=0;i<4;i++){
              vec2 d=q-vec2(i<2?-10.:10.,mod(float(i),2.)<.5?-10.:10.);
              gleam+=exp(-dot(d,d)*.32)+.4*exp(-d.x*d.x*4.-d.y*d.y*.048);
            }
            vec2 hot=q-vec2(11.,0.);
            gleam+=.52*exp(-hot.y*hot.y*.22-hot.x*hot.x*.055);
            gl_FragColor=vec4(1.,.77,.51,.32*gleam);
          }`}/>
    </mesh>
    <mesh position={[0,-.46,4.797]} raycast={()=>null}>
      <planeGeometry args={[9.4,.94]}/>
      <meshBasicMaterial transparent opacity={.92} map={sheen} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending}/>
    </mesh>
  </>;
}

function ZenFrame({ classic = false }: { classic?: boolean }) {
  // Keep the playing surface at the same height as the frame gets deeper.
  const depth = classic ? 1.06 : 0.65;
  const invalidate = useThree(state => state.invalidate);
  const wood = useMemo(() => {
    if (!classic) return null;
    const texture = new THREE.TextureLoader().load("/backgrounds/1000004265.png", () => invalidate());
    texture.repeat.set(.56,.46);
    texture.offset.set(.22,.015);
    texture.anisotropy=8;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [classic]);
  React.useEffect(() => () => wood?.dispose(), [wood]);
  const [corner, crest] = useMemo(() => [false, true].map(front => {
    const canvas = document.createElement("canvas");
    canvas.width = front ? 1200 : 512;
    canvas.height = front ? 180 : 512;
    const c = canvas.getContext("2d")!;
    const gold = c.createLinearGradient(0,0,0,canvas.height);
    gold.addColorStop(0,"#fdb736");
    gold.addColorStop(0.47,"#fff2a1");
    gold.addColorStop(1,"#e4981e");
    c.fillStyle = c.strokeStyle = gold;
    c.lineWidth = 9;
    c.lineCap = "round";
    function leaf(x:number,y:number,a:number,length:number) {
      c.save(); c.translate(x,y); c.rotate(a); c.scale(length,length);
      c.fill(new Path2D("M0 0 Q.33 -.39 1 0 Q.36 .39 0 0"));
      c.restore();
    }
    if (front) {
      c.translate(600,90);
      for(let i=0;i<8;i++) leaf(0,0,i*Math.PI/4,88);
      for(const side of [-1,1]){
        c.save(); c.scale(side,1);
        c.stroke(new Path2D("M65 0 Q260 -10 525 0"));
        for(let i=0;i<4;i++) for(const d of [-1,1]) leaf(108+i*84,0,d*.49,110-i*10);
        leaf(445,0,0,140); c.restore();
      }
    } else {
      for(let i=0;i<2;i++){
        c.save(); if(i) c.transform(0,1,1,0,0,0);
        c.stroke(new Path2D("M32 32 Q135 138 250 83 T454 62 M132 85 C298 218 340 48 247 115"));
        leaf(55,40,.16,118); leaf(196,96,-.55,106); leaf(361,59,.18,122);
        c.restore();
      }
      leaf(28,28,Math.PI/4,156);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }), []);
  React.useEffect(() => () => {corner.dispose(); crest.dispose();}, [corner,crest]);
  return (
    <group>
      <RoundedBox args={[9.58,depth,9.58]} radius={classic ? 0.09 : 0.045} position={[0,0.067-depth/2,0]}>
        <meshPhysicalMaterial map={wood} color={classic ? "#dfc9b0" : "#130e0c"} roughness={classic ? 0.035 : 0.32} clearcoat={classic ? 1 : 0.55} clearcoatRoughness={classic ? 0.014 : 0.22}/>
      </RoundedBox>
      {[4.07,4.65,4.753].map(r => (
        <group key={r}>
          {[-1,1].map(side => <group key={side}>
            <mesh position={[0,0.07,side*r]}>
              <boxGeometry args={[2*r+0.026,0.005,0.026]}/>
              <meshBasicMaterial color="#efac41"/>
            </mesh>
            <mesh position={[side*r,0.07,0]}>
              <boxGeometry args={[0.026,0.005,2*r]}/>
              <meshBasicMaterial color="#efac41"/>
            </mesh>
          </group>)}
        </group>
      ))}
      {[0,1,2,3].map(i => <group key={i} rotation={[0,i*Math.PI/2,0]}>
        <mesh position={[-4.01,0.076,-4.01]} rotation={[-Math.PI/2,0,0]}>
          <planeGeometry args={[1.26,1.26]}/>
          <meshBasicMaterial map={corner} transparent depthWrite={false}/>
        </mesh>
        <mesh position={[0,classic ? -0.86 : -0.46,4.791]}>
          <planeGeometry args={[9.49,classic ? 0.048 : 0.022]}/>
          <meshBasicMaterial color={classic ? "#ffaf30" : "#cc8426"}/>
        </mesh>
      </group>)}
      <mesh position={[0,classic ? -0.42 : -0.188,4.795]}>
        <planeGeometry args={[2.55,0.49]}/>
        <meshBasicMaterial map={crest} transparent depthWrite={false}/>
      </mesh>
      {Array.from({length: 10}, (_, i) => (
        <mesh key={i} position={[0, classic ? -1 : -0.59, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9.45+i*0.05, 9.45+i*0.05]} />
          <meshBasicMaterial transparent opacity={0.14-i*0.012} depthWrite={false} color="#130602" />
        </mesh>
      ))}
    </group>
  );
}

function Board({ angle=0, wide=false, game, selected, play, styleMode = "classic", orientation = "w" }: {
wide?: boolean; angle?: number; game: Chess; selected: Square | null;
play: (square: Square) => void;
 orientation?: "w" | "b";
styleMode?: string;
}) {


const squares = [];
for (let rank = 0; rank < 8; rank++) {
for (let file = 0; file < 8; file++) {
        const square = `${"abcdefgh"[file]}${8-rank}` as Square;
        const piece = game.get(square);
        const x = orientation === "b" ? 3.5 - file : file - 3.5;
const z = orientation === "b" ? 3.5 - rank : rank - 3.5;
const light = (rank + file) % 2 === 0;
squares.push(
<group key={square}>
<mesh
position={[x, 0, z]}
onClick={(e) => { e.stopPropagation(); play(square); }}
>
<boxGeometry args={[1, 0.16, 1]}/>
{styleMode==="cosmic" && selected!==square ? <CosmicSquare light={light}/> : styleMode==="zen" && selected!==square ? <ZenSquare light={light}/> : styleMode === "futuristic" && selected !== square ? <GlassFinish light={light}/> : <meshBasicMaterial toneMapped={styleMode !== "classic" && styleMode !== "futuristic" || selected === square} color={selected === square ? "#E6B66E" : styleMode === "classic" ? (light ? "#EBC587" : "#100b08") : styleMode === "zen" ? (light ? "#ebbb7e" : "#462719") : light ? "#b5d5e9" : "#112a41"} />}
</mesh>
{piece && (
<Piece
type={piece.type}
color={piece.color}
x={x}
z={z}
onClick={() => play(square)}
styleMode={styleMode}
/>
)}
</group>
);
}
}
 if (styleMode === "futuristic" || styleMode === "cosmic") return <>{squares}</>;
 return (
<>
      {/* royal-zen-light */}
      <ambientLight intensity={0.75} color="#ffe8c2" />
      <directionalLight
        position={[3, 9, 5]}
        intensity={2.1}
        color="#ffd49a"
      />
      <pointLight
        position={[-4, 5, 2]}
        intensity={28}
        color="#ffbd70"
      />
<ambientLight intensity={1.05}/>
<directionalLight position={[4, 10, 5]} intensity={2.6}/>
<pointLight position={[-5, 5, -3]} intensity={45} color={styleMode === "classic" ? "#ffc888" : "#7ec9ff"}/>


 
      {/* Soft overhead illumination for gold and cream details */}
      <spotLight position={[-3.8, 8, 2.5]} angle={0.7} penumbra={0.95} intensity={2.0} distance={19} decay={2} color="#FFE3B4" />
      <spotLight position={[3.8, 8, -2.5]} angle={0.7} penumbra={0.95} intensity={1.5} distance={19} decay={2} color="#FFF0D5" />
      {/* Gentle warm highlights on the walnut and gold frame */}
      <pointLight position={[-4.8, 2.1, 4.5]} color="#FFCE87" intensity={3.5} distance={11} decay={2} />
      <pointLight position={[4.8, 1.8, -3.8]} color="#F2C47B" intensity={2.5} distance={10} decay={2} />
            {/* CHESS_ARENA_SIDE_LIGHTS */}
      <ambientLight color="#D9A66F" intensity={0.22} />

      <directionalLight
        position={[6, 2, 5]}
        color="#FFC88D"
        intensity={0.65}
      />
      <directionalLight
        position={[-6, 2, -5]}
        color="#FFC88D"
        intensity={0.65}
      />

      
      
      {styleMode === "zen" || styleMode === "classic" ? (
        <group scale={styleMode==="classic"?1/1.12:.79}>
          {styleMode === "zen" ? <ZenTable angle={angle} wide={wide}>
            <group scale={[standardBoardScale/zenCameraScale,1,standardBoardScale/zenCameraScale]}><ZenFrame/>{squares}</group>
          </ZenTable> : <>
            <ClassicStudy/>
            <group scale={[classicBoardScale,1,classicBoardScale]}><ZenFrame classic/><ClassicReflections/>{squares}</group>
          </>}
        </group>
      ) : squares}
{/* Make room for the near corner as the board turns toward a diagonal. */}
{styleMode==="classic" && <BoardCamera angle={angle} showTableRim
  frameDrop={roundTableFrameDrop - .09 * Math.abs(Math.sin(2 * angle))}
  orbitClearance={Math.abs(Math.sin(2 * angle))}/>}
</>
);
}


function ChessArenaStyleSelector() {
  const [style, setStyle] = React.useState("classic");

  return (
    <div
      data-feature="CHESS_ARENA_STYLE_SELECTOR"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        padding: 12,
        flexWrap: "wrap"
      }}
    >
      
    </div>
  );
}

export default function Home() {
const [angle, setAngle] = useState(0);
const [wideZen,setWideZen]=useState(false);
const drag = React.useRef<{id:number;x:number;angle:number;moved:boolean}|null>(null);
const match = useMatch();
const {game, selected, play, reset} = match;
 type ColorChoice = "w" | "b" | "random";
 const [perspective, setPerspective] = useState<{choice: ColorChoice; side: "w" | "b"; serial: number}>({choice:"w",side:"w",serial:match.serial});
 function chooseColor(choice: ColorChoice) {
   setAngle(0);
   const side = choice === "random" ? (Math.random() < 0.5 ? "w" : "b") : choice;
   setPerspective({choice,side,serial:match.serial});
 }
 React.useEffect(() => {
   const side = Math.random() < 0.5 ? "w" : "b";
   setPerspective(previous => previous.serial === match.serial ? previous : {
     ...previous, serial:match.serial,
     side: previous.choice === "random" && !match.watch ? side : previous.side
   });
 }, [match.serial, match.watch]);
const [fee, setFee] = useState("20");
const [stake, setStake] = useState("100");
const stakeAmount = Number(stake);
const validStake = stake.trim() !== "" && Number.isFinite(stakeAmount) && stakeAmount > 0;
const platformRate = stakeAmount > 2000 ? 0.03 : stakeAmount > 1000 ? 0.04 : 0.06;
const platformFee = validStake ? Math.round(stakeAmount * platformRate * 100) / 100 : 0;
const euro = (amount: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(amount);
const [style, setStyle] = useState("classic");

const panel: React.CSSProperties = {
background: "rgba(39,25,52,.9)",
border: "1px solid #9872bd",
borderRadius: 16,
padding: 18,
marginTop: 18
};

return (
<>


<main style={{
maxWidth: 998,
minHeight: "100vh", background: "linear-gradient(rgba(25,15,10,.64),rgba(25,15,10,.78)), url('/backgrounds/1000004265.png') center / cover fixed",
color: "#edf3f8", padding: "18px",
fontFamily: "Arial, sans-serif"
}}>
<header style={{ textAlign: "center", marginBottom: 14 }}>
<h1 style={{ color: "#e2bb70", marginBottom: 5 }}>
♛ CHESS ARENA
</h1>
<p style={{ color: "#c1a9d7" }}>
3D Chess • Tournaments • Competition
</p>
</header>

<style>{`
  @media (max-width: 760px) {
    .classic-stage { padding-top: 68px !important; box-sizing: content-box; background-origin: content-box !important; }
    .classic-stage > div:first-child { top: 4px !important; left: 3px !important; right: 3px !important; }
    .classic-stage > div:first-child > div { flex-wrap: nowrap !important; gap: 4px !important; }
    .classic-stage button, .classic-stage select { padding: 6px !important; font-size: 12px !important; }
  }
`}</style>
<section className="classic-stage" style={{
    position: "relative",  
    height: "auto",
    aspectRatio: style === "zen" ? "1.38" : "1.26",
    minHeight: 0,
    padding: 0,
    background: style === "zen" ? "#20150d" : style === "classic" ? "url('/backgrounds/1000004265.png') center center / 100% 100% no-repeat" : "#081929",
    borderRadius: 18,  
    overflow: style === "zen" ? "hidden" : "visible",  
    border: style === "classic" ? "1px solid #916335" : style === "futuristic" ? "1px solid #39859e" : "1px solid #9872bd"  
  }}>  
    <div style={{position:"absolute",top:14,left:14,right:14,zIndex:5,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap",padding:0,marginBottom:0,background:"transparent",border:"none",borderRadius:0}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap",width:"100%",padding:0}}>
  <div style={{display:"flex",flex:"1 1 auto",flexWrap:"wrap",gap:10}}>
    {match.watch ? <span>Spectator</span> : <ChessArenaMenu onNewGame={reset} />}
  </div>
  <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:10}}>
    <select
        id="chess-board-style"
        value={style}
        onChange={(e) => {setWideZen(false);setStyle(e.target.value);}}
        style={{
          background: style === "futuristic" ? "#071521" : "#271a37",
          color: style === "futuristic" ? "#dbf6ff" : "#f4d99b",
          border: "1px solid #9872bd",
          borderRadius: 8,
          padding: "9px 14px"
        }}
      >
        <option value="classic">Royal Classic</option>
        <option value="futuristic">Royal Futuristic</option>
        <option value="cosmic">Royal Cosmic</option>
        <option value="zen">Royal Zen</option>
      </select>
  </div>
</div>


</div>
      <div aria-label={style==="zen"?"Drag horizontally to orbit the table":"Drag horizontally to rotate the room"} style={{width:"100%",height:"100%",touchAction:"none",cursor:"grab",position:"relative",overflow:"hidden",borderRadius:17}}
        onPointerDown={e=>{
          if (!e.isPrimary || e.button!==0) return;
          drag.current={id:e.pointerId,x:e.clientX,angle,moved:false};
        }}
        onPointerMove={e=>{
          const d=drag.current;
          if (!d || d.id!==e.pointerId || !(e.buttons&1)) return;
          const dx=e.clientX-d.x;
          if (!d.moved && Math.abs(dx)<5) return;
          d.moved=true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setAngle(d.angle-dx*Math.PI*2/e.currentTarget.clientWidth);
        }}
        onPointerCancel={()=>{drag.current=null;}}
        onLostPointerCapture={()=>{if(drag.current?.moved) drag.current.id=-1;}}
        onPointerUp={e=>{if(!drag.current?.moved) drag.current=null;}}
        onClickCapture={e=>{if(drag.current?.moved){e.stopPropagation();drag.current=null;}}}>
      {style === "cosmic" ? (
        <Canvas key="royal-cosmic" dpr={[1,1.5]} frameloop="demand" onCreated={({gl})=>{gl.transmissionResolutionScale=.65;}} camera={{position:[0,11.7,20.265],fov:29,near:.1,far:90}}>
          <Suspense fallback={null}>
            <CosmicRoom angle={angle}>
              <Board game={game} selected={selected} play={play} styleMode="cosmic" orientation={perspective.side}/>
            </CosmicRoom>
          </Suspense>
        </Canvas>
      ) : style === "futuristic" ? (
        <Canvas dpr={[1,1.5]} frameloop="demand" camera={{position:[0,11.7,20.265],fov:29,near:.1,far:90}}>
          <Suspense fallback={null}>
            <FutureRoom angle={angle}>
              <Board game={game} selected={selected} play={play} styleMode="futuristic" orientation={perspective.side}/>
            </FutureRoom>
          </Suspense>
        </Canvas>
    ) : (
 <Canvas dpr={style === "classic" ? 2 : [1, 2]} frameloop="demand" onCreated={({ gl, scene }) => { scene.background = null; gl.setClearColor("#000000", 0); }} gl={{ alpha: true }} className={style === "zen" ? "royal-zen-room" : style === "classic" ? "classic-marble" : "royal-classic-room" }
    style={{background:"transparent",width:"100%",height:"100%"}} key={style} camera={style === "classic" ? { position: [0, 18.892, 17.4], fov: 27.1 } : style === "zen" ? { position: [0, 16.15, 14.875], fov: 32 } : { position: [0, 9.5, 8.75], fov: 53 }}>
      
 
 <group scale={1.12}>
   {style==="zen" ? <ZenGarden>
     <Board wide={wideZen} angle={angle} game={game} selected={selected} play={play} styleMode="zen" orientation={perspective.side}/>
   </ZenGarden> : <Board angle={angle} game={game} selected={selected} play={play} styleMode={style} orientation={perspective.side}/>}
 </group>
     {/* ROYAL_ROOM_ACTIVE_V2 */}
 
 {/* RoyalClassicCameraDepth dezactivat temporar */}
</Canvas>)}
      </div>
  </section>
  <div role="group" aria-label="Rotate view" style={{display:"flex",flexWrap:"wrap",justifyContent:"center",gap:6,marginTop:10}}>
    {style==="zen" && <button onClick={()=>setWideZen(v=>!v)}>{wideZen?"Board view":"Full view"}</button>}
    <button aria-label="Rotate left" onClick={()=>setAngle(a=>a-Math.PI/4)}>↶ 45°</button>
    <button onClick={()=>setAngle(0)}>Reset view</button>
    <button aria-label="Rotate right" onClick={()=>setAngle(a=>a+Math.PI/4)}>45° ↷</button>
  </div>

  <section aria-label={match.watch ? "Spectator board perspective" : "Choose your color"} style={{margin:"12px auto",padding:"12px 14px",border:"1px solid #816438",borderRadius:14,background:"linear-gradient(120deg,#241a14,#100f10)",color:"#ebd9b6"}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
      <strong style={{font:"600 12px Arial,sans-serif",letterSpacing:1.2,textTransform:"uppercase",color:"#dcaf65"}}>{match.watch ? "Board perspective" : "Choose your color"}</strong>
      <span role="status" style={{fontSize:13}}>{perspective.side==="w"?"White":"Black"} side facing you{perspective.choice==="random"?" · Random":""}</span>
    </div>
    <div role="group" aria-label="Color" style={{display:"grid",gridTemplateColumns:match.watch?"repeat(2,minmax(0,1fr))":"repeat(3,minmax(0,1fr))",gap:8,marginTop:10}}>
      {([{id:"w",label:"White",symbol:"♔"},{id:"b",label:"Black",symbol:"♚"},{id:"random",label:"Random",symbol:"↔"}] as const).filter(option=>!match.watch||option.id!=="random").map(option=>
        <button key={option.id} type="button" aria-pressed={perspective.choice===option.id} onClick={()=>chooseColor(option.id)}
          style={{minHeight:50,minWidth:0,padding:"8px 4px",cursor:"pointer",borderRadius:9,border:"1px solid "+(perspective.choice===option.id?"#e7c585":"#705335"),background:perspective.choice===option.id?"#53391e":"#211a15",color:"#f5d69c",font:"inherit",display:"flex",alignItems:"center",justifyContent:"center",flexWrap:"wrap",gap:6}}>
          <span aria-hidden="true" style={{fontSize:23,lineHeight:1}}>{option.symbol}</span>{option.label}
        </button>
      )}
    </div>
    <p style={{margin:"8px 0 0",fontSize:12,color:"#cbb99c"}}>{match.watch?"Read-only view.":"Local match · both sides remain playable. Random is drawn again for each new game."}</p>
  </section>
  <MatchMenu key={match.serial} m={match} />

  <section id="play-for-money" style={panel}>
    <h2>♟ Play for Money</h2>
    <p style={{ color: "#c1a9d7" }}>Preview only — real-money matches and payments are not enabled.</p>
    <label htmlFor="money-stake">Match amount (€)</label>
    <input
      id="money-stake"
      type="number"
      min="0.01"
      step="0.01"
      value={stake}
      onChange={e => setStake(e.target.value)}
      style={{ display: "block", marginTop: 10, padding: 12, borderRadius: 8, width: "100%", maxWidth: 260, background: "#271a37", color: "#fff", border: "1px solid #9872bd" }}
    />
    <p>Platform fee per player: {validStake ? `${(platformRate * 100).toFixed(0)}% — ${euro(platformFee)}` : "Enter an amount greater than €0"}</p>
    <p style={{ color: "#c1a9d7" }}>€0–€1,000: 6% per player · Over €1,000 to €2,000: 4% per player · Over €2,000: 3% per player</p>
    <p style={{ color: "#c1a9d7", fontSize: 13 }}>The fee is calculated separately for each player on their entered amount, not progressively by bracket. No funds are collected.</p>
  </section>

  <section id="chess-accounts" style={panel}>  
    <h2>♟ Player Accounts</h2>  
    <p>Registration and login — coming soon</p>  
  </section>  

  <section id="chess-tournaments" style={panel}>  
    <h2>🏆 Tournaments</h2>  
    <label>Entry fee (€)</label>  
    <input  
      type="number" min="0" max="10000"  
      value={fee}  
      onChange={e => setFee(e.target.value)}  
      style={{  
        display: "block", marginTop: 10,  
        padding: 12, borderRadius: 8,  
        width: "100%", maxWidth: 260,  
        background: "#181410", color: "white",  
        border: "1px solid #50677c"  
      }}  
    />  
    <p style={{ color: "#c1a9d7" }}>  
      Configurable entry fee: €0–€10,000  
    </p>  
  </section>  

  <section id="chess-prizes" style={panel}>  
    <h2>🥇 Prizes</h2>  
    <p style={{ color: "#c1a9d7" }}>  
      Prize structure to be announced.  
    </p>  
  </section>  
</main>


</>
);
}

