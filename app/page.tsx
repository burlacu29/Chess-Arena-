"use client";
import "./royalClassicBackground.css";
import "./arenaPremium.css";

import * as THREE from "three";
import { Suspense, useMemo } from "react";
import { useGLTF } from "@react-three/drei";

import { royalZen } from "./styles/royalZen";

import { useState } from "react";
import { Chess } from "chess.js";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text, RoundedBox } from "@react-three/drei";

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

function PremiumModel({ url }: { url: string }) {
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
    holder.add(copy);
    holder.scale.setScalar(scale);
    return holder;
  }, [scene]);
  return <primitive object={model} />;
}

function Piece({ type, color, x, z, onClick }: {
  type: string;
  color: string;
  x: number;
  z: number;
  onClick: () => void;
}) {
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
        <PremiumModel url={url} />
      </Suspense>
    </group>
  );
}

function Board({ game, selected, play }: {
game: Chess; selected: Square | null;
play: (square: Square) => void;
}) {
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
<meshBasicMaterial color={selected === square ? "#E6B66E" : (file + rank) % 2 === 0 ? "#F0D8B1" : "#111014"} />
</mesh>
{piece && (
<Piece
type={piece.type}
color={piece.color}
x={x}
z={z}
onClick={() => play(square)}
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
<pointLight position={[-5, 5, -3]} intensity={45} color="#ffbd79"/>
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
<OrbitControls  
enablePan={false}  
minDistance={5.5}  
maxDistance={15}  
minPolarAngle={0.35}  
maxPolarAngle={1.35}  
/>
</>
);
}

export default function Home() {
const [game, setGame] = useState(() => new Chess());
const [selected, setSelected] = useState<Square | null>(null);
const [message, setMessage] = useState("White to move");
const [fee, setFee] = useState("20");
const [theme, setTheme] = useState("Clasic Elegant");
const [showStyle, setShowStyle] = useState(true);
const [notice, setNotice] = useState("");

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

const styles = ["Clasic Elegant", "Futurist", "Zen", "Bibliotecă", "Cosmic"];
return (
<main className="arena-app">
  <div className="arena-shell">
    <nav className="arena-top">
      <div className="arena-logo"><span>♞</span> Chess<span>Arena</span><small> LIVE ●</small></div>

      <div className="arena-account"><span className="arena-balance">🪙 €50.00 ＋</span><span className="arena-avatar">●</span><span>YoYo<small>ELO 1587</small></span></div>
    </nav>
    <div className="arena-match">
      <div className="arena-player"><span className="arena-player-icon">♞</span><span>YoYo<small>🇷🇴 ELO 1587</small></span></div>
      <div className="arena-clock"><strong>09:58</strong><span>◷</span><strong>10:00</strong></div>
      <div className="arena-player"><span>Gustav L<small>🇧🇷 ELO 1502</small></span><span className="arena-player-icon">♚</span></div>
    </div>
    <div className="arena-stage">
      <div className="arena-room royal-classic-room">
        <Canvas onCreated={({ gl, scene }) => { scene.background = null; gl.setClearColor("#000000", 0); }} gl={{ alpha: true }} camera={{ position: [0, 9.5, 12.8], fov: 43 }}>
          <Board game={game} selected={selected} play={play}/>
        </Canvas>
      </div>
      <aside className="arena-style">
        <div className="arena-tabs">
          <button className={showStyle ? "active" : ""} onClick={() => setShowStyle(true)}>✎ Artă / Style</button>
          <button className={!showStyle ? "active" : ""} onClick={() => setShowStyle(false)}>⚙ Tablă & Piese</button>
        </div>
        <div className="arena-style-content">
          {showStyle ? styles.map((item, index) => (
            <button key={item} className={"arena-style-option " + (theme === item ? "active" : "")} onClick={() => {setTheme(item);if(item !== "Clasic Elegant")setNotice("Stilul " + item + " este selectat; decorul alternativ va fi adăugat ulterior.");}}>
              <span className={"arena-thumb thumb-" + index}></span><span>{item}</span><span>{theme === item ? "◉" : "○"}</span>
            </button>
          )) : <div className="arena-style-help">Tablă premium negru-crem<br/>Piese 3D clasice<br/>Rotește tabla cu mouse-ul sau degetul.</div>}
          <div className="arena-intensity">☼ Intensitate <input type="range" min="0" max="100" defaultValue="75" aria-label="Intensitate" /></div>
        </div>
      </aside>
    </div>
    <div className="arena-bottom">
      <div className="arena-nav">
        <button className="arena-pill selected" onClick={() => setNotice("Moduri de joc: partida locală pentru doi jucători este activă.")}>♙ Moduri de joc ▾</button>
        <button className="arena-pill" onClick={() => setNotice("Turneele vor fi disponibile în curând.")}>🏆 Turnee ▾</button>
        <button className="arena-pill" onClick={() => setNotice("Competițiile vor fi disponibile în curând.")}>♛ Competiții ▾</button>
        <button className="arena-pill" onClick={() => setNotice("Profilul și setările vor fi disponibile în curând.")}>⚙ Profil și setări ▾</button>
      </div>
      <div className="arena-bottom-tools"><button onClick={() => setNotice("Setări în pregătire.")}>⚙</button><button onClick={() => document.documentElement.requestFullscreen?.()}>⛶</button></div>
      <button className="arena-money" onClick={() => setNotice("Jocurile pe bani nu sunt activate.")}>🪙 Play for Money ⌄</button>
      <div className="arena-actions"><button onClick={() => setNotice("Remiză propusă.")}>♧ Remiză</button><button onClick={reset}>⚑ Joc nou</button><button onClick={() => setNotice("Selectează o piesă și apoi destinația.")}>ⓘ</button></div>
    </div>
    <div className="arena-status" aria-live="polite">{notice || message} <span>• Atinge piesa, apoi destinația.</span></div>
  </div>
</main>
);
}
