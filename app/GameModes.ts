import type {ThreeSide} from "./ThreeChess";
export type GameMode = "local" | "ai" | "three" | "three-ai" | "three-coop-ai";
export const isThreeAI=(mode:GameMode)=>mode==="three-ai"||mode==="three-coop-ai";
export const isThreeMode=(mode:GameMode)=>mode==="three"||isThreeAI(mode);
export const isThreeAITurn=(mode:GameMode,side:ThreeSide,human:ThreeSide)=>mode==="three-ai"?side!==human:mode==="three-coop-ai"&&side==="g";
export const validMode=(mode:unknown):GameMode=>mode==="ai"||mode==="three"||mode==="three-ai"||mode==="three-coop-ai"?mode:"local";

export type ColorChoice="w"|"b"|"random";
export function resolveGameColor(choice:ColorChoice,random:()=>number=Math.random):"w"|"b"{
  return choice==="random"?(random()<.5?"w":"b"):choice;
}
