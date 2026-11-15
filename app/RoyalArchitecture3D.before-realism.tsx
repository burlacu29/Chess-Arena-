"use client";

import * as THREE from "three";
import { useMemo } from "react";

const gold = "#b78b4d";
const darkWood = "#281710";

function Box({
  position,
  size,
  color,
  metalness = 0,
  roughness = 0.5
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
      />
    </mesh>
  );
}

function Marble() {
  const veins = useMemo(
    () => Array.from({ length: 38 }, (_, i) => {
      const points = Array.from({ length: 29 }, (_, j) => {
        const x = -13 + j * 0.93;
        const z = -12 + i * 0.64
          + Math.sin(j * 0.64 + i * 2.1) * 0.42
          + Math.sin(j * 1.8 + i) * 0.13;
        return new THREE.Vector3(x, -0.902, z);
      });
      return new THREE.CatmullRomCurve3(points);
    }), []
  );

  return (
    <group>
      <mesh position={[0, -1, 0]}>
        <boxGeometry args={[27, 0.2, 27]} />
        <meshPhysicalMaterial
          color="#0b0a0b"
          roughness={0.12}
          metalness={0.24}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>
      {veins.map((curve, i) => (
        <mesh key={i}>
          <tubeGeometry args={[curve, 90, i % 5 === 0 ? 0.012 : 0.004, 4, false]} />
          <meshBasicMaterial
            color={i % 4 === 0 ? "#d7a163" : "#78502e"}
            transparent
            opacity={i % 4 === 0 ? 0.55 : 0.24}
          />
        </mesh>
      ))}
    </group>
  );
}

function Walls() {
  return (
    <group>
      <Box position={[0, 3.6, -11]} size={[27, 11, 0.4]} color="#221713" />
      <Box position={[-13, 3.6, -2]} size={[0.4, 11, 19]} color="#1b1412" />
      <Box position={[13, 3.6, -2]} size={[0.4, 11, 19]} color="#1b1412" />

      {[-9, -4.5, 0, 4.5, 9].map(x => (
        <group key={x}>
          <Box position={[x, 3.8, -10.72]}
            size={[0.065, 7.7, 0.09]}
            color={gold} metalness={0.75} roughness={0.25} />
          <Box position={[x + 2.15, 7.5, -10.72]}
            size={[4.1, 0.055, 0.09]}
            color={gold} metalness={0.75} roughness={0.25} />
        </group>
      ))}

      {[-5.5, 0, 5.5].map(x => (
        <spotLight
          key={x}
          position={[x, 7.2, -8.8]}
          intensity={6}
          angle={0.55}
          penumbra={1}
          distance={13}
          color="#ffad6a"
        />
      ))}
    </group>
  );
}

function Lamp() {
  return (
    <group position={[-6.2, -0.7, -6.3]} scale={[1.25, 1.25, 1.25]}>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.43, 0.5, 0.24, 32]} />
        <meshStandardMaterial color={gold} metalness={0.85} roughness={0.2} />
      </mesh>

      <mesh position={[0, 0.83, 0]}>
        <cylinderGeometry args={[0.09, 0.14, 1.18, 24]} />
        <meshStandardMaterial color={gold} metalness={0.86} roughness={0.19} />
      </mesh>

      <mesh position={[0, 1.87, 0]}>
        <cylinderGeometry args={[0.39, 0.39, 1.02, 32]} />
        <meshStandardMaterial
          color="#ffd394"
          emissive="#ff9d43"
          emissiveIntensity={0.8}
          roughness={0.48}
        />
      </mesh>

      {Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6;
        return (
          <mesh key={i}
            position={[Math.cos(a) * 0.4, 1.87, Math.sin(a) * 0.4]}>
            <cylinderGeometry args={[0.018, 0.018, 1.07, 8]} />
            <meshStandardMaterial color={gold} metalness={0.86} />
          </mesh>
        );
      })}
      <pointLight position={[0, 2, 0.5]}
        color="#ffbd75" intensity={12} distance={7} />
    </group>
  );
}

function Plant() {
  return (
    <group position={[-4.65, -0.7, -6.8]} scale={[1.3, 1.3, 1.3]}>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.38, 0.3, 0.9, 24]} />
        <meshStandardMaterial
          color="#242425" metalness={0.65} roughness={0.24}
        />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <torusGeometry args={[0.38, 0.035, 8, 32]} />
        <meshStandardMaterial color={gold} metalness={0.85} />
      </mesh>

      {Array.from({ length: 28 }, (_, i) => {
        const a = i * 2.39996;
        const radius = 0.3 + (i % 5) * 0.16;
        return (
          <mesh key={i}
            position={[
              Math.cos(a) * radius,
              1.45 + (i % 4) * 0.16,
              Math.sin(a) * radius
            ]}
            rotation={[0.38, a, -0.65]}
          >
            <sphereGeometry args={[0.15, 0.55, 0.035, 10, 8]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? "#64813f" : "#284c2a"}
              roughness={0.5}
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
    () => Array.from({ length: 42 }, (_, i) => ({
      x: -1.25 + (i % 14) * 0.195,
      y: 0.66 + Math.floor(i / 14) * 1.1,
      height: 0.66 + (i % 5) * 0.045,
      color: ["#18222a", "#54321d", "#342322", "#1a3034"][i % 4]
    })), []
  );

  return (
    <group position={[6.5, -0.7, -8.3]} scale={[1.15, 1.15, 1.15]}>
      <Box position={[0, 2, -0.23]}
        size={[3.25, 4.35, 0.55]} color={darkWood} />

      {[-1.56, 1.56].map(x => (
        <Box key={x} position={[x, 2, 0]}
          size={[0.19, 4.4, 0.82]} color="#61391e" />
      ))}

      {[0.12, 1.25, 2.37, 3.48, 4.12].map(y => (
        <Box key={y} position={[0, y, 0.19]}
          size={[3.2, 0.14, 0.8]} color="#754722" />
      ))}

      {books.map((b, i) => (
        <group key={i}>
          <Box position={[b.x, b.y, 0.16]}
            size={[0.16, b.height, 0.35]} color={b.color} />
          <Box position={[b.x, b.y + 0.11, 0.345]}
            size={[0.115, 0.012, 0.012]}
            color={gold} metalness={0.65} />
        </group>
      ))}

      <pointLight position={[0, 3.7, 0.8]}
        color="#ffc17a" intensity={6} distance={5} />
    </group>
  );
}

export default function RoyalArchitecture3D() {
  return (
    <group>
      <color attach="background" args={["#130d0b"]} />
      <ambientLight intensity={0.38} />
      <Walls />
      <Marble />
      <Lamp />
      <Plant />
      <Bookshelf />
    </group>
  );
}
