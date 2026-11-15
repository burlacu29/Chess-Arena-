"use client";

import * as THREE from "three";
import { useMemo } from "react";

const gold = "#b88949";
const wood = "#301c13";

function Marble() {
  const veins = useMemo(() => {
    return Array.from({ length: 27 }, (_, i) => {
      const points = Array.from({ length: 19 }, (_, j) => {
        const x = -12 + j * 1.35;
        const z =
          -9 + i * 0.67 +
          Math.sin(j * 0.55 + i * 1.8) * 0.85 +
          Math.sin(j * 1.83 + i) * 0.24 + j * 0.032 * Math.sin(i * 2.1);
        return new THREE.Vector3(x, -0.924, z);
      });

      return new THREE.CatmullRomCurve3(points);
    });
  }, []);

  return (
    <group>
      <mesh position={[0, -1.02, 0]}>
        <boxGeometry args={[26, 0.18, 26]} />
        <meshPhysicalMaterial
          color="#100e11"
          roughness={0.075}
          metalness={0.3}
          clearcoat={1}
          clearcoatRoughness={0.025}
        />
      </mesh>

      {veins.map((curve, i) => (
        <mesh key={i}>
          <tubeGeometry args={[curve, 90, i % 4 === 0 ? 0.014 : 0.006, 4, false]} />
          <meshBasicMaterial
            color={i % 3 === 0 ? "#e8b875" : "#987044"}
            transparent
            opacity={i % 3 === 0 ? 0.72 : 0.36}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function Wall() {
  return (
    <group>
      <mesh position={[0, 3.4, -10]}>
        <boxGeometry args={[24, 10, 0.45]} />
        <meshStandardMaterial color="#37251e" roughness={0.9} />
      </mesh>

      {[-7, -3.5, 0, 3.5, 7].map((x) => (
        <group key={x}>
          <mesh position={[x, 3.8, -9.74]}>
            <boxGeometry args={[0.08, 7.2, 0.08]} />
            <meshStandardMaterial color={gold} metalness={0.65} roughness={0.3} />
          </mesh>
          <spotLight
            position={[x, 7.3, -8.8]}
            target-position={[x, 2, -9]}
            intensity={11}
            angle={0.4}
            penumbra={1}
            distance={12}
            color="#ffb979"
          />
        </group>
      ))}

      <mesh position={[-11.8, 3.4, -1.5]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[17, 10, 0.4]} />
        <meshStandardMaterial color="#261c19" roughness={0.88} />
      </mesh>

      <mesh position={[11.8, 3.4, -1.5]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[17, 10, 0.4]} />
        <meshStandardMaterial color="#261c19" roughness={0.88} />
      </mesh>
    </group>
  );
}

function Lamp() {
  return (
    <group position={[-5.8, 0.25, -4.8]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.42, 0.48, 0.18, 32]} />
        <meshStandardMaterial color={gold} metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.67, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 1.2, 20]} />
        <meshStandardMaterial color={gold} metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0, 1.73, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 1.05, 24]} />
        <meshStandardMaterial
          color="#ffcb7d"
          emissive="#f8a84c"
          emissiveIntensity={1.15}
          roughness={0.4}
        />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.365, 1.73, Math.sin(a) * 0.365]}>
            <cylinderGeometry args={[0.016, 0.016, 1.12, 8]} />
            <meshStandardMaterial color={gold} metalness={0.85} />
          </mesh>
        );
      })}
      <pointLight position={[0, 1.8, 0.6]} color="#ffbf77" intensity={18} distance={7} />
    </group>
  );
}

function Plant() {
  return (
    <group position={[-4.5, 0.1, -4.9]} scale={[1.35, 1.35, 1.35]}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.34, 0.28, 0.8, 24]} />
        <meshStandardMaterial color="#322b28" metalness={0.65} roughness={0.24} />
      </mesh>

      <mesh position={[0, 0.82, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.07, 24]} />
        <meshStandardMaterial color={gold} metalness={0.85} />
      </mesh>

      {Array.from({ length: 18 }, (_, i) => {
        const a = i * 2.39996;
        const spread = 0.35 + (i % 4) * 0.13;
        return (
          <mesh
            key={i}
            position={[
              Math.cos(a) * spread,
              1.25 + (i % 4) * 0.17,
              Math.sin(a) * spread
            ]}
            rotation={[0.42 * Math.sin(a), a, -0.65 * Math.cos(a)]}
          >
            <sphereGeometry args={[0.16, 0.62, 0.045, 10, 8]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? "#72904a" : "#395b31"}
              roughness={0.48}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function Bookshelf() {
  const books = useMemo(
    () => Array.from({ length: 30 }, (_, i) => ({
      x: -1.15 + (i % 10) * 0.255,
      y: 0.65 + Math.floor(i / 10) * 1.08,
      h: 0.68 + ((i * 7) % 5) * 0.047,
      color: ["#251c26", "#62402c", "#172a32", "#70452d"][i % 4]
    })),
    []
  );

  return (
    <group position={[6.3, 0.05, -8.4]} scale={[1.15, 1.15, 1.15]}>
      <mesh position={[0, 1.9, -0.23]}>
        <boxGeometry args={[3.2, 4.1, 0.45]} />
        <meshStandardMaterial color={wood} roughness={0.48} />
      </mesh>

      {[-1.52, 1.52].map((x) => (
        <mesh key={x} position={[x, 1.9, 0.05]}>
          <boxGeometry args={[0.16, 4.2, 0.64]} />
          <meshStandardMaterial color="#5e351c" roughness={0.38} />
        </mesh>
      ))}

      {[0.18, 1.28, 2.37, 3.45, 4].map((y) => (
        <mesh key={y} position={[0, y, 0.12]}>
          <boxGeometry args={[3.12, 0.13, 0.75]} />
          <meshStandardMaterial color="#61391e" roughness={0.4} />
        </mesh>
      ))}

      {books.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, 0.14]}>
          <boxGeometry args={[0.19, b.h, 0.32]} />
          <meshStandardMaterial color={b.color} roughness={0.7} />
        </mesh>
      ))}

      <pointLight position={[0, 3.35, 0.6]} color="#ffbe78" intensity={5} distance={4} />
    </group>
  );
}

export default function RoyalArchitecture3D() {
  return (
    <group>
      <color attach="background" args={["#17100e"]} />
      <ambientLight intensity={0.4} />
      <Wall />
      <Marble />
      <Lamp />
      <Plant />
      <Bookshelf />
    </group>
  );
}
