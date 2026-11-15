"use client";

import { Suspense, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

function RoomPanels() {
  const source = useTexture("/backgrounds/1000004265.png");

  const panels = useMemo(() => {
    const crop = (x: number, width: number) => {
      const t = source.clone();
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(width, 0.46);
      t.offset.set(x, 0.54);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };

    return {
      left: crop(0, 0.30),
      center: crop(0.30, 0.40),
      right: crop(0.70, 0.30),
    };
  }, [source]);

  return (
    <group>
      {/* Perete de fundal inchis */}
      <mesh position={[0, 3.2, -11]}>
        <planeGeometry args={[38, 20]} />
        <meshBasicMaterial color="#1B100C" />
      </mesh>

      {/* Veioza si planta */}
      <mesh
        position={[-10.7, 3.3, -9.6]}
        rotation={[0, 0.12, 0]}
      >
        <planeGeometry args={[8.4, 7.8]} />
        <meshBasicMaterial
          map={panels.left}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Centrul incaperii */}
      <mesh position={[0, 3.3, -10.2]}>
        <planeGeometry args={[13, 7.8]} />
        <meshBasicMaterial
          map={panels.center}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Biblioteca */}
      <mesh
        position={[10.7, 3.3, -9.6]}
        rotation={[0, -0.12, 0]}
      >
        <planeGeometry args={[8.4, 7.8]} />
        <meshBasicMaterial
          map={panels.right}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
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
