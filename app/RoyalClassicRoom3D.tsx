"use client";

import { Suspense, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";


function RoyalWallGoldBeams() {
  return (
    <group name="royal-wall-gold-beams">
      {[-15, -7.5, 0, 7.5, 15].map((x) => (
        <group key={x} position={[x, 8, -17.70]}>
          <mesh>
            <planeGeometry args={[3.8, 9]} />
            <meshBasicMaterial
              color="#ffae35"
              transparent
              opacity={0.16}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.015]}>
            <planeGeometry args={[1.2, 9]} />
            <meshBasicMaterial
              color="#ffd17a"
              transparent
              opacity={0.24}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.25, 9]} />
            <meshBasicMaterial
              color="#ffe4a5"
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function RoyalRoom() {
  const source = useTexture("/backgrounds/royal-wall-gold-lights.png");

  const wall = useMemo(() => {
    const t = source.clone();
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1, 0.55);
    t.offset.set(0, 0.45);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    t.needsUpdate = true;
    return t;
  }, [source]);

  return (
    <group>
 <RoyalWallGoldBeams />

      {/* Fundal intunecat cu lumini aurii verticale */}
      <group position={[0, 0, -17.5]}>
        <mesh position={[0, 5, 0]}>
          <planeGeometry args={[70, 25]} />
          <meshBasicMaterial color="#100c0a" />
        </mesh>

        {[-12, 0, 12].map((x) => (
          <group key={x} position={[x, 0, 0.05]}>
            <mesh position={[0, 6, 0]}>
              <planeGeometry args={[3.5, 13]} />
              <meshBasicMaterial
                color="#d78a29"
                transparent
                opacity={0.30}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 8, 0.02]}>
              <planeGeometry args={[1.3, 9]} />
              <meshBasicMaterial
                color="#ffbd55"
                transparent
                opacity={0.48}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Un singur perete continuu */}
      <mesh position={[0, 5, -18]}>
        <planeGeometry args={[44, 18]} />
        <meshBasicMaterial
          map={wall}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function RoyalClassicRoom3D() {
  return (
    <Suspense fallback={null}>
      <RoyalRoom />
      {/* royal-gold-wall-panel */}
      <group position={[0, 0, -17.65]}>
        <mesh position={[0, 8, 0]}>
          <planeGeometry args={[44, 18]} />
          <meshBasicMaterial color="#100d0c" toneMapped={false} />
        </mesh>
        {[-19, -12, -5, 2, 9, 16].map((x) => (
          <group key={x} position={[x, 0, 0.03]}>
            <mesh position={[0, 9.5, 0]}>
              <planeGeometry args={[0.13, 15]} />
              <meshBasicMaterial color="#ffbb55" toneMapped={false} />
            </mesh>
            <mesh position={[0, 9.5, -0.01]}>
              <planeGeometry args={[1.5, 16]} />
              <meshBasicMaterial
                color="#a64b12"
                transparent
                opacity={0.23}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>

    </Suspense>
  );
}
