"use client";

import { RoundedBox } from "@react-three/drei";

function Armchair({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  const leather = <meshPhysicalMaterial color="#54271c" roughness={0.37} clearcoat={0.58} clearcoatRoughness={0.27} />;
  return (
    <group name="Royal Classic armchair" position={[x, -3.2, z]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.8, 3.8]} />
        <shaderMaterial transparent depthWrite={false}
          vertexShader={`varying vec2 p;
            void main() { p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`varying vec2 p;
            void main() { gl_FragColor = vec4(.05, .02, .012, .6 * (1.0 - smoothstep(.42, 1.0, length(p)))); }`} />
      </mesh>
      <RoundedBox args={[2.75, 0.57, 2.67]} radius={0.21} position={[0, 0.65, 0]}>{leather}</RoundedBox>
      <RoundedBox args={[2.75, 2.57, 0.64]} radius={0.3} position={[0, 1.75, -1.02]} rotation={[0.12, 0, 0]}>{leather}</RoundedBox>
      <RoundedBox args={[2.14, 1.77, 0.47]} radius={0.22} position={[0, 1.91, -0.75]} rotation={[0.12, 0, 0]}>{leather}</RoundedBox>
      <RoundedBox args={[1.97, 0.51, 2.11]} radius={0.23} position={[0, 1.02, 0.12]}>{leather}</RoundedBox>
      {[-1, 1].map(side => (
        <group key={side} position={[1.18 * side, 0, 0]}>
          <RoundedBox args={[0.47, 1.17, 2.56]} radius={0.22} position={[0, 1.01, 0.03]}>{leather}</RoundedBox>
          <RoundedBox args={[0.65, 0.52, 2.7]} radius={0.25} position={[0, 1.57, 0.04]}>{leather}</RoundedBox>
          {[-0.91, 0.91].map(foot => (
            <mesh key={foot} position={[0, 0.22, foot]}>
              <cylinderGeometry args={[0.13, 0.09, 0.44, 16]} />
              <meshStandardMaterial color="#29150d" roughness={0.44} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export default function ClassicArmchairs() {
  return (
    <>
      <Armchair x={-8.1} z={-6.55} yaw={0.64} />
      <Armchair x={8.45} z={-6.1} yaw={-0.7} />
      <pointLight position={[0, 1.15, -9.5]} color="#ff9b50" intensity={62} distance={16} decay={2} />
    </>
  );
}
