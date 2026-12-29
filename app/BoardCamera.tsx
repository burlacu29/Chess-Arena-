"use client";
import {createContext,useContext,useLayoutEffect} from "react";
export const BoardZoomContext=createContext(1);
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

type BoardCameraOptions = {scale?:number; terrace?:boolean; showTableRim?:boolean; frameDrop?:number; orbitClearance?:number; verticalShift?:number;zoom?:number};

export function positionBoardCamera(camera:PerspectiveCamera, angle:number, width:number, height:number, {
  scale=1, terrace=false, showTableRim=false, frameDrop=0, orbitClearance=0, verticalShift=0, zoom=1,
}:BoardCameraOptions={}) {
  if(width<1||height<1)return;
  const r=(terrace?78:distance)*scale;
  const baselineHeight=showTableRim?Math.min(height,standardBoardHeight(width)):height;
  const lens=terrace?78/Math.max(21,26*height/width):focal*baselineHeight/height*(1-.25*orbitClearance);
  // A higher, wider view on the diagonals reveals the floor between the
  // far armchair and the marble rim without moving any of the furniture.
  const orbitElevation=elevation+Math.PI/15*orbitClearance;
  camera.position.set(r*Math.cos(orbitElevation)*Math.sin(angle),.08*scale+verticalShift+r*Math.sin(orbitElevation),r*Math.cos(orbitElevation)*Math.cos(angle));
  camera.lookAt(0,.08*scale+verticalShift,0);
  camera.fov=360/Math.PI*Math.atan(.5/lens);
  camera.zoom=zoom;
  const offset=terrace?-.012:.011;
  camera.setViewOffset(width,height,0,-(frameDrop+offset)*baselineHeight+(height-baselineHeight)/2+height*.68*(zoom-1),width,height);
  camera.updateMatrixWorld();
}

export default function BoardCamera({angle,scale=1,terrace=false,showTableRim=false,frameDrop=0,orbitClearance=0,verticalShift=0}:BoardCameraOptions&{angle:number}){
  const {camera,size,invalidate}=useThree();
  const zoom=useContext(BoardZoomContext);
  useLayoutEffect(()=>{
    if(!(camera instanceof PerspectiveCamera))return;
    positionBoardCamera(camera,angle,size.width,size.height,{scale,terrace,showTableRim,frameDrop,orbitClearance,verticalShift,zoom});
    invalidate();
  },[angle,scale,terrace,showTableRim,frameDrop,orbitClearance,verticalShift,zoom,camera,size,invalidate]);
  return null;
}
