"use client";
import {useLayoutEffect} from "react";
import {useThree} from "@react-three/fiber";
import type {Scene} from "three";
const MOBILE_PORTRAIT="(orientation: portrait) and (max-width: 760px), (orientation: portrait) and (pointer: coarse) and (max-width: 1100px)";
const STOPS=48,INTERVAL=140;
const stageColor=[24,18,26] as const;
export type RGB=readonly [number,number,number];
export function edgeGradient(row:Uint8Array,width:number,premultiplied:boolean,background:RGB=stageColor,count=STOPS){
 if(width<1||row.length<width*4)return "";
 const n=Math.max(2,Math.min(count,width));const colors:string[]=[];
 for(let i=0;i<n;i++){
  const t=i/(n-1),x=Math.round(t*(width-1));
  // Endpoint samples are exact; a tiny 3-pixel sample suppresses subpixel
  // aliasing in the interpolated colours between anchors, not the scene.
  const radius=i===0||i===n-1?0:1;const sums=[0,0,0];let pixels=0;
  for(let px=Math.max(0,x-radius);px<=Math.min(width-1,x+radius);px++){
   const k=px*4,a=row[k+3]/255;pixels++;
   for(let c=0;c<3;c++)sums[c]+=Math.min(255,(premultiplied?row[k+c]:row[k+c]*a)+background[c]*(1-a));
  }
  const rgb=sums.map(v=>Math.max(0,Math.min(255,Math.round(v/pixels))));colors.push(`rgb(${rgb.join(" ")}) ${(t*100).toFixed(3)}%`);
 }
 return `linear-gradient(90deg,${colors.join(",")})`;
}
export function readPortraitEdges(context:WebGLRenderingContext|WebGL2RenderingContext){
 const width=context.drawingBufferWidth,height=context.drawingBufferHeight;
 if(width<2||height<2||context.isContextLost())return null;
 const top=new Uint8Array(width*4),bottom=new Uint8Array(width*4);
 const premultiplied=context.getContextAttributes()?.premultipliedAlpha??true;
 // Called synchronously after the final default-framebuffer render, before
 // a non-preserved drawing buffer is cleared. Never read a reflection FBO.
 context.readPixels(0,height-1,width,1,context.RGBA,context.UNSIGNED_BYTE,top);
 context.readPixels(0,0,width,1,context.RGBA,context.UNSIGNED_BYTE,bottom);
 // Transparent pixels are real samples composited against the stage.
 if(context.isContextLost())return null;
 return {top:edgeGradient(top,width,premultiplied),bottom:edgeGradient(bottom,width,premultiplied)};
}
/** Use actual rendered colours from all royal rooms, but only outside the
 * unchanged portrait frame. No copied image, additional geometry or renderer
 * settings. Sampling two single-pixel rows is throttled and only on demand. */
export default function PortraitEdgeSampler(){
 const {gl,scene,camera,invalidate}=useThree();
 useLayoutEffect(()=>{
  const stage=gl.domElement.closest<HTMLElement>(".classic-stage");if(!stage)return;
  const media=window.matchMedia(MOBILE_PORTRAIT);let last=-Infinity,pending:number|undefined;
  const clear=()=>{stage.style.removeProperty("--portrait-top-samples");stage.style.removeProperty("--portrait-bottom-samples");delete stage.dataset.portraitEdgeSampled;};
  const sync=()=>{if(pending!==undefined){clearTimeout(pending);pending=undefined;}last=-Infinity;clear();if(media.matches)invalidate();};
  const previous=scene.onAfterRender;
  const after:Scene["onAfterRender"]=function(...args){
   previous.apply(scene,args);
   const [renderer,renderedScene,renderedCamera]=args;
   if(!media.matches||renderer!==gl||renderedScene!==scene||renderedCamera!==camera||renderer.getRenderTarget()!==null)return;
   const now=performance.now();
   if(now-last<INTERVAL){if(pending===undefined)pending=window.setTimeout(()=>{pending=undefined;invalidate();},Math.ceil(INTERVAL-(now-last)));return;}
   last=now;if(pending!==undefined){clearTimeout(pending);pending=undefined;}
   try{
    const colors=readPortraitEdges(renderer.getContext());if(!colors)return;
    stage.style.setProperty("--portrait-top-samples",colors.top);stage.style.setProperty("--portrait-bottom-samples",colors.bottom);stage.dataset.portraitEdgeSampled="true";
   }catch{/* Context loss/readback unavailable: retain the calibrated palette. */}
  };
  scene.onAfterRender=after;media.addEventListener("change",sync);if(media.matches)invalidate();
  return()=>{if(pending!==undefined)clearTimeout(pending);media.removeEventListener("change",sync);if(scene.onAfterRender===after)scene.onAfterRender=previous;clear();};
 },[gl,scene,camera,invalidate]);
 return null;
}
