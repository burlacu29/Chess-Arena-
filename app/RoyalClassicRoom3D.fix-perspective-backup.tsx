"use client";

import { Suspense, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

function makeCrop(source: THREE.Texture, x: number, y: number, w: number, h: number) {
  const t = source.clone();
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(w, h);
  t.offset.set(x, y);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  t.needsUpdate = true;
  return t;
}

function RoomPanels() {
  const source = useTexture("/backgrounds/1000004265.png");

  const tex = useMemo(() => {
    return {
      left: makeCrop(source, 0.00, 0.46, 0.28, 0.54),
      center: makeCrop(source, 0.28, 0.46, 0.44, 0.54),
      right: makeCrop(source, 0.72, 0.46, 0.28, 0.54),
      marble: makeCrop(source, 0.00, 0.00, 1.00, 0.46),
    };
  }, [source]);

  return (
    <group>
      {/* fundal general */}
      <mesh position={[0, 3.3, -11.4]}>
        <planeGeometry args={[40, 22]} />
        <meshBasicMaterial color="#120c0a" />
      </mesh>

      {/* panou stanga */}
      <mesh position={[-10.3, 3.7, -9.8]} rotation={[0, 0.20, 0]}>
        <planeGeometry args={[8.0, 8.0]} />
        <meshBasicMaterial map={tex.left} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* panou centru */}
      <mesh position={[0, 3.8, -10.4]} rotation={[0, 0, 0]}>
        <planeGeometry args={[13.6, 8.2]} />
        <meshBasicMaterial map={tex.center} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* panou dreapta */}
      <mesh position={[10.3, 3.7, -9.8]} rotation={[0, -0.20, 0]}>
        <planeGeometry args={[8.0, 8.0]} />
        <meshBasicMaterial map={tex.right} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* masa/marmura din spate - volum */}
      <mesh position={[0, 0.35, -4.4]} rotation={[-0.62, 0, 0]}>
        <planeGeometry args={[28, 12]} />
        <meshBasicMaterial map={tex.marble} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* laterala stanga pentru spatialitate */}
      <mesh position={[-13.8, 3.0, -7.8]} rotation={[0, 0.85, 0]}>
        <planeGeometry args={[8.5, 10]} />
        <meshBasicMaterial color="#0f0a09" side={THREE.DoubleSide} />
      </mesh>

      {/* laterala dreapta pentru spatialitate */}
      <mesh position={[13.8, 3.0, -7.8]} rotation={[0, -0.85, 0]}>
        <planeGeometry args={[8.5, 10]} />
        <meshBasicMaterial color="#0f0a09" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function RoyalClassicRoom3D() {
  return (
    <Suspense fallback={null}>
      <RoomPanels />
    </Suspense>
  );
}
