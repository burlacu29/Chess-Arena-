"use client";

import { Suspense } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

function Object3D({
  file,
  position,
  size,
  angle = 0,
}: {
  file: string;
  position: [number, number, number];
  size: [number, number];
  angle?: number;
}) {
  const texture = useTexture(file);

  return (
    <group position={position} rotation={[0, angle, 0]}>
      <mesh position={[0, 0, -0.09]}>
        <boxGeometry args={[size[0], size[1], 0.18]} />
        <meshStandardMaterial
          color="#291b15"
          roughness={0.7}
        />
      </mesh>

      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={size} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.08}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function RoyalClassicDecor3D() {
  return (
    <Suspense fallback={null}>
      <group>
        <Object3D
          file="/backgrounds/1000004297.png"
          position={[6.3, 2.1, -7.5]}
          size={[2.3, 3.1]}
          angle={-0.18}
        />

        <Object3D
          file="/backgrounds/1000004298.png"
          position={[-6.0, 1.65, -7.0]}
          size={[1.6, 2.3]}
          angle={0.18}
        />

        <Object3D
          file="/backgrounds/1000004299.png"
          position={[-4.7, 1.25, -6.8]}
          size={[1.45, 1.85]}
          angle={0.12}
        />

        <Object3D
          file="/backgrounds/1000004300.png"
          position={[4.7, 2.15, -7.6]}
          size={[2.4, 3.4]}
          angle={-0.12}
        />
      </group>
    </Suspense>
  );
}
