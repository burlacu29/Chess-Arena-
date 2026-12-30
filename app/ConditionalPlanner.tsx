"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import type {Chess,Square} from "chess.js";
import {previewConditionalBranch,type ConditionalMoveOption,type ConditionalLine} from "./ConditionalMoves";
const files="abcdefgh",glyphs:Record<string,string>={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
const side=(s:"w"|"b")=>s==="w"?"White":"Black";
export default function ConditionalPlanner({game,mode,humanSide,onSave,onClose,rules,status,onRemove}:{game:Chess;mode:"local"|"ai";humanSide:"w"|"b";onSave:(expected:string,reply:string,prep?:string)=>boolean;onClose:()=>void;rules:ConditionalLine[];status:string;onRemove:(id:string)=>void}){
 const [localPlan,setLocalPlan]=useState<"own"|"opponent">("own");
 const [prep,setPrep]=useState(""),[expected,setExpected]=useState(""),[reply,setReply]=useState("");
 const [selected,setSelected]=useState<Square|null>(null),[hint,setHint]=useState("");
 const dialog=useRef<HTMLDivElement>(null),closeButton=useRef<HTMLButtonElement>(null);
 const needsPrep=mode==="ai"?game.turn()===humanSide:localPlan==="own";
 const playingSide=mode==="ai"?humanSide:needsPrep?game.turn():game.turn()==="w"?"b":"w";
 const preview=useMemo(()=>previewConditionalBranch(game,needsPrep,prep,expected,reply),[game,needsPrep,prep,expected,reply]);
 const choices=preview.phase==="prep"?preview.first:preview.phase==="expected"?preview.opponent:preview.phase==="reply"?preview.response:[];
 const targetMoves=selected?choices.filter(m=>m.from===selected):[];
 function choose(phase:"prep"|"expected"|"reply",value:string){
   if(phase==="prep"){setPrep(value);setExpected("");setReply("");}
   else if(phase==="expected"){setExpected(value);setReply("");}
   else setReply(value);
   setSelected(null);setHint("");
 }
 function boardTap(square:Square){
  if(preview.phase==="complete")return;
  if(selected===square){setSelected(null);return;}
  const moves=targetMoves.filter(m=>m.to===square);
  if(moves.length===1){choose(preview.phase,moves[0].value);return;}
  if(moves.length>1){setHint("This move has promotion choices. Select the piece in the legal move list.");return;}
  if(choices.some(m=>m.from===square)){setSelected(square);setHint("");}
 }
 function clear(){setPrep("");setExpected("");setReply("");setSelected(null);setHint("");}
 const fen=game.fen();useEffect(clear,[fen]);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;closeButton.current?.focus();return()=>previous?.focus();},[]);
 function field(label:string,phase:"prep"|"expected"|"reply",value:string,options:ConditionalMoveOption[]){return <label className="arena-plan-field">{label}<select aria-label={label} value={value} disabled={!options.length} onChange={e=>choose(phase,e.target.value)}><option value="">Choose a legal move…</option>{options.map(m=><option key={m.value} value={m.value}>{m.san} ({m.from}–{m.to}{m.promotion?" = "+m.promotion.toUpperCase():""})</option>)}</select></label>}
 const ranks=playingSide==="w"?[8,7,6,5,4,3,2,1]:[1,2,3,4,5,6,7,8];
 const columns=playingSide==="w"?[...files]:[...files].reverse();
 const phaseName=preview.phase==="prep"?"1. Your intended move":preview.phase==="expected"?"2. Predict the opponent's move":preview.phase==="reply"?"3. Choose your conditional reply":"Branch preview complete";
 return <div className="arena-planner-overlay" onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();onClose();}if(e.key==="Tab"){const focus=[...(dialog.current?.querySelectorAll<HTMLElement>("button:not([disabled]),select:not([disabled]),[tabindex='0']")||[])].filter(el=>el.offsetParent!==null);if(focus.length&&e.shiftKey&&document.activeElement===focus[0]){e.preventDefault();focus.at(-1)?.focus();}else if(focus.length&&!e.shiftKey&&document.activeElement===focus.at(-1)){e.preventDefault();focus[0].focus();}}}}>
  <div ref={dialog} className="arena-planner" role="dialog" aria-modal="true" aria-label="Conditional Moves planner">
   <div className="arena-planner-heading"><div><h2>Conditional Moves</h2><p>Hypothetical branch · live board unchanged{mode==="ai"?" · AI paused while planning":""}</p></div><button ref={closeButton} type="button" onClick={onClose}>Resume game</button></div>
   {mode==="local"&&<label className="arena-plan-field">Plan for<select aria-label="Plan for" value={localPlan} onChange={e=>{setLocalPlan(e.target.value as "own"|"opponent");clear();}}><option value="own">{side(game.turn())}: plan my first move</option><option value="opponent">{side(game.turn()==="w"?"b":"w")}: opponent to move now</option></select></label>}
   <div className="arena-planner-body">
    <div><p className="arena-plan-step">{phaseName} · {side(preview.board.turn())} to move in preview</p><div className="arena-plan-board" aria-label="Hypothetical chess board">
     {ranks.flatMap(rank=>columns.map(file=>{const square=(file+rank) as Square,piece=preview.board.get(square),from=choices.some(m=>m.from===square),target=targetMoves.some(m=>m.to===square);return <button key={square} type="button" data-square={square} data-selected={selected===square} data-target={target} data-light={(rank+files.indexOf(file))%2===0} disabled={!from&&!target&&selected!==square} aria-label={`${square}${piece?" "+side(piece.color)+" "+piece.type:" empty"}${target?" legal destination":""}`} onClick={()=>boardTap(square)}><span aria-hidden="true">{piece?glyphs[piece.color+piece.type]:target?"•":""}</span><small>{square}</small></button>}))}</div><p>Tap a highlighted move or use the legal move lists. This board is analysis only.</p>{hint&&<p role="status">{hint}</p>}</div>
    <div className="arena-plan-controls">
     {needsPrep&&field("Planned first move","prep",prep,preview.first)}
     {field("Expected opponent move","expected",expected,preview.opponent)}
     {field("Conditional reply","reply",reply,preview.response)}
     {preview.error&&<p role="alert">{preview.error}</p>}
     <div className="arena-plan-actions"><button type="button" disabled={!preview.complete} onClick={()=>{if(onSave(expected,reply,needsPrep?prep:undefined)){setExpected("");setReply("");setSelected(null);setHint("");}}}>Save branch</button><button type="button" onClick={clear}>Clear preview</button></div>
     <p>Saving stores only this verified if-then line. Play your intended first move normally; the reply will play only after the exact predicted opponent move.</p>
     {status&&<p role="status">{status}</p>}
     <h3>Queued branches ({rules.length})</h3>{!rules.length?<p>None yet.</p>:rules.map(rule=><div key={rule.id} className="arena-plan-queued"><span>{rule.prepSan?rule.prepSan+" · ":""}If {rule.expectedSan} → {rule.replySan}</span><button type="button" onClick={()=>onRemove(rule.id)}>Remove</button></div>)}
    </div>
   </div>
  </div>
 </div>;
}
