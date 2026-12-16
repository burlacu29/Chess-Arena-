"use client";
import {useLayoutEffect} from "react";
import {useThree} from "@react-three/fiber";
import {PerspectiveCamera} from "three";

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

export default function BoardCamera({angle,scale=1,terrace=false}:{angle:number;scale?:number;terrace?:boolean}){
  const {camera,size,invalidate}=useThree();
  useLayoutEffect(()=>{
    if(!(camera instanceof PerspectiveCamera))return;
    // A fixed long lens keeps the chairs inside the frame for the whole orbit.
    const r=(terrace?78:distance)*scale;
    const lens=terrace?78/Math.max(21,26*size.height/size.width):focal;
    camera.position.set(r*Math.cos(elevation)*Math.sin(angle),.08*scale+r*Math.sin(elevation),r*Math.cos(elevation)*Math.cos(angle));
    camera.lookAt(0,.08*scale,0);
    camera.fov=360/Math.PI*Math.atan(.5/lens);
    // Leave clearance for the thick Classic frame at diagonal views.
    const offset=terrace?-.012:.055-.044*Math.sin(2*angle)**2;
    camera.setViewOffset(size.width,size.height,0,-offset*size.height,size.width,size.height);
    invalidate();
  },[angle,scale,terrace,camera,size,invalidate]);
  return null;
}
