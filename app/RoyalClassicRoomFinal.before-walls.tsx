"use client";

import { Suspense, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

function Interior() {
  const source = useTexture("/backgrounds/1000004265.png");

  const textures = useMemo(() => {
    const crop = (y: number, h: number) => {
      const t = source.clone();
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(1, h);
      t.offset.set(0, y);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 16;
      t.needsUpdate = true;
      return t;
    };

    return {
      wall: crop(0.49, 0.51),
      marble: crop(0, 0.49)
    };
  }, [source]);

  return (
    <group>
      {/* Perete real in spatele tablei */}
      <mesh position={[0, 5, -14]}>
        <planeGeometry args={[34, 16]} />
        <meshBasicMaterial
          map={textures.wall}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Suprafata de marmura in plan orizontal */}
      <mesh
        position={[0, -0.98, -2]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial
          map={textures.marble}
          roughness={0.33}
          metalness={0}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export default function RoyalClassicRoomFinal() {
  return (
    <Suspense fallback={null}>
      <Interior />
    </Suspense>
  );
}
