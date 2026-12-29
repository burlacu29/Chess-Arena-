import {Chess} from "chess.js";
import {ThreeChess,type ThreeCell,type ThreeSide} from "./ThreeChess";
import {isThreeMode,type GameMode} from "./GameModes";
import {newChessClock,type ChessClock,type TimeControl} from "./ChessClock";
import type {AIDifficulty} from "./ChessAI";
import type {ThreeAIDifficulty} from "./ThreeAI";
export const MATCH_SESSION_KEY="cesarena-active-match-v1";
export type MatchResult=""|"1-0"|"0-1"|"1/2-1/2"|"Cancelled";
export type SavedMatch={
 version:1;room:string;mode:GameMode;serial:number;result:MatchResult;
 moves:string[];threeMoves:{from:ThreeCell;to:ThreeCell}[];
 clock:ChessClock;timeControl:TimeControl;humanSide:"w"|"b";threeHumanSide:ThreeSide;
 aiRandom:boolean;difficulty:AIDifficulty;threeDifficulty:ThreeAIDifficulty;
};
const modes=new Set(["local","ai","three","three-ai","three-coop-ai"]);
const results=new Set(["","1-0","0-1","1/2-1/2","Cancelled"]);
const difficulties=new Set(["easy","medium","hard"]);
function validClock(value:unknown,control:TimeControl):value is ChessClock{
 if(!value||typeof value!=="object")return false;
 const c=value as ChessClock,limit=newChessClock(control);
 return [c.w,c.b,c.since].every(n=>Number.isFinite(n)&&n>=0)&&
  (c.active===null||c.active==="w"||c.active==="b")&&
  c.w<=limit.w&&c.b<=limit.b&&c.perMove===limit.perMove;
}
export function restoreMatch(raw:string|null){
 if(!raw)return null;
 try{
  const s=JSON.parse(raw) as SavedMatch;
  if(s?.version!==1||typeof s.room!=="string"||!/^\d+(?:-\d+){3}$/.test(s.room)||
    !modes.has(s.mode)||!results.has(s.result)||!Number.isSafeInteger(s.serial)||s.serial<0||
    !Array.isArray(s.moves)||!Array.isArray(s.threeMoves)||s.moves.length>10000||s.threeMoves.length>10000||
    !["10m","2d","3d"].includes(s.timeControl)||!["w","b"].includes(s.humanSide)||
    !["w","b","g"].includes(s.threeHumanSide)||typeof s.aiRandom!=="boolean"||
    !difficulties.has(s.difficulty)||!["easy","medium","hard","very-hard"].includes(s.threeDifficulty)||
    !validClock(s.clock,s.mode==="local"?s.timeControl:"10m"))return null;
  const game=new Chess(),threeGame=new ThreeChess();
  if(isThreeMode(s.mode)){
    if(s.moves.length)return null;
    for(const move of s.threeMoves){if(typeof move?.from!=="string"||typeof move?.to!=="string")return null;threeGame.move(move);}
  }else{
    if(s.threeMoves.length)return null;
    for(const move of s.moves){if(typeof move!=="string")return null;game.move(move);}
  }
  return {saved:s,game,threeGame};
 }catch{return null;}
}
export type HistoricalMove<T extends string=string>={from:T;to:T;color:ThreeSide;san:string};
export function latestOpponentMove<T extends string>(history:readonly HistoricalMove<T>[],mode:GameMode,humanSide:"w"|"b",threeHumanSide:ThreeSide,watch=false):HistoricalMove<T>|null{
 for(let i=history.length-1;i>=0;i--){
  const m=history[i];
  if(watch||mode==="local"||mode==="three"||(mode==="ai"&&m.color!==humanSide)||
    (mode==="three-ai"&&m.color!==threeHumanSide)||(mode==="three-coop-ai"&&m.color==="g"))return m;
 }
 return null;
}
