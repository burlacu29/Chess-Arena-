import { ThreeChess, type ThreeSide } from "./ThreeChess";
import type { ThreeMoveInput } from "./ThreeAI";
export type ThreeConditionalLine={id:string;prefix:string[];expected:ThreeMoveInput[];reply:ThreeMoveInput;human:ThreeSide};
const key=(m:ThreeMoveInput)=>m.from+"-"+m.to;
const history=(game:ThreeChess)=>game.history({verbose:true}).map(key);
const parse=(s:string):ThreeMoveInput=>{
  const m=/^([012]:[a-h][1-4])\s*[-–x>]\s*([012]:[a-h][1-4])$/.exec(s.trim());
  if(!m)throw Error("Enter moves like 1:e2-1:e4.");return {from:m[1],to:m[2]};
};
export function createThreeLine(game:ThreeChess,human:ThreeSide,expectedText:string,replyText:string,prepText=""):ThreeConditionalLine {
  const clone=game.clone(),expected:ThreeMoveInput[]=[];
  if(clone.isGameOver()||clone.eliminated().includes(human))throw Error("The human player is no longer active.");
  if(clone.turn()===human){if(!prepText.trim())throw Error("Enter your planned first move.");const prep=parse(prepText);clone.move(prep);expected.push(prep);}
  else if(prepText.trim())throw Error("Leave your first move blank while an AI is to move.");
  const guesses=expectedText.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
  if(!guesses.length)throw Error("Enter the expected AI move(s) in order.");
  for(const guess of guesses){
    if(clone.isGameOver()||clone.turn()===human)throw Error("Too many expected AI moves.");
    const mv=parse(guess);clone.move(mv);expected.push(mv);
  }
  if(clone.isGameOver()||clone.turn()!==human)throw Error("Predict both active AI turns before your reply.");
  const reply=parse(replyText);clone.move(reply);
  const prefix=history(game);
  return {id:JSON.stringify([prefix,expected.map(key),key(reply)]),prefix,expected,reply,human};
}
export function resolveThreeLines(game:ThreeChess,lines:ThreeConditionalLine[]){
  const h=history(game),remaining:ThreeConditionalLine[]=[];let hit:ThreeConditionalLine|undefined;
  for(const line of lines){
    const chain=[...line.prefix,...line.expected.map(key)];
    if(h.length>chain.length||!h.every((m,i)=>m===chain[i]))continue;
    if(h.length===chain.length){
      if(!hit&&!game.isGameOver()&&game.turn()===line.human&&game.moves({verbose:true}).some(m=>key(m)===key(line.reply)))hit=line;
    }else remaining.push(line);
  }
  return {remaining,hit};
}
