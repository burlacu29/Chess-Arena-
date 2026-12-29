import type {Chess} from "chess.js";
import type {GameMode} from "./GameModes";
import type {ThreeChess,ThreeSide} from "./ThreeChess";
export type MatchResultSummary={label:string;title:string;description:string;celebrate:boolean};
const names:Record<ThreeSide,string>={w:"White",b:"Black",g:"Third"};
export function checkmateSummary(game:Chess,mode:GameMode,humanSide:"w"|"b",watch=false):MatchResultSummary|null{
 if(!game.isCheckmate())return null;
 const losing=game.turn(),winning=losing==="w"?"b":"w";
 if(mode==="ai"&&!watch){
  return winning===humanSide?
   {label:"Checkmate",title:"Congratulations!",description:`You win as ${names[winning]}. Your AI opponent (${names[losing]}) has been checkmated.`,celebrate:true}:
   {label:"Checkmate",title:"Game over",description:`The AI wins as ${names[winning]}. You lost as ${names[losing]}. Ready for a rematch?`,celebrate:false};
 }
 return {label:"Checkmate",title:`Congratulations, ${names[winning]}!`,description:`${names[winning]} wins. ${names[losing]} has been checkmated. Well played!`,celebrate:true};
}
export function threeResultSummary(game:ThreeChess,mode:GameMode,humanSide:ThreeSide,watch=false):MatchResultSummary|null{
 const winner=game.winner();
 if(game.isGameOver()){
  if(!winner)return {label:"Game complete",title:"Draw",description:"No surviving army. Well played!",celebrate:false};
  const humanLost=!watch&&mode==="three-ai"&&winner!==humanSide||!watch&&mode==="three-coop-ai"&&winner==="g";
  return {label:"Game complete",title:humanLost?"Game over":`Congratulations, ${names[winner]}!`,description:`${names[winner]} wins. ${game.eliminated().map(s=>names[s]).join(" and ")} eliminated.`,celebrate:!humanLost};
 }
 if(!watch&&mode==="three-ai"&&game.eliminated().includes(humanSide))
  return {label:"Army eliminated",title:"Game over for you",description:`Your ${names[humanSide]} army has been eliminated. Ready for a rematch?`,celebrate:false};
 return null;
}
