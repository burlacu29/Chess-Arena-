"use client";
import React, { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";

type Result = "" | "1-0" | "0-1" | "1/2-1/2" | "Cancelled";
type Snapshot = { moves:string[], result:Result, serial:number };

function replay(moves:string[]) {
  const board = new Chess();
  for (const move of moves) board.move(move);
  return board;
}

export function useMatch() {
  const [game,setGame] = useState(()=>new Chess());
  const [selected,setSelected] = useState<Square|null>(null);
  const [result,setResult] = useState<Result>("");
  const [serial,setSerial] = useState(0);
  const [offer,setOffer] = useState(false);
  const [room,setRoom] = useState("");
  const [watch,setWatch] = useState(false);
  const [connected,setConnected] = useState(false);
  const [error,setError] = useState("");
  const snapshot = useRef<Snapshot>({moves:[],result:"",serial:0});
  const channel = useRef<BroadcastChannel|null>(null);
  useEffect(()=>{
    const id = new URLSearchParams(location.search).get("watch");
    setWatch(!!id);
    setRoom(id || crypto.getRandomValues(new Uint32Array(4)).join("-"));
  },[]);
  useEffect(()=>{
    snapshot.current = {moves:game.history(),result,serial};
    if (!watch) channel.current?.postMessage(snapshot.current);
  },[game,result,serial,watch]);
  useEffect(()=>{
    if (!room || !window.BroadcastChannel) return;
    const link = new BroadcastChannel("chess-arena-"+room);
    channel.current = link;
    let last = Date.now();
    link.onmessage = ({data})=>{
      if (!watch) {
        if (data==="sync") link.postMessage(snapshot.current);
        return;
      }
      if (!Array.isArray(data?.moves)) return;
      last = Date.now();
      setConnected(true);
      if (JSON.stringify(data)===JSON.stringify(snapshot.current)) return;
      setGame(replay(data.moves));
      setResult(data.result);
      setSerial(data.serial);
    };
    if (watch) link.postMessage("sync");
    const timer = window.setInterval(()=>{
      if (!watch) return;
      if (Date.now()-last>12000) setConnected(false);
      link.postMessage("sync");
    },4000);
    return ()=>{clearInterval(timer);link.close();channel.current=null;};
  },[room,watch]);
  const turn = game.turn()==="w" ? "White" : "Black";
  const automatic = game.isCheckmate() ? (game.turn()==="w"?"0-1":"1-0")
    : game.isStalemate() || game.isInsufficientMaterial() ? "1/2-1/2" : "";
  const outcome = result || automatic;
  const locked = !room || watch || !!outcome;
  const message = watch && !connected ? "Waiting for the local match…" :
    outcome ? (game.isCheckmate()?"Checkmate · ":"")+outcome : turn+" to move";
  function move(from:string,to:string) {
    if (locked) return false;
    try {
      const next = replay(game.history());
      next.move({from,to,promotion:"q"});
      setGame(next);setSelected(null);setError("");setOffer(false);
      return true;
    } catch {setError("Choose a legal move for "+turn+".");return false;}
  }
  function play(square:Square) {
    if (locked) return;
    if (selected && move(selected,square)) return;
    if (game.get(square)?.color===game.turn()) {setSelected(square);setError("");}
  }
  function reset() {
    if (watch || !room) return;
    if (!window.confirm("Start a new local game? This clears the current game and notes.")) return;
    setGame(new Chess());setSelected(null);setResult("");setOffer(false);setError("");setSerial(x=>x+1);
  }
  function finish(label:string,value:Result) {
    if (locked || !window.confirm(label+"? This ends the local game.")) return;
    setResult(value);setSelected(null);setOffer(false);setError("");
  }
  return {game,selected,play,message,reset,serial,room,watch,connected,locked,turn,move,outcome,offer,
    error,finish,setOffer,clear:()=>{setSelected(null);setError("");}};
}

type Match = ReturnType<typeof useMatch>;
const tabs = ["Moves","Captures","Game Info","Chat","Notes","Options"];
const groups = [
  ["Match","Offer draw","Declare draw","Resign","Cancel game"],
  ["Study","Analyze the board","Game DB","Annotate","Conditional moves"],
  ["Preferences","Game settings","Board settings"],
  ["Share & help","PGN","Printer friendly","How to move?"]
];
const symbols:Record<string,string> = {p:"♟",r:"♜",b:"♝",n:"♞",q:"♛"};
export default function MatchMenu({m}:{m:Match}) {
  const {game,watch,locked,turn,outcome} = m;
  const [open,setOpen]=useState("");
  const [detail,setDetail]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");
  const [notes,setNotes]=useState("");
  const [comments,setComments]=useState<Record<number,string>>({});

  const [notation,setNotation]=useState(false);
  const [line,setLine]=useState("");
  const [analysis,setAnalysis]=useState("");
  const history=game.history({verbose:true});
  const count=history.length;
  useEffect(()=>{setLine("");setAnalysis("");setFrom("");setTo("");},[game]);
  const claim=game.isThreefoldRepetition()||game.isDrawByFiftyMoves();
  const unavailable:Record<string,string> = {
    "Game DB":"No connected game database",
    "Conditional moves":"Requires correspondence games",
    "Offer draw":locked?"Players in active games only":m.offer?"Offer pending":"",
    "Declare draw":locked?"Players in active games only":!claim?"Requires threefold repetition or 50 moves":"",
    "Resign":locked?"Players in active games only":"",
    "Cancel game":locked||count>0?"Players only, before move one":"",
    "Analyze the board":!outcome?"Available after the game":"",
    "Annotate":!count?"Make a move first":""
  };
  function pgn() {
    const copy=new Chess();
    const score=outcome && outcome!=="Cancelled"?outcome:"*";
    copy.setHeader("Event","Chess Arena local");copy.setHeader("Result",score);
    history.forEach((move,i)=>{
      copy.move(move.san);
      if(comments[i+1]) copy.setComment(comments[i+1].replace(/[{}]/g,""));
    });
    return copy.pgn();
  }
  function action(name:string){
    if(unavailable[name]) return;
    if(name==="Offer draw") return m.setOffer(true);
    if(name==="Resign") return m.finish(turn+" resigns",turn==="White"?"0-1":"1-0");
    if(name==="Cancel game") return m.finish("Cancel game","Cancelled");
    if(name==="Declare draw") return m.finish("Claim a draw","1/2-1/2");
    setDetail(detail===name?"":name);
  }
  return <div className="match" onKeyDown={e=>{if(e.key==="Escape"){setOpen("");setDetail("");}}}>
    <style>{css}</style>
    <div className="bar"><span>{watch?"Spectator":"Local match"}</span><strong role="status">{m.message}</strong>
      {!watch && <button onClick={m.reset}>New Game</button>}</div>
    {!watch && m.offer && !outcome && <div className="row">{turn} offers a draw. {turn==="White"?"Black":"White"}, accept?
      <button onClick={()=>m.finish("Accept draw","1/2-1/2")}>Accept</button>
      <button onClick={()=>m.setOffer(false)}>Decline</button></div>}
    {m.error && <p role="alert">{m.error}</p>}
    <div className="strip">{tabs.map((name,i)=><button key={name} aria-expanded={open===name}
      aria-controls={open===name?"match-panel":undefined} onClick={()=>{setOpen(open===name?"":name);setDetail("");}}>
      <span aria-hidden="true">{["♞","♟","ⓘ","✉","✎","⚙"][i]}</span>{name}</button>)}</div>
    {open && <div id="match-panel" role="region" aria-label={open}>
      {open==="Moves" && <>
        {!watch && <form className="row" onSubmit={e=>{e.preventDefault();m.move(from.toLowerCase(),to.toLowerCase());}}>
          <input disabled={locked} aria-label="From" placeholder="e2" maxLength={2} value={from} onChange={e=>setFrom(e.target.value)}/>
          <span>→</span>
          <input disabled={locked} aria-label="To" placeholder="e4" maxLength={2} value={to} onChange={e=>setTo(e.target.value)}/>
          <button disabled={locked||!from||!to}>Move</button>
          <button type="button" onClick={()=>{setFrom("");setTo("");m.clear();}}>Reset</button>
          <button type="button" disabled title="No other games waiting">Skip</button>
        </form>}
        <p>{!count?"No moves yet.":history.map((h,i)=><span key={i}>{i%2===0?Math.floor(i/2+1)+". ":""}{notation?h.from+"–"+h.to:h.san}{comments[i+1]?" ✎":""}　</span>)}</p>
      </>}
      {open==="Captures" && ["White","Black"].map((side,i)=><p key={side}>{side} captured　{history.filter(h=>h.color===(i?"b":"w")&&h.captured).map(h=>symbols[h.captured!]).join(" ")||"—"}</p>)}
      {open==="Game Info" && <>
        <p>Standard chess · Local · No clock · {count} half-moves</p>
        {watch ? <p>{m.connected?"Following this browser’s game · Read only":"Keep the host tab open in this browser."}</p> :
          <>{typeof BroadcastChannel!=="undefined" && m.room && <a target="_blank" rel="noopener" href={"?watch="+encodeURIComponent(m.room)}>Open spectator view ↗</a>}<p>Live in another tab of this browser only.</p></>}
      </>}
      {open==="Chat" && <p>Chat requires online players. This game is local.</p>}
      {open==="Notes" && <label>Personal notes · This tab only, until reload or a new game
        <textarea value={notes} onChange={e=>setNotes(e.target.value)}/></label>}
      {open==="Options" && <div className="groups">{groups.map(([group,...items])=>
        <div key={group}><h3>{group}</h3>{items.map(name=><React.Fragment key={name}>
          <button disabled={!!unavailable[name]} onClick={()=>action(name)}>{name}
            {unavailable[name] && <small>{unavailable[name]}</small>}</button>
          {detail===name && !unavailable[name] && <div className="sub">
            {name==="Game settings" && <label><input type="checkbox" checked={notation} onChange={()=>setNotation(!notation)}/> Coordinate notation</label>}
            {name==="Board settings" && <button onClick={()=>document.getElementById("chess-board-style")?.focus()}>Choose board theme ↑</button>}
            {name==="Annotate" && <label>Last move · {history[count-1]?.san}<textarea value={comments[count]||""} onChange={e=>setComments({...comments,[count]:e.target.value})}/>Included in your PGN</label>}
            {name==="PGN" && <a download="Chess-Arena.pgn" href={"data:text/plain;charset=utf-8,"+encodeURIComponent(pgn())}>Download PGN</a>}
            {name==="Printer friendly" && <button onClick={()=>window.print()}>Print scoresheet</button>}
            {name==="How to move?" && <>Select a piece, then its destination. Or use Moves to enter e2 and e4. Reset clears your selection. Pawns promote to queens.</>}
            {name==="Analyze the board" && <><label>Replay a line from the start in SAN<textarea placeholder="e4 e5 Nf3" value={line} onChange={e=>setLine(e.target.value)}/></label>
              <button onClick={()=>{try{setAnalysis(replay(line.trim().split(/\s+/).filter(Boolean)).fen());}catch{setAnalysis("Invalid line");}}}>Review line</button>
              {analysis==="Invalid line" ? analysis : analysis && <div style={{display:"grid",gridTemplateColumns:"repeat(8,1fr)"}}>{new Chess(analysis).board().flat().map((p,i)=><span key={i} style={{textAlign:"center",background:(Math.floor(i/8)+i)%2?"#aa7b51":"#f2d5a5",color:"#19110c"}}>{p ? "♔♕♖♗♘♙♚♛♜♝♞♟"["kqrbnp".indexOf(p.type)+(p.color==="b"?6:0)]:" "}</span>)}</div>}</>}
          </div>}
        </React.Fragment>)}</div>)}</div>}
    </div>}
    {detail==="Printer friendly" && <div className="sheet"><h2>Chess Arena · {m.message}</h2><p>{pgn()}</p></div>}
  </div>;
}

const css = `
.match{margin:12px auto;color:#ebd9b6;background:linear-gradient(120deg,#241a14,#100f10);border:1px solid #816438;border-radius:14px;overflow:hidden;font:15px/1.45 Georgia,serif;box-shadow:0 6px 22px #0005}
.match .bar,.match .row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 16px}
.match .bar span,.match h3{font:600 11px/1.6 Arial,sans-serif;text-transform:uppercase;letter-spacing:1.6px;color:#dcaf65}
.match strong{font:normal 18px Georgia,serif;color:#fff4db}
.match button,.match a{font:inherit;color:#ffe2ab;background:#ffffff06;padding:9px 12px;border:1px solid #ae884346;border-radius:8px;min-height:42px}
.match button:disabled{opacity:1;color:#b9a991}
.match button:hover:enabled,.match button[aria-expanded=true]{background:#53391e;color:#fff4d8}
.match :focus-visible{outline:2px solid #e8bb67;outline-offset:-3px}
.match .strip{display:grid;grid-template-columns:repeat(6,1fr);border-top:1px solid #886d425c}
.match .strip button{font-size:17px;border:none;border-radius:0;padding:12px 2px}
.match .strip button span{color:#e8bc78;margin-right:6px}
.match button[aria-expanded=true]{box-shadow:inset 0 -2px #e8bc78}
#match-panel{padding:16px;border-top:1px solid #816438;overflow-wrap:anywhere}
.match .groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(185px,100%),1fr));gap:16px}
.match h3{margin:0 0 8px}
.match .groups button{display:block;width:100%;text-align:left;margin:4px 0}
.match .sub,.match small{display:block;font:13px/1.5 Arial,sans-serif;color:#d2c0a5}
.match .sub{padding:8px;background:#0003}
.match a{display:inline-block}
.match .row{justify-content:flex-start;padding:8px}
.match textarea,.match input:not([type=checkbox]){background:#100e0e;border:1px solid #846841;border-radius:6px;padding:10px;color:#fff;font-size:16px;width:62px}
.match textarea{display:block;min-height:90px;width:100%;margin:8px 0}
.match pre{overflow:auto}
.match [role=alert]{padding:0 12px;color:#ffbe97}
.match .sheet{display:none}
@media(max-width:760px){.match .strip{grid-template-columns:repeat(3,1fr)}.match .strip button{font-size:15px}.match .bar{padding:8px}.match .bar span{display:none}}
@media print{main:has(.sheet)>*:not(.match),.match:has(.sheet)>*:not(.sheet){display:none!important}.match .sheet{display:block;color:black;background:white;padding:16px;white-space:pre-wrap}}
`;
