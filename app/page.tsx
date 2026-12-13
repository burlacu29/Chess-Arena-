"use client";
import "./royal-library.css";
import MatchMenu, { useMatch } from "./MatchMenu";
import ChessArenaMenu from "./ChessArenaMenu";
import { futuristicCrystalMaterial } from "./FuturisticCrystal";
import RoyalClassicRoom3D from "./RoyalClassicRoom3D";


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
import { OrbitControls, Text, RoundedBox } from "@react-three/drei";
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

function PremiumModel({ url, classic = false, crystal = false }: { url: string; classic?: boolean; crystal?: boolean }) {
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
              color: url.includes("light") ? "#b48046" : "#100b08", roughness: .21, clearcoat: .88, clearcoatRoughness:.14, metalness:.23
            });
            const pale = url.includes("light");
            object.material.customProgramCacheKey = () => pale ? "beige" : "obsidian";
            object.material.onBeforeCompile = (shader:any) => {
              shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
                float facing = max(dot(normal,normalize(vViewPosition)),0.);
                vec3 r = reflect(-normalize(vViewPosition),normal);
                float softbox=pow(max(0.,dot(r,normalize(vec3(-.72,.38,.55)))),26.);
                float strip=exp(-pow(abs(r.x-.66)*15.,2.))*smoothstep(-.4,.4,r.z);
                outgoingLight += vec3(1.,.69,.36)*(.48*softbox+.21*strip);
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
    if (crystal) {
      copy.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: url.includes("_b") ? "#171b29" : "#eef5ff",
            metalness: 0.12,
            roughness: 0.015,
            transmission: 0.38,
            thickness: 2,
            ior: 1.5,
            clearcoat: 1,
            clearcoatRoughness: 0.005,
            envMapIntensity: 3
          });
        }
      });
    }
    holder.add(copy);
    holder.scale.setScalar(scale);
    return holder;
  }, [scene, classic, crystal]);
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
  const base = CHESS_MODELS[type];
  const number = Number(base.slice(0, 2)) + (color === "b" ? 1 : 0);
  const filename = String(number).padStart(2, "0") + base.slice(2);
  const url = "/models/chess/" + filename + "_" +
    (color === "w" ? "light" : "dark") + ".glb";

  return (
    <group position={[x, 0.09, z]}
      scale={styleMode === "classic" || styleMode === "zen" ? [0.836, 0.836, 0.836 / 0.87] : 1}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}>
      <Suspense fallback={null}>
        <PremiumModel url={url} classic={styleMode==="classic"} crystal={futuristic} />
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

function ZenGarden() {
  const garden = useLoader(THREE.TextureLoader, "/backgrounds/royal-zen-sakura.png");
  garden.colorSpace = THREE.SRGBColorSpace;
  const uniforms = useMemo(() => ({ garden: { value: garden } }), [garden]);
  return (
    <mesh frustumCulled={false} renderOrder={-100} raycast={() => {}}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial depthTest={false} depthWrite={false} uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0., 1.);
          }`}
        fragmentShader={`
          uniform sampler2D garden;
          varying vec2 vUv;
          void main() {
            float y = ((1. - vUv.y) * 1.0323 - .03 + .1326) / 1.17;
            // Match the tabletop edges to the board's vanishing point.
            float t = (y - .368) / .574;
            float sourceWidth = .472 + .501 * t;
            float projectedWidth = .614 + .306 * t;
            float x = vUv.x - .5;
            float u = abs(x) * sourceWidth / projectedWidth;
            // Keep the outside edges of the photograph within the texture.
            float edge = max(0., abs(x) - projectedWidth * .5);
            u -= edge * max(0., sourceWidth / projectedWidth -
                  max(0., .998 - sourceWidth) / max(.001, 1. - projectedWidth));
            float original = x * (.472 / .614);
            float mapped = mix(original, sign(x) * u, smoothstep(.368, .45, y));
            gl_FragColor = texture2D(garden, vec2(.5 + mapped, 1. - y));
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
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
    marble.src="/backgrounds/1000004265.png";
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
        <meshPhysicalMaterial map={wood} color={classic ? "#dfc9b0" : "#130e0c"} roughness={classic ? 0.21 : 0.32} clearcoat={classic ? 0.92 : 0.55} clearcoatRoughness={classic ? 0.13 : 0.22}/>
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

function Board({ game, selected, play, styleMode = "classic", orientation = "w" }: {
game: Chess; selected: Square | null;
play: (square: Square) => void;
 orientation?: "w" | "b";
styleMode?: string;
}) {
  const crystalWhite = futuristicCrystalMaterial(true);
  const crystalBlack = futuristicCrystalMaterial(false);
 crystalWhite.roughness = 0.06;
 crystalBlack.roughness = 0.06;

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
<meshBasicMaterial toneMapped={styleMode !== "classic" || selected === square} color={selected === square ? "#E6B66E" : styleMode === "classic" ? (light ? "#EBC587" : "#100b08") : styleMode === "zen" ? (light ? "#ebbb7e" : "#462719") : (file + rank) % 2 === 0 ? "#C18A52" : "#24110B"} />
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
{styleMode !== "zen" && styleMode !== "classic" && <>
<mesh position={[0, -0.075, 0]}>
  <boxGeometry args={[8.22, 0.035, 8.22]} />
  <meshStandardMaterial color="#c89545" metalness={0.4} roughness={0.12} />
</mesh>
<RoundedBox args={[8.5, 0.4, 8.5]} radius={0.12} position={[0, -0.28, 0]}>
<meshStandardMaterial color="#27170f" metalness={0.4} roughness={0.12}/>
</RoundedBox>

      {/* CHESS_ARENA_THICK_SIDE */}
      <RoundedBox
        args={[8.55, 0.78, 8.55]}
        radius={0.08}
        smoothness={5}
        position={[0, -0.51, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#160B09"
          roughness={0.08}
          metalness={0.22}
          clearcoat={1}
 clearcoatRoughness={0.04}
          emissive="#382018"
          emissiveIntensity={0.08}
        />
      </RoundedBox>
      {/* Wide walnut side rails with fine gold and chess-cream marbling */}
      {[-1, 1].map((side) => (
        <group key={`walnut-side-${side}`}>
          <mesh position={[side * 4.46, 0.09, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.82, 0.17, 8.48]} />
            <meshPhysicalMaterial color="#25140D" roughness={0.2} metalness={0.16} clearcoat={0.9} clearcoatRoughness={0.1} />
          </mesh>
          {[-0.32, -0.23, 0.23, 0.32].map((offset, i) => (
            <mesh key={`side-fine-line-${i}`} position={[side * (4.46 + offset), 0.182, 0]}>
              <boxGeometry args={[0.009, 0.006, 8.3]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#D5A35A" : "#E9D5AE"} metalness={0.58} roughness={0.31} />
            </mesh>
          ))}
          {[-0.17, -0.09, 0.025, 0.12, 0.19].map((offset, vein) => (
            <group key={`side-vein-${vein}`}>
              {Array.from({ length: 28 }, (_, i) => {
                const z1 = -4.0 + i * (8 / 28);
                const z2 = z1 + 8 / 28;
                const wave = (step: number) => 0.024 * Math.sin(step * 0.79 + vein * 1.8) + 0.011 * Math.sin(step * 1.73 + vein);
                const x1 = side * (4.46 + offset + wave(i));
                const x2 = side * (4.46 + offset + wave(i + 1));
                const dx = x2 - x1;
                const dz = z2 - z1;
                return (
                  <mesh key={i} position={[(x1 + x2) / 2, 0.184, (z1 + z2) / 2]} rotation={[0, Math.atan2(dx, dz), 0]}>
                    <boxGeometry args={[vein % 2 === 0 ? 0.006 : 0.009, 0.004, Math.hypot(dx, dz) + 0.003]} />
                    <meshStandardMaterial color={vein % 2 === 0 ? "#D3A35D" : "#E5D3B3"} metalness={vein % 2 === 0 ? 0.7 : 0.25} roughness={0.32} />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
      ))}
      {/* CHESS_ARENA_BOTTOM_EDGE */}
      {[
        [0, -0.895, 4.277, 8.25, 0.018, 0.012],
        [0, -0.895, -4.277, 8.25, 0.018, 0.012],
        [4.277, -0.895, 0, 0.012, 0.018, 8.25],
        [-4.277, -0.895, 0, 0.012, 0.018, 8.25],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={"bottom-gold-" + i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color="#C59A62"
            emissive="#A06B36"
            emissiveIntensity={0.32}
            metalness={0.6}
            roughness={0.1}
          />
        </mesh>
      ))}


      <RoundedBox
        args={[8.62, 0.055, 8.62]}
        radius={0.025}
        smoothness={4}
        position={[0, -0.13, 0]}
      >
        <meshStandardMaterial
          color="#B77B37"
          metalness={0.7}
          roughness={0.23}
        />
      </RoundedBox>
</>}

 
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
        <group position={styleMode === "classic" ? [0, -0.53, 1.30] : [0, 0, 1.17]} rotation={[styleMode === "classic" ? -0.19 : -0.16, 0, 0]} scale={[0.95, 0.95, 0.8265]}>
          <ZenFrame classic={styleMode === "classic"} />
          {styleMode === "classic" && <ClassicReflections />}
          {squares}
        </group>
      ) : squares}
<OrbitControls enableRotate={false} enablePan={false} enableZoom={false} minAzimuthAngle={0} maxAzimuthAngle={0}
minDistance={5.5}
maxDistance={styleMode === "zen" || styleMode === "classic" ? 26 : 15}
minPolarAngle={0.35}
maxPolarAngle={1.35}  
/>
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
const match = useMatch();
const {game, selected, play, reset} = match;
 type ColorChoice = "w" | "b" | "random";
 const [perspective, setPerspective] = useState<{choice: ColorChoice; side: "w" | "b"; serial: number}>({choice:"w",side:"w",serial:match.serial});
 function chooseColor(choice: ColorChoice) {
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
maxWidth: style === "zen" || style === "classic" ? 998 : undefined,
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
<section className={style === "classic" ? "classic-stage" : undefined} style={{
    position: "relative",  
    height: style === "zen" || style === "classic" ? "auto" : "min(72vh, 720px)",
    aspectRatio: style === "zen" || style === "classic" ? "1.38" : undefined,
    minHeight: style === "zen" || style === "classic" ? 0 : 430,
    padding: 0,
    background: style === "zen" ? "url('/backgrounds/royal-zen-sakura.png') 46% 78% / 123% 117% no-repeat" : style === "classic" ? "url('/backgrounds/1000004265.png') center center / 100% 100% no-repeat" : "url('/backgrounds/1000004265.png') center center / cover no-repeat",
    borderRadius: 18,  
    overflow: style === "classic" ? "visible" : "hidden",  
    border: style === "classic" ? "1px solid #916335" : "1px solid #9872bd"  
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
        onChange={(e) => setStyle(e.target.value)}
        style={{
          background: "#271a37",
          color: "#f4d99b",
          border: "1px solid #9872bd",
          borderRadius: 8,
          padding: "9px 14px"
        }}
      >
        <option value="classic">Royal Classic</option>
        <option value="futuristic">Royal Futuristic</option>
        <option value="cosmic" disabled>Royal Cosmic — Coming Soon</option>
        <option value="zen">Royal Zen</option>
      </select>
  </div>
</div>


</div>
    {style !== "classic" && <ChessArenaStyleSelector />}
 <Canvas dpr={style === "classic" ? 2 : [1, 2]} frameloop={style === "classic" ? "demand" : "always"} onCreated={({ gl, scene }) => { scene.background = null; gl.setClearColor("#000000", 0); }} gl={{ alpha: true }} className={style === "zen" ? "royal-zen-room" : style === "classic" ? "classic-marble" : "royal-classic-room" }
    style={{ ...(style === "classic" ? { position: "relative" as const, top: "-3%" } : style === "zen" ? { position: "absolute" as const, left: 0, top: "-3%" } : {}), background: "transparent", width: style === "zen" || style === "classic" ? "102%" : "100%", height: style === "classic" || style === "zen" ? "103.23%" : "100%" }} key={style} camera={style === "classic" ? { position: [0, 18.892, 17.4], fov: 27.1 } : style === "zen" ? { position: [0, 16.15, 14.875], fov: 32 } : { position: [0, 9.5, 8.75], fov: 53 }}>
      
 
 {style === "zen" && <ZenGarden />}
 <group scale={1.12}>{/* Decorul 3D vechi este dezactivat */}
 
 <Board game={game} selected={selected} play={play} styleMode={style} orientation={perspective.side} /></group>  
     {/* ROYAL_ROOM_ACTIVE_V2 */}
 
 {/* RoyalClassicCameraDepth dezactivat temporar */}
</Canvas>  
  </section>  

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

