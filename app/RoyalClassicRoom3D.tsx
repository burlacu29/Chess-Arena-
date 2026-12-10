"use client";

import * as THREE from "three";
import { useMemo } from "react";

function GoldenWallTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1024;

    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#090807";
    ctx.fillRect(0, 0, 2048, 1024);

    const lights = [170, 510, 850, 1190, 1530, 1870];

    lights.forEach((x) => {
      // Lumina verticala difuza
      const vertical = ctx.createLinearGradient(
        x - 145, 0, x + 145, 0
      );

      vertical.addColorStop(0, "rgba(255,125,20,0)");
      vertical.addColorStop(0.25, "rgba(255,145,35,0.08)");
      vertical.addColorStop(0.5, "rgba(255,190,90,0.38)");
      vertical.addColorStop(0.75, "rgba(255,145,35,0.08)");
      vertical.addColorStop(1, "rgba(255,125,20,0)");

      ctx.fillStyle = vertical;
      ctx.fillRect(x - 145, 0, 290, 1024);

      // Halou cald la baza peretelui
      const glow = ctx.createRadialGradient(
        x, 930, 5,
        x, 930, 310
      );

      glow.addColorStop(0, "rgba(255,190,85,0.72)");
      glow.addColorStop(0.2, "rgba(255,145,35,0.35)");
      glow.addColorStop(0.55, "rgba(200,85,15,0.10)");
      glow.addColorStop(1, "rgba(120,40,0,0)");

      ctx.fillStyle = glow;
      ctx.fillRect(x - 320, 600, 640, 424);
    });

    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 8;

    return result;
  }, []);

  return texture;
}

export default function RoyalClassicRoom3D() {
  const wall = GoldenWallTexture();

  return (
    <group name="RoyalClassicGoldenRoom">

      {/* Peretele principal */}
      <mesh position={[0, 7, -19]}>
        <planeGeometry args={[38, 16]} />
        <meshBasicMaterial
          map={wall}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Iluminare aurie ambientala */}
      {[-13, -8, -3, 3, 8, 13].map((x, i) => (
        <pointLight
          key={i}
          position={[x, 3, -11]}
          color="#ffb45e"
          intensity={35}
          distance={28}
          decay={2}
        />
      ))}

    </group>
  );
}
