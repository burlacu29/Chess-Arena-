"use client";
import {createContext,useContext,useLayoutEffect} from "react";
export type BoardPan={x:number;y:number};
export const BoardZoomContext=createContext<{zoom:number;pan:BoardPan}>({zoom:1,pan:{x:0,y:0}});
export const MAX_BOARD_ZOOM=2.2;
export function clampBoardPan(value:BoardPan,zoom:number):BoardPan{
  // Two-finger panning works in every direction at normal zoom.
  // Limit travel so the board stays close to the approved framing.
  const limit=Math.max(.15,.55*(zoom-1));
  return {x:Math.max(-limit,Math.min(limit,value.x)),y:Math.max(-limit,Math.min(limit,value.y))};
}
import {useThree} from "@react-three/fiber";
import {PerspectiveCamera} from "three";
import {standardBoardHeight} from "./RoundTable";

// Project the old Classic playing surface into camera space, in square units.
// Match its perspective with a square board and reduce projected lengths by 10%.
const pitch=Math.atan2(18.892,17.4);
const tilt=pitch-.19;
const unit=1.12*.95;
const depth=Math.hypot(18.892,17.4)-1.12*(1.30*Math.cos(pitch)-.53*Math.sin(pitch))-.08*unit*Math.sin(tilt);
const down=1.12*(1.30*Math.sin(pitch)+.53*Math.cos(pitch))-.08*unit*Math.cos(tilt);
const elevation=Math.asin(.87*(Math.sin(tilt)+down/depth*Math.cos(tilt)));
const radius=depth/(unit*.87*Math.cos(tilt));
const distance=radius*Math.cos(elevation);
const focal=.90*1.0323*distance*unit/(2*Math.tan(27.1*Math.PI/360)*depth);

type BoardCameraOptions = {scale?:number; terrace?:boolean; showTableRim?:boolean; frameDrop?:number; orbitClearance?:number; verticalShift?:number;zoom?:number;pan?:BoardPan;lockZoomFraming?:boolean};

export function positionBoardCamera(camera:PerspectiveCamera, angle:number, width:number, height:number, {
  scale=1, terrace=false, showTableRim=false, frameDrop=0, orbitClearance=0, verticalShift=0, zoom=1,pan={x:0,y:0},lockZoomFraming=false,
}:BoardCameraOptions={}) {
  if(width<1||height<1)return;
  const r=(terrace?78:distance)*scale;
  // Fit a single reference composition inside the actual viewport. This is
  // continuous across orientation changes; the other dimension reveals more
  // of the same world, not a separately resized image or a stretched lens.
  const referenceAspect=terrace?1.38:1.26;
  const framingHeight=Math.min(height,width/referenceAspect);
  const framingWidth=referenceAspect*framingHeight;
  const baselineHeight=showTableRim?Math.min(framingHeight,standardBoardHeight(width)):framingHeight;
  const lens=terrace?78/Math.max(21,26*framingHeight/framingWidth)*framingHeight/height:focal*baselineHeight/height*(1-.25*orbitClearance);
  // A higher, wider view on the diagonals reveals the floor between the
  // far armchair and the marble rim without moving any of the furniture.
  const orbitElevation=elevation+Math.PI/15*orbitClearance;
  camera.position.set(r*Math.cos(orbitElevation)*Math.sin(angle),.08*scale+verticalShift+r*Math.sin(orbitElevation),r*Math.cos(orbitElevation)*Math.cos(angle));
  camera.lookAt(0,.08*scale+verticalShift,0);
  camera.fov=360/Math.PI*Math.atan(.5/lens);
  camera.zoom=zoom;
  const offset=terrace?-.012:.011;
  const baseOffset=-(frameDrop+offset)*baselineHeight+(framingHeight-baselineHeight)/2;
  // Preserve the approved 100–120% framing. Above 120%, ease toward a
  // centered board so the lens can zoom without the original lower framing
  // moving the playing surface off-screen. Pan shifts only the view window.
  const blend=Math.max(0,Math.min(1,(zoom-1.2)/.6));
  const framed=baseOffset+framingHeight*.68*(Math.min(zoom,1.2)-1);
  // Zen has a world-registered garden rendered from the same camera rays.
  // Keep the 100% projected look-at point fixed, so magnifying or shrinking
  // is a single optical transform of the table, terrace and distant garden.
  // The other rooms retain their approved recentering behavior.
  const recentered=lockZoomFraming?baseOffset:framed*(1-blend)+framingHeight*.035*blend;
  const clamped=clampBoardPan(pan,zoom);
  camera.setViewOffset(width,height,clamped.x*width,recentered+clamped.y*height,width,height);
  camera.updateMatrixWorld();
}

export default function BoardCamera({angle,scale=1,terrace=false,showTableRim=false,frameDrop=0,orbitClearance=0,verticalShift=0,lockZoomFraming=false}:BoardCameraOptions&{angle:number}){
  const {camera,size,invalidate}=useThree();
  const {zoom,pan}=useContext(BoardZoomContext);
  useLayoutEffect(()=>{
    if(!(camera instanceof PerspectiveCamera))return;
    positionBoardCamera(camera,angle,size.width,size.height,{scale,terrace,showTableRim,frameDrop,orbitClearance,verticalShift,zoom,pan,lockZoomFraming});
    invalidate();
  },[angle,scale,terrace,showTableRim,frameDrop,orbitClearance,verticalShift,zoom,pan,lockZoomFraming,camera,size,invalidate]);
  return null;
}
