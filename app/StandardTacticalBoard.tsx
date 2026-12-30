"use client";
import type {Chess,Square} from "chess.js";
import type {HistoricalMove} from "./MatchPersistence";
const files="abcdefgh";
const glyph:Record<string,string>={k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
const names:Record<string,string>={k:"king",q:"queen",r:"rook",b:"bishop",n:"knight",p:"pawn"};
/** Alternate projection of the SAME live game; no separate board or engine. */
export default function StandardTacticalBoard({game,selected,play,orientation,lastMove}:{game:Chess;selected:Square|null;play:(cell:Square)=>void;orientation:"w"|"b";lastMove?:HistoricalMove|null}){
 const legal=new Set(selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[]);
 const ranks=orientation==="w"?[8,7,6,5,4,3,2,1]:[1,2,3,4,5,6,7,8];
 const columns=[...files];if(orientation==="b")columns.reverse();
 return <div className="arena-tactical" aria-label="Two-player overhead tactical board">
  <svg viewBox="-.18 -.18 8.36 8.36" role="group" aria-label="Overhead board">
   <rect x="-.18" y="-.18" width="8.36" height="8.36" rx=".09" fill="#33241a" stroke="#ba9362" strokeWidth=".055"/>
   {ranks.flatMap((rank,y)=>columns.map((file,x)=>{
    const cell=(file+rank) as Square,piece=game.get(cell),chosen=selected===cell,last=lastMove?.from===cell||lastMove?.to===cell,possible=legal.has(cell),light=(files.indexOf(file)+rank)%2===0;
    return <g role="button" aria-label={cell+(piece?" "+(piece.color==="w"?"white ":"black ")+names[piece.type]:" empty")} data-cell={cell} data-selected={chosen} data-target={possible} tabIndex={0} key={cell}
      onClick={e=>{e.stopPropagation();play(cell);}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();play(cell);}}}>
     <rect x={x} y={y} width="1" height="1" fill={chosen?"#a05aff":light?"#d6b787":"#654e39"} stroke={!chosen&&last?"#efb954":"#493626"} strokeWidth={last&&!chosen?".05":".012"}/>
     {possible&&<circle cx={x+.5} cy={y+.5} r={piece?".41":".12"} fill={piece?"none":"#227b5d"} stroke="#a9f3c3" strokeWidth=".045" pointerEvents="none"/>}
     {piece&&<text x={x+.5} y={y+.77} fontSize=".81" fontFamily="Arial, DejaVu Sans, sans-serif" textAnchor="middle" fill={piece.color==="w"?"#fff4d8":"#262832"} stroke={piece.color==="w"?"#362f25":"#fff6dc"} strokeWidth=".03" paintOrder="stroke" pointerEvents="none">{glyph[piece.type]}</text>}
     {x===0&&<text x={x+.07} y={y+.17} fontSize=".15" fill={light?"#513f2d":"#f2dfb6"} pointerEvents="none">{rank}</text>}
     {y===7&&<text x={x+.9} y={y+.93} textAnchor="end" fontSize=".14" fill={light?"#513f2d":"#f2dfb6"} pointerEvents="none">{file}</text>}
    </g>;
   }))}
  </svg>
 </div>;
}
