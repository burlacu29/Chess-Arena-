"use client";

import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";

export default function RoyalArchitecture3D() {
  const original = useLoader(
    THREE.TextureLoader,
    "/backgrounds/royal-marble-4265-crop.png"
  );

  const texture = useMemo(() => {
    const t = original.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    t.needsUpdate = true;
    return t;
  }, [original]);

  return (
    <group>
      {/* Blat rotund, negru, cu textura fotografiei originale */}
      <mesh
        position={[0, -1.2, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[28, 128]} />
        <meshPhysicalMaterial
          map={texture}
          color="#ffffff"
          metalness={0.12}
          roughness={0.015}
          clearcoat={1}
          clearcoatRoughness={0.001}
          envMapIntensity={3}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Grosimea mesei, cu margine neagra lucioasa */}
      <mesh position={[0, -1.34, 0]}>
        <cylinderGeometry args={[24.640, 24.640, 0.25, 128]} />
        <meshPhysicalMaterial
          color="#080506"
          metalness={0.65}
          roughness={0.035}
          clearcoat={1}
          clearcoatRoughness={0.005}
        />
      </mesh>

      {/* Reflexie calda in fata, catre privitor */}
      <pointLight
        position={[0, 5, 13]}
        intensity={45}
        distance={45}
        decay={2}
        color="#ffbf78"
      />

      {/* Lumina pentru contrast si nervuri */}
      <directionalLight
        position={[-10, 16, 9]}
        intensity={2.5}
        color="#ffe1b0"
      />
    </group>
  );
}
