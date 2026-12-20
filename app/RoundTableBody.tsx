"use client";
import type {ReactNode} from "react";
import {Vector2} from "three";
import {roundTableScale,roundTableSurfaceRadius,roundTableTop} from "./RoundTable";

const slabProfile=[
  [0,-1.463],[7.46,-1.463],[7.57,-1.44],[7.64,-1.37],
  [7.65,-1.14],[7.62,-1.065],[7.54,-1.007],[0,-1.007]
].map(([r,y])=>new Vector2(r,y));

export function RoundTableBody({slab,support,foot,surface,children}:{
  slab:ReactNode; support:ReactNode; foot:ReactNode; surface:ReactNode; children?:ReactNode;
}){
 return <group name="Shared circular table" scale={[roundTableScale,1,roundTableScale]}>
   {children}
   <mesh position={[0,-2.36,0]} raycast={()=>{}}>
    <cylinderGeometry args={[5.28,5.28,1.79,128]}/>
    {support}
   </mesh>
   <mesh position={[0,-3.17,0]} raycast={()=>{}}>
    <cylinderGeometry args={[5.44,5.52,.13,128]}/>
    {foot}
   </mesh>
   <mesh raycast={()=>{}}>
    <latheGeometry args={[slabProfile,160]}/>
    {slab}
   </mesh>
   <mesh position={[0,roundTableTop,0]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}}>
    <circleGeometry args={[roundTableSurfaceRadius/roundTableScale,160]}/>
    {surface}
   </mesh>
 </group>;
}
