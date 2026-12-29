"use client";
import {useEffect,useState} from "react";
import type {MatchResultSummary} from "./GameResult";
const preferenceKey="cesarena-newsletter-preview";
export default function ArenaResult({summary,onRematch}:{summary:MatchResultSummary;onRematch?:()=>void}){
 const [closed,setClosed]=useState(false);
 const [interested,setInterested]=useState(false);
 useEffect(()=>{try{setInterested(localStorage.getItem(preferenceKey)==="yes");}catch{ /* storage blocked */ }},[]);
 function interest(){
  const next=!interested;
  setInterested(next);
  try{localStorage.setItem(preferenceKey,next?"yes":"no");}catch{ /* preview preference stays in memory */ }
 }
 if(closed)return <button type="button" className="arena-result-reopen" onClick={()=>setClosed(false)}>Match result</button>;
 return <div className="arena-result-layer">
  <section className="arena-result-card" role="region" aria-label="Match result">
   <div role="status" aria-live="polite">
    <div className="arena-result-symbol" aria-hidden="true">{summary.celebrate?"👏":"♚"}</div>
    <p className="arena-result-label">{summary.label}</p>
    <h2>{summary.title}</h2>
    <p>{summary.description}</p>
   </div>
   <div className="arena-result-actions">
    {onRematch&&<button type="button" className="arena-rematch" onClick={onRematch}>Rematch</button>}
    <button type="button" onClick={()=>setClosed(true)}>View board</button>
   </div>
   {!onRematch?null:<details className="arena-newsletter">
    <summary>Newsletter · preview</summary>
    <label><input type="checkbox" checked={interested} onChange={interest}/> Interested in future Chess Arena news</label>
    <small>Optional preference on this device only. No email address is collected and no emails are sent yet.</small>
   </details>}
  </section>
 </div>;
}
