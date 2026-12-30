"use client";
import "./royal-library.css";
import ArabicRoom,{ArabicSquare} from "./ArabicRoom";
import Terrace, {LowTableBase} from "./Terrace";
import {usePanorama} from "./Panorama";
import FutureRoom, { Contact, GlassFinish, CityReflection } from "./FutureRoom";
import YinYangRoom, {YinSquare,yinWindowGlaze} from "./YinYangRoom";
import CosmicRoom, { CosmicReflection, CosmicSquare, cosmicPieceMaterial, cosmicPieceReflectionLayer } from "./CosmicRoom";
import MatchMenu, { useMatch, GameModeSettings, isThreeMode, type GameMode } from "./MatchMenu";
import { ThreeChess, type ThreeCell } from "./ThreeChess";
import { threeCells, hexVertex, THREE_BOARD_RADIUS, THREE_FRAME_RADIUS, THREE_CAMERA_SCALE, THREE_FRAME_DROP, pointInCell, type PointXZ } from "./ThreeBoardLayout";
import ChessArenaMenu from "./ChessArenaMenu";
import {resolveGameColor,type ColorChoice} from "./GameModes";
import InstallPwa from "./InstallPwa";
import ArenaClocks from "./ArenaClocks";
import ArenaResult from "./ArenaResult";
import StandardTacticalBoard from "./StandardTacticalBoard";
import {checkmateSummary,threeResultSummary} from "./GameResult";
import {latestOpponentMove,type HistoricalMove} from "./MatchPersistence";
import {useArenaChrome} from "./ArenaChrome";

import ClassicStudy, {classicHearth} from "./ClassicStudy";


import RoyalArchitecture3D from "./RoyalArchitecture3D";

import { Color as ChessBackdropColor } from "three";

import * as React from "react";



import { useLoader, useThree } from "@react-three/fiber";

/* Fundalul vechi dezactivat */

import * as THREE from "three";
import { Suspense, useMemo } from "react";
import { useGLTF } from "@react-three/drei";

import { royalZen } from "./styles/royalZen";

import { useState } from "react";
import { Chess } from "chess.js";
import { Canvas } from "@react-three/fiber";
import {useArenaMoveSound} from "./ArenaMoveSound";
import BoardCamera,{BoardZoomContext,clampBoardPan,MAX_BOARD_ZOOM,type BoardPan} from "./BoardCamera";
import {fingerGeometry,classifyBoardGesture,zoomForPinch,type BoardGestureMode} from "./BoardGesture";
import {pickBoardSquare} from "./BoardPicking";
import {standardBoardScale,zenCameraScale,classicBoardScale,roundTableFrameDrop} from "./RoundTable";
import { Text, RoundedBox } from "@react-three/drei";
import { useFrame as useRoomFrame } from "@react-three/fiber";

type Square = import("chess.js").Square;

// Unlit selection overlay remains clearly visible in every room and on mobile.
const SELECTION_VIOLET="#a05aff";
const SELECTION_OPACITY=.62;
const LAST_MOVE_AMBER="#efb74f";

const names: Record<string, string> = {
p: "P", r: "R", n: "N", b: "B", q: "Q", k: "K"
};






const CHESS_MODELS: Record<string, string> = {
  k: "01_king",
  q: "03_queen",
  b: "05_bishop",
  n: "07_knight",
  r: "09_rook",
  p: "11_pawn",
};

const pieceBaseY = .09;

// Cache the real geometric edge field once per source model. Derive a
// smoothed curvature estimate from neighboring positions and normals.
// This is an extra vertex attribute, never a mesh edit or painted pattern.
const sculptedEdgeCache=new WeakMap<THREE.BufferGeometry,THREE.BufferGeometry>();
function geometryWithSculptedEdges(source:THREE.BufferGeometry){
  const cached=sculptedEdgeCache.get(source);
  if(cached)return cached;
  const geometry=source.clone();
  const p=source.getAttribute("position"),n=source.getAttribute("normal"),idx=source.index;
  const count=p.count, sum=new Float32Array(count), weight=new Float32Array(count), peak=new Float32Array(count);
  source.computeBoundingBox();
  const extent=Math.max(.001,source.boundingBox!.getSize(new THREE.Vector3()).y);
  const smooth=(a:number,b:number,x:number)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const edge=(i:number,j:number)=>{
    const dx=p.getX(j)-p.getX(i),dy=p.getY(j)-p.getY(i),dz=p.getZ(j)-p.getZ(i);
    const ds=dx*dx+dy*dy+dz*dz;
    if(ds<1e-10)return;
    const nx=n.getX(j)-n.getX(i),ny=n.getY(j)-n.getY(i),nz=n.getZ(j)-n.getZ(i);
    const turn=Math.sqrt(nx*nx+ny*ny+nz*nz);
    const curvature=(dx*nx+dy*ny+dz*nz)/ds*extent;
    const measured=smooth(7,38,Math.abs(curvature))*smooth(.08,.46,turn)*(curvature>=0?1:.52);
    // Average neighboring directions to avoid single-triangle scan noise.
    const w=Math.min(1,Math.sqrt(ds)/(.014*extent));
    sum[i]+=measured*w;sum[j]+=measured*w;weight[i]+=w;weight[j]+=w;
    peak[i]=Math.max(peak[i],measured);peak[j]=Math.max(peak[j],measured);
  };
  if(n){
    for(let k=0;k+2<(idx?.count??count);k+=3){
      const i=idx?idx.getX(k):k,j=idx?idx.getX(k+1):k+1,l=idx?idx.getX(k+2):k+2;
      edge(i,j);edge(j,l);edge(l,i);
    }
  }
  let values=new Float32Array(count);
  for(let i=0;i<count;i++)values[i]=.74*sum[i]/Math.max(.001,weight[i])+.26*peak[i];
  // Smooth the lighting mask over immediate mesh neighbors, not the mesh.
  // This removes isolated photogrammetry speckles while keeping every
  // continuous bevel in its real position and angle.
  for(let pass=0;pass<2;pass++){
    const accum=new Float32Array(count),degree=new Float32Array(count);
    const add=(i:number,j:number)=>{accum[i]+=values[j];accum[j]+=values[i];degree[i]++;degree[j]++;};
    for(let k=0;k+2<(idx?.count??count);k+=3){
      const i=idx?idx.getX(k):k,j=idx?idx.getX(k+1):k+1,l=idx?idx.getX(k+2):k+2;
      add(i,j);add(j,l);add(l,i);
    }
    const next=new Float32Array(count);
    for(let i=0;i<count;i++)next[i]=degree[i]>.0?.56*values[i]+.44*accum[i]/degree[i]:values[i];
    values=next;
  }
  geometry.setAttribute("sculptedEdge",new THREE.BufferAttribute(values,1));
  sculptedEdgeCache.set(source,geometry);
  return geometry;
}

function PremiumModel({ url, zen = false, classic = false, crystal = false, cosmic = false, yin = false, arabic = false, nonPawn = false, third = false }: { url: string; zen?:boolean; classic?: boolean; crystal?: boolean; cosmic?:boolean; yin?:boolean; arabic?:boolean; nonPawn?:boolean; third?:boolean }) {
  const pawn=url.includes("_pawn_");
  const city=React.useContext(CityReflection);
  const planet=React.useContext(CosmicReflection);
  const gardenMaps=React.useContext(ZenMaps);
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.material = Array.isArray(object.material)
          ? object.material.map((m) => m.clone())
          : object.material.clone();
        if(third){
          // The third army is warm Zen walnut, or pewter in the
          // intentionally monochrome Yin & Yang room. It uses the same
          // sculpted model and room lighting, not a reskinned pawn.
          object.material = new THREE.MeshPhysicalMaterial({
            color:yin?"#777777":pawn?"#59321c":"#754729",
            roughness:pawn?.22:.11,metalness:pawn?.20:.37,clearcoat:pawn?.58:1,clearcoatRoughness:.065,
          });
          object.castShadow=true;object.receiveShadow=true;
          const panorama=crystal?city:cosmic?planet:zen?gardenMaps?.[0]:null;
          const mat=object.material as THREE.MeshPhysicalMaterial;
          mat.customProgramCacheKey=()=> "third-"+(yin?"pewter":crystal?"city-walnut":cosmic?"cosmic-walnut":zen?"garden-walnut":"hearth-walnut")+(pawn?"-pawn":"-rank");
          mat.onBeforeCompile=shader=>{
            if(panorama)shader.uniforms.thirdPanorama={value:panorama};
            shader.fragmentShader=(panorama?"uniform sampler2D thirdPanorama;\n":"")+shader.fragmentShader.replace("#include <opaque_fragment>",`
              vec3 eThird=normalize(vViewPosition), nThird=normalize(normal);
              vec3 rThird=inverseTransformDirection(reflect(-eThird,nThird),viewMatrix);
              float rimThird=pow(1.-clamp(dot(nThird,eThird),0.,1.),2.);
              ${panorama?`
                vec3 reflectedRoom=texture2D(thirdPanorama,vec2(fract(.49+atan(rThird.x,-rThird.z)/6.2831853),clamp(.50+.49*rThird.y,.005,.995))).rgb;
                outgoingLight+=reflectedRoom*vec3(.24,.13,.065)*(.23+.64*rimThird);
              `:""}
              outgoingLight+=${yin?"vec3(.42)":"vec3(.59,.30,.13)"}*rimThird*${pawn?".19":".40"};
              #include <opaque_fragment>
            `);
          };
          return;
        }
        if(arabic){
          const dark=url.includes("_dark");
          object.material=new THREE.MeshPhysicalMaterial({color:dark?"#20130e":pawn?"#d0b58a":"#d6bc93",roughness:pawn?.22:dark?.10:.17,metalness:dark?.26:.04,clearcoat:pawn?.53:dark?.98:.84,clearcoatRoughness:pawn?.075:dark?.047:.065,envMapIntensity:dark?1.65:.98});
          object.material.customProgramCacheKey=()=>dark?"arabic-ebony-sky-gold-v9":pawn?"arabic-ivory-pawn-warm-v9":"arabic-ivory-warm-v9";
          if(pawn&&!dark){
            // A single soft shaded flank follows the physical room light, not
            // a painted stripe or a blanket darkening of the ivory pawn.
            object.material.onBeforeCompile=shader=>{
              shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
                vec3 arabicPawnWorldN=inverseTransformDirection(normalize(normal),viewMatrix);
                float arabicPawnFacing=max(0.,dot(normalize(normal),normalize(vViewPosition)));
                float arabicPawnShade=smoothstep(.15,.82,-arabicPawnWorldN.x)*(1.-smoothstep(.28,.92,arabicPawnFacing));
                outgoingLight*=mix(1.,.47,arabicPawnShade);
                #include <opaque_fragment>
              `);
            };
          }
          object.castShadow=true;object.receiveShadow=true;return;
        }
        if (classic) {
            object.material = new THREE.MeshPhysicalMaterial({
              color: url.includes("light") ? (pawn?"#b48046":"#caa46d") : "#100b08", roughness: pawn?.17:.048, clearcoat: pawn?.60:1, clearcoatRoughness:pawn?.12:.025, metalness:.23
            });
            const pale = url.includes("light");
            object.material.customProgramCacheKey = () => "classic-hearth-v3-"+(pale?"white":"black")+(pawn?"-pawn":"-rank");
            object.material.onBeforeCompile = (shader:any) => {
              {
                shader.vertexShader="varying vec3 classicPieceWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nclassicPieceWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
                shader.fragmentShader="varying vec3 classicPieceWorld;\n"+shader.fragmentShader;
              }
              shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
                float facing = max(dot(normal,normalize(vViewPosition)),0.);
                vec3 r = reflect(-normalize(vViewPosition),normal);
                float softbox=pow(max(0.,dot(r,normalize(vec3(-.72,.38,.55)))),26.);
                float strip=exp(-pow(abs(r.x-.66)*15.,2.))*smoothstep(-.4,.4,r.z);
                outgoingLight += vec3(1.,.69,.36)*(1.02*softbox+.46*strip)*${pawn?".30":".72"};
                ${pale ? "outgoingLight *= .15+.85*smoothstep(.08,.57,facing);" : "outgoingLight*=.79;"}

                  // World-space warm reflections from the recessed fire and
                  // the illuminated floor/table, not a generic white sheen.
                  vec3 fireWorld=vec3(0.,-1.10,-14.95);
                  vec3 hearthRay=inverseTransformDirection(r,viewMatrix);
                  vec3 hearthN=inverseTransformDirection(normal,viewMatrix);
                  vec3 toFire=normalize(fireWorld-classicPieceWorld);
                  vec3 toMantle=normalize(vec3(0.,.75,-14.1)-classicPieceWorld);
                  vec3 toBounce=normalize(vec3(0.,-1.0,1.2)-classicPieceWorld);
                  vec3 toOak=normalize(vec3(-2.2,2.1,6.6)-classicPieceWorld);
                  float flame=pow(max(0.,dot(hearthRay,toFire)),16.);
                  float mantelGlow=pow(max(0.,dot(hearthRay,toMantle)),23.);
                  float warmBounce=pow(max(0.,dot(hearthRay,toBounce)),13.);
                  float wallGlow=pow(max(0.,dot(hearthRay,toOak)),35.);
                  float fireEdge=pow(1.-clamp(facing,0.,1.),2.6)*smoothstep(-.12,.60,dot(hearthN,toFire));
                  float fireStrength=${pawn?".13":pale?".28":".60"};
                  outgoingLight+=vec3(.98,.205,.018)*fireStrength*(flame*1.14+mantelGlow*.52+warmBounce*.77+fireEdge*.28);
                  outgoingLight+=vec3(.91,.40,.12)*wallGlow*.32*fireStrength;
                #include <opaque_fragment>
              `);
            };
          }
          if(yin){
            const dark=url.includes("_dark");
            object.material=new THREE.MeshPhysicalMaterial({
              color:dark?(pawn?"#111111":"#070707"):(pawn?"#e9edf0":"#f2f2f2"),metalness:pawn?.06:dark?.36:.15,
              roughness:pawn?(dark?.28:.19):.095,clearcoat:pawn?(dark?.26:.67):1,clearcoatRoughness:pawn?.20:.045
            });
            if(pawn){
              const pawnMat=object.material as THREE.MeshPhysicalMaterial;
              pawnMat.customProgramCacheKey=()=>dark?"yin-pawn-shaded-black":"yin-pawn-window-white";
              pawnMat.onBeforeCompile=shader=>{
                shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
                  vec3 yinPawnN=inverseTransformDirection(normal,viewMatrix);
                  float upper=smoothstep(-.40,.73,yinPawnN.y);
                  ${dark ? "outgoingLight*=(.58+.42*upper)*.833333;" : `
                    float away=smoothstep(-.28,.78,yinPawnN.x-.46*yinPawnN.y);
                    outgoingLight*=mix(1.,.34,away)*mix(.83,1.,upper);
                  `}
                  #include <opaque_fragment>
                `);
              };
            }
          }
          object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    const bounds = new THREE.Box3().setFromObject(copy);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    if (url.includes("_pawn_")) {
      // 10% narrower pedestal only. Smoothly return to the original silhouette
      // above the lower third; never modify height, head, neck, or the source GLB.
      copy.updateMatrixWorld(true);
      const h = Math.max(.001,size.y);
      copy.traverse(obj => {
        if (!(obj instanceof THREE.Mesh)) return;
        const geometry=obj.geometry.clone();
        const position=geometry.getAttribute("position");
        const normals=geometry.getAttribute("normal");
        const toModel=obj.matrixWorld.clone();
        const toLocal=toModel.clone().invert();
        const normalToModel=new THREE.Matrix3().getNormalMatrix(toModel);
        const normalToLocal=new THREE.Matrix3().setFromMatrix4(toModel).transpose();
        const v=new THREE.Vector3(),n=new THREE.Vector3();
        for (let i=0;i<position.count;i++) {
          v.fromBufferAttribute(position,i).applyMatrix4(toModel);
          const rel=(v.y-bounds.min.y)/h;
          if (rel>=.38) continue;
          const t=THREE.MathUtils.clamp((rel-.19)/.19,0,1);
          const f=.90+.10*t*t*(3-2*t);
          const derivative=.10*6*t*(1-t)/(.19*h);
          const dx=v.x-center.x,dz=v.z-center.z;
          if (normals) {
            n.fromBufferAttribute(normals,i).applyMatrix3(normalToModel).normalize();
            // Inverse transpose of the local narrowing deformation.
            n.set(n.x/f,n.y-derivative*(dx*n.x+dz*n.z)/f,n.z/f)
              .applyMatrix3(normalToLocal).normalize();
            normals.setXYZ(i,n.x,n.y,n.z);
          }
          v.x=center.x+dx*f; v.z=center.z+dz*f;
          v.applyMatrix4(toLocal);
          position.setXYZ(i,v.x,v.y,v.z);
        }
        position.needsUpdate=true;
        if (normals) normals.needsUpdate=true;
        geometry.computeBoundingBox();geometry.computeBoundingSphere();
        obj.geometry=geometry;
      });
    }
    const scale = 0.85 / Math.max(size.x, size.z, 0.001);
    copy.position.set(-center.x, -bounds.min.y, -center.z);
    const holder = new THREE.Group();
    if (!third && (crystal || zen || cosmic)) {
      copy.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if(cosmic && planet){
            obj.material=cosmicPieceMaterial(url.includes("_dark"),planet,!pawn);
            obj.layers.enable(cosmicPieceReflectionLayer);
            return;
          }
          if (crystal) {
            const dark=url.includes("_dark");
            obj.material=new THREE.MeshPhysicalMaterial({
              color: dark ? (nonPawn ? "#04080f" : "#071019") : (nonPawn ? "#f5f7fb" : "#d2dfe9"),
              roughness: nonPawn ? .095 : .25,
              metalness: nonPawn ? (dark ? .48 : .45) : (dark ? .37 : .16),
              clearcoat: nonPawn ? 1 : .55,
              clearcoatRoughness: nonPawn ? .04 : .16,
              envMapIntensity: dark ? 1.12 : .9,
            });
            if (nonPawn && city) {
              // Royal Futuristic: polished black metal, cobalt reflections and silver-white metal.
              obj.material.roughness = .067;
              if (!dark) obj.material.metalness = .27;
              obj.material.clearcoatRoughness = .026;
              obj.material.onBeforeCompile = shader => {
                shader.uniforms.pieceCityMap = {value:city};
                shader.uniforms.pieceTopRange = {
                  value: new THREE.Vector2(pieceBaseY, size.y * scale * .836 * standardBoardScale)
                };
                shader.vertexShader = "varying float pieceWorldY;\n" + shader.vertexShader.replace(
                  "#include <project_vertex>",
                  "#include <project_vertex>\npieceWorldY=(modelMatrix*vec4(transformed,1.)).y;"
                );
                shader.fragmentShader = "uniform sampler2D pieceCityMap; uniform vec2 pieceTopRange; varying float pieceWorldY;\n"
                  + shader.fragmentShader.replace("#include <opaque_fragment>", `
                  vec3 eye = normalize(vViewPosition);
                  vec3 r = normalize(reflect(-eye, normal));
                  vec3 ray = inverseTransformDirection(r, viewMatrix);
                  vec2 cityUV = vec2(.46+atan(ray.x,-ray.z)/6.2831853,
                    clamp(.41+1.12*(ray.y-.345),.34,.94));
                  vec3 cityLight = texture2D(pieceCityMap, cityUV).rgb;
                  float windows = smoothstep(.022,.52,dot(cityLight,vec3(.2126,.7152,.0722)));
                  float heightOnPiece = clamp((pieceWorldY-pieceTopRange.x)/max(.001,pieceTopRange.y),0.,1.);
                  float crown = smoothstep(.65,.87,heightOnPiece);
                  float base = 1.-smoothstep(.20,.35,heightOnPiece);
                  float viewFacing = clamp(dot(normal,eye),0.,1.);
                  float frontWindow = exp(-pow((r.x+.32)*4.7,2.))
                    * smoothstep(.04,.65,r.z) * exp(-pow((r.y-.13)*1.45,2.));
                  float sideWindow = exp(-pow((r.x-.54)*6.0,2.))
                    * smoothstep(.08,.58,r.z) * exp(-pow((r.y-.30)*1.8,2.));
                  float crownWindow = crown * exp(-pow((r.y-.91)*7.,2.))
                    * exp(-pow((r.x+.14)*2.6,2.));
                  float lowerWindow = base * exp(-pow((r.y+.34)*5.5,2.))
                    * smoothstep(.12,.78,r.z);
                  float skyline = (.56+.44*windows);
                  float body = smoothstep(.19,.35,heightOnPiece)*(1.-smoothstep(.86,.99,heightOnPiece));
                  float bodyWindow=exp(-pow((normal.x+.28)/.285,2.))*smoothstep(.14,.46,viewFacing);
                  float bodySecond=exp(-pow((normal.x-.57)/.105,2.))*smoothstep(.08,.38,viewFacing);
                  vec3 worldN=inverseTransformDirection(normal,viewMatrix);
                  float cap=crown*smoothstep(.22,.80,worldN.y)*(.37+.63*exp(-pow((normal.x+.12)/.5,2.)));
                  float lip=crown*exp(-pow((heightOnPiece-.90)/.055,2.))*smoothstep(.20,.72,viewFacing);
                  float blueBand = (frontWindow*.76+sideWindow*.49+crownWindow*.18+lowerWindow*.18
                    +body*(1.00*bodyWindow+.36*bodySecond)+cap*.60+lip*.38)*skyline;
                  float whiteStrip = exp(-pow((r.x+.50)*25.,2.))*smoothstep(.16,.60,r.z);
                  float whiteStripRight = exp(-pow((r.x-.72)*24.,2.))*smoothstep(.02,.48,r.z);
                  float whiteTop = crown*exp(-pow((r.y-.965)*22.,2.));
                  float whiteBase = base*exp(-pow((r.y+.48)*22.,2.))*smoothstep(.1,.60,r.z);
                  float whiteEdge = pow(1.-viewFacing,7.)*(.30+.7*windows);
                  float glossLip=exp(-pow((normal.x+.46)/.075,2.))*smoothstep(.05,.46,viewFacing);
                  float sparkle = whiteStrip*.65+whiteStripRight*.47+whiteTop*.29+whiteBase*.55+whiteEdge*.12
                    +body*glossLip*.41;
                  ${dark ? `
                    outgoingLight *= .39;
                    outgoingLight += vec3(.005,.112,.62)*blueBand;
                    float kick=exp(-pow((heightOnPiece-.28)/.075,2.))*exp(-pow((normal.x+.17)/.23,2.))*smoothstep(.15,.58,viewFacing);
                    outgoingLight += vec3(.89,.97,1.)*(sparkle*.66+kick*.19);
                  ` : `
                    float shaft=smoothstep(.15,.26,heightOnPiece);
                    float centerBlue=exp(-pow((normal.x+.13)/.24,2.))*smoothstep(.09,.46,viewFacing);
                    float silverLeft=exp(-pow((normal.x+.48)/.12,2.))*smoothstep(.03,.42,viewFacing);
                    float silverRight=exp(-pow((normal.x-.37)/.15,2.))*smoothstep(.08,.47,viewFacing);
                    float topSilver=crown*smoothstep(.25,.78,worldN.y);
                    vec3 chrome=vec3(.020,.025,.033)+vec3(.055,.058,.062)*viewFacing;
                    chrome+=vec3(.028,.22,.59)*(centerBlue*1.04+blueBand*.27);
                    chrome+=vec3(.72,.80,.88)*(silverLeft*.82+silverRight*.79+topSilver*.65+whiteEdge*.60);
                    chrome+=cityLight*vec3(.13,.11,.08)*windows;
                    outgoingLight=mix(outgoingLight*.90,chrome,shaft);
                    outgoingLight+=vec3(.91,.97,1.)*(sparkle*.82+.04*viewFacing);
                  `}
                  #include <opaque_fragment>
                `);
              };
              obj.material.customProgramCacheKey = () => dark ? "futuristic-cobalt-window-v9" : "futuristic-silver-window-v9";
            } else if (city) {
              obj.material.onBeforeCompile=shader=>{
                shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
                  vec3 eye=normalize(vViewPosition);
                  vec3 r=reflect(-eye,normal);
                  float pane=exp(-pow((r.x+.46)*9.,2.))*smoothstep(.0,.68,r.z);
                  float cap=pow(max(0.,dot(r,normalize(vec3(-.31,.72,.62)))),44.);
                  float rim=exp(-pow((normal.x+.74)*7.,2.))*smoothstep(.09,.48,dot(normal,eye));
                  ${dark ? `outgoingLight+=vec3(.010,.09,.43)*(pane*.14+rim*.07)+vec3(.81,.94,1.)*cap*.18;` : `outgoingLight+=vec3(.87,.95,1.)*(pane*.10+cap*.14)+vec3(.10,.24,.45)*rim*.06;`}
                  #include <opaque_fragment>
                `);
              };
              obj.material.customProgramCacheKey=()=>dark?"futuristic-pawn-black-window":"futuristic-pawn-white-window";
            }
            return;
          }
          obj.material = new THREE.MeshPhysicalMaterial({
            color: zen ? (url.includes("_dark") ? "#12141b" : (pawn?"#c6af8e":"#e0cba9")) : url.includes("_dark") ? "#000000" : "#e6f4ff",
            transmission: zen ? 0 : url.includes("_dark") ? .12 : .68, thickness: zen ? 0 : .42, metalness: zen ? .29 : .06, ior: zen ? 1.65 : 1.68, specularIntensity: 1,
            roughness: zen ? (pawn?.24:.085) : .006,
            clearcoat: pawn?.56:1,
            clearcoatRoughness: zen ? (pawn?.15:.033) : .008,
            envMapIntensity: zen ? .65 : 4.8
          });
          const dark=url.includes("_dark");
          if (zen && gardenMaps) {
            obj.material.customProgramCacheKey=()=>"zen-piece-shadow-v6-"+(dark?"ink":"ivory")+(pawn?"-pawn":"-rank");
            obj.material.onBeforeCompile=(shader:THREE.WebGLProgramParametersWithUniforms)=>reflectGarden(shader,gardenMaps,true,!dark,pawn);
            return;
          }
          obj.material.customProgramCacheKey=()=>dark?"sapphire":"pearl";
          obj.material.onBeforeCompile=(shader:THREE.WebGLProgramParametersWithUniforms)=>{
            shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
              vec3 reflection=reflect(-normalize(vViewPosition),normal);
              float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
              float panel=abs(reflection.x+.18*reflection.y);
              float strip=exp(-pow(abs(panel-.61)*26.,2.));
              float sparkle=exp(-pow(abs(reflection.y-.74)*25.,2.));
              float black=smoothstep(.03,.13,abs(reflection.y+.2));
              outgoingLight*=mix(.12,1.,black)*(1.-rim*.66);
              outgoingLight*=${dark?"0.012":"1."};
              outgoingLight+=vec3(.82,.93,1.)*(5.2*strip+sparkle*2.7)
                +${dark?"vec3(.052,.057,.068)":"vec3(.52,.73,.92)"}*rim*1.35;
              #include <opaque_fragment>
            `);
          };
        }
      });
    }
    // Geometry-derived highlights. Every non-pawn uses its own real bevels,
    // crown points, recesses, curved mouldings and silhouette. There are no
    // predetermined x/y stripe masks or flat colour panels on the pieces.
    if (!pawn && !third) {
      const black=url.includes("_dark"), horse=url.includes("_knight_"), bishop=url.includes("_bishop_"), rook=url.includes("_rook_");
      const classicProfile=classic&&(horse||rook);
      const tone=arabic?(black?"vec3(.29,.16,.065)":"vec3(.37,.28,.14)"):yin ? (black?"vec3(.31)":"vec3(.45)") : crystal ? (black?"vec3(.008,.20,.63)":"vec3(.065,.30,.64)")
        : classic ? (black?"vec3(.43,.11,.015)":"vec3(.47,.22,.07)")
        : zen ? (black?"vec3(.24,.13,.042)":"vec3(.32,.23,.11)")
        : (black?"vec3(.53,.19,.025)":"vec3(.72,.34,.075)");
      const edge=arabic?(black?"vec3(.76,.52,.24)":"vec3(.99,.88,.68)"):yin ? (black?"vec3(.98)":"vec3(1.)") : crystal ? (black?"vec3(.12,.48,.96)":"vec3(.62,.85,1.)")
        : classic ? (black?"vec3(.92,.33,.06)":"vec3(1.,.66,.25)")
        : zen ? (black?"vec3(.57,.33,.12)":"vec3(.89,.73,.44)")
        : (black?"vec3(1.,.45,.08)":"vec3(1.,.74,.35)");
      const cool=cosmic?"vec3(.10,.34,.76)":tone;
      const roomMap=crystal?city:cosmic?planet:zen?gardenMaps?.[0]:null;
      copy.traverse(obj=>{
        if (!(obj instanceof THREE.Mesh) || !(obj.material instanceof THREE.MeshPhysicalMaterial)) return;
        // Only add one read-only lighting attribute. Positions, indices,
        // normals, UVs and the original shared GLB remain byte-for-byte intact.
        obj.geometry=geometryWithSculptedEdges(obj.geometry);
        const mat=obj.material;
        mat.roughness=Math.max(mat.roughness,classicProfile?.18:horse||bishop?.125:.095);
        mat.clearcoatRoughness=Math.max(mat.clearcoatRoughness,classicProfile?.13:horse||bishop?.085:.045);
        const priorKey=mat.customProgramCacheKey();
        const classicBlackRank=classic&&black;
        if(classicBlackRank)obj.geometry.computeBoundingBox();
        const rankMin=obj.geometry.boundingBox?.min.y??0;
        const rankSpan=Math.max(.0001,(obj.geometry.boundingBox?.max.y??1)-rankMin);
        mat.onBeforeCompile=(shader)=>{
          if(roomMap) shader.uniforms.pieceRoomReflection={value:roomMap};
          shader.vertexShader="attribute float sculptedEdge; varying float pieceCrease;\n"+
            shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\npieceCrease=sculptedEdge;");
          if(classicBlackRank) shader.vertexShader="varying float classicRankHeight;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nclassicRankHeight=clamp((position.y-("+rankMin.toFixed(7)+"))/"+rankSpan.toFixed(7)+",0.,1.);");
          if(zen) shader.vertexShader="varying vec3 zenRankWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nzenRankWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
          shader.fragmentShader=(roomMap?"uniform sampler2D pieceRoomReflection;\n":"")+
            "varying float pieceCrease;\n"+(classicBlackRank?"varying float classicRankHeight;\n":"")+(zen?"varying vec3 zenRankWorld;\n":"")+shader.fragmentShader.replace("#include <opaque_fragment>",`
              {
                vec3 nPiece=normalize(normal), eyePiece=normalize(vViewPosition);
                vec3 rayPiece=reflect(-eyePiece,nPiece);
                vec3 worldRayPiece=inverseTransformDirection(rayPiece,viewMatrix);
                float facingPiece=max(0.,dot(nPiece,eyePiece));
                // Interpolated convexity comes from the actual mesh edges;
                // it catches the 45-degree chamfer, 90-degree shoulder,
                // crown corners, bishop slit and curved rings alike.
                float creasePiece=smoothstep(.065,.34,pieceCrease);
                float silhouettePiece=(1.-smoothstep(.085,.56,facingPiece))
                     *smoothstep(.13,.74,max(abs(nPiece.x),.70*abs(nPiece.y)));
                float edgeCore=(1.-smoothstep(.03,.29,facingPiece))
                     *smoothstep(.22,.80,max(abs(nPiece.x),.70*abs(nPiece.y)));
                float leftKey=pow(max(0.,dot(rayPiece,normalize(vec3(-.69,.44,.60)))),7.);
                float rightKey=pow(max(0.,dot(rayPiece,normalize(vec3(.71,.55,.44)))),11.);
                float upperKey=pow(max(0.,dot(rayPiece,normalize(vec3(-.17,.92,.35)))),8.);
                float sideWeight=mix(.63,1.,smoothstep(.08,.78,-nPiece.x));
                float bevelLight=creasePiece*(.24+.76*max(max(leftKey,rightKey),upperKey));
                // Reflect the panorama in the actual surface normal, not
                // a strip painted over the geometry. Keep it confined to
                // reflective bevels and grazing surfaces.
                ${roomMap?`
                  vec3 roomLight=texture2D(pieceRoomReflection,vec2(fract(.49+atan(worldRayPiece.x,-worldRayPiece.z)/6.2831853),
                    clamp(.50+.49*worldRayPiece.y,.005,.995))).rgb;
                  outgoingLight+=roomLight*(.055+.18*bevelLight)*silhouettePiece;
                  // Restrained real environment gloss, especially on silver,
                  // keeps the sculpted body volumetric, not a flat outline.
                  outgoingLight+=roomLight*${black?".045":".18"}*(.30+.70*max(leftKey,upperKey));
                `:""}
                outgoingLight*=${yin?(black?".75":".80"):black?".90":classic?".87":".96"};
                ${yin&&!black?yinWindowGlaze:""}
                ${zen&&!black?`
                  vec3 ivoryN=inverseTransformDirection(nPiece,viewMatrix);
                  float ivoryKey=smoothstep(-.30,.72,dot(ivoryN,normalize(vec3(-.44,.78,.44))));
                  outgoingLight*=.52+.48*ivoryKey;
                `:""}
                ${(crystal||cosmic)&&!black?`
                  // Retain a white body with dark grazing edges and recesses;
                  // the existing room-color and sculpted-edge reflections follow.
                  float deepEdge=pow(1.-clamp(facingPiece,0.,1.),2.8);
                  vec3 whiteN=inverseTransformDirection(nPiece,viewMatrix);
                  float formShade=.76+.24*smoothstep(-.32,.72,whiteN.y);
                  outgoingLight=mix(outgoingLight*formShade,vec3(.045,.065,.095),deepEdge*.46);
                `:""}
                ${classic&&!black?`outgoingLight*=.76+.24*smoothstep(.03,.78,facingPiece);`:""}
                // Suppress only the right-hand orange highlight near the top
                // of black Classic pieces. Leave white panel and lower gloss.
                float amberSide=${classicBlackRank?"1.-.94*smoothstep(.52,.80,classicRankHeight)*smoothstep(-.05,.34,nPiece.x)":"1."};
                outgoingLight+=${tone}*sideWeight*amberSide*(silhouettePiece*${classicProfile?".32":black?".80":".60"}+bevelLight*${classicProfile?".25":yin?".93":horse||bishop?".45":".74"});
                outgoingLight+=${edge}*sideWeight*amberSide*(edgeCore*${classicProfile?".16":yin?".56":black?".35":".34"}+bevelLight*upperKey*${classicProfile?".12":black?".25":".36"});
                outgoingLight+=${cool}*rightKey*creasePiece*amberSide*${black?".27":".22"};
                ${zen?`
                  vec3 toZenLamp=vec3(7.344,2.16776,-9.556)-zenRankWorld;
                  float zenLampFalloff=1./(1.+.012*dot(toZenLamp,toZenLamp));
                  float warmLamp=pow(max(0.,dot(worldRayPiece,normalize(toZenLamp))),28.);
                  outgoingLight+=vec3(1.,.61,.14)*warmLamp*zenLampFalloff*(.42+.58*creasePiece)*${black?"1.22":".80"};
                `:""}
                // Reflect a narrow, tall white light panel from the viewer's
                // left. Its footprint is evaluated in the real reflected ray
                // so it curves around the sculpted mouldings and changes
                // direction at each bevel rather than painting a straight line.
                vec3 whitePanel=normalize(vec3(-.58,0.,.815));
                vec3 whiteAcross=vec3(whitePanel.z,0.,-whitePanel.x);
                float whiteFacing=dot(rayPiece,whitePanel);
                float whiteWidth=abs(dot(rayPiece,whiteAcross))/max(.20,whiteFacing);
                float whiteLong=(1.-smoothstep(.045,.15,whiteWidth))*smoothstep(.22,.62,whiteFacing)
                  *smoothstep(-.83,-.53,rayPiece.y)*(1.-smoothstep(.69,.90,rayPiece.y));
                float onSide=.30+.70*smoothstep(.18,.66,abs(nPiece.x));
                outgoingLight+=${yin?"vec3(1.)":"vec3(.99,.99,1.)"}*whiteLong*onSide*${classicProfile?(black?".28":".18"):yin?(black?".72":".52"):black?".58":".38"};
                ${arabic?`
                  vec3 arabicSkyDir=normalize(vec3(-.26,.24,-.94));
                  vec3 arabicSkyAcross=normalize(vec3(arabicSkyDir.z,0.,-arabicSkyDir.x));
                  float arabicSkyFacing=dot(worldRayPiece,arabicSkyDir);
                  float arabicSkyWidth=abs(dot(worldRayPiece,arabicSkyAcross))/max(.20,arabicSkyFacing);
                  float arabicSkyBand=(1.-smoothstep(.055,.20,arabicSkyWidth))*smoothstep(.10,.72,arabicSkyFacing)*smoothstep(-.55,-.24,worldRayPiece.y)*(1.-smoothstep(.65,.94,worldRayPiece.y));
                  float arabicGoldCeiling=pow(max(0.,dot(worldRayPiece,normalize(vec3(.23,.94,.18)))),9.);
                  ${black?`
                   outgoingLight+=vec3(.16,.47,1.)*arabicSkyBand*(.72+.35*creasePiece)+vec3(1.,.61,.20)*arabicGoldCeiling*(.54+.52*creasePiece);
                  `:`
                   outgoingLight+=vec3(.40,.74,1.)*arabicSkyBand*(.75+.22*creasePiece);
                   outgoingLight+=vec3(.99,.995,1.)*whiteLong*onSide*.55;
                  `}
                `: ""}
                ${yin&&!black?`
                  float oneWhiteSide=smoothstep(.10,.74,-nPiece.x);
                  float sculptedRim=max(edgeCore,creasePiece*.46)*oneWhiteSide;
                  outgoingLight+=vec3(.98,.995,1.)*(whiteLong*oneWhiteSide*.90+sculptedRim*.68);
                `:""}
                ${zen&&!black?`
                  // Only the downward-reflecting left bevels see the ink-brown
                  // terrace. Ivory faces and the opposite edge remain bright.
                  float floorRay=smoothstep(.08,.72,-worldRayPiece.y);
                  float oneSide=smoothstep(.10,.67,-nPiece.x);
                  float ivoryEdge=max(creasePiece*.85,silhouettePiece);
                  float floorBand=clamp(floorRay*oneSide*ivoryEdge*.54,0.,.48);
                  outgoingLight=mix(outgoingLight,vec3(.135,.076,.039),floorBand);
                  // The opposite grazing bevel picks up the green hedge.
                  // No tint is painted across the ivory face.
                  float gardenDir=.64+.36*smoothstep(-.56,.36,worldRayPiece.y);
                  float gardenSide=smoothstep(.02,.54,nPiece.x);
                  float greenContour=max(creasePiece*.93,(1.-smoothstep(.10,.56,facingPiece))*smoothstep(.12,.62,nPiece.x));
                  float greenRim=clamp(gardenDir*gardenSide*greenContour*1.28,0.,.76);
                  vec3 leafRef=vec3(.10,.38,.035)+roomLight*vec3(.06,.17,.025);
                  vec3 gardenGlaze=outgoingLight*vec3(.16,.67,.085)+leafRef*.36;
                  outgoingLight=mix(outgoingLight,gardenGlaze,greenRim);

                `:""}
              }
              #include <opaque_fragment>
            `);
        };
        mat.customProgramCacheKey=()=>priorKey+(yin?"-yin-neutral-v3-edge-":zen?"-zen-world-lantern-floor-garden-edge-shadow-v9-":"-true-sculpted-white-v4-")+(horse||bishop?"profile":"crown")+(classicProfile?"-classic-single-outline-v1":"")+(classicBlackRank?"-top-single-amber-"+url:"")+(black?"-black":"-white");
      });
    }
    if(arabic&&!pawn){
      // Increase visible back-rank volume only in Royal Arabic. Retain the
      // exact original normalized geometry as an invisible picking proxy:
      // center, base origin and interactive size remain unchanged.
      const pickingProxy=copy.clone(true);
      const pickMaterial=new THREE.MeshBasicMaterial({visible:false});
      pickingProxy.traverse(obj=>{
        if(obj instanceof THREE.Mesh){obj.material=pickMaterial;obj.castShadow=false;obj.receiveShadow=false;}
      });
      copy.traverse(obj=>{if(obj instanceof THREE.Mesh)obj.raycast=()=>{};});
      const visibleRank=new THREE.Group();
      visibleRank.scale.set(1.12,1.12,1.12);
      visibleRank.add(copy);holder.add(pickingProxy,visibleRank);
    }else holder.add(copy);
    holder.scale.setScalar(scale);
    return holder;
  }, [scene, classic, crystal, zen, cosmic, yin, arabic, planet, gardenMaps, nonPawn, city, third]);
  return <primitive object={model} />;
}

function Piece({ type, color, x, z, styleMode = 'classic', sizeMultiplier=1, sectorYaw=0 }: {
  type: string;
  color: string;
  x: number;
  z: number;
 styleMode?: string;sizeMultiplier?:number;sectorYaw?:number;
}) {
  const futuristic = styleMode === "futuristic";
  const cosmic = styleMode === "cosmic";
  const yin = styleMode === "yin";
  const arabic=styleMode==="arabic";
  const glassPieceWidth = .836 * ((futuristic || cosmic || yin || arabic) ? standardBoardScale / classicBoardScale : zenCameraScale);
  // The chosen back-rank width: two 14% increases, followed by an 8% reduction.
  // Keep back-rank world-space height aligned to Futuristic for Zen; pawn scale remains unchanged.
  const widthFactor = type === "p" ? 1 : 1.14 * 1.14 * .92;
  const plainScale = styleMode === "zen" ? .836*standardBoardScale/classicBoardScale : 1;
  const pieceScale: [number, number, number] = futuristic || cosmic || yin || arabic
    ? [glassPieceWidth*widthFactor, .836*standardBoardScale, glassPieceWidth*widthFactor]
    : styleMode === "classic"
      ? [.836*standardBoardScale/classicBoardScale*widthFactor, .836*standardBoardScale, .836*standardBoardScale/(classicBoardScale*((type==="n"||type==="r")?1:.87))*widthFactor]
      : [plainScale*widthFactor, styleMode==="zen"&&type!=="p" ? .836*standardBoardScale/zenCameraScale : plainScale, plainScale*widthFactor];
  // Both colours use the same lateral horse profile in every room.
  const knightYaw = type === "n" ? -Math.PI/2 : 0;
  const base = CHESS_MODELS[type];
  const number = Number(base.slice(0, 2)) + (color === "b" ? 1 : 0);
  const filename = String(number).padStart(2, "0") + base.slice(2);
  const url = "/models/chess/" + filename + "_" +
    (color === "b" ? "dark" : "light") + ".glb";

  return (
    <group position={[x, pieceBaseY, z]} rotation={[0, knightYaw+sectorYaw, 0]}
      scale={pieceScale.map(v=>v*sizeMultiplier) as [number,number,number]} userData={{chessPiece:true}}>
      {(futuristic || cosmic || yin) && <Contact radius={.63} neutral={yin}/>}
      <Suspense fallback={null}>
        <PremiumModel url={url} classic={styleMode==="classic"} zen={styleMode==="zen"} crystal={futuristic} cosmic={cosmic} yin={yin} arabic={arabic} nonPawn={type !== "p"} third={color==="g"} />
      </Suspense>
    </group>
  );
}


// CHESS_ARENA_REAL_3D_MARBLE
function RoyalClassic3DMarble() {
  const texture = useLoader(
    THREE.TextureLoader,
    ""
  );

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.5, 2.5);
  texture.anisotropy = 8;

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.905, 0]}
      receiveShadow
    >
      <planeGeometry args={[28, 28]} />
      <meshStandardMaterial
        map={texture}
        color="#47352C"
        roughness={0.25}
        metalness={0.15}
      />
    </mesh>
  );
}


// ROYAL_CLASSIC_CAMERA_DEPTH_V1
function RoyalClassicCameraDepth() {
  useRoomFrame(({ camera, gl }) => {
    const room = gl.domElement.closest<HTMLElement>(".royal-classic-room");
    if (!room) return;

    const angle = Math.atan2(camera.position.x, camera.position.z);
    const x = Math.max(-6, Math.min(6, -angle * 5));

    room.style.setProperty("--classic-shift", x.toFixed(2) + "%");
  });

  return null;
}

const ZenMaps=React.createContext<THREE.Texture[] | null>(null);
function ZenGarden({children}:{children:React.ReactNode}) {
  usePanorama("/backgrounds/terrace360.png");
  const maps=useLoader(THREE.TextureLoader,["/backgrounds/sakura-orbit.png","/backgrounds/royal-zen-sakura.png"]);
  maps.forEach(map=>map.colorSpace=THREE.SRGBColorSpace);
  return <ZenMaps.Provider value={maps}>{children}</ZenMaps.Provider>;
}

function reflectGarden(shader:THREE.WebGLProgramParametersWithUniforms,maps:THREE.Texture[],piece:boolean,light:boolean,pawn=false){
  shader.uniforms.gardenView={value:maps[0]};
  shader.uniforms.woodView={value:maps[1]};
  shader.vertexShader="varying vec3 zenWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nzenWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
  shader.fragmentShader="varying vec3 zenWorld;uniform sampler2D gardenView, woodView;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 zenRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float zenU=fract(.49+atan(zenRay.x,-zenRay.z)/6.2831853);
    vec3 canopy=texture2D(gardenView,vec2(zenU,clamp(.42+.37*zenRay.y,.02,.98)),2.).rgb;
    vec3 walnut=texture2D(woodView,vec2(.5+zenRay.x*.16,.28+.15*zenRay.z),2.).rgb;
    float lilac=pow(max(0.,cos(zenU*12.566+.85)),12.);
    float pine=pow(max(0.,cos(zenU*12.566-1.15)),10.);
    vec3 tint=canopy*.42+vec3(.13,.048,.29)*lilac+vec3(.016,.16,.058)*pine;
    vec3 reflectedZen=mix(walnut*.13,tint,smoothstep(-.75,.13,zenRay.y));
    float glossZen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight=outgoingLight*${light?"0.85":"0.4"}+reflectedZen*${piece?(pawn?"(.17+.16*glossZen)":"(.49+glossZen)"):"(.34+.4*glossZen)"};
    // Fixed world-space reflection of the warm lantern at the right corner.
    vec3 lantern=vec3(8.3*.8848,(-3.2+5.65)*.8848,-10.8*.8848);
    vec3 toLantern=lantern-zenWorld;
    float lampFalloff=1./(1.+.012*dot(toLantern,toLantern));
    float lampSpec=pow(max(0.,dot(zenRay,normalize(toLantern))),${pawn?"22.":piece?"34.":"17."});
    outgoingLight+=vec3(1.,.62,.16)*lampSpec*lampFalloff*${pawn?".14":piece?".84":".42"};
    ${piece&&light&&pawn?`
      vec3 pawnN=inverseTransformDirection(normal,viewMatrix);
      outgoingLight*=.56+.44*smoothstep(-.35,.72,dot(pawnN,normalize(vec3(-.44,.78,.44))));
      float pawnFloorRim=smoothstep(.15,.80,-zenRay.y)*smoothstep(.25,.78,-normal.x)*glossZen;
      outgoingLight=mix(outgoingLight,vec3(.135,.076,.039),pawnFloorRim*.20);
    `:""}
    #include <opaque_fragment>
  `);
}

function ZenSquare({light}:{light:boolean}){
  const maps=React.useContext(ZenMaps)!;
  return <meshPhysicalMaterial color={light?"#e3cfaf":"#17151c"} roughness={.24} metalness={.23}
    clearcoat={.55} clearcoatRoughness={.14} envMapIntensity={.15}
    customProgramCacheKey={()=>light?"zen-ivory":"zen-ink"}
    onBeforeCompile={shader=>reflectGarden(shader,maps,false,light)}/>;
}

function ZenTable({children,angle,wide,three=false}:{children:React.ReactNode;angle:number;wide:boolean;three?:boolean}) {
  const source = useLoader(THREE.TextureLoader, "/backgrounds/royal-zen-sakura.png");
  const wood = useMemo(()=>{
    const texture=source.clone();
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.repeat.set(1,1);
    texture.offset.set(0,0);
    texture.needsUpdate=true;
    return texture;
  },[source]);
  React.useEffect(()=>()=>wood.dispose(),[wood]);
  return <group>
    <Terrace angle={angle} wide={wide} three={three}/>
    {/* The camera orbits this stationary table. */}
    <group>
    <group scale={[standardBoardScale/zenCameraScale,1,standardBoardScale/zenCameraScale]}><LowTableBase/>
    <RoundedBox args={[11.65,.46,11.65]} radius={.21} position={[0,-.813,0]}>
    <meshPhysicalMaterial map={wood} color="#59321c" roughness={.19} clearcoat={.83} clearcoatRoughness={.08} envMapIntensity={.23}
      onBeforeCompile={shader=>{
        // Keep the original slab grain and highlights, tint only its luminance.
        shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`
          vec3 slab=texture2D(map,vMapUv).rgb;
          float grain=dot(slab,vec3(.34,.52,.14));
          diffuseColor.rgb*=.41+2.35*grain;
        `);
        shader.fragmentShader="varying vec3 zenSlabWorld;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 n=normalize(normal),eye=normalize(vViewPosition);
          vec3 reflected=inverseTransformDirection(reflect(-eye,n),viewMatrix);
          vec3 toLamp=vec3(7.344,2.16776,-9.556)-zenSlabWorld;
          float falloff=1./(1.+.008*dot(toLamp,toLamp));
          float gloss=pow(max(0.,dot(reflected,normalize(toLamp))),30.);
          float sky=pow(max(0.,dot(reflected,normalize(vec3(-.2,.9,.42)))),28.);
          outgoingLight+=vec3(.53,.27,.078)*falloff*gloss+vec3(.17,.11,.061)*sky;
          #include <opaque_fragment>
        `);
        shader.vertexShader="varying vec3 zenSlabWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nzenSlabWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
        shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`
          #include <uv_vertex>
          float t = (position.z / 11.65 + .5);
          float d = t / (2.03 - 1.03*t);
          vMapUv = vec2(.5 + position.x/11.65*(.45+.49*d), .625-.558*d);
          if(position.y<.2) vMapUv.y=.052+.065*(position.y-.2);
        `);
      }}/>
  </RoundedBox></group>
    {children}
    </group>
  </group>;
}

function ClassicReflections() {
  const invalidate = useThree(state => state.invalidate);
  const sheen = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const c = canvas.getContext("2d")!;
    function light(x:number,y:number,w:number,h:number,angle:number,a:number) {
      c.save();
      c.translate(x,y);
      c.rotate(angle);
      c.scale(w,h);
      const gradient = c.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0, "rgba(255,209,139,"+a+")");
      gradient.addColorStop(.45, "rgba(255,183,94,"+a*.46+")");
      gradient.addColorStop(1,"rgba(255,166,75,0)");
      c.fillStyle = gradient;
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
    light(80,460,184,900,-.21,.05);
    light(52,435,28,720,-.21,.12);
    light(185,510,32,590,-.21,.085);
    light(485,30,265,580,.13,.115);
    light(860,410,96,840,.26,.085);
    light(975,380,34,720,.26,.085);
    const marble = new Image();
    marble.onload = () => { c.globalAlpha=.225;c.drawImage(marble,355,470,940,440,0,0,1024,1024); tex.needsUpdate=true; invalidate(); };
    marble.src=classicHearth;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  React.useEffect(() => () => sheen.dispose(), [sheen]);
  return <>
    <mesh position={[0,.083,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <planeGeometry args={[9.45,9.45]}/>
      <meshBasicMaterial transparent map={sheen} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending}/>
    </mesh>
    <mesh position={[0,.084,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <planeGeometry args={[9.44,9.44]}/>
      <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`varying vec3 point;
          void main(){point=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`}
        fragmentShader={`varying vec3 point;
          void main(){
            vec3 ray=reflect(normalize(point-cameraPosition),vec3(0.,1.,0.));
            vec2 q=point.xz+ray.xz*7.5/ray.y;
            float gleam=0.;
            for(int i=0;i<4;i++){
              vec2 d=q-vec2(i<2?-10.:10.,mod(float(i),2.)<.5?-10.:10.);
              gleam+=exp(-dot(d,d)*.32)+.4*exp(-d.x*d.x*4.-d.y*d.y*.048);
            }
            vec2 hot=q-vec2(11.,0.);
            gleam+=.52*exp(-hot.y*hot.y*.22-hot.x*hot.x*.055);
            gl_FragColor=vec4(1.,.77,.51,.32*gleam);
          }`}/>
    </mesh>
    <mesh position={[0,-.46,4.797]} raycast={()=>null}>
      <planeGeometry args={[9.4,.94]}/>
      <meshBasicMaterial transparent opacity={.92} map={sheen} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending}/>
    </mesh>
  </>;
}

function ZenFrame({ classic = false }: { classic?: boolean }) {
  // Keep the playing surface at the same height as the frame gets deeper.
  const depth = classic ? 1.06 : 0.65;
  const invalidate = useThree(state => state.invalidate);
  const wood = useMemo(() => {
    if (!classic) return null;
    const texture = new THREE.TextureLoader().load("/backgrounds/1000004265.png", () => invalidate());
    texture.repeat.set(.56,.46);
    texture.offset.set(.22,.015);
    texture.anisotropy=8;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [classic]);
  React.useEffect(() => () => wood?.dispose(), [wood]);
  const [corner, crest] = useMemo(() => [false, true].map(front => {
    const canvas = document.createElement("canvas");
    canvas.width = front ? 1200 : 512;
    canvas.height = front ? 180 : 512;
    const c = canvas.getContext("2d")!;
    const gold = c.createLinearGradient(0,0,0,canvas.height);
    gold.addColorStop(0,"#fdb736");
    gold.addColorStop(0.47,"#fff2a1");
    gold.addColorStop(1,"#e4981e");
    c.fillStyle = c.strokeStyle = gold;
    c.lineWidth = 9;
    c.lineCap = "round";
    function leaf(x:number,y:number,a:number,length:number) {
      c.save(); c.translate(x,y); c.rotate(a); c.scale(length,length);
      c.fill(new Path2D("M0 0 Q.33 -.39 1 0 Q.36 .39 0 0"));
      c.restore();
    }
    if (front) {
      c.translate(600,90);
      for(let i=0;i<8;i++) leaf(0,0,i*Math.PI/4,88);
      for(const side of [-1,1]){
        c.save(); c.scale(side,1);
        c.stroke(new Path2D("M65 0 Q260 -10 525 0"));
        for(let i=0;i<4;i++) for(const d of [-1,1]) leaf(108+i*84,0,d*.49,110-i*10);
        leaf(445,0,0,140); c.restore();
      }
    } else {
      for(let i=0;i<2;i++){
        c.save(); if(i) c.transform(0,1,1,0,0,0);
        c.stroke(new Path2D("M32 32 Q135 138 250 83 T454 62 M132 85 C298 218 340 48 247 115"));
        leaf(55,40,.16,118); leaf(196,96,-.55,106); leaf(361,59,.18,122);
        c.restore();
      }
      leaf(28,28,Math.PI/4,156);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }), []);
  React.useEffect(() => () => {corner.dispose(); crest.dispose();}, [corner,crest]);
  return (
    <group>
      <RoundedBox args={[9.58,depth,9.58]} radius={classic ? 0.09 : 0.045} position={[0,0.067-depth/2,0]}>
        <meshPhysicalMaterial map={wood} color={classic ? "#dfc9b0" : "#130e0c"} roughness={classic ? 0.035 : 0.32} clearcoat={classic ? 1 : 0.55} clearcoatRoughness={classic ? 0.014 : 0.22}/>
      </RoundedBox>
      {[4.07,4.65,4.753].map(r => (
        <group key={r}>
          {[-1,1].map(side => <group key={side}>
            <mesh position={[0,0.07,side*r]}>
              <boxGeometry args={[2*r+0.026,0.005,0.026]}/>
              <meshBasicMaterial color="#efac41"/>
            </mesh>
            <mesh position={[side*r,0.07,0]}>
              <boxGeometry args={[0.026,0.005,2*r]}/>
              <meshBasicMaterial color="#efac41"/>
            </mesh>
          </group>)}
        </group>
      ))}
      {[0,1,2,3].map(i => <group key={i} rotation={[0,i*Math.PI/2,0]}>
        <mesh position={[-4.01,0.076,-4.01]} rotation={[-Math.PI/2,0,0]}>
          <planeGeometry args={[1.26,1.26]}/>
          <meshBasicMaterial map={corner} transparent depthWrite={false}/>
        </mesh>
        <mesh position={[0,classic ? -0.86 : -0.46,4.791]}>
          <planeGeometry args={[9.49,classic ? 0.048 : 0.022]}/>
          <meshBasicMaterial color={classic ? "#ffaf30" : "#cc8426"}/>
        </mesh>
      </group>)}
      <mesh position={[0,classic ? -0.42 : -0.188,4.795]}>
        <planeGeometry args={[2.55,0.49]}/>
        <meshBasicMaterial map={crest} transparent depthWrite={false}/>
      </mesh>
      {Array.from({length: 10}, (_, i) => (
        <mesh key={i} position={[0, classic ? -1 : -0.59, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9.45+i*0.05, 9.45+i*0.05]} />
          <meshBasicMaterial transparent opacity={0.14-i*0.012} depthWrite={false} color="#130602" />
        </mesh>
      ))}
    </group>
  );
}

function ThreeSquareFinish({styleMode,light}:{styleMode:string;light:boolean}){
 return styleMode==="arabic"?<ArabicSquare light={light}/>:styleMode==="yin"?<YinSquare light={light}/>:styleMode==="cosmic"?<CosmicSquare light={light}/>:styleMode==="zen"?<ZenSquare light={light}/>:styleMode==="futuristic"?<GlassFinish light={light}/>:<meshBasicMaterial toneMapped={false} color={light?"#EBC587":"#100b08"}/>;
}
function ThreeBoardSurface({game,selected,inspected,play,styleMode,lastMove}:{game:ThreeChess;selected:ThreeCell|null;inspected?:ThreeCell|null;play:(cell:ThreeCell)=>void;styleMode:string;lastMove?:HistoricalMove|null}){
 const ref=React.useRef<THREE.Group>(null);
 const data=useMemo(()=>{
   const shape=(poly:PointXZ[])=>{const s=new THREE.Shape();poly.forEach((v,i)=>i?s.lineTo(v.x,-v.z):s.moveTo(v.x,-v.z));s.closePath();return s;};
   const records=threeCells().map(d=>{
     const inset=d.polygon.map(p=>({x:d.center.x+(p.x-d.center.x)*.986,z:d.center.z+(p.z-d.center.z)*.986}));
     const geom=new THREE.ShapeGeometry(shape(inset));geom.rotateX(-Math.PI/2);
     return {...d,geom};
   });
   const depth=styleMode==="zen"?.65:1.06;
   const body=new THREE.ExtrudeGeometry(shape(Array.from({length:6},(_,i)=>hexVertex(i,THREE_FRAME_RADIUS-.045))),{
     depth:depth-.09,bevelEnabled:true,bevelSegments:2,bevelThickness:.045,bevelSize:.045,curveSegments:1
   });body.rotateX(-Math.PI/2);body.translate(0,.067-depth+.045,0);
   const tex=(label:string,color:string)=>{
     const canvas=document.createElement("canvas");canvas.width=768;canvas.height=96;
     const c=canvas.getContext("2d")!;c.clearRect(0,0,768,96);c.textAlign="center";c.textBaseline="middle";
     c.fillStyle=color;c.font="bold 44px Georgia";c.fillText(label,384,48);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;
   };
   const labels=[tex("WHITE · 0","#fff1d2"),tex("BLACK · 1","#b5bfd0"),tex(styleMode==="yin"?"PEWTER · 2":"WALNUT · 2",styleMode==="yin"?"#c5c5c5":"#d4a778")];
   return {records,body,labels};
 },[styleMode]);
 React.useEffect(()=>()=>{data.records.forEach(d=>d.geom.dispose());data.body.dispose();data.labels.forEach(t=>t.dispose());},[data]);
 const base=styleMode==="futuristic"?"#071627":styleMode==="cosmic"?"#080e20":styleMode==="yin"?"#171717":styleMode==="classic"?"#382015":"#130e0c";
 const trim=styleMode==="futuristic"?"#3bd9ff":styleMode==="cosmic"?"#8bbcff":styleMode==="yin"?"#bababa":"#d6a64a";
 const legal=new Set(selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[]);
 const inspectTargets=new Set(inspected?game.inspectMoves(inspected).map(m=>m.to):[]);
 return <group name="Three-player chess board" ref={ref} onClick={e=>{
   e.stopPropagation();if(!ref.current)return;
   let direct:ThreeCell|null=null;for(let o:THREE.Object3D|null=e.object;o&&o!==ref.current;o=o.parent){if(o.userData.threeCell){direct=o.userData.threeCell;break;}}
   ref.current.updateWorldMatrix(true,false);const ray=e.ray.clone().applyMatrix4(ref.current.matrixWorld.clone().invert());
   const point=ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.08),new THREE.Vector3());
   const plane=point?data.records.find(d=>pointInCell(point,d.polygon))?.cell:null;
   const chosen=selected&&plane&&legal.has(plane)&&(!direct||game.get(direct)?.color!==game.turn())?plane:direct??plane;
   if(chosen)play(chosen);
 }}>
   <mesh geometry={data.body} raycast={()=>null}><meshPhysicalMaterial color={base} roughness={.22} metalness={.33} clearcoat={.85}/></mesh>
   {[THREE_FRAME_RADIUS-.10,THREE_BOARD_RADIUS+.055].map(r=>Array.from({length:6},(_,i)=>{
     const a=hexVertex(i,r),b=hexVertex(i+1,r),length=Math.hypot(b.x-a.x,b.z-a.z);
     return <mesh key={r+"-"+i} position={[(a.x+b.x)/2,.072,(a.z+b.z)/2]} rotation={[0,Math.atan2(a.z-b.z,b.x-a.x),0]} raycast={()=>null}>
       <boxGeometry args={[length,.018,r>THREE_BOARD_RADIUS+.1?.034:.024]}/><meshPhysicalMaterial color={trim} emissive={trim} emissiveIntensity={styleMode==="futuristic"?.35:.06} metalness={.56} roughness={.18}/>
     </mesh>;
   }))}
   {data.labels.map((map,i)=><group key={i} rotation={[0,i*2*Math.PI/3,0]}>
      <mesh position={[0,.087,THREE_BOARD_RADIUS*Math.sqrt(3)/2+.155]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
       <planeGeometry args={[2.8,.22]}/><meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false}/>
      </mesh>
   </group>)}
   {data.records.map(d=>{
     const p=game.get(d.cell);
     return <group key={d.cell} userData={{threeCell:d.cell}}>
       <mesh geometry={d.geom} position={[0,.08,0]}><ThreeSquareFinish light={d.light} styleMode={styleMode}/></mesh>
       {(lastMove?.from===d.cell||lastMove?.to===d.cell)&&selected!==d.cell&&<mesh name="Last opponent move" geometry={d.geom} position={[0,.086,0]} raycast={()=>null} renderOrder={10}>
        <meshBasicMaterial color={LAST_MOVE_AMBER} opacity={lastMove.to===d.cell?.38:.20} transparent depthWrite={false} toneMapped={false}/>
       </mesh>}
       {(selected===d.cell||legal.has(d.cell))&&<mesh geometry={d.geom} position={[0,.091,0]} raycast={()=>null}>
        <meshBasicMaterial color={selected===d.cell?SELECTION_VIOLET:"#6960cf"} opacity={selected===d.cell?SELECTION_OPACITY:.20} transparent depthWrite={false} toneMapped={false}/>
       </mesh>}
       {inspected===d.cell&&<mesh name="Inspected opponent" geometry={d.geom} position={[0,.093,0]} raycast={()=>null}>
        <meshBasicMaterial color="#54c9dd" opacity={.35} transparent depthWrite={false} toneMapped={false}/>
       </mesh>}
       {inspectTargets.has(d.cell)&&<mesh name="Opponent option" position={[d.center.x,.096,d.center.z]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
        {p?<ringGeometry args={[.22,.252,28]}/>:<circleGeometry args={[.085,20]}/>}
        <meshBasicMaterial color="#54c9dd" transparent opacity={.9} depthWrite={false} toneMapped={false}/>
       </mesh>}
       {p&&<Piece type={p.type} color={p.color} x={d.center.x} z={d.center.z} styleMode={styleMode} sizeMultiplier={.62} sectorYaw={d.sector*2*Math.PI/3}/>}
     </group>;
   })}
 </group>;
}

function LastMoveSquare({x,z,destination}:{x:number;z:number;destination:boolean}){
 const thickness=destination?.065:.045,edge=.46-thickness/2;
 return <group name="Last opponent move" position={[x,.092,z]}>
  {[[-edge,0,thickness,.92],[edge,0,thickness,.92],[0,-edge,.92,thickness],[0,edge,.92,thickness]].map(([dx,dz,w,h],i)=>
    <mesh key={i} position={[dx,0,dz]} rotation={[-Math.PI/2,0,0]} raycast={()=>null} renderOrder={11}>
      <planeGeometry args={[w,h]}/><meshBasicMaterial color={LAST_MOVE_AMBER} transparent opacity={destination?.95:.65} toneMapped={false} depthWrite={false}/>
    </mesh>)}
 </group>;
}
function Board({ angle=0, wide=false, game, selected, play, styleMode = "classic", orientation = "w",threeGame,threeSelected,threeInspected,playThree,lastMove }: {
wide?: boolean; angle?: number; game: Chess; selected: Square | null;
play: (square: Square) => void;
 orientation?: "w" | "b";
styleMode?: string;threeGame?:ThreeChess;threeSelected?:ThreeCell|null;threeInspected?:ThreeCell|null;playThree?:(cell:ThreeCell)=>void;lastMove?:HistoricalMove|null;
}) {


const gridRef=React.useRef<THREE.Group>(null);
const size=useThree(state=>state.size);
const squares = [];
const three=!!threeGame;
if(!three)for (let rank = 0; rank < 8; rank++) {
for (let file = 0; file < 8; file++) {
        const square = `${"abcdefgh"[file]}${8-rank}` as Square;
        const piece = game.get(square);
        const x = orientation === "b" ? 3.5 - file : file - 3.5;
const z = orientation === "b" ? 3.5 - rank : rank - 3.5;
const light = (rank + file) % 2 === 0;
squares.push(
<group key={square} userData={{chessSquare:square}}>
<mesh position={[x, 0, z]}>
<boxGeometry args={[1, 0.16, 1]}/>
{styleMode==="arabic" ? <ArabicSquare light={light}/> : styleMode==="yin" ? <YinSquare light={light}/> : styleMode==="cosmic" ? <CosmicSquare light={light}/> : styleMode==="zen" ? <ZenSquare light={light}/> : styleMode === "futuristic" ? <GlassFinish light={light}/> : <meshBasicMaterial toneMapped={false} color={light?"#EBC587":"#100b08"}/>}
</mesh>
{(lastMove?.from===square||lastMove?.to===square)&&selected!==square&&<LastMoveSquare x={x} z={z} destination={lastMove.to===square}/>}
{/* Stronger translucent purple selection; board materials remain intact. */}
{selected===square&&<mesh position={[x,.089,z]} rotation={[-Math.PI/2,0,0]} raycast={()=>null} renderOrder={20}>
  <planeGeometry args={[.975,.975]}/>
  <meshBasicMaterial color={SELECTION_VIOLET} transparent opacity={SELECTION_OPACITY} toneMapped={false} depthWrite={false}/>
</mesh>}
{piece && (
<Piece
type={piece.type}
color={piece.color}
x={x}
z={z}
styleMode={styleMode}
/>
)}
</group>
);
}
}
 const grid=threeGame&&playThree?<ThreeBoardSurface game={threeGame} selected={threeSelected??null} inspected={threeInspected??null} play={playThree} styleMode={styleMode} lastMove={lastMove}/>:<group ref={gridRef} name="Chess board input grid" onClick={e=>{
    e.stopPropagation();
    if(!gridRef.current)return;
    const square=pickBoardSquare({grid:gridRef.current,camera:e.camera,pointer:e.pointer,ray:e.ray,direct:e.object,size,game,selected,orientation,touch:("pointerType" in e.nativeEvent&&e.nativeEvent.pointerType==="touch")||size.width<760});
    if(square)play(square);
  }}>{squares}</group>;
 if (styleMode === "futuristic" || styleMode === "cosmic" || styleMode==="yin" || styleMode==="arabic") return grid;
 return (
<>
      {/* royal-zen-light */}
      <ambientLight intensity={0.75} color="#ffe8c2" />
      <directionalLight
        position={[3, 9, 5]}
        intensity={2.1}
        color="#ffd49a"
      />
      <pointLight
        position={[-4, 5, 2]}
        intensity={28}
        color="#ffbd70"
      />
<ambientLight intensity={1.05}/>
<directionalLight position={[4, 10, 5]} intensity={2.6}/>
<pointLight position={[-5, 5, -3]} intensity={45} color={styleMode === "classic" ? "#ffc888" : "#7ec9ff"}/>


 
      {/* Soft overhead illumination for gold and cream details */}
      <spotLight position={[-3.8, 8, 2.5]} angle={0.7} penumbra={0.95} intensity={2.0} distance={19} decay={2} color="#FFE3B4" />
      <spotLight position={[3.8, 8, -2.5]} angle={0.7} penumbra={0.95} intensity={1.5} distance={19} decay={2} color="#FFF0D5" />
      {/* Gentle warm highlights on the walnut and gold frame */}
      <pointLight position={[-4.8, 2.1, 4.5]} color="#FFCE87" intensity={3.5} distance={11} decay={2} />
      <pointLight position={[4.8, 1.8, -3.8]} color="#F2C47B" intensity={2.5} distance={10} decay={2} />
            {/* CHESS_ARENA_SIDE_LIGHTS */}
      <ambientLight color="#D9A66F" intensity={0.22} />

      <directionalLight
        position={[6, 2, 5]}
        color="#FFC88D"
        intensity={0.65}
      />
      <directionalLight
        position={[-6, 2, -5]}
        color="#FFC88D"
        intensity={0.65}
      />

      
      
      {styleMode === "zen" || styleMode === "classic" ? (
        <group scale={styleMode==="classic"?1/1.12:.79}>
          {styleMode === "zen" ? <ZenTable angle={angle} wide={wide} three={three}>
            <group scale={[classicBoardScale/zenCameraScale,1,classicBoardScale/zenCameraScale]}>{!three&&<ZenFrame/>}{grid}</group>
          </ZenTable> : <>
            <ClassicStudy three={three}/>
            <group scale={[classicBoardScale,1,classicBoardScale]}>{!three&&<><ZenFrame classic/><ClassicReflections/></>}{grid}</group>
          </>}
        </group>
      ) : grid}
{/* Keep Royal Classic camera elevation, lens and framing fixed throughout the 360-degree orbit. */}
{styleMode==="classic" && <BoardCamera angle={angle} scale={three?THREE_CAMERA_SCALE:.95} showTableRim
  frameDrop={three?THREE_FRAME_DROP:roundTableFrameDrop}/>}
</>
);
}


function ChessArenaStyleSelector() {
  const [style, setStyle] = React.useState("classic");

  return (
    <div
      data-feature="CHESS_ARENA_STYLE_SELECTOR"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        padding: 12,
        flexWrap: "wrap"
      }}
    >
      
    </div>
  );
}

/** Optional tactical map uses the same legal move engine and exact sector cells. */
function TacticalBoard({game,selected,inspected,play,lastMove}:{game:ThreeChess;selected:ThreeCell|null;inspected?:ThreeCell|null;play:(cell:ThreeCell)=>void;lastMove?:HistoricalMove|null}){
  const legal=new Set(selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[]);
  const inspectTargets=new Set(inspected?game.inspectMoves(inspected).map(m=>m.to):[]);
  const glyph:Record<string,string>={k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
  const colors:Record<string,string>={w:"#fff4d8",b:"#343945",g:"#c98249"};
  const outlines:Record<string,string>={w:"#362f25",b:"#fff6dc",g:"#341f07"};
  return <div className="arena-tactical" aria-label="Three-player overhead tactical board">
    <svg viewBox="-5.7 -5.2 11.4 10.4" role="group" aria-label="Overhead board">
      <polygon points={Array.from({length:6},(_,i)=>hexVertex(i,5.48)).map(v=>v.x+","+v.z).join(" ")} fill="#35261c" stroke="#d3a761" strokeWidth=".055"/>
      {threeCells().map(d=>{
        const piece=game.get(d.cell),isSelected=d.cell===selected;
        return <g role="button" aria-label={d.cell+(piece?" "+piece.color+" "+piece.type:" empty")} tabIndex={0} key={d.cell} data-cell={d.cell} onClick={(e)=>{e.stopPropagation();play(d.cell);}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();play(d.cell);}}}>
          <polygon points={d.polygon.map(v=>v.x+","+v.z).join(" ")} fill={isSelected?SELECTION_VIOLET:inspected===d.cell?"#54a5c1":d.light?"#d6b787":"#654e39"} stroke={!isSelected&&(lastMove?.from===d.cell||lastMove?.to===d.cell)?LAST_MOVE_AMBER:"#372d23"} strokeWidth={lastMove?.to===d.cell&&!isSelected?".08":lastMove?.from===d.cell&&!isSelected?".06":".025"}/>
          {legal.has(d.cell)&&!piece&&<circle cx={d.center.x} cy={d.center.z} r=".085" fill="#227b5d" stroke="#e1ffcd" strokeWidth=".025" pointerEvents="none"/>}
          {legal.has(d.cell)&&piece&&<circle cx={d.center.x} cy={d.center.z} r=".25" fill="none" stroke="#77f6ab" strokeWidth=".06" pointerEvents="none"/>}
          {inspectTargets.has(d.cell)&&<circle cx={d.center.x} cy={d.center.z} r={piece?".25":".085"} fill={piece?"none":"#54c9dd"} stroke="#a9f3ff" strokeWidth={piece?".06":".025"} pointerEvents="none"/>}
          {piece&&<text x={d.center.x} y={d.center.z+.12} fontSize=".48" textAnchor="middle" fill={colors[piece.color]} stroke={outlines[piece.color]} strokeWidth=".025" paintOrder="stroke" fontFamily="Arial, DejaVu Sans, sans-serif" pointerEvents="none">{glyph[piece.type]}</text>}
        </g>;
      })}
      <text x="0" y="5.05" fontSize=".25" fill="#fff4d8" textAnchor="middle">WHITE</text>
      <text x="-4.45" y="-2.5" fontSize=".25" fill="#e2a56b" textAnchor="middle" transform="rotate(-60 -4.45 -2.5)">THIRD</text>
      <text x="4.45" y="-2.5" fontSize=".25" fill="#f3f5ff" textAnchor="middle" transform="rotate(60 4.45 -2.5)">BLACK</text>
    </svg>
  </div>;
}
export default function Home() {
const [angle, setAngle] = useState(0);
const chrome=useArenaChrome();
const touches=React.useRef(new Map<number,{x:number;y:number}>());
const twoFinger=React.useRef<{ids:[number,number];start:ReturnType<typeof fingerGeometry>;zoom:number;pan:BoardPan;mode:BoardGestureMode}|null>(null);
const gestureFrame=React.useRef(0);
const rotateAfterTap=React.useRef(false);
function cancelGestureFrame(){if(gestureFrame.current){cancelAnimationFrame(gestureFrame.current);gestureFrame.current=0;}}
React.useEffect(()=>()=>{if(gestureFrame.current)cancelAnimationFrame(gestureFrame.current);},[]);
const blockSceneClick=React.useRef(false);
const [zoom, setZoom] = useState(1);
const [pan,setPan]=useState<BoardPan>({x:0,y:0});
function changeZoom(next:number){setZoom(next);setPan(p=>clampBoardPan(p,next));rotateAfterTap.current=false;}
function applyFingerGesture(width:number,height:number){
  const gesture=twoFinger.current;
  if(!gesture||width<=0)return;
  const a=touches.current.get(gesture.ids[0]),b=touches.current.get(gesture.ids[1]);
  if(!a||!b)return;
  const now=fingerGeometry(a,b);
  gesture.mode=classifyBoardGesture(gesture.start,now,gesture.mode);
  if(gesture.mode==="pinch")changeZoom(zoomForPinch(gesture.zoom,gesture.start.distance,now.distance,MAX_BOARD_ZOOM));
  else if(gesture.mode==="pan"&&height>0)setPan(clampBoardPan({x:gesture.pan.x-(now.midX-gesture.start.midX)/width,y:gesture.pan.y-(now.midY-gesture.start.midY)/height},gesture.zoom));
}
const viewZoom=React.useMemo(()=>({zoom,pan}),[zoom,pan]);
const [topView,setTopView]=useState(false);
const [autoOrbit,setAutoOrbit]=useState(false);
const [orbitMenu,setOrbitMenu]=useState<{x:number;y:number}|null>(null);
// The same slow, continuous camera orbit applies to all five scenes.
// 2 degrees per second = a deliberate three-minute 360-degree revolution.
React.useEffect(()=>{
  if(!autoOrbit)return;
  let frame=0,last=0;
  const tick=(now:number)=>{
    if(!last||document.hidden){last=now;}
    else if(now-last>=50){
      const seconds=Math.min(.15,(now-last)/1000);last=now;
      setAngle(a=>THREE.MathUtils.euclideanModulo(a+seconds*Math.PI/90,Math.PI*2));
    }
    frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  return()=>cancelAnimationFrame(frame);
},[autoOrbit]);
React.useEffect(()=>{
  if(!orbitMenu)return;
  const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setOrbitMenu(null);};
  window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);
},[orbitMenu]);
const [wideZen,setWideZen]=useState(false);
const drag = React.useRef<{id:number;x:number;y:number;angle:number;pan:BoardPan;panning:boolean;moved:boolean}|null>(null);
const match = useMatch();
const {game, selected, play} = match;
 const [newGameRequest,setNewGameRequest]=useState(0);
 const [notation,setNotation]=useState(false);
 function openNewGame(){chrome.reveal();setNewGameRequest(n=>n+1);document.getElementById("arena-board")?.scrollIntoView({block:"start"});}
 const [perspective, setPerspective] = useState<{choice: ColorChoice; side: "w" | "b"; serial: number}>({choice:"w",side:"w",serial:match.serial});
 function chooseColor(choice: ColorChoice) {
   const side = choice === "random" ? (Math.random() < 0.5 ? "w" : "b") : choice;
   if(match.mode==="ai"&&!match.startMode("ai",side,false,choice==="random"))return;
   setAutoOrbit(false);setOrbitMenu(null);setAngle(0);
   setPerspective({choice,side,serial:match.serial});
 }
 function startColoredGame(mode:"local"|"ai",choice:ColorChoice){
   const side=resolveGameColor(choice);
   if(!match.startMode(mode,side,true,choice==="random"))return false;
   setPerspective({choice,side,serial:match.serial+1});
   setTopView(false);setAutoOrbit(false);setOrbitMenu(null);setAngle(0);
   return true;
 }
 function chooseMode(mode:GameMode,force=false){
   if(match.startMode(mode,perspective.side,force,perspective.choice==="random")){
     setTopView(false);setAutoOrbit(false);setOrbitMenu(null);setAngle(0);
   }
 }
 React.useEffect(() => {
   if(!match.watch&&!isThreeMode(match.mode))setPerspective({choice:match.aiRandom?"random":match.humanSide,side:match.humanSide,serial:match.serial});
   else if(match.mode==="ai")setPerspective(previous=>({...previous,side:match.humanSide,serial:match.serial}));
 }, [match.serial,match.watch,match.mode,match.humanSide,match.aiRandom]);
 const three=isThreeMode(match.mode);
 const moveSound=useArenaMoveSound(match.serial,three?match.threeGame.history().length:game.history().length,!!match.room);
 const lastOpponent=three?latestOpponentMove(match.threeGame.history({verbose:true}),match.mode,match.humanSide,match.threeHumanSide,match.watch):latestOpponentMove(game.history({verbose:true}),match.mode,match.humanSide,match.threeHumanSide,match.watch);
 const matchResult=three?threeResultSummary(match.threeGame,match.mode,match.threeHumanSide,match.watch):checkmateSummary(game,match.mode,match.humanSide,match.watch);
 function playRematch(){if(match.rematch()){setAutoOrbit(false);setOrbitMenu(null);setAngle(0);setTopView(false);chrome.reveal();}}
 const threeProps=three?{threeGame:match.threeGame,threeSelected:match.threeSelected,threeInspected:match.threeInspected,playThree:match.playThree}:{};
 const boardSide=!match.watch||match.mode==="ai"?match.humanSide:perspective.side;
const [fee, setFee] = useState("20");
const [moneyFormat,setMoneyFormat]=useState<"human"|"ai">("human");
const [previewPanel,setPreviewPanel]=useState<"money"|"tournaments"|null>(null);
const [stake, setStake] = useState("100");
const stakeAmount = Number(stake);
const validStake = stake.trim() !== "" && Number.isFinite(stakeAmount) && stakeAmount > 0;
const platformRate = stakeAmount > 2000 ? 0.03 : stakeAmount > 1000 ? 0.04 : 0.06;
const platformFee = validStake ? Math.round(stakeAmount * platformRate * 100) / 100 : 0;
const euro = (amount: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(amount);
const [style, setStyle] = useState("classic");
const [styleReady,setStyleReady]=useState(false);
React.useEffect(()=>{try{const saved=sessionStorage.getItem("arena-board-style");if(saved&&["classic","futuristic","cosmic","zen","yin","arabic"].includes(saved))setStyle(saved);}catch{}setStyleReady(true);},[]);
React.useEffect(()=>{if(styleReady)try{sessionStorage.setItem("arena-board-style",style);}catch{}},[styleReady,style]);
// Lower raster workload on phone-class touch screens, never alter scene
// position, lens, geometry, material, lighting or the desktop DPR.
const [phoneRendering,setPhoneRendering]=useState(false);
React.useEffect(()=>{
  const media=window.matchMedia("(pointer: coarse) and (max-width: 1100px)");
  const sync=()=>setPhoneRendering(media.matches);
  sync();media.addEventListener("change",sync);
  return()=>media.removeEventListener("change",sync);
},[]);


const panel: React.CSSProperties = {
background: "rgba(39,25,52,.9)",
border: "1px solid #9872bd",
borderRadius: 16,
padding: 18,
marginTop: 18
};

return (
<>


<main className="arena-main" data-chrome-visible={chrome.visible}
  style={{
maxWidth: 998,
minHeight: "100vh", background: "linear-gradient(rgba(25,15,10,.64),rgba(25,15,10,.78)), url('/backgrounds/1000004265.png') center / cover fixed",
color: "#edf3f8", padding: "18px",
fontFamily: "Arial, sans-serif"
}}>
<header className="arena-header" style={{ textAlign: "center", marginBottom: 14 }}>
<h1 style={{ color: "#e2bb70", marginBottom: 5 }}>
♛ CHESS ARENA
</h1>
<p style={{ color: "#c1a9d7" }}>
3D Chess • Tournaments • Competition
</p>
<InstallPwa/>
</header>


<section id="arena-board" className="classic-stage" data-arena-theme={style} data-scene-aspect={style === "zen" && wideZen ? "wide" : "standard"} style={{
    position: "relative",  
    height: "auto",
    aspectRatio: style === "zen" && wideZen ? "1.38" : "1.26",
    minHeight: 0,
    padding: 0,
    background: style === "arabic" ? "#483c2b" : style === "yin" ? "#242424" : style === "zen" ? "#20150d" : style === "classic" ? "url('/backgrounds/1000004265.png') center center / 100% 100% no-repeat" : "#081929",
    borderRadius: 18,  
    overflow: style === "zen" ? "hidden" : "visible",  
    border: style === "arabic" ? "1px solid #a68d58" : style === "yin" ? "1px solid #777" : style === "classic" ? "1px solid #916335" : style === "futuristic" ? "1px solid #39859e" : "1px solid #9872bd"
  }}>  
    <div className="arena-portrait-title"><span>Chess Arena</span></div>
    <div className="arena-toolbar" style={{position:"absolute",top:14,left:14,right:14,zIndex:5,filter:style==="yin"?"grayscale(1)":undefined,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap",padding:0,marginBottom:0,background:"transparent",border:"none",borderRadius:0}}>
<div className="arena-toolbar-row" style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:16,flexWrap:"wrap",width:"100%",padding:0}}>
  <div className="arena-menu-slot" style={{display:"flex",flex:"1 1 auto",flexWrap:"wrap",gap:10}}>
    {match.watch ? <span>Spectator</span> : <ChessArenaMenu newGameRequest={newGameRequest} onPlayAI={choice=>startColoredGame("ai",choice)} onTwoPlayers={choice=>startColoredGame("local",choice)} onThreePlayers={()=>chooseMode("three",true)} onOneHumanTwoAI={()=>chooseMode("three-ai",true)} onMoneyPreview={format=>{setMoneyFormat(format);setPreviewPanel("money");}} onTournamentPreview={()=>setPreviewPanel("tournaments")} modeLabel={match.mode==="ai"?"1 Human vs AI":match.mode==="three-ai"?"Human vs 2 AI":match.mode==="three-coop-ai"?"2 Humans vs AI":three?"Three players":"Offline"} settings={<GameModeSettings m={match} onMode={chooseMode} includeCoopAI={false} notation={notation} onNotation={setNotation} sound={moveSound.enabled} onSound={moveSound.setEnabled}/>} />}
  </div>
  <div className="arena-style-slot" style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:10}}>
    <select
        id="chess-board-style"
        aria-label="Royal board style"
        value={style}
        onChange={(e) => {
          const value=e.currentTarget.value;
          if(value==="__auto"){setAutoOrbit(v=>!v);setOrbitMenu(null);e.currentTarget.value=style;return;}
          if(value==="__zen-wide"){setWideZen(v=>!v);e.currentTarget.value=style;return;}
          setWideZen(false);setOrbitMenu(null);setStyle(value);
        }}
        style={{
          background: style === "yin" ? "#202020" : style === "futuristic" ? "#071521" : "#271a37",
          color: style === "yin" ? "#f2f2f2" : style === "futuristic" ? "#dbf6ff" : "#f4d99b",
          border: "1px solid #9872bd",
          borderRadius: 8,
          padding: "9px 14px"
        }}
      >
        <option value="classic">Royal Classic</option>
        <option value="futuristic">Royal Futuristic</option>
        <option value="cosmic">Royal Cosmic</option>
        <option value="zen">Royal Zen</option>
        <option value="yin">Royal Yin &amp; Yang</option>
        <option value="arabic">Royal Arabic</option>
        <optgroup label="Extra options">
          <option value="__auto">{autoOrbit?"Stop auto rotation":"Auto rotation"}</option>
          {style==="zen"&&<option value="__zen-wide">{wideZen?"Board view":"Full view"}</option>}
        </optgroup>
      </select>
  </div>
</div>


</div>
      <div className="arena-scene" data-orbit-angle={angle} data-zoom={zoom} data-pan-x={pan.x} data-pan-y={pan.y}
        tabIndex={0} aria-label={topView?"Chess board. Tap to show or hide menus; press M to toggle controls.":"Chess arena. Pinch to zoom. Slide two fingers in any direction to move the view. After zooming, one finger pans; tap the scene to restore 360-degree drag rotation and toggle menus. Press M to toggle controls, arrow keys to rotate."}
        style={{width:"100%",height:"100%",touchAction:"none",cursor:"grab",position:"relative",overflow:"hidden",borderRadius:17}}
        onKeyDown={e=>{
          if(e.key==="m"||e.key==="M"||e.key==="Enter"){if(e.target===e.currentTarget){e.preventDefault();chrome.toggle();}return;}
          if(e.key==="Escape"&&e.target===e.currentTarget){e.preventDefault();chrome.hide();return;}
          if(!topView&&(e.key==="ArrowLeft"||e.key==="ArrowRight")&&e.target===e.currentTarget){e.preventDefault();setAutoOrbit(false);setAngle(a=>a+(e.key==="ArrowLeft"?-1:1)*Math.PI/4);}
        }}
        onContextMenu={e=>{
          e.preventDefault();e.stopPropagation();drag.current=null;
          chrome.reveal();
          const rect=e.currentTarget.getBoundingClientRect();
          setOrbitMenu({x:Math.min(Math.max(4,e.clientX-rect.left),Math.max(4,rect.width-220)),y:Math.min(Math.max(4,e.clientY-rect.top),Math.max(4,rect.height-60))});
        }}
        onPointerDown={e=>{
          if(topView){blockSceneClick.current=false;return;}
          if(e.pointerType==="touch"){
            if(touches.current.size===0)blockSceneClick.current=false;
            touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
            if(touches.current.size>=2){
              blockSceneClick.current=true;drag.current=null;
              if(!twoFinger.current){
                const ids=[...touches.current.keys()].slice(0,2) as [number,number];
                const a=touches.current.get(ids[0])!,b=touches.current.get(ids[1])!;
                twoFinger.current={ids,start:fingerGeometry(a,b),zoom,pan,mode:"pending"};setAutoOrbit(false);setOrbitMenu(null);
              }
              for(const id of twoFinger.current.ids){try{e.currentTarget.setPointerCapture(id);}catch{ /* Pointer may have ended */ }}
              return;
            }
          }else blockSceneClick.current=false;
          if (!e.isPrimary || e.button!==0) return;
          setOrbitMenu(null);
          drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,angle,pan,panning:zoom>1.2&&!rotateAfterTap.current,moved:false};
        }}
        onPointerMove={e=>{
          if(e.pointerType==="touch"&&touches.current.has(e.pointerId)){
            touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
            const gesture=twoFinger.current;
            if(gesture){
              // Combine both pointer updates in a frame, so a parallel two-finger
              // swipe is not mistaken for a pinch when the events arrive separately.
              const width=e.currentTarget.clientWidth,height=e.currentTarget.clientHeight;
              if(!gestureFrame.current)gestureFrame.current=requestAnimationFrame(()=>{
                gestureFrame.current=0;
                if(twoFinger.current===gesture)applyFingerGesture(width,height);
              });
              return;
            }
            if(blockSceneClick.current)return;
          }
          const d=drag.current;
          if (!d || d.id!==e.pointerId || (e.pointerType!=="touch" && !(e.buttons&1))) return;
          const dx=e.clientX-d.x,dy=e.clientY-d.y;
          const movement=d.panning?Math.hypot(dx,dy):Math.abs(dx);
          if (!d.moved && movement<(e.pointerType==="touch"?9:5)) return;
          d.moved=true;setAutoOrbit(false);
          e.currentTarget.setPointerCapture(e.pointerId);
          if(d.panning){
            const width=e.currentTarget.clientWidth,height=e.currentTarget.clientHeight;
            if(width&&height)setPan(clampBoardPan({x:d.pan.x-dx/width,y:d.pan.y-dy/height},zoom));
          }else setAngle(d.angle-dx*Math.PI*2/e.currentTarget.clientWidth);
        }}
        onPointerCancel={e=>{
          touches.current.delete(e.pointerId);cancelGestureFrame();twoFinger.current=null;drag.current=null;blockSceneClick.current=true;
        }}
        onLostPointerCapture={e=>{
          if(e.target===e.currentTarget){if(drag.current?.moved)drag.current.id=-1;}
        }}
        onPointerUp={e=>{
          if(twoFinger.current){
            cancelGestureFrame();applyFingerGesture(e.currentTarget.clientWidth,e.currentTarget.clientHeight);
            twoFinger.current=null;blockSceneClick.current=true;
          }
          touches.current.delete(e.pointerId);
          if(!drag.current?.moved)drag.current=null;
        }}
        onClickCapture={e=>{
          if(drag.current?.moved||blockSceneClick.current){e.stopPropagation();drag.current=null;if(touches.current.size===0)blockSceneClick.current=false;return;}
          if((e.target as Element).closest(".arena-orbit-popup"))return;
          rotateAfterTap.current=true;
          chrome.toggle();
        }}>
      {orbitMenu&&<div className="arena-orbit-popup" role="menu" aria-label="3D camera menu"
          style={{position:"absolute",left:orbitMenu.x,top:orbitMenu.y,zIndex:15,width:210,padding:5,borderRadius:8,border:"1px solid #79758f",background:"rgba(20,18,29,.96)",boxShadow:"0 5px 16px #0008"}}
          onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>
        <button type="button" role="menuitem" onClick={()=>{setAutoOrbit(v=>!v);setOrbitMenu(null);}}
          style={{width:"100%",padding:"10px 8px",textAlign:"left",color:"#e5e3fc",background:"transparent",border:0,cursor:"pointer"}}>
          {autoOrbit?"⏸ Stop 3D rotation":"⟳ Slow 3D rotation"}
        </button>
      </div>}
      <BoardZoomContext.Provider value={viewZoom}>{topView?(three?<TacticalBoard game={match.threeGame} selected={match.threeSelected} inspected={match.threeInspected} play={match.playThree} lastMove={lastOpponent}/>:<StandardTacticalBoard game={game} selected={selected} play={play} orientation={boardSide} lastMove={lastOpponent}/>):style === "arabic" ? (
        <Canvas shadows key="royal-arabic" dpr={[1,1.5]} frameloop="demand" camera={{position:[0,11.7,20.265],fov:29,near:.1,far:90}}>
          <Suspense fallback={null}><ArabicRoom angle={angle} three={three}><Board game={game} selected={selected} play={play} styleMode="arabic" orientation={boardSide} lastMove={lastOpponent} {...threeProps}/></ArabicRoom></Suspense>
        </Canvas>
      ) : style === "yin" ? (
        <Canvas shadows key="royal-yin" className="royal-yin-room" dpr={[1,1.5]} frameloop="demand" camera={{position:[0,11.7,20.265],fov:29,near:.1,far:90}}>
          <Suspense fallback={null}><YinYangRoom angle={angle} three={three}><Board game={game} selected={selected} play={play} styleMode="yin" orientation={boardSide} lastMove={lastOpponent} {...threeProps}/></YinYangRoom></Suspense>
        </Canvas>
      ) : style === "cosmic" ? (
        <Canvas key="royal-cosmic" dpr={[1,1.5]} frameloop="demand" onCreated={({gl})=>{gl.transmissionResolutionScale=.65;}} camera={{position:[0,11.7,20.265],fov:29,near:.1,far:90}}>
          <Suspense fallback={null}>
            <CosmicRoom angle={angle} three={three}>
              <Board game={game} selected={selected} play={play} styleMode="cosmic" orientation={boardSide} lastMove={lastOpponent} {...threeProps}/>
            </CosmicRoom>
          </Suspense>
        </Canvas>
      ) : style === "futuristic" ? (
        <Canvas dpr={[1,1.5]} frameloop="demand" camera={{position:[0,11.7,20.265],fov:29,near:.1,far:90}}>
          <Suspense fallback={null}>
            <FutureRoom angle={angle} three={three}>
              <Board game={game} selected={selected} play={play} styleMode="futuristic" orientation={boardSide} lastMove={lastOpponent} {...threeProps}/>
            </FutureRoom>
          </Suspense>
        </Canvas>
    ) : (
 <Canvas dpr={phoneRendering ? [1, 1.5] : style === "classic" ? 2 : [1, 2]} frameloop="demand" onCreated={({ gl, scene }) => { scene.background = null; gl.setClearColor("#000000", 0); }} gl={{ alpha: true }} className={style === "zen" ? "royal-zen-room" : style === "classic" ? "classic-marble" : "royal-classic-room" }
    style={{background:"transparent",width:"100%",height:"100%"}} key={style} camera={style === "classic" ? { position: [0, 18.892, 17.4], fov: 27.1 } : style === "zen" ? { position: [0, 16.15, 14.875], fov: 32 } : { position: [0, 9.5, 8.75], fov: 53 }}>
      
 
 <group scale={1.12}>
   {style==="zen" ? <ZenGarden>
     <Board wide={wideZen} angle={angle} game={game} selected={selected} play={play} styleMode="zen" orientation={boardSide} lastMove={lastOpponent} {...threeProps}/>
   </ZenGarden> : <Board angle={angle} game={game} selected={selected} play={play} styleMode={style} orientation={boardSide} lastMove={lastOpponent} {...threeProps}/>}
 </group>
     {/* ROYAL_ROOM_ACTIVE_V2 */}
 
 {/* RoyalClassicCameraDepth dezactivat temporar */}
</Canvas>)}</BoardZoomContext.Provider>
      </div>
      {(topView||match.serial>0||(three?match.threeGame.history().length:game.history().length)>0)&&<button type="button" className="arena-overhead" aria-label={topView?"Return to 3D view":"Switch to 2D view"} aria-pressed={topView} onClick={()=>{setTopView(v=>!v);setAutoOrbit(false);setOrbitMenu(null);}}>{topView?"3D":"2D"}</button>}
      {three&&match.threeInspected&&<span className="arena-last-move-sr" role="status">Opponent options for {match.threeInspected} in the current position: {match.threeGame.inspectMoves(match.threeInspected).map(m=>m.to).join(", ")||"none"}</span>}
      {lastOpponent&&<span className="arena-last-move-sr" role="status">Last opponent move: {lastOpponent.from} to {lastOpponent.to}</span>}
      <ArenaClocks clock={match.clock} visible={!three&&(match.serial>0||game.history().length>0)}/>
      {matchResult&&<ArenaResult key={match.serial} summary={matchResult} onRematch={match.watch?undefined:playRematch}/>}
  </section>
  <MatchMenu key={match.serial} m={match} notation={notation} onNewGame={openNewGame} sceneFrame={style==="zen"&&wideZen?"wide":"standard"}/>

  <button type="button" className="arena-details-link" aria-label="Match controls and settings" onClick={()=>document.getElementById("arena-match-controls")?.scrollIntoView({block:"start"})}>☷</button>
  <div id="arena-match-controls" className="arena-return"><button type="button" onClick={()=>document.getElementById("arena-board")?.scrollIntoView({block:"start"})}>↑ Back to board</button></div>
  {!three&&match.watch?<section className="arena-perspective" aria-label={match.watch ? "Spectator board perspective" : "Choose your color"} style={{margin:"12px auto",padding:"12px 14px",border:"1px solid #816438",borderRadius:14,background:"linear-gradient(120deg,#241a14,#100f10)",color:"#ebd9b6"}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
      <strong style={{font:"600 12px Arial,sans-serif",letterSpacing:1.2,textTransform:"uppercase",color:"#dcaf65"}}>{match.watch ? "Board perspective" : "Choose your color"}</strong>
      <span role="status" style={{fontSize:13}}>{perspective.side==="w"?"White":"Black"} side facing you{perspective.choice==="random"?" · Random":""}</span>
    </div>
    <div role="group" aria-label="Color" style={{display:"grid",gridTemplateColumns:match.watch?"repeat(2,minmax(0,1fr))":"repeat(3,minmax(0,1fr))",gap:8,marginTop:10}}>
      {([{id:"w",label:"White",symbol:"♔"},{id:"b",label:"Black",symbol:"♚"},{id:"random",label:"Random",symbol:"↔"}] as const).filter(option=>!match.watch||option.id!=="random").map(option=>
        <button key={option.id} type="button" aria-pressed={perspective.choice===option.id} onClick={()=>chooseColor(option.id)}
          style={{minHeight:50,minWidth:0,padding:"8px 4px",cursor:"pointer",borderRadius:9,border:"1px solid "+(perspective.choice===option.id?"#e7c585":"#705335"),background:perspective.choice===option.id?"#53391e":"#211a15",color:"#f5d69c",font:"inherit",display:"flex",alignItems:"center",justifyContent:"center",flexWrap:"wrap",gap:6}}>
          <span aria-hidden="true" style={{fontSize:23,lineHeight:1}}>{option.symbol}</span>{option.label}
        </button>
      )}
    </div>
    <p style={{margin:"8px 0 0",fontSize:12,color:"#cbb99c"}}>{match.watch?"Read-only view.":match.mode==="ai"?"You play the chosen side; the AI automatically plays the other.":"Local match · both sides remain playable. Random is drawn again for each new game."}</p>
  </section>:three?<section className="arena-perspective" aria-label="Three-player perspective" style={{margin:"12px auto",padding:"12px 14px",border:"1px solid #816438",borderRadius:14,background:"linear-gradient(120deg,#241a14,#100f10)",color:"#ebd9b6"}}>
    <strong>Three-player board perspective</strong>
    <div role="group" aria-label="Three-player side" style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginTop:10}}>
      {["White","Black",style==="yin"?"Pewter":"Walnut"].map((label,i)=><button type="button" key={i} onClick={()=>{setAutoOrbit(false);setOrbitMenu(null);setAngle(i*2*Math.PI/3);}}>{label}</button>)}
    </div><p style={{margin:"8px 0 0",fontSize:12,color:"#cbb99c"}}>Three independent armies · Each player takes one turn in sequence.</p>
  </section>:null}
  <section id="play-for-money" data-preview-open={previewPanel==="money"} style={panel}>
    <button className="arena-preview-close" type="button" onClick={()=>setPreviewPanel(null)} aria-label="Close preview">×</button>
    <h2>♟ Play for Money</h2>
    <p style={{ color: "#c1a9d7" }}>Preview only — real-money matches and payments are not enabled.</p>
    <p>Selected format: {moneyFormat==="ai"?"Human vs AI":"Human vs Human"}. Concept preview only; ordinary games remain completely free.</p>
    <label htmlFor="money-stake">Match amount (€)</label>
    <input
      id="money-stake"
      type="number"
      min="0.01"
      step="0.01"
      value={stake}
      onChange={e => setStake(e.target.value)}
      style={{ display: "block", marginTop: 10, padding: 12, borderRadius: 8, width: "100%", maxWidth: 260, background: "#271a37", color: "#fff", border: "1px solid #9872bd" }}
    />
    <p>Platform fee per player: {validStake ? `${(platformRate * 100).toFixed(0)}% — ${euro(platformFee)}` : "Enter an amount greater than €0"}</p>
    <p style={{ color: "#c1a9d7" }}>€0–€1,000: 6% per player · Over €1,000 to €2,000: 4% per player · Over €2,000: 3% per player</p>
    <p style={{ color: "#c1a9d7", fontSize: 13 }}>The fee is calculated separately for each player on their entered amount, not progressively by bracket. No funds are collected.</p>
  </section>


  <section id="chess-tournaments" data-preview-open={previewPanel==="tournaments"} style={panel}>
    <button className="arena-preview-close" type="button" onClick={()=>setPreviewPanel(null)} aria-label="Close preview">×</button>  
    <h2>🏆 Tournaments</h2>  
    <label>Entry fee (€)</label>  
    <input  
      type="number" min="0" max="10000"  
      value={fee}  
      onChange={e => setFee(e.target.value)}  
      style={{  
        display: "block", marginTop: 10,  
        padding: 12, borderRadius: 8,  
        width: "100%", maxWidth: 260,  
        background: "#181410", color: "white",  
        border: "1px solid #50677c"  
      }}  
    />  
    <p style={{ color: "#c1a9d7" }}>  
      Configurable entry fee: €0–€10,000  
    </p>  
  </section>  

</main>


</>
);
}

