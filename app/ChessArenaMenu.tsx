"use client";

import { useEffect, useState, type ReactNode } from "react";

import type {ColorChoice} from "./GameModes";
type MenuProps = { newGameRequest?:number; onPlayAI?:(color:ColorChoice)=>boolean; onTwoPlayers?:(color:ColorChoice)=>boolean; onThreePlayers?:()=>void; onOneHumanTwoAI?:()=>void; onMoneyPreview?:(format:"human"|"ai")=>void; onTournamentPreview?:()=>void; settings?:ReactNode; modeLabel?:string };

const entries = [
  { icon: "♟", title: "New Game", action: "new" },
  { icon: "🏆", title: "Tournaments", action: "tournaments" },
  { icon: "⚙", title: "Settings", action: "settings" },
];

const moneyEntries=[{icon:"♔",title:"Human vs Human · preview",action:"money-human"},{icon:"♞",title:"Human vs AI · preview",action:"money-ai"}];
const gameEntries = [
  { icon: "♔", title: "Two players", action: "two-players" },
  { icon: "♚", title: "Three players", action: "three-players" },
  { icon: "♞", title: "1 Human vs AI", action: "player-ai" },
  { icon: "♞", title: "1 Human vs 2 AI", action: "one-human-two-ai" },
  { icon: "♜", title: "Play for Money (preview)", action: "money" },
];

export default function ChessArenaMenu({ newGameRequest=0,onPlayAI,onTwoPlayers,onThreePlayers,onOneHumanTwoAI,onMoneyPreview,onTournamentPreview,settings,modeLabel }: MenuProps) {
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState("");
  const [showSettings,setShowSettings]=useState(false);

  const [newGameOpen,setNewGameOpen]=useState(false);
  const [moneyOpen,setMoneyOpen]=useState(false);
  const [colorMode,setColorMode]=useState<"local"|"ai"|null>(null);
  useEffect(()=>{if(newGameRequest>0){setExpanded(true);setNewGameOpen(true);setMoneyOpen(false);setColorMode(null);setShowSettings(false);}},[newGameRequest]);
  function startWithColor(color:ColorChoice){
    const started=colorMode==="ai"?onPlayAI?.(color):onTwoPlayers?.(color);
    if(started){setColorMode(null);setNewGameOpen(false);setExpanded(false);setNotice("");}
  }
  function select(action: string) {
    if(action==="new"){setNewGameOpen(true);setMoneyOpen(false);setColorMode(null);setNotice("");return;}
    if(action==="money"){setMoneyOpen(true);return;}
    if(action==="player-ai"||action==="two-players"){setColorMode(action==="player-ai"?"ai":"local");setNotice("");return;}
    setNewGameOpen(false);setMoneyOpen(false);
    setExpanded(false);
    if(action==="settings"){setShowSettings(v=>!v);setNotice("");return;}
    setShowSettings(false);
    if (action === "one-human-two-ai") { onOneHumanTwoAI?.(); setNotice(""); return; }
    if (action === "three-players") { onThreePlayers?.(); setNotice(""); return; }
    if(action==="money-human"||action==="money-ai"){onMoneyPreview?.(action==="money-ai"?"ai":"human");document.getElementById("play-for-money")?.scrollIntoView({behavior:"smooth",block:"start"});return;}
    const ids: Record<string, string> = {
      tournaments: "chess-tournaments",
    };
    if (ids[action]) {
      if(action==="tournaments")onTournamentPreview?.();
      document.getElementById(ids[action])?.scrollIntoView({ behavior: "smooth", block: "start" });
      setNotice("");
    } else {
      setNotice("Settings — coming soon");
    }
  }

  return (
    <nav className="arena-menu" aria-label="Chess Arena menu" onKeyDown={e=>{if(e.key==="Escape"){setExpanded(false);setNewGameOpen(false);setMoneyOpen(false);setColorMode(null);setShowSettings(false);}}} style={{ width: "100%", maxWidth: 250, color: "#f6e5c4", fontFamily: "Arial, sans-serif" }}>
      <button
        type="button"
        onClick={() => {setShowSettings(false);setNewGameOpen(false);setMoneyOpen(false);setColorMode(null);setExpanded(!expanded);}}
        aria-expanded={expanded}
        style={{
          display: "block", width: "100%", textAlign: "left", cursor: "pointer",
          padding: "10px 14px", background: "rgba(20,12,8,.95)",
          color: "#f3ca79", border: "1px solid #b98a38", borderRadius: 10,
          fontWeight: 700, fontSize: 14, boxShadow: "0 4px 18px #0008",
        }}
      >
        ♛ <span className="arena-guest-label">Guest Player</span> <span style={{ float: "right" }}>{expanded ? "▴" : "☰"}</span>
        <span className="arena-menu-mode" style={{ display: "block", fontSize: 11, fontWeight: 400, color: "#bba98e", marginTop: 3 }}>● {modeLabel||"Offline"} · Menu</span>
      </button>
      {expanded && (
        <div className="arena-nav-panel" aria-label={colorMode?"Choose your color":moneyOpen?"Money format preview":newGameOpen?"New Game options":"Main menu"} style={{
          marginTop: 5, padding: "8px 0", border: "1px solid #b98a38",
          borderRadius: 12, background: "rgba(17,11,8,.97)",
          boxShadow: "0 12px 32px #000c", maxHeight: "min(68vh, 480px)", overflowY: "auto",
        }}>
          {newGameOpen && <div className="arena-submenu-heading">
            <button type="button" aria-label={colorMode||moneyOpen?"Back to New Game":"Back to main menu"} onClick={()=>colorMode?setColorMode(null):moneyOpen?setMoneyOpen(false):setNewGameOpen(false)}>‹</button><strong>{colorMode?"Choose your color":moneyOpen?"Play for Money · preview":"New Game"}</strong>
          </div>}
          {colorMode?<div className="arena-color-picker" role="group" aria-label="Player color">
            <p>{colorMode==="ai"?"You play the selected color; AI plays the other.":"Choose the side facing you. Both players can move."}</p>
            {([{id:"w",label:"White",symbol:"♔"},{id:"b",label:"Black",symbol:"♚"},{id:"random",label:"Random",symbol:"↔"}] as const).map(option=>
              <button type="button" key={option.id} onClick={()=>startWithColor(option.id)}><span aria-hidden="true">{option.symbol}</span> {option.label}</button>)}
          </div>:(moneyOpen?moneyEntries:newGameOpen?gameEntries:entries).map((item, index) => (
            <button key={item.action} type="button" onClick={() => select(item.action)} aria-haspopup={["new","money","two-players","player-ai"].includes(item.action)?"true":undefined}
              style={{
                display: "flex", alignItems: "center", gap: 12, width: "100%",
                padding: "11px 15px", textAlign: "left", cursor: "pointer",
                background: index === 0 ? "linear-gradient(90deg,#6b410b,#b47a17)" : "transparent",
                color: index === 0 ? "#fff4d8" : "#f1dec0",
                border: 0, borderBottom: "1px solid rgba(187,139,61,.15)",
                fontSize: 14, fontWeight: index === 0 ? 700 : 500,
              }}>
              <span aria-hidden="true" style={{ width: 23, fontSize: 19, textAlign: "center", color: "#e5b34f" }}>{item.icon}</span>
              {item.title}{(["new","money","two-players","player-ai"].includes(item.action))&&<span className="arena-new-arrow" aria-hidden="true">›</span>}
            </button>
          ))}
        </div>
      )}
      {showSettings&&<div className="arena-nav-panel" role="region" aria-label="Settings" style={{marginTop:5,padding:7,border:"1px solid #b98a38",borderRadius:10,background:"rgba(17,11,8,.97)",boxShadow:"0 12px 32px #000c",maxHeight:"min(70vh,430px)",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontWeight:600,padding:"5px 8px"}}>Settings <button aria-label="Close settings" onClick={()=>setShowSettings(false)}>×</button></div>
        {settings}
      </div>}
      {notice && <div role="status" style={{ marginTop: 5, background: "#20150d", color: "#f3ca79", padding: 8, borderRadius: 7, fontSize: 12 }}>{notice}</div>}
    </nav>
  );
}
