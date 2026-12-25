"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  CanvasTexture, CatmullRomCurve3, ExtrudeGeometry, RepeatWrapping,
  Shape, SphereGeometry, Texture, TubeGeometry, Vector2, Vector3,
} from "three";

const footProfile = [
  [0, 0], [.108, 0], [.128, .045], [.15, .16], [.205, .225],
  [.214, .269], [.174, .312], [.151, .34], [.169, .39], [0, .39],
].map(([x, y]) => new Vector2(x, y));

const chairScale: [number, number, number] = [1.18 * 1.10, 1.14 * 1.10, 1.06 * 1.10];
const armOffset = 1.36;
const footInset = .06;
const footDepth = 1.21;
const footCenters = new Vector2(armOffset - footInset, footDepth);
const hearthFlame = new Vector3(0, -1.05, -15.35);

function leatherGrain() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.createImageData(256, 256);
  let seed = 1243;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const crease = Math.sin(x * .27 + 2.1 * Math.sin(y * .091) + .61 * Math.sin(y * .43));
      const height = 153 + (seed / 4294967296 - .5) * 27 - Math.pow(Math.max(0, crease), 12) * 22;
      const i = (y * 256 + x) * 4;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = height;
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function cushionGeometry() {
  const shape = new SphereGeometry(1, 48, 32);
  const position = shape.attributes.position;
  const soften = (coordinate: number) => Math.sign(coordinate) * Math.pow(Math.abs(coordinate), .47);
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, soften(position.getX(i)), soften(position.getY(i)), soften(position.getZ(i)));
  }
  // Rebuild normals and bounds for the curved leather surface.
  shape.computeVertexNormals();
  shape.computeBoundingSphere();
  return shape;
}

function rolledArm() {
  // The full upholstered wing flows into the roll in one cross-section.
  // Local X points outward and local Z points toward the seated player's knees.
  const profile = new Shape();
  profile.moveTo(-.31, .45);
  profile.bezierCurveTo(-.31, .89, -.34, 1.30, -.36, 1.62);
  profile.bezierCurveTo(-.47, 1.80, -.43, 2.00, -.24, 2.09);
  profile.bezierCurveTo(.04, 2.22, .45, 2.15, .55, 1.94);
  profile.bezierCurveTo(.66, 1.72, .51, 1.55, .33, 1.55);
  profile.bezierCurveTo(.24, 1.27, .31, .80, .30, .45);
  profile.lineTo(-.31, .45);
  const bevel = .105;
  const front = 1.45;
  const rawShell = new ExtrudeGeometry(profile, {
    depth: 2.98, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 5, curveSegments: 16,
  }).translate(0, 0, front - 2.98);
  const vertices = rawShell.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const z = vertices.getZ(i);
    const length = (z + 1.64) / 3.19;
    const roll = Math.max(0, vertices.getY(i) - 1.48) / .77;
    vertices.setY(i, vertices.getY(i) + roll * (.115 * Math.sin(Math.PI * length) - .065 * length));
    vertices.setX(i, vertices.getX(i) * (.90 + .10 * length));
  }
  const shell = toCreasedNormals(rawShell, Math.PI / 3);
  // Welt cords follow the scroll face and the lower wrap of the arm.
  const seam = new Shape();
  seam.moveTo(-.27, .44);
  seam.bezierCurveTo(-.29, .94, -.30, 1.37, -.32, 1.61);
  seam.bezierCurveTo(-.41, 1.80, -.35, 1.95, -.20, 2.02);
  seam.bezierCurveTo(.03, 2.12, .39, 2.07, .48, 1.88);
  seam.bezierCurveTo(.57, 1.68, .39, 1.58, .25, 1.62);
  seam.bezierCurveTo(.13, 1.66, .10, 1.80, .20, 1.85);
  const cord = new TubeGeometry(new CatmullRomCurve3(
    seam.getPoints(12).map(({x,y}) => new Vector3(x,y,front + bevel + .009)),
  ), 72, .019, 6);
  // Raised padded facing at the end of each arm, continuing to the apron.
  const facing = new Shape();
  facing.moveTo(-.225,.48);
  facing.bezierCurveTo(-.215,.92,-.235,1.37,-.275,1.68);
  facing.bezierCurveTo(-.375,1.86,-.274,2.025,-.104,2.035);
  facing.bezierCurveTo(.075,2.069,.224,1.954,.211,1.797);
  facing.bezierCurveTo(.207,1.698,.130,1.62,.107,1.557);
  facing.bezierCurveTo(.082,1.26,.209,.81,.229,.48);
  facing.lineTo(-.225,.48);
  const nose = toCreasedNormals(new ExtrudeGeometry(facing, {
    depth:.055, bevelEnabled:true, bevelSize:.045, bevelThickness:.042,
    bevelSegments:5, curveSegments:14,
  }).translate(0,0,front + .081), Math.PI / 3);
  return { shell, cord, nose };
}

function cushionWelt(width: number, depth: number, radius: number) {
  const x = width / 2;
  const z = depth / 2;
  const outline = new Shape();
  outline.moveTo(-x + radius, -z);
  outline.lineTo(x - radius, -z);
  outline.quadraticCurveTo(x,-z,x,-z+radius);
  outline.lineTo(x,z-radius);
  outline.quadraticCurveTo(x,z,x-radius,z);
  outline.lineTo(-x+radius,z);
  outline.quadraticCurveTo(-x,z,-x,z-radius);
  outline.lineTo(-x,-z+radius);
  outline.quadraticCurveTo(-x,-z,-x+radius,-z);
  const points = outline.getPoints(8).slice(0, -1).map(({x,y}) => new Vector3(x,0,y));
  return new TubeGeometry(new CatmullRomCurve3(points, true), 80, .017, 6, true);
}

function Armchair({ x, z, yaw, grain, reference, cushion, arm, welt }: {
  x: number; z: number; yaw: number; grain: CanvasTexture; reference: Texture; cushion: SphereGeometry;
  arm: ReturnType<typeof rolledArm>; welt: TubeGeometry;
}) {
  const shadowUniforms = useMemo(() => {
    // Rotate the direction away from the hearth into the chair's floor plane.
    const dx = x - hearthFlame.x;
    const dz = z - hearthFlame.z;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const awayFromFire = new Vector2(
      (dx * cos - dz * sin) / chairScale[0],
      (dx * sin + dz * cos) / chairScale[2],
    ).normalize();
    return {awayFromFire: {value: awayFromFire}, footCenters: {value: footCenters}};
  }, [x, z, yaw]);

  const leather = (color: string, seat = false) => <meshPhysicalMaterial color={color} bumpMap={grain}
    bumpScale={.030} roughness={.28} specularIntensity={.72} specularColor="#d9833a"
    sheen={.16} sheenColor="#a7592c" sheenRoughness={.56}
    customProgramCacheKey={()=>"classic-leather-shadow-v5-"+(seat?"seat":"body")}
    onBeforeCompile={shader => {
      shader.uniforms.leatherSeat = {value: seat ? 1 : 0};
      shader.uniforms.leatherOuterSide = {value: x>0?1:-1};
      shader.uniforms.leatherReference = {value: reference};
      shader.uniforms.leatherFire = {value: hearthFlame};
      const coordinates = "varying vec3 leatherPoint;\nvarying vec3 leatherWorld;\nvarying vec3 leatherObjectNormal;\n";
      shader.vertexShader = coordinates + shader.vertexShader.replace(
        "#include <begin_vertex>", `#include <begin_vertex>
          leatherPoint = position;
          leatherObjectNormal = normal;
          leatherWorld = (modelMatrix * vec4(position, 1.)).xyz;
        `);
      shader.fragmentShader = coordinates + `
        uniform float leatherSeat,leatherOuterSide;
        uniform sampler2D leatherReference;
        uniform vec3 leatherFire;
        float photographedGrain(vec2 p) {
          vec2 uv = abs(fract(p * .31 + .19) * 2. - 1.);
          // A leather-only patch from the back cushion in the Royal Classic photograph.
          vec3 leather = texture2D(leatherReference, mix(vec2(.060,.603), vec2(.135,.666), uv)).rgb;
          return dot(leather, vec3(.299,.587,.114));
        }
      ` + shader.fragmentShader.replace(
        "#include <opaque_fragment>", `
          float upper = smoothstep(-.40, .40, leatherPoint.y);
          float folds = sin(leatherPoint.x * 9. + leatherPoint.y * 3. + sin(leatherPoint.z * 7.));
          float marbling = sin(leatherPoint.z * 12. + leatherPoint.x * 6. + sin(leatherPoint.y * 8.));
          vec3 grainWeights = pow(abs(normalize(leatherObjectNormal)), vec3(3.));
          grainWeights /= dot(grainWeights, vec3(1.));
          float actualGrain = dot(grainWeights, vec3(
            photographedGrain(leatherPoint.zy), photographedGrain(leatherPoint.xz),
            photographedGrain(leatherPoint.xy)));
          float grainTone = .77 + .44 * smoothstep(.015,.105,actualGrain) + .040 * folds + .026 * marbling;
          // Contact shadows where the cushion meets the back, arms and apron.
          float seatEdge = smoothstep(.83, 1.24, abs(leatherPoint.x));
          float seatRear = 1. - smoothstep(-1.22, -.45, leatherPoint.z);
          float seatUnderside = 1. - smoothstep(-.25, -.065, leatherPoint.y);
          float seatContact = max(seatEdge * .85, max(seatRear, seatUnderside));
          // Shade the outer half of each seat, away from the hearth.
          // The softly curved penumbra follows the upholstered cushion.
          float outerSeat=smoothstep(.02,1.10,leatherPoint.x*leatherOuterSide);
          float rearShade=.76+.24*smoothstep(-.30,1.05,leatherPoint.z);
          float contact = mix(1., (1. - .94 * seatContact)*(1.-.49*outerSeat*rearShade), leatherSeat);

          vec3 n = inverseTransformDirection(normal, viewMatrix);
          vec3 eye = normalize(cameraPosition - leatherWorld);
          vec3 toFire = leatherFire - leatherWorld;
          vec3 fire = normalize(toFire);
          vec3 hearthBounce = normalize(leatherFire + vec3(0., 2.45, 3.25) - leatherWorld);
          float fireFalloff = 1. / (1. + .018 * dot(toFire, toFire));
          float fireFacing = max(dot(n, fire), 0.);
          float flameGlint = pow(max(dot(n, normalize(fire + eye)), 0.), 22.)
            * smoothstep(.02, .44, fireFacing);
          float warmGlint = pow(max(dot(n, normalize(hearthBounce + eye)), 0.), 12.)
            * smoothstep(0., .6, dot(n, hearthBounce));
          float rim = pow(1. - clamp(dot(n, eye), 0., 1.), 2.4);
          float edgeWarmth = rim * smoothstep(-.15, .55, max(n.y, dot(n, hearthBounce)));
          outgoingLight *= contact * grainTone * mix(vec3(.39,.30,.24), vec3(.96,.85,.73), upper);
          outgoingLight += contact * grainTone * (
            fireFalloff * (vec3(.55,.146,.020) * flameGlint +
              vec3(.061,.014,.002) * fireFacing) +
            vec3(.285,.074,.012) * warmGlint +
            vec3(.090,.022,.004) * edgeWarmth);
          #include <opaque_fragment>
        `);
    }} />;
  const trim = <meshStandardMaterial color="#58351e" roughness={.72}/>;
  return (
    <group name="Royal Classic armchair" position={[x, -3.2, z]} rotation={[0, yaw, 0]} scale={chairScale}>
      <mesh position={[0, .014, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={()=>{}}>
        <planeGeometry args={[6.4, 6.4]} />
        <shaderMaterial transparent depthWrite={false} uniforms={shadowUniforms}
          vertexShader={`
            varying vec2 floorPoint;
            void main() {
              floorPoint = vec2(position.x, -position.y);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`}
          fragmentShader={`
            uniform vec2 footCenters, awayFromFire;
            varying vec2 floorPoint;
            void main() {
              float footDistance = length(abs(floorPoint) - footCenters);
              float contact = .94 * (1. - smoothstep(.11, .38, footDistance));
              float base = .74 * (1. - smoothstep(.61, 1.41, length(floorPoint / vec2(1.70, 1.53))));
              vec2 castPoint = floorPoint - .48 * awayFromFire;
              vec2 across = vec2(-awayFromFire.y, awayFromFire.x);
              vec2 castShape = vec2(dot(castPoint, awayFromFire) / 2.02, dot(castPoint, across) / 1.46);
              float castShadow = .43 * (1. - smoothstep(.52, 1.23, length(castShape)));
              float opacity = 1. - (1. - contact) * (1. - base) * (1. - castShadow);
              gl_FragColor = vec4(0., 0., 0., opacity);
            }`} />
      </mesh>
      <RoundedBox args={[3.49,.67,3.24]} radius={.19} position={[0,.71,.005]}>{leather("#3e2315")}</RoundedBox>
      <mesh geometry={welt} scale={[1.40,1,1.22]} position={[0,.438,.005]}>{trim}</mesh>
      <group position={[0,2.25,-1.33]} rotation={[-.22,0,0]}>
        <RoundedBox args={[3.26,2.64,.62]} radius={.25}>{leather("#392116")}</RoundedBox>
        <mesh geometry={cushion} scale={[1.49,1.11,.214]} position={[0,.09,.26]}>{trim}</mesh>
        <mesh geometry={cushion} scale={[1.47,1.10,.273]} position={[0,.10,.282]}>{leather("#3e2318")}</mesh>
      </group>
      <RoundedBox args={[2.53,.52,2.65]} radius={.14} position={[0,1.22,.20]}>{leather("#48291b", true)}</RoundedBox>
      <mesh geometry={welt} position={[0,1.077,.20]}>{trim}</mesh>
      {[-1, 1].map(side => (
        <group key={side} position={[armOffset * side, 0, 0]} scale={[side,1,1]}>
          <mesh geometry={arm.shell}>{leather("#402519")}</mesh>
          <mesh geometry={arm.nose}>{leather("#46281a")}</mesh>
          <mesh geometry={arm.cord}>{trim}</mesh>
          {[-footDepth, footDepth].map(foot => (
            <mesh key={foot} position={[-footInset,0,foot]}>
              <latheGeometry args={[footProfile,24]} />
              <meshPhysicalMaterial color="#2a130c" roughness={.38} clearcoat={.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export default function ClassicArmchairs({reference}: {reference: Texture}) {
  const grain = useMemo(leatherGrain, []);
  const cushion = useMemo(cushionGeometry, []);
  const arm = useMemo(rolledArm, []);
  const welt = useMemo(() => cushionWelt(2.50, 2.64, .19), []);
  useEffect(() => () => {
    arm.shell.dispose();
    arm.cord.dispose();
    arm.nose.dispose();
    welt.dispose();
    grain.dispose();
    cushion.dispose();
  }, [grain, cushion, arm, welt]);
  return (
    <>
      <Armchair x={-9.20} z={-13.05} yaw={.36} grain={grain} reference={reference} cushion={cushion} arm={arm} welt={welt} />
      <Armchair x={9.20} z={-13.05} yaw={-.36} grain={grain} reference={reference} cushion={cushion} arm={arm} welt={welt} />
      <pointLight position={[0,1.15,-9.5]} color="#ff9b50" intensity={62} distance={16} decay={2} />
    </>
  );
}
