"use client";
import {useEffect,useState} from "react";
import type {ThreeSide} from "./ThreeChess";

export const MATCH_TABS=["Moves","Captures","Options","Game Info","Notes","Chat"] as const;
export type MatchTab=typeof MATCH_TABS[number];
const ICON:Record<MatchTab,string>={Moves:"♞",Captures:"♟",Options:"⚙","Game Info":"ⓘ",Notes:"✎",Chat:"✉"};
export const matchHasStarted=(serial:number,moveCount:number)=>serial>0||moveCount>0;

/** A single shared tab strip; landscape can fold it away without losing the open panel. */
export function MatchDockTabs({started,open,expanded,onSelect,onExpand}:{started:boolean;open:MatchTab|"";expanded:boolean;onSelect:(name:MatchTab)=>void;onExpand:()=>void}){
 if(!started)return null;
 return <>
   <button className="arena-dock-toggle" type="button" aria-controls="match-tab-strip" aria-expanded={expanded} onClick={onExpand}>{expanded?"Close match tabs":"Match tabs"} <span aria-hidden="true">{expanded?"▴":"▾"}</span></button>
   <div id="match-tab-strip" className="strip" role="group" aria-label="Match tabs">
     {MATCH_TABS.map(name=><button type="button" key={name} aria-expanded={open===name} aria-controls={open===name?"match-panel":undefined} onClick={()=>onSelect(name)}><span aria-hidden="true">{ICON[name]}</span>{name}</button>)}
   </div>
 </>;
}

const PIECES:Record<string,string>={p:"♟",r:"♜",b:"♝",n:"♞",q:"♛",k:"♚"};
export const MATCH_SIDE_NAMES:Record<ThreeSide,string>={w:"White",b:"Black",g:"Third"};
export function MatchCaptures({history,three=false}:{history:ReadonlyArray<{color:ThreeSide;captured?:string}>;three?:boolean}){
 const sides:ThreeSide[]=three?["w","b","g"]:["w","b"];
 return <div className="arena-capture-list">{sides.map(side=><p key={side}><strong>{MATCH_SIDE_NAMES[side]} captured</strong> <span>{history.filter(h=>h.color===side&&h.captured).map(h=>PIECES[h.captured!]).join(" ")||"—"}</span></p>)}</div>;
}

/** Notes belong to the current local match in this tab, not a network account. */
export function useMatchNotes(room:string,serial:number){
 const key=room?`cesarena-match-notes:${room}:${serial}`:"";
 const [state,setState]=useState({key:"",value:""});
 useEffect(()=>{
  let value="";
  if(key)try{value=sessionStorage.getItem(key)||"";}catch{/* Storage may be disabled. */}
  setState({key,value});
 },[key]);
 return {notes:state.key===key?state.value:"",setNotes:(value:string)=>{
  setState({key,value});
  if(key)try{if(value)sessionStorage.setItem(key,value);else sessionStorage.removeItem(key);}catch{/* Keep the in-memory note. */}
 }};
}
export function MatchNotes({notes,setNotes}:{notes:string;setNotes:(value:string)=>void}){
 return <label>Personal notes · Saved in this browser tab for this match, including refresh.<textarea aria-label="Personal match notes" value={notes} onChange={e=>setNotes(e.target.value)}/></label>;
}
export function MatchChat(){return <p>Chat requires online players. This game is local; cross-device multiplayer and chat are not connected.</p>;}
