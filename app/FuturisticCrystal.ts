import * as THREE from "three";

export function futuristicCrystalMaterial(isWhite: boolean) {
  return new THREE.MeshPhysicalMaterial({
    color: isWhite ? "#f0faff" : "#101820",
    metalness: 0,
    roughness: 0.055,
    transmission: isWhite ? 0.72 : 0.32,
    thickness: 1.3,
    ior: 1.5,
    transparent: true,
    opacity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.025,
    envMapIntensity: 2.5,
    attenuationColor: new THREE.Color(
      isWhite ? "#eaf7ff" : "#080e18"
    ),
    attenuationDistance: isWhite ? 3 : 1.5,
  });
}
