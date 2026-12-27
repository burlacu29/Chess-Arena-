import { ThreeChess } from "./ThreeChess";
import { chooseThreeAIMove, type ThreeMoveInput, type ThreeAIDifficulty } from "./ThreeAI";
type Request={id:number;history:ThreeMoveInput[];difficulty:ThreeAIDifficulty};
const worker=self as unknown as {onmessage:((event:MessageEvent<Request>)=>void)|null;postMessage:(value:unknown)=>void};
worker.onmessage=({data})=>{
  try {
    const game=new ThreeChess();
    for(const move of data.history)game.move(move);
    worker.postMessage({id:data.id,move:chooseThreeAIMove(game,data.difficulty)});
  } catch(e){worker.postMessage({id:data.id,error:e instanceof Error?e.message:"Three-player AI failed"});}
};
export {};
