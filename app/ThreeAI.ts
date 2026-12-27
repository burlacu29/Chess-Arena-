import { ThreeChess, THREE_CELLS, type ThreeMove, type ThreeSide } from "./ThreeChess";

export type ThreeAIDifficulty = "easy" | "medium" | "hard" | "very-hard";
export type ThreeMoveInput = {from:string,to:string};
const settings = {
  easy: {depth:1,width:5,ms:160,nodes:80},
  medium: {depth:1,width:18,ms:400,nodes:220},
  hard: {depth:2,width:9,ms:850,nodes:700},
  "very-hard": {depth:3,width:10,ms:1550,nodes:1700},
};
const value = {p:100,n:320,b:330,r:500,q:900,k:0};
const sides: ThreeSide[]=["w","b","g"];
function evalFor(game:ThreeChess,side:ThreeSide) {
  if(game.eliminated().includes(side))return -100000;
  if(game.winner()===side)return 100000;
  let score=0;
  for(const cell of THREE_CELLS){
    const p=game.get(cell);if(!p)continue;
    const rank=Number(cell.slice(-1)), home=Number(cell[0])===sides.indexOf(p.color);
    const developed=p.type==="p"?(home?rank-2:5-rank)*5:0;
    score+=(value[p.type]+developed)*(p.color===side?1:-.5);
  }
  if(game.isCheck(side))score-=45;
  for(const other of sides)if(other!==side&&game.isCheck(other))score+=15;
  return score;
}
function order(game:ThreeChess) {
  return game.moves({verbose:true}).sort((a,b)=>priority(b)-priority(a)||a.lan.localeCompare(b.lan));
}
function priority(m:ThreeMove){return (m.captured?1000+value[m.captured]*10-value[m.piece]:0)+(m.promotion?9000:0)+(m.special?.startsWith("castle")?70:0)+Number(m.to.slice(-1))*3;}
/** Each AI controls one distinct army. Max-N: on each ply the acting army
 * maximises its own evaluation. Bounded worker search, legal fallback. */
export function chooseThreeAIMove(game:ThreeChess,difficulty:ThreeAIDifficulty):ThreeMoveInput|null{
  if(game.isGameOver())return null;
  const legal=order(game);if(!legal.length)return null;
  const conf=settings[difficulty]??settings.medium;
  const deadline=Date.now()+conf.ms;let nodes=0;
  const stop=Symbol("budget");
  const budget=()=>{if(++nodes>conf.nodes||Date.now()>=deadline)throw stop;};
  function search(g:ThreeChess,depth:number):number[]{
    budget();
    if(depth===0||g.isGameOver())return sides.map(s=>evalFor(g,s));
    let best:number[]|null=null;const idx=sides.indexOf(g.turn());
    for(const mv of order(g).slice(0,conf.width)){
      const next=g.clone();next.move(mv);
      const score=search(next,depth-1);
      if(!best||score[idx]>best[idx])best=score;
    }
    return best??sides.map(s=>evalFor(g,s));
  }
  let best=legal[0],index=sides.indexOf(game.turn());
  for(let depth=1;depth<=conf.depth;depth++){
    let candidate=best,score=-Infinity;
    try{
      for(const mv of [best,...legal.filter(m=>m.lan!==best.lan)].slice(0,conf.width)){
        budget();const next=game.clone();next.move(mv);
        const evaluated=search(next,depth-1)[index];
        if(evaluated>score){score=evaluated;candidate=mv;}
      }
      best=candidate;
    }catch(e){if(e!==stop)throw e;break;}
  }
  return {from:best.from,to:best.to};
}
