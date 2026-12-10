"use client";
import "./royal-library.css";
import ChessArenaMenu from "./ChessArenaMenu";
import { futuristicCrystalMaterial } from "./FuturisticCrystal";
import RoyalClassicRoom3D from "./RoyalClassicRoom3D";


import RoyalArchitecture3D from "./RoyalArchitecture3D";

import { Color as ChessBackdropColor } from "three";

import * as React from "react";



import { useLoader } from "@react-three/fiber";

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

function PremiumModel({ url, crystal = false }: { url: string; crystal?: boolean }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.material = Array.isArray(object.material)
          ? object.material.map((m) => m.clone())
          : object.material.clone();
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
  }, [scene, crystal]);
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
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}>
      <Suspense fallback={null}>
        <PremiumModel url={url} crystal={futuristic} />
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
    const room = gl.domElement.closest(".royal-classic-room");
    if (!room) return;

    const angle = Math.atan2(camera.position.x, camera.position.z);
    const x = Math.max(-6, Math.min(6, -angle * 5));

    room.style.setProperty("--classic-shift", x.toFixed(2) + "%");
  });

  return null;
}

function Board({ game, selected, play, styleMode = "classic" }: {
game: Chess; selected: Square | null;
play: (square: Square) => void;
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
        const x = file - 3.5;
const z = rank - 3.5;
const light = (rank + file) % 2 === 0;
squares.push(
<group key={square}>
<mesh
position={[x, 0, z]}
onClick={(e) => { e.stopPropagation(); play(square); }}
>
<boxGeometry args={[1, 0.16, 1]}/>
<meshBasicMaterial color={selected === square ? "#E6B66E" : (file + rank) % 2 === 0 ? "#C18A52" : "#24110B"} />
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
<pointLight position={[-5, 5, -3]} intensity={45} color="#7ec9ff"/>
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
      {/* REFERENCE_FRAME: visible raised dark walnut border and twin golden inlays */}
      {[
        { distance: 4.57, thickness: 1.156, color: "#251006", y: 0.115, height: 0.22 },
        { distance: 4.065, thickness: 0.065, color: "#F5C16A", y: 0.24, height: 0.022 },
        { distance: 5.055, thickness: 0.10, color: "#D59A43", y: 0.24, height: 0.022 },
      ].flatMap((rail, index) => [
        <mesh key={`rim-front-${index}`} position={[0, rail.y, rail.distance]} castShadow receiveShadow>
          <boxGeometry args={[9.15, rail.height, rail.thickness]} />
          <meshPhysicalMaterial color={rail.color} metalness={index === 0 ? 0.24 : 0.88} roughness={index === 0 ? 0.16 : 0.12} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>,
        <mesh key={`rim-back-${index}`} position={[0, rail.y, -rail.distance]} castShadow receiveShadow>
          <boxGeometry args={[8.65, rail.height, rail.thickness]} />
          <meshPhysicalMaterial color={rail.color} metalness={index === 0 ? 0.24 : 0.88} roughness={index === 0 ? 0.16 : 0.12} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>,
        <mesh key={`rim-left-${index}`} position={[-rail.distance, rail.y, 0]} castShadow receiveShadow>
          <boxGeometry args={[rail.thickness, rail.height, 9.15]} />
          <meshPhysicalMaterial color={rail.color} metalness={index === 0 ? 0.24 : 0.88} roughness={index === 0 ? 0.16 : 0.12} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>,
        <mesh key={`rim-right-${index}`} position={[rail.distance, rail.y, 0]} castShadow receiveShadow>
          <boxGeometry args={[rail.thickness, rail.height, 8.65]} />
          <meshPhysicalMaterial color={rail.color} metalness={index === 0 ? 0.24 : 0.88} roughness={index === 0 ? 0.16 : 0.12} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>,
      ])}
      {/* Fine continuous gold inlays, replacing the dotted ornaments */}
      {[-4.98, 4.98].map((z, i) => (
        <mesh key={`fine-inlay-horizontal-${i}`} position={[0, 0.235, z]}>
          <boxGeometry args={[9.0, 0.009, 0.014]} />
          <meshStandardMaterial color="#C99448" metalness={0.8} roughness={0.23} emissive="#6C3B13" emissiveIntensity={0.08} />
        </mesh>
      ))}
      {[-4.98, 4.98].map((x, i) => (
        <mesh key={`fine-inlay-vertical-${i}`} position={[x, 0.235, 0]}>
          <boxGeometry args={[0.014, 0.009, 9.0]} />
          <meshStandardMaterial color="#C99448" metalness={0.8} roughness={0.23} emissive="#6C3B13" emissiveIntensity={0.08} />
        </mesh>
      ))}
      {[-0.24, -0.76].map((y, index) => [
        <mesh key={`side-front-gold-${index}`} position={[0, y, 5.15]}>
          <boxGeometry args={[8.38, 0.035, 0.04]} />
          <meshStandardMaterial color="#D8A04D" metalness={0.85} roughness={0.14} />
        </mesh>,
        <mesh key={`side-back-gold-${index}`} position={[0, y, -5.15]}>
          <boxGeometry args={[8.38, 0.035, 0.04]} />
          <meshStandardMaterial color="#D8A04D" metalness={0.85} roughness={0.14} />
        </mesh>,
        <mesh key={`side-left-gold-${index}`} position={[-5.15, y, 0]}>
          <boxGeometry args={[0.04, 0.035, 8.38]} />
          <meshStandardMaterial color="#D8A04D" metalness={0.85} roughness={0.14} />
        </mesh>,
        <mesh key={`side-right-gold-${index}`} position={[5.15, y, 0]}>
          <boxGeometry args={[0.04, 0.035, 8.38]} />
          <meshStandardMaterial color="#D8A04D" metalness={0.85} roughness={0.14} />
        </mesh>,
      ])}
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

      
      
      {squares}
<OrbitControls enableRotate={false} enablePan={false} enableZoom={false} minAzimuthAngle={0} maxAzimuthAngle={0}
minDistance={5.5}
maxDistance={15}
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
const [game, setGame] = useState(() => new Chess());
const [selected, setSelected] = useState<Square | null>(null);
const [message, setMessage] = useState("White to move");
const [fee, setFee] = useState("20");
const [stake, setStake] = useState("100");
const stakeAmount = Number(stake);
const validStake = stake.trim() !== "" && Number.isFinite(stakeAmount) && stakeAmount > 0;
const platformRate = stakeAmount > 2000 ? 0.03 : stakeAmount > 1000 ? 0.04 : 0.06;
const platformFee = validStake ? Math.round(stakeAmount * platformRate * 100) / 100 : 0;
const euro = (amount: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(amount);
const [style, setStyle] = useState("classic");

function play(square: Square) {
const piece = game.get(square);
if (!selected) {
if (piece?.color === game.turn()) setSelected(square);
return;
}
const next = new Chess(game.fen());
try {
next.move({ from: selected, to: square, promotion: "q" });
setGame(next);
setMessage(next.isCheckmate()
? "Checkmate!"
: next.isDraw()
? "Draw!"
: next.turn() === "w" ? "White to move" : "Black to move");
setSelected(null);
} catch {
setSelected(piece?.color === game.turn() ? square : null);
}
}

function reset() {
setGame(new Chess());
setSelected(null);
setMessage("White to move");
}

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

<section style={{
    position: "relative",  
    height: "min(72vh, 720px)",  
    minHeight: 430,
    padding: 0,
    background: "url('/backgrounds/1000004265.png') center center / cover no-repeat",
    borderRadius: 18,  
    overflow: "hidden",  
    border: "1px solid #9872bd"  
  }}>  
    <div style={{position:"absolute",top:14,left:14,right:14,zIndex:5,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap",padding:0,marginBottom:0,background:"transparent",border:"none",borderRadius:0}}>
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap",width:"100%",padding:0}}>
  <div style={{display:"flex",flex:"1 1 auto",flexWrap:"wrap",gap:10}}>
    <ChessArenaMenu />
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
        <option value="zen" disabled>Royal Zen — Coming Soon</option>
      </select>
  </div>
</div>


</div>
    <ChessArenaStyleSelector />
 <Canvas onCreated={({ gl, scene }) => { scene.background = null; gl.setClearColor("#000000", 0); }} gl={{ alpha: true }} className="royal-classic-room"
    style={{ background: "transparent", width: "100%", height: "100%" }} camera={{ position: [0, 9.5, 8.75], fov: 53 }}>  
      
 
 <group scale={1.12}>{/* Decorul 3D vechi este dezactivat */}
 
 <Board game={game} selected={selected} play={play} styleMode={style} /></group>  
     {/* ROYAL_ROOM_ACTIVE_V2 */}
 
 {/* RoyalClassicCameraDepth dezactivat temporar */}
</Canvas>  
  </section>  

  <div style={{ textAlign: "center", padding: 14 }}>  
    <strong>{message}</strong>  
    <p style={{ color: "#c1a9d7", fontSize: 13 }}>  
      Tap a piece, then tap its destination. Drag to rotate the board.  
    </p>  
    <button onClick={reset} style={{  
      background: "#d5aa62", color: "#111",  
      border: 0, borderRadius: 9,  
      padding: "12px 24px", fontWeight: "bold"  
    }}>  
      New Game  
    </button>  
  </div>  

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

  <section style={panel}>  
    <h2>♟ Player Accounts</h2>  
    <p>Registration and login — coming soon</p>  
  </section>  

  <section style={panel}>  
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

  <section style={panel}>  
    <h2>🥇 Prizes</h2>  
    <p style={{ color: "#c1a9d7" }}>  
      Prize structure to be announced.  
    </p>  
  </section>  
</main>


</>
);
}

