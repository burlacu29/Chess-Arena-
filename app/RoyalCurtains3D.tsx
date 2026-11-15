"use client";

import * as THREE from "three";
import { useMemo } from "react";

export default function RoyalCurtains3D() {
  const curtainGeometry = useMemo(() => {
    const width = 64;
    const height = 23;
    const segments = 320;

    const geometry = new THREE.PlaneGeometry(
      width,
      height,
      segments,
      32
    );

    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);

      // Pliuri verticale adanci, cu variatii naturale.
      const folds =
        0.85 * Math.cos(x * 1.65) +
        0.28 * Math.cos(x * 3.3 + 0.4) +
        0.10 * Math.sin(x * 5.1);

      const variation = 1 + 0.035 * Math.sin(y * 0.7);

      positions.setZ(i, folds * variation);
    }

    geometry.computeVertexNormals();
    return geometry;
  }, []);

  return (
    <group position={[0, 8, -27]}>
      {/* Catifea maro cu pliuri tridimensionale */}
      <mesh geometry={curtainGeometry}>
        <meshStandardMaterial
          color="#29120e"
          roughness={0.96}
          metalness={0}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Iluminare calda ascunsa, orientata spre perdele */}
      <spotLight
        position={[-16, 13, -19]}
        target-position={[-8, 8, -27]}
        color="#ffba75"
        intensity={180}
        distance={24}
        angle={0.55}
        penumbra={0.9}
        decay={2}
      />

      <spotLight
        position={[15, 14, -19]}
        target-position={[9, 8, -27]}
        color="#ffca8d"
        intensity={160}
        distance={24}
        angle={0.55}
        penumbra={0.85}
        decay={2}
      />

      {/* Lumina subtila pentru relief */}
      <pointLight
        position={[0, 12, -24]}
        color="#b56b42"
        intensity={18}
        distance={12}
        decay={2}
      />
    </group>
  );
}
