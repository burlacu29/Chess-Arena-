"use client";

import { useState, type ReactNode } from "react";

type MenuProps = { onNewGame?: () => void; onPlayAI?:()=>void; onTwoPlayers?:()=>void; onThreePlayers?:()=>void; settings?:ReactNode; modeLabel?:string };

const entries = [
  { icon: "♟", title: "New Game", action: "new" },
  { icon: "♔", title: "Two players", action: "two-players" },
  { icon: "♞", title: "Player vs AI", action: "player-ai" },
  { icon: "♚", title: "Three players", action: "three-players" },
  { icon: "♙", title: "Play Online", action: "online" },
  { icon: "🏆", title: "Tournaments", action: "tournaments" },
  { icon: "♙", title: "Player Accounts", action: "accounts" },
  { icon: "⚙", title: "Settings", action: "settings" },
  { icon: "♜", title: "Play for Money", action: "money" },
  { icon: "♛", title: "Prizes", action: "prizes" },
];

export default function ChessArenaMenu({ onNewGame,onPlayAI,onTwoPlayers,onThreePlayers,settings,modeLabel }: MenuProps) {
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState("");
  const [showSettings,setShowSettings]=useState(false);

  function select(action: string) {
    setExpanded(false);
    if(action==="settings"){setShowSettings(v=>!v);setNotice("");return;}
    setShowSettings(false);
    if (action === "new") { onNewGame?.(); setNotice("New game started"); return; }
    if (action === "player-ai") { onPlayAI?.(); setNotice(""); return; }
    if (action === "two-players") { onTwoPlayers?.(); setNotice(""); return; }
    if (action === "three-players") { onThreePlayers?.(); setNotice(""); return; }
    const ids: Record<string, string> = {
      tournaments: "chess-tournaments",
      prizes: "chess-prizes",
      accounts: "chess-accounts",
      money: "play-for-money",
    };
    if (ids[action]) {
      document.getElementById(ids[action])?.scrollIntoView({ behavior: "smooth", block: "start" });
      setNotice("");
    } else {
      setNotice(action === "online" ? "Play Online — coming soon" : "Settings — coming soon");
    }
  }

  return (
    <nav aria-label="Chess Arena menu" style={{ width: "100%", maxWidth: 250, color: "#f6e5c4", fontFamily: "Arial, sans-serif" }}>
      <button
        type="button"
        onClick={() => {setShowSettings(false);setExpanded(!expanded);}}
        aria-expanded={expanded}
        style={{
          display: "block", width: "100%", textAlign: "left", cursor: "pointer",
          padding: "10px 14px", background: "rgba(20,12,8,.95)",
          color: "#f3ca79", border: "1px solid #b98a38", borderRadius: 10,
          fontWeight: 700, fontSize: 14, boxShadow: "0 4px 18px #0008",
        }}
      >
        ♛ Guest Player <span style={{ float: "right" }}>{expanded ? "▴" : "☰"}</span>
        <span style={{ display: "block", fontSize: 11, fontWeight: 400, color: "#bba98e", marginTop: 3 }}>● {modeLabel||"Offline"} · Menu</span>
      </button>
      {expanded && (
        <div style={{
          marginTop: 5, padding: "8px 0", border: "1px solid #b98a38",
          borderRadius: 12, background: "rgba(17,11,8,.97)",
          boxShadow: "0 12px 32px #000c", maxHeight: "min(68vh, 480px)", overflowY: "auto",
        }}>
          {entries.map((item, index) => (
            <button key={item.action} type="button" onClick={() => select(item.action)}
              style={{
                display: "flex", alignItems: "center", gap: 12, width: "100%",
                padding: "11px 15px", textAlign: "left", cursor: "pointer",
                background: index === 0 ? "linear-gradient(90deg,#6b410b,#b47a17)" : "transparent",
                color: index === 0 ? "#fff4d8" : "#f1dec0",
                border: 0, borderBottom: "1px solid rgba(187,139,61,.15)",
                fontSize: 14, fontWeight: index === 0 ? 700 : 500,
              }}>
              <span aria-hidden="true" style={{ width: 23, fontSize: 19, textAlign: "center", color: "#e5b34f" }}>{item.icon}</span>
              {item.title}
            </button>
          ))}
        </div>
      )}
      {showSettings&&<div role="region" aria-label="Settings" style={{marginTop:5,padding:7,border:"1px solid #b98a38",borderRadius:10,background:"rgba(17,11,8,.97)",boxShadow:"0 12px 32px #000c",maxHeight:"min(70vh,430px)",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontWeight:600,padding:"5px 8px"}}>Settings <button aria-label="Close settings" onClick={()=>setShowSettings(false)}>×</button></div>
        {settings}
      </div>}
      {notice && <div role="status" style={{ marginTop: 5, background: "#20150d", color: "#f3ca79", padding: 8, borderRadius: 7, fontSize: 12 }}>{notice}</div>}
    </nav>
  );
}
