"use client";
import React, { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import {newChessClock,elapsedClock,switchChessClock,stopChessClock,flagSide,type ChessClock,type TimeControl} from "./ChessClock";

import { ThreeChess, threeBoardTapAction, type ThreeCell, type ThreeSide } from "./ThreeChess";
import { type AIDifficulty } from "./ChessAI";
import type { ThreeAIDifficulty, ThreeMoveInput } from "./ThreeAI";
import { createThreeLine, resolveThreeLines, type ThreeConditionalLine } from "./ThreeConditional";
import { createConditionalLine, conditionalReply, retainConditionalLines, type ConditionalLine } from "./ConditionalMoves";

import {isThreeMode,isThreeAI,isThreeAITurn,validMode,type GameMode} from "./GameModes";
import {MATCH_SESSION_KEY,restoreMatch,type SavedMatch} from "./MatchPersistence";
import {MatchDockTabs,MatchCaptures,MatchNotes,MatchChat,matchHasStarted,useMatchNotes,type MatchTab} from "./MatchDock";
import ConditionalPlanner from "./ConditionalPlanner";
export {isThreeMode,type GameMode} from "./GameModes";
type Result = "" | "1-0" | "0-1" | "1/2-1/2" | "Cancelled";
type Snapshot = { moves:string[], result:Result, serial:number, mode?:GameMode,
  clock?:ChessClock, threeMoves?:{from:ThreeCell,to:ThreeCell}[], humanSide?:"w"|"b", threeHumanSide?:ThreeSide };
type MoveInput={from:string,to:string,promotion?:string};
const names:Record<ThreeSide,string>={w:"White",b:"Black",g:"Third"};
function replay(moves:string[]) {
  const board = new Chess();
  for (const move of moves) board.move(move);
  return board;
}
function replayThree(moves:{from:ThreeCell,to:ThreeCell}[]) {
  const board=new ThreeChess();
  for(const move of moves)board.move(move);
  return board;
}
export function useMatch() {
  const [game,setGame] = useState(()=>new Chess());
  const [threeGame,setThreeGame]=useState(()=>new ThreeChess());
  const [mode,setMode]=useState<GameMode>("local");
  const [difficulty,setDifficulty]=useState<AIDifficulty>("medium");
  const [threeDifficulty,setThreeDifficulty]=useState<ThreeAIDifficulty>("medium");
  const [threeHumanSide,setThreeHumanSide]=useState<ThreeSide>("w");
  const [threeEditing,setThreeEditing]=useState(false);
  const [threeRules,setThreeRules]=useState<ThreeConditionalLine[]>([]);
  const threeRulesRef=useRef<ThreeConditionalLine[]>([]);
  const [threeRuleStatus,setThreeRuleStatus]=useState("");
  const threeGameRef=useRef(threeGame);threeGameRef.current=threeGame;
  const threeHumanRef=useRef(threeHumanSide);threeHumanRef.current=threeHumanSide;
  const editRef=useRef(threeEditing);editRef.current=threeEditing;
  function replaceThreeRules(next:ThreeConditionalLine[]){threeRulesRef.current=next;setThreeRules(next);}
  const [humanSide,setHumanSide]=useState<"w"|"b">("w");
  const [aiRandom,setAIRandom]=useState(false);
  const [thinking,setThinking]=useState(false);
  const [conditionalEditing,setConditionalEditing]=useState(false);
  const conditionalEditRef=useRef(false);
  const pausedConditionalClock=useRef<"w"|"b"|null>(null);
  const [rules,setRules]=useState<ConditionalLine[]>([]);
  const rulesRef=useRef<ConditionalLine[]>([]);
  const [ruleStatus,setRuleStatus]=useState("");
  const [selected,setSelected] = useState<Square|null>(null);
  const [threeSelected,setThreeSelected]=useState<ThreeCell|null>(null);
  const [threeInspected,setThreeInspected]=useState<ThreeCell|null>(null);
  const [result,setResult] = useState<Result>("");
  const [timeControl,setTimeControl]=useState<TimeControl>("10m");
  const [clock,setClock]=useState<ChessClock>(()=>newChessClock());
  const [clockNow,setClockNow]=useState(0);
  const clockRef=useRef(clock);
  function updateClock(next:ChessClock){clockRef.current=next;setClock(next);setClockNow(Date.now());}
  const [serial,setSerial] = useState(0);
  const [offer,setOffer] = useState(false);
  const [room,setRoom] = useState("");
  const [watch,setWatch] = useState(false);
  const [connected,setConnected] = useState(false);
  const [error,setError] = useState("");
  const snapshot = useRef<Snapshot>({moves:[],result:"",serial:0});
  const channel = useRef<BroadcastChannel|null>(null);
  const gameRef=useRef(game);gameRef.current=game;
  const modeRef=useRef(mode);modeRef.current=mode;
  const serialRef=useRef(serial);serialRef.current=serial;
  const resultRef=useRef(result);resultRef.current=result;
  const humanRef=useRef(humanSide);humanRef.current=humanSide;
  const aiRequest=useRef(0);
  function replaceRules(next:ConditionalLine[]){rulesRef.current=next;setRules(next);}
  useEffect(()=>{
    const id = new URLSearchParams(location.search).get("watch");
    setWatch(!!id);
    let savedRoom="";
    if(!id){
      try{
        const restored=restoreMatch(sessionStorage.getItem(MATCH_SESSION_KEY));
        if(restored){
          const {saved,game:restoredGame,threeGame:restoredThree}=restored;
          savedRoom=saved.room;setGame(restoredGame);setThreeGame(restoredThree);
          setMode(saved.mode);setSerial(saved.serial);setResult(saved.result);setTimeControl(saved.timeControl);
          setHumanSide(saved.humanSide);setThreeHumanSide(saved.threeHumanSide);setAIRandom(saved.aiRandom);
          setDifficulty(saved.difficulty);setThreeDifficulty(saved.threeDifficulty);updateClock(saved.clock);
        }else{
        const control=localStorage.getItem("arena-time-control");
        if(control==="2d"||control==="3d"){
          setTimeControl(control);updateClock(newChessClock(control));
          const saved=JSON.parse(localStorage.getItem("arena-correspondence")||"null");
          if(saved&&saved.mode==="local"&&Array.isArray(saved.moves)&&saved.clock?.perMove===newChessClock(control).perMove&&typeof saved.clock.since==="number"){
            setGame(replay(saved.moves));updateClock(saved.clock);setResult(saved.result||"");setSerial(saved.serial||1);
          }
        }
        }
      }catch{ /* Storage unavailable or an invalid snapshot; start fresh. */ }
    }
    setRoom(id || savedRoom || crypto.getRandomValues(new Uint32Array(4)).join("-"));
  },[]);
  useEffect(()=>{
    snapshot.current = {moves:game.history(),result,serial,mode,humanSide,threeHumanSide,clock,
      ...(isThreeMode(mode)?{threeMoves:threeGame.history({verbose:true}).map(h=>({from:h.from,to:h.to}))}:{})};
    if (!watch) channel.current?.postMessage(snapshot.current);
  },[game,threeGame,result,serial,mode,humanSide,threeHumanSide,watch,clock]);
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
      try {
        if(isThreeMode(validMode(data.mode))&&Array.isArray(data.threeMoves))setThreeGame(replayThree(data.threeMoves));
        else setGame(replay(data.moves));
        setMode(validMode(data.mode));
        setThreeHumanSide(data.threeHumanSide==="b"||data.threeHumanSide==="g"?data.threeHumanSide:"w");
        setHumanSide(data.humanSide==="b"?"b":"w");
        setResult(data.result);setSerial(data.serial);
        if(data.clock && typeof data.clock.w==="number"&&typeof data.clock.b==="number")updateClock(data.clock);
      } catch{setError("Could not replay the spectator update.");}
    };
    if (watch) link.postMessage("sync");
    const timer = window.setInterval(()=>{
      if (!watch) return;
      if (Date.now()-last>12000) setConnected(false);
      link.postMessage("sync");
    },4000);
    return ()=>{clearInterval(timer);link.close();channel.current=null;};
  },[room,watch]);
  useEffect(()=>{
    if(!room||watch)return;
    try{
      const data:SavedMatch={version:1,room,mode,serial,result,
        moves:isThreeMode(mode)?[]:game.history(),
        threeMoves:isThreeMode(mode)?threeGame.history({verbose:true}).map(({from,to})=>({from,to})):[],
        clock:pausedConditionalClock.current?{...clock,active:pausedConditionalClock.current,since:Date.now()}:clock,timeControl,humanSide,threeHumanSide,aiRandom,difficulty,threeDifficulty};
      sessionStorage.setItem(MATCH_SESSION_KEY,JSON.stringify(data));
    }catch{ /* Refresh persistence may be unavailable in private browsing. */ }
    try{
      localStorage.setItem("arena-time-control",timeControl);
      if(mode==="local"&&timeControl!=="10m"){
        localStorage.setItem("arena-correspondence",JSON.stringify({mode,moves:game.history(),clock,result,serial}));
      }else localStorage.removeItem("arena-correspondence");
    }catch{ /* A private browsing session may not support persistence. */ }
  },[room,watch,mode,timeControl,game,threeGame,clock,result,serial,humanSide,threeHumanSide,aiRandom,difficulty,threeDifficulty]);
  function chooseTimeControl(control:TimeControl){
    if(watch||mode!=="local"||game.history().length>0)return;
    setTimeControl(control);updateClock(newChessClock(control));
  }
  const turn = isThreeMode(mode)?names[threeGame.turn()] : game.turn()==="w" ? "White" : "Black";
  const automatic = game.isCheckmate() ? (game.turn()==="w"?"0-1":"1-0")
    : game.isStalemate() || game.isInsufficientMaterial() || (mode==="ai"&&(game.isThreefoldRepetition()||game.isDrawByFiftyMoves())) ? "1/2-1/2" : "";
  const outcome = isThreeMode(mode)?(threeGame.isGameOver()?(threeGame.winner()?names[threeGame.winner()!]+" wins":"Draw"):mode==="three-ai"&&threeGame.eliminated().includes(threeHumanSide)?"Human eliminated":""):result || automatic;
  const locked = !room || watch || !!outcome;
  const aiTurn=mode==="ai"&&game.turn()!==humanSide;
  const threeAITurn=isThreeAITurn(mode,threeGame.turn(),threeHumanSide);
  const threePlayerLocked=locked||threeAITurn||threeEditing;
  const playerLocked=locked||aiTurn||conditionalEditing;
  const message = watch && !connected ? "Waiting for the local match…" :
    outcome ? (!isThreeMode(mode)&&game.isCheckmate()?"Checkmate · ":"")+outcome :
    isThreeMode(mode)?(threeAITurn?"AI ("+turn+") "+(threeEditing?"paused for conditional moves":thinking?"is thinking…":"to move"):turn+" to move")+(threeGame.isCheck()?" · Check":""):
    aiTurn?"AI ("+turn+") "+(conditionalEditing?"paused for conditional planning":thinking?"is thinking…":"to move"):turn+" to move";
  function flagClock(now:number){
    const flagged=flagSide(clockRef.current,now);if(!flagged)return false;
    updateClock(stopChessClock(clockRef.current,now));aiRequest.current++;setThinking(false);setSelected(null);setOffer(false);
    conditionalEditRef.current=false;setConditionalEditing(false);pausedConditionalClock.current=null;
    const value:Result=flagged==="w"?"0-1":"1-0";resultRef.current=value;setResult(value);setError((flagged==="w"?"White":"Black")+" ran out of time.");replaceRules([]);setRuleStatus("");return true;
  }
  useEffect(()=>{
    if(isThreeMode(mode)||!clock.active)return;
    if(outcome&&!watch){updateClock(stopChessClock(clockRef.current,Date.now()));return;}
    const timer=window.setInterval(()=>{const now=Date.now();if(!watch&&flagClock(now))return;setClockNow(previous=>{const a=clockRef.current.active;return a&&Math.ceil(elapsedClock(clockRef.current,previous)[a]/1000)===Math.ceil(elapsedClock(clockRef.current,now)[a]/1000)?previous:now;});},250);
    return()=>clearInterval(timer);
  },[mode,clock.active,clock.since,watch,outcome]);
  function applyMove(input:MoveInput,source:"human"|"ai"="human",expectedFen?:string) {
    const current=gameRef.current;
    if(!room||watch||isThreeMode(modeRef.current)||conditionalEditRef.current||resultRef.current||current.isCheckmate()||current.isStalemate()||current.isInsufficientMaterial())return false;
    if(expectedFen&&current.fen()!==expectedFen)return false;
    if(flagClock(Date.now()))return false;
    if(modeRef.current==="ai"){
      if(current.isGameOver())return false;
      const isAI=current.turn()!==humanRef.current;
      if((source==="ai")!==isAI)return false;
    }else if(source==="ai")return false;
    try {
      const next = replay(current.history());
      next.move({from:input.from,to:input.to,promotion:input.promotion||"q"});
      const hit=conditionalReply(rulesRef.current,current,next);
      if(hit&&!next.isGameOver()){
        next.move({from:hit.reply.from,to:hit.reply.to,promotion:hit.reply.promotion||"q"});
        setRuleStatus("Conditional reply played: "+hit.line.replySan);
        replaceRules(retainConditionalLines(rulesRef.current.filter(x=>x.id!==hit.line.id),next));
      }else{
        const remaining=retainConditionalLines(rulesRef.current,next);
        if(remaining.length<rulesRef.current.length)setRuleStatus("Unmatched conditional line cleared.");
        replaceRules(remaining);
      }
      const now=Date.now();
      updateClock(next.isGameOver()?stopChessClock(clockRef.current,now):switchChessClock(clockRef.current,next.turn(),now));
      gameRef.current=next;setGame(next);setSelected(null);setError("");setOffer(false);
      return true;
    }catch{if(source==="human")setError("Choose a legal move for "+(current.turn()==="w"?"White":"Black")+".");return false;}
  }
  useEffect(()=>{
    if (!room||watch||mode!=="ai"||locked||!aiTurn||conditionalEditing||conditionalEditRef.current) {setThinking(false);return;}
    setThinking(true);
    const id=++aiRequest.current,fen=game.fen(),generation=serial;
    let active=true,worker:Worker|null=null,delay:number|undefined,fallback:number|undefined;
    const finish=(move:MoveInput|null)=>{
      if(!active||id!==aiRequest.current||serialRef.current!==generation||modeRef.current!=="ai"||conditionalEditRef.current||resultRef.current||gameRef.current.fen()!==fen)return;
      if(move&&!applyMove(move,"ai",fen)){
        // A stale or impossible worker reply never mutates the game; recover
        // only with a legal move from the exact position.
        const first=gameRef.current.moves({verbose:true})[0];
        if(first)applyMove(first,"ai",fen);
      }else if(!move){const first=gameRef.current.moves({verbose:true})[0];if(first)applyMove(first,"ai",fen);}
      setThinking(false);
    };
    let decided=false;
    const decide=(move:MoveInput|null)=>{if(!active||decided)return;decided=true;clearTimeout(fallback);worker?.terminate();worker=null;delay=window.setTimeout(()=>finish(move),120);};
    delay=window.setTimeout(()=>{
      if(!active)return;
      try{
        worker=new Worker(new URL("./ChessAI.worker.ts",import.meta.url));
        worker.onmessage=({data})=>{if(data.id===id)decide(data.move??null);};
        worker.onerror=()=>decide(null);
        worker.postMessage({id,fen,difficulty});
        fallback=window.setTimeout(()=>decide(null),3500);
      }catch{decide(null);}
    },300);
    return()=>{active=false;clearTimeout(delay);clearTimeout(fallback);worker?.terminate();};
  },[room,watch,mode,locked,aiTurn,game,difficulty,serial,conditionalEditing]);
  function setConditionalEdit(value:boolean){
    if(value){
      if(locked||isThreeMode(modeRef.current)||conditionalEditRef.current)return !locked&&!isThreeMode(modeRef.current);
      if(flagClock(Date.now()))return false;
      conditionalEditRef.current=true;setConditionalEditing(true);aiRequest.current++;setThinking(false);setSelected(null);
      if(modeRef.current==="ai"&&clockRef.current.active){pausedConditionalClock.current=clockRef.current.active;updateClock(stopChessClock(clockRef.current,Date.now()));}
    }else{
      conditionalEditRef.current=false;setConditionalEditing(false);
      const stopped=pausedConditionalClock.current;pausedConditionalClock.current=null;
      if(stopped&&!resultRef.current&&!gameRef.current.isGameOver())updateClock({...clockRef.current,active:stopped,since:Date.now()});
    }
    return true;
  }
  function move(from:string,to:string) {if(playerLocked)return false;return applyMove({from,to});}
  function play(square:Square) {
    if (playerLocked||isThreeMode(mode)) return;
    if (selected===square){setSelected(null);setError("");return;}
    if (game.get(square)?.color===game.turn()) {setSelected(square);setError("");return;}
    if (selected)move(selected,square);
  }
  function applyThree(from:ThreeCell,to:ThreeCell,source:"human"|"ai"="human",expectedLength?:number){
    const current=threeGameRef.current;
    if(!room||watch||!isThreeMode(modeRef.current)||current.isGameOver())return false;
    if(expectedLength!==undefined&&current.history().length!==expectedLength)return false;
    if(isThreeAI(modeRef.current)){
      if(modeRef.current==="three-ai"&&(current.eliminated().includes(threeHumanRef.current)||editRef.current))return false;
      if((source==="ai")!==isThreeAITurn(modeRef.current,current.turn(),threeHumanRef.current))return false;
    }else if(source==="ai")return false;
    try{
      const next=current.clone();next.move({from,to});
      if(modeRef.current==="three-ai"){
        let resolved=resolveThreeLines(next,threeRulesRef.current);
        if(resolved.hit){next.move(resolved.hit.reply);setThreeRuleStatus("Conditional reply played.");resolved=resolveThreeLines(next,resolved.remaining);}
        else if(resolved.remaining.length<threeRulesRef.current.length)setThreeRuleStatus("Unmatched conditional line cleared.");
        replaceThreeRules(resolved.remaining);
      }
      threeGameRef.current=next;setThreeGame(next);setThreeSelected(null);setThreeInspected(null);setError("");return true;
    }catch{if(source==="human")setError("Choose a legal move for "+turn+".");return false;}
  }
  useEffect(()=>{
    if(!room||watch||!isThreeAI(mode)||locked||!threeAITurn||threeEditing)return;
    setThinking(true);const id=++aiRequest.current, count=threeGame.history().length,generation=serial;
    let active=true,worker:Worker|null=null,delay:number|undefined,fallback:number|undefined,decided=false;
    const decide=(move:ThreeMoveInput|null)=>{
      if(!active||decided)return;decided=true;clearTimeout(fallback);worker?.terminate();worker=null;
      delay=window.setTimeout(()=>{
        if(!active||aiRequest.current!==id||serialRef.current!==generation||modeRef.current!==mode||editRef.current||threeGameRef.current.history().length!==count)return;
        if(!move||!applyThree(move.from,move.to,"ai",count)){
          const first=threeGameRef.current.moves({verbose:true})[0];if(first)applyThree(first.from,first.to,"ai",count);
        }
        setThinking(false);
      },100);
    };
    delay=window.setTimeout(()=>{
      if(!active)return;
      try{
        worker=new Worker(new URL("./ThreeAI.worker.ts",import.meta.url));
        worker.onmessage=({data})=>{if(data.id===id)decide(data.move??null);};
        worker.onerror=()=>decide(null);
        worker.postMessage({id,history:threeGame.history({verbose:true}).map(({from,to})=>({from,to})),difficulty:threeDifficulty});
        fallback=window.setTimeout(()=>decide(null),3500);
      }catch{decide(null);}
    },450);
    return()=>{active=false;clearTimeout(delay);clearTimeout(fallback);worker?.terminate();};
  },[room,watch,mode,locked,threeAITurn,threeEditing,threeGame,threeDifficulty,serial]);
  function playThree(cell:ThreeCell){
    if(threePlayerLocked||!isThreeMode(mode))return;
    const action=threeBoardTapAction(threeGame,threeSelected,threeInspected,cell);
    if(action.kind==="move"){setThreeInspected(null);applyThree(action.from,action.to);return;}
    setThreeSelected(action.kind==="select"?action.cell??null:null);
    setThreeInspected(action.kind==="inspect"?action.cell??null:null);
    setError("");
  }
  function moveThree(from:ThreeCell,to:ThreeCell){
    if(threePlayerLocked||!isThreeMode(mode))return false;
    return applyThree(from,to);
  }
  function addThreeRule(expected:string,reply:string,prep:string){
    if(mode!=="three-ai"||locked)return false;
    try{
      const line=createThreeLine(threeGameRef.current,threeHumanRef.current,expected,reply,prep);
      if(threeRulesRef.current.some(r=>r.id===line.id))throw Error("This line already exists.");
      replaceThreeRules([...threeRulesRef.current,line]);setThreeRuleStatus("Conditional reply saved.");return true;
    }catch(e){setThreeRuleStatus(e instanceof Error?e.message:"Invalid conditional line.");return false;}
  }
  function setThreeEdit(value:boolean){
    editRef.current=value;setThreeEditing(value);
    if(value){aiRequest.current++;setThinking(false);}
  }
  function clearGame(nextMode:GameMode=mode){
    aiRequest.current++;conditionalEditRef.current=false;setConditionalEditing(false);pausedConditionalClock.current=null;const start=new Chess();gameRef.current=start;setGame(start);
    const startThree=new ThreeChess();threeGameRef.current=startThree;setThreeGame(startThree);replaceThreeRules([]);setThreeRuleStatus("");setThreeEdit(false);setSelected(null);setThreeSelected(null);setThreeInspected(null);setResult("");resultRef.current="";
    updateClock(newChessClock(nextMode==="local"?timeControl:"10m"));
    setOffer(false);setError("");replaceRules([]);setRuleStatus("");setThinking(false);setSerial(x=>x+1);
  }
  function startMode(next:GameMode,side:"w"|"b"=humanSide,force=false,random=false,threeSide:ThreeSide=threeHumanSide){
    if(watch||!room)return false;
    if(!force&&next===mode&&(next!=="ai"||side===humanSide)&&(next!=="three-ai"||threeSide===threeHumanSide)){setAIRandom(random);return true;}
    const started=isThreeMode(mode)?threeGame.history().length:game.history().length;
    if(started>0&&!window.confirm("Start a new game in the selected mode? The current local match will be cleared."))return false;
    modeRef.current=next;humanRef.current=side;threeHumanRef.current=threeSide;setMode(next);setHumanSide(side);setThreeHumanSide(threeSide);setAIRandom(random);clearGame(next);return true;
  }
  function rematch(){
    if(watch||!room||!outcome)return false;
    if((mode==="ai"||mode==="local")&&aiRandom){const side=Math.random()<.5?"w":"b";humanRef.current=side;setHumanSide(side);}
    clearGame();return true;
  }
  function reset() {
    if (watch || !room) return;
    if (!window.confirm("Start a new local game? This clears the current game and notes.")) return;
    if((mode==="ai"||mode==="local")&&aiRandom){const side=Math.random()<.5?"w":"b";humanRef.current=side;setHumanSide(side);}
    clearGame();
  }
  function finish(label:string,value:Result) {
    if (locked || isThreeMode(mode) || !window.confirm(label+"? This ends the local game.")) return;
    updateClock(stopChessClock(clockRef.current,Date.now()));
    aiRequest.current++;setThinking(false);resultRef.current=value;setResult(value);setSelected(null);setOffer(false);setError("");replaceRules([]);setRuleStatus("");
  }
  function addRule(expected:string,reply:string,prep?:string){
    if(locked||isThreeMode(mode))return false;
    try{
      const current=gameRef.current;
      if(modeRef.current==="ai"&&((current.turn()===humanRef.current)!==!!prep?.trim()))throw Error(current.turn()===humanRef.current?"Choose your planned first move, then the expected AI move and your reply.":"The AI is to move; choose its expected move and your reply.");
      const line=createConditionalLine(current,expected.trim(),reply.trim(),prep?.trim()||undefined);
      if(rulesRef.current.some(r=>r.baseFen===line.baseFen&&r.expected===line.expected))throw Error("A reply for that exact opponent move already exists.");
      replaceRules([...rulesRef.current,line]);setRuleStatus("Conditional reply saved.");setError("");return true;
    }catch(e){setRuleStatus(e instanceof Error?e.message:"Invalid conditional line.");return false;}
  }
  return {game,threeGame,mode,difficulty,setDifficulty,humanSide,aiRandom,thinking,aiTurn,playerLocked,startMode,threeSelected,threeInspected,playThree,moveThree,threeDifficulty,setThreeDifficulty,threeHumanSide,threePlayerLocked,threeAITurn,threeEditing,setThreeEdit,threeRules,threeRuleStatus,addThreeRule,removeThreeRule:(id:string)=>replaceThreeRules(threeRulesRef.current.filter(r=>r.id!==id)),chooseThreeSide:(s:ThreeSide)=>startMode("three-ai",humanSide,false,false,s),
    rules,addRule,removeRule:(id:string)=>replaceRules(rulesRef.current.filter(r=>r.id!==id)),ruleStatus,conditionalEditing,setConditionalEdit,
    selected,play,message,reset,rematch,serial,room,watch,connected,locked,turn,move,outcome,offer,
    clock:elapsedClock(clock,clockNow||clock.since),timeControl,chooseTimeControl,error,finish,setOffer,clear:()=>{setSelected(null);setThreeSelected(null);setThreeInspected(null);setError("");}};
}
type Match = ReturnType<typeof useMatch>;
export function GameModeSettings({m,onMode,showModes=true,includeCoopAI=true}:{m:Match;onMode:(mode:GameMode)=>void;showModes?:boolean;includeCoopAI?:boolean}) {
  const buttonStyle=(active:boolean):React.CSSProperties=>({width:"100%",textAlign:"left",display:"block",padding:"9px 10px",margin:"5px 0",borderRadius:7,border:"1px solid "+(active?"#e8bc78":"#806440"),background:active?"#53391e":"#211a15",color:"#f5d69c",cursor:m.watch?"default":"pointer",font:"inherit"});
  return <section aria-label="Game mode settings" style={{padding:8,color:"#f3d9aa"}}>
    {!showModes&&m.mode==="local"&&<p>Both sides are playable. The first move starts the clock.</p>}
    {showModes&&<details className="arena-account-settings">
      <summary>♙ Player Accounts</summary>
      <p>Registration and login — coming soon. Guest play remains available.</p>
    </details>}
    {showModes&&<strong style={{display:"block",fontSize:13}}>Game mode</strong>}
    {showModes&&([{id:"local",text:"♔ Two players · Local"},{id:"ai",text:"♞ 1 Human vs AI"},{id:"three",text:"♚ Three players · Local"},{id:"three-coop-ai",text:"♚ 2 Humans vs AI · Three players"},{id:"three-ai",text:"♚ Human vs 2 AI · Three players"}] as const).filter(o=>includeCoopAI||o.id!=="three-coop-ai").map(o=>
      <button key={o.id} type="button" disabled={m.watch} aria-pressed={m.mode===o.id} style={buttonStyle(m.mode===o.id)} onClick={()=>onMode(o.id)}>{o.text}</button>)}
    {m.mode==="local"&&<label style={{display:"block",fontSize:13,marginTop:8}}>Time control · Free local game
      <select aria-label="Time control" disabled={m.watch||m.game.history().length>0} value={m.timeControl} onChange={e=>m.chooseTimeControl(e.target.value as TimeControl)} style={{display:"block",width:"100%",color:"#f5d69c",background:"#211a15",border:"1px solid #806440",padding:7,borderRadius:6,marginTop:5}}>
        <option value="10m">10 minutes each</option><option value="2d">2 days per move</option><option value="3d">3 days per move</option>
      </select>
      <small style={{display:"block",marginTop:5}}>Day-based matches restart the deadline after each legal move and restore on this browser. Online/cross-device play is not available. To change the control, start a new local match.</small>
    </label>}
    {m.mode==="ai"&&<label style={{display:"block",fontSize:13,marginTop:8}}>AI difficulty
      <select aria-label="AI difficulty" value={m.difficulty} disabled={m.watch} onChange={e=>m.setDifficulty(e.target.value as AIDifficulty)}
        style={{display:"block",width:"100%",color:"#f5d69c",background:"#211a15",border:"1px solid #806440",padding:7,borderRadius:6,marginTop:5}}>
        <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
      </select>
      <small style={{display:"block",marginTop:5}}>You play {m.humanSide==="w"?"White":"Black"}. Choose your color in New Game.</small>
    </label>}
    {isThreeAI(m.mode)&&<div style={{marginTop:8}}>
      <label style={{display:"block",fontSize:13}}>Three-player AI difficulty
        <select aria-label="Three-player AI difficulty" value={m.threeDifficulty} disabled={m.watch} onChange={e=>m.setThreeDifficulty(e.target.value as ThreeAIDifficulty)}
          style={{display:"block",width:"100%",color:"#f5d69c",background:"#211a15",border:"1px solid #806440",padding:7,borderRadius:6,marginTop:5}}>
          <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option><option value="very-hard">Very Hard</option>
        </select>
      </label>
      {m.mode==="three-ai"&&<label style={{display:"block",fontSize:13,marginTop:8}}>Your army
        <select aria-label="Human army" disabled={m.watch} value={m.threeHumanSide} onChange={e=>m.chooseThreeSide(e.target.value as ThreeSide)} style={{display:"block",width:"100%",color:"#f5d69c",background:"#211a15",border:"1px solid #806440",padding:7}}>
          <option value="w">White</option><option value="b">Black</option><option value="g">Third</option>
        </select>
      </label>}<small>{m.mode==="three-coop-ai"?"White and Black are independently human-controlled; the Third army is AI.":"Two independent AI armies take their own turns."} No real-money play.</small>
    </div>}
    {m.mode==="three"&&<small style={{display:"block",marginTop:6}}>Three independent armies, one shared 96-cell board. White, Black, Third, then repeat. All play locally.</small>}
  </section>;
}
function ThreeMatchPanel({m,onMode,sceneFrame,onNewGame}:{m:Match;onMode:(mode:GameMode)=>void;sceneFrame:"standard"|"wide";onNewGame?:()=>void}) {
  const [detail,setDetail]=useState(false),[from,setFrom]=useState(""),[to,setTo]=useState("");
  const [prep,setPrep]=useState(""),[expected,setExpected]=useState(""),[reply,setReply]=useState("");
  const [open,setOpen]=useState<MatchTab|"">(""),[dockExpanded,setDockExpanded]=useState(false);
  const {notes,setNotes}=useMatchNotes(m.room,m.serial);
  const history=m.threeGame.history({verbose:true});
  const started=matchHasStarted(m.serial,history.length);
  const sides:ThreeSide[]=["w","b","g"];
  const modeName=m.mode==="three-ai"?"Human vs 2 AI":m.mode==="three-coop-ai"?"2 Humans vs AI":"Three players · Local";
  return <div className="match arena-match-dock" data-started={started} data-dock-expanded={dockExpanded} data-match-frame={sceneFrame} onKeyDown={e=>{if(e.key==="Escape"){setOpen("");setDetail(false);setDockExpanded(false);}}}>
    <style>{css}</style>
    <div className="bar"><span>{m.watch?"Spectator":modeName}</span><strong role="status">{m.message}</strong>
      {!m.watch&&<button onClick={onNewGame??m.reset}>New Game</button>}</div>
    {m.error&&<p role="alert">{m.error}</p>}
    <MatchDockTabs started={started} open={open} expanded={dockExpanded} onSelect={name=>{setOpen(open===name?"":name);setDetail(false);}} onExpand={()=>setDockExpanded(v=>!v)}/>
    {started&&open&&<div id="match-panel" role="region" aria-label={open}>
      {open==="Moves"&&<>
        {!m.watch&&<form className="row" onSubmit={e=>{e.preventDefault();if(m.moveThree(from.trim(),to.trim())){setFrom("");setTo("");}}}>
          <input aria-label="Three-player from" style={{width:95}} placeholder="0:a2" value={from} onChange={e=>setFrom(e.target.value)}/>
          <span>→</span><input aria-label="Three-player to" style={{width:95}} placeholder="0:a3" value={to} onChange={e=>setTo(e.target.value)}/>
          <button disabled={m.threePlayerLocked||!from||!to}>Move</button>
        </form>}
        <p>{history.length?history.map((h,i)=><span key={i}>{i+1}. {names[h.color]} {h.san}　</span>):"No moves yet."}</p>
      </>}
      {open==="Captures"&&<MatchCaptures history={history} three/>}
      {open==="Options"&&<>
        <div style={{padding:"8px 0"}}>
          <button type="button" disabled={m.mode!=="three-ai"||m.watch||m.locked} onClick={()=>m.setThreeEdit(!m.threeEditing)} aria-expanded={m.threeEditing}>Conditional Moves {m.threeEditing?"· Resume AI":""}</button>
          {(m.mode!=="three-ai"||m.watch||m.locked)&&<small>Three-player conditional moves are available in an active Human vs 2 AI local game only. Other three-player modes do not support this feature.</small>}
          {m.mode==="three-ai"&&!m.watch&&!m.locked&&m.threeEditing&&<form onSubmit={e=>{e.preventDefault();if(m.addThreeRule(expected,reply,prep)){setPrep("");setExpected("");setReply("");}}}>
            <p>AI pauses while you plan. Use coordinates like 0:e2-0:e4; predict the active AI turns in order.</p>
            {m.threeGame.turn()===m.threeHumanSide&&<label style={{display:"block"}}>Your planned first move <input aria-label="Planned first move" value={prep} onChange={e=>setPrep(e.target.value)}/></label>}
            <label style={{display:"block"}}>Expected AI move(s), separated by commas <input aria-label="Expected AI moves" value={expected} onChange={e=>setExpected(e.target.value)}/></label>
            <label style={{display:"block"}}>Your conditional reply <input aria-label="Conditional reply" value={reply} onChange={e=>setReply(e.target.value)}/></label>
            <button type="submit">Save conditional reply</button><button type="button" onClick={()=>m.setThreeEdit(false)}>Resume game</button>
          </form>}
          {m.threeRuleStatus&&<p role="status">{m.threeRuleStatus}</p>}
          {m.threeRules.map(r=><p key={r.id}>{r.expected.map(v=>v.from+"-"+v.to).join(", ")} → {r.reply.from+"-"+r.reply.to} <button onClick={()=>m.removeThreeRule(r.id)}>Remove</button></p>)}
        </div>
        <div className="row"><button onClick={()=>setDetail(v=>!v)} aria-expanded={detail}>⚙ Game settings</button></div>
        {detail&&<GameModeSettings m={m} onMode={onMode}/>}
      </>}
      {open==="Game Info"&&<>
        <p>96-cell chess · {modeName} · {history.length} moves · {m.message}</p>
        <div className="row" aria-label="Three-player turn order">{sides.map(side=><span key={side}
          style={{padding:"5px 8px",borderRadius:7,border:"1px solid "+(m.threeGame.turn()===side?"#efc37f":"#846b46"),opacity:m.threeGame.eliminated().includes(side)?.45:1}}>
          {names[side]}{isThreeAI(m.mode)?(isThreeAITurn(m.mode,side,m.threeHumanSide)?" · AI":" · Human"):""}{m.threeGame.eliminated().includes(side)?" · eliminated":m.threeGame.turn()===side&&!m.outcome?" · turn":""}</span>)}</div>
        <details><summary>Three-player rules</summary>
          <p>Each army has 16 pieces and four ranks on its sector. Players move in clockwise sequence. Ordinary piece moves carry across sector seams with their direction mirrored; ambiguous diagonals through the exact center are not permitted. Pawns cross the center and promote to queens on the opposite outer rank. Check is assessed against both other active armies. A player with no legal move is eliminated; the last remaining player wins. {m.mode==="three-ai"?"Conditional replies trigger only after the exact predicted AI sequence.":"All moves remain local."}</p>
        </details>
        {m.watch?<p>{m.connected?"Following this browser’s game · Read only":"Keep the host tab open in this browser."}</p>:<>{typeof BroadcastChannel!=="undefined"&&m.room&&<p><a target="_blank" rel="noopener" href={"?watch="+encodeURIComponent(m.room)}>Open spectator view ↗</a></p>}<p>Live in another tab of this browser only.</p></>}
      </>}
      {open==="Notes"&&<MatchNotes notes={notes} setNotes={setNotes}/>}
      {open==="Chat"&&<MatchChat/>}
    </div>}
  </div>;
}
const groups = [
  ["Play ahead","Conditional moves"],
  ["Match","Offer draw","Declare draw","Resign","Cancel game"],
  ["Study","Analyze the board","Game DB","Annotate"],
  ["Preferences","Game settings","Board settings"],
  ["Share & help","PGN","Printer friendly","How to move?"]
];
export default function MatchMenu({m,onMode,onNewGame,sceneFrame="standard"}:{m:Match;onMode:(mode:GameMode)=>void;onNewGame?:()=>void;sceneFrame?:"standard"|"wide"}) {
  const {game,watch,locked,turn,outcome} = m;
  const [open,setOpen]=useState<MatchTab|"">("");
  const [dockExpanded,setDockExpanded]=useState(false);
  const [detail,setDetail]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");
  const {notes,setNotes}=useMatchNotes(m.room,m.serial);
  const [comments,setComments]=useState<Record<number,string>>({});

  const [notation,setNotation]=useState(false);
  const [line,setLine]=useState("");
  const [analysis,setAnalysis]=useState("");
  const history=game.history({verbose:true});
  const count=history.length;
  const started=matchHasStarted(m.serial,count);
  useEffect(()=>{setLine("");setAnalysis("");setFrom("");setTo("");},[game]);
  const claim=game.isThreefoldRepetition()||game.isDrawByFiftyMoves();
  const unavailable:Record<string,string> = {
    "Game DB":"No connected game database",
    "Conditional moves":locked?"Players in active games only":"",
    "Offer draw":locked?"Players in active games only":m.mode==="ai"?"Use draw claim against AI":m.offer?"Offer pending":"",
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
    if(name==="Resign"){const side=m.mode==="ai"?(m.humanSide==="w"?"White":"Black"):turn;return m.finish(side+" resigns",side==="White"?"0-1":"1-0");}
    if(name==="Cancel game") return m.finish("Cancel game","Cancelled");
    if(name==="Declare draw") return m.finish("Claim a draw","1/2-1/2");
    if(name==="Conditional moves"){m.setConditionalEdit(true);return;}
    setDetail(detail===name?"":name);
  }
  if(isThreeMode(m.mode))return <ThreeMatchPanel m={m} onMode={onMode} onNewGame={onNewGame} sceneFrame={sceneFrame}/>;
  return <div className="match arena-match-dock" data-started={started} data-dock-expanded={dockExpanded} data-match-frame={sceneFrame} onKeyDown={e=>{if(e.key==="Escape"){setOpen("");setDetail("");setDockExpanded(false);}}}>
    <style>{css}</style>
    <div className="bar"><span>{watch?"Spectator":m.mode==="ai"?"Player vs AI":"Local match"}</span><strong role="status">{m.message}</strong>
      {!watch && <button onClick={onNewGame??m.reset}>New Game</button>}</div>
    {!watch && m.offer && !outcome && <div className="row">{turn} offers a draw. {turn==="White"?"Black":"White"}, accept?
      <button onClick={()=>m.finish("Accept draw","1/2-1/2")}>Accept</button>
      <button onClick={()=>m.setOffer(false)}>Decline</button></div>}
    {m.error && <p role="alert">{m.error}</p>}
    <MatchDockTabs started={started} open={open} expanded={dockExpanded} onSelect={name=>{setOpen(open===name?"":name);setDetail("");}} onExpand={()=>setDockExpanded(v=>!v)}/>
    {started && open && <div id="match-panel" role="region" aria-label={open}>
      {open==="Moves" && <>
        {!watch && <form className="row" onSubmit={e=>{e.preventDefault();m.move(from.toLowerCase(),to.toLowerCase());}}>
          <input disabled={m.playerLocked} aria-label="From" placeholder="e2" maxLength={2} value={from} onChange={e=>setFrom(e.target.value)}/>
          <span>→</span>
          <input disabled={m.playerLocked} aria-label="To" placeholder="e4" maxLength={2} value={to} onChange={e=>setTo(e.target.value)}/>
          <button disabled={m.playerLocked||!from||!to}>Move</button>
          <button type="button" onClick={()=>{setFrom("");setTo("");m.clear();}}>Clear</button>
          <button type="button" disabled title="No other games waiting">Skip</button>
        </form>}
        <p>{!count?"No moves yet.":history.map((h,i)=><span key={i}>{i%2===0?Math.floor(i/2+1)+". ":""}{notation?h.from+"–"+h.to:h.san}{comments[i+1]?" ✎":""}　</span>)}</p>
      </>}
      {open==="Captures" && <MatchCaptures history={history}/>}
      {open==="Game Info" && <>
        <p>Standard chess · {m.mode==="ai"?"Against AI":"Local"} · {m.mode==="local"&&m.timeControl!=="10m"?(m.timeControl==="2d"?"2 days per move":"3 days per move"):"10+0 clock"} · {count} half-moves · {m.message}</p>
        {watch ? <p>{m.connected?"Following this browser’s game · Read only":"Keep the host tab open in this browser."}</p> :
          <>{typeof BroadcastChannel!=="undefined" && m.room && <a target="_blank" rel="noopener" href={"?watch="+encodeURIComponent(m.room)}>Open spectator view ↗</a>}<p>Live in another tab of this browser only.</p></>}
      </>}
      {open==="Chat" && <MatchChat/>}
      {open==="Notes" && <MatchNotes notes={notes} setNotes={setNotes}/>}
      {open==="Options" && <div className="groups">{groups.map(([group,...items])=>
        <div key={group}><h3>{group}</h3>{items.map(name=><React.Fragment key={name}>
          <button disabled={!!unavailable[name]} onClick={()=>action(name)}>{name==="Conditional moves"?"Conditional Moves":name}
            {unavailable[name] && <small>{unavailable[name]}</small>}</button>
          {detail===name && !unavailable[name] && <div className="sub">
            {name==="Game settings" && <><GameModeSettings m={m} onMode={onMode}/><label><input type="checkbox" checked={notation} onChange={()=>setNotation(!notation)}/> Coordinate notation</label></>}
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
    {m.conditionalEditing&&!watch&&!outcome&&<ConditionalPlanner game={game} mode={m.mode==="ai"?"ai":"local"} humanSide={m.humanSide} onSave={m.addRule} onClose={()=>m.setConditionalEdit(false)} rules={m.rules} status={m.ruleStatus} onRemove={m.removeRule}/>}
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
/* Match panels stay outside the fixed-aspect canvas. Before a game starts
   only the original local status/new game controls remain; no tab strip. */
.match .arena-dock-toggle{display:none}
.match .arena-capture-list p{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:5px 0}
.match .arena-capture-list strong{font:600 13px Arial,sans-serif}
.match .arena-capture-list span{font-size:20px;line-height:1.5}
/* Portrait only: compact dock immediately below the original image,
   independently positioned in the lower static colour band. */
@media (orientation:portrait) and (max-width:1100px){
  .arena-match-dock[data-started=true]{--match-frame-aspect:1.26;position:absolute;z-index:12;
    left:calc(50vw - min(66px,21vw));right:auto;top:calc(50dvh + 50vw / var(--match-frame-aspect) + 4px);bottom:auto;
    width:min(132px,42vw);max-height:max(0px,calc(50dvh - 50vw / var(--match-frame-aspect) - 8px));
    margin:0!important;overflow:auto;border:1px solid #6f6658;border-radius:7px;font:12px/1.35 Arial,sans-serif;background:#171318ed}
  .arena-match-dock[data-match-frame=wide]{--match-frame-aspect:1.38}
  .arena-match-dock[data-started=true] .bar{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}
  .arena-match-dock[data-started=true] .bar button{display:none}
  .arena-match-dock[data-started=true] .arena-dock-toggle{display:block;width:100%;font:600 11px/1.2 Arial,sans-serif;min-height:36px;padding:4px 5px;border:0;border-radius:0;text-align:center}
  .arena-match-dock[data-started=true][data-dock-expanded=false] .strip,.arena-match-dock[data-started=true][data-dock-expanded=false] #match-panel{display:none}
  .arena-match-dock[data-started=true][data-dock-expanded=true]{left:5px;width:calc(100vw - 10px)}
  .arena-match-dock[data-started=true][data-dock-expanded=true] .strip{display:grid;grid-template-columns:repeat(6,minmax(60px,1fr));overflow-x:auto;border-top:0;scrollbar-width:thin}
  .arena-match-dock[data-started=true] .strip button{font:600 11px/1.2 Arial,sans-serif;min-height:44px;padding:3px 4px;white-space:nowrap}
  .arena-match-dock[data-started=true] .strip button span{display:block;margin:0 0 2px;font-size:15px}
  .arena-match-dock[data-started=true] #match-panel{padding:8px}
  .arena-match-dock[data-started=true] #match-panel button{min-height:44px}
}
/* Phone landscape: compact expandable overlay in the peripheral scene,
   full-screen actual 3D beneath it. The original central board scale stays. */
@media (orientation:landscape) and (pointer:coarse) and (max-height:600px),
       (orientation:landscape) and (max-width:1100px) and (max-height:600px){
  .arena-match-dock[data-started=true]{--match-frame-aspect:1.26;position:absolute;z-index:12;
    right:max(5px,env(safe-area-inset-right));top:calc(max(5px,env(safe-area-inset-top)) + 53px);
    width:min(112px,max(70px,calc(50vw - 50dvh * var(--match-frame-aspect) - max(5px,env(safe-area-inset-right)) - 5px)));
    max-height:calc(100dvh - max(5px,env(safe-area-inset-top)) - max(5px,env(safe-area-inset-bottom)) - 97px);
    overflow:auto;margin:0!important;border:1px solid #6f6658;border-radius:7px;font:12px/1.35 Arial,sans-serif;background:#171318ed}
  .arena-match-dock[data-match-frame=wide]{--match-frame-aspect:1.38}
  .arena-match-dock[data-started=true] .bar{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}
  .arena-match-dock[data-started=true] .bar button{display:none}
  .arena-match-dock[data-started=true] .arena-dock-toggle{display:block;width:100%;font:600 11px/1.2 Arial,sans-serif;min-height:36px;padding:4px 5px;border:0;border-radius:0;text-align:center}
  .arena-match-dock[data-started=true][data-dock-expanded=false] .strip,
  .arena-match-dock[data-started=true][data-dock-expanded=false] #match-panel{display:none}
  .arena-match-dock[data-started=true][data-dock-expanded=true]{width:min(190px,max(70px,calc(50vw - 50dvh * var(--match-frame-aspect) - max(5px,env(safe-area-inset-right)) - 5px)))}
  .arena-match-dock[data-started=true][data-dock-expanded=true] .strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(55px,100%),1fr))}
  .arena-match-dock[data-started=true] .strip button{font:600 11px/1.2 Arial,sans-serif;min-height:44px;padding:4px 2px;overflow-wrap:anywhere}
  .arena-match-dock[data-started=true] .strip button span{display:block;margin:0 0 2px;font-size:15px}
  .arena-match-dock[data-started=true] #match-panel{padding:7px}
  .arena-match-dock[data-started=true] #match-panel button{min-height:44px;max-width:100%;overflow-wrap:anywhere}
  .arena-match-dock[data-started=true] #match-panel input:not([type=checkbox]){max-width:100%}
}
/* Deliberately opened hypothetical planner: fixed separate modal, no live
   scene resizing or overlay while normal play is active. */
.match:has(.arena-planner-overlay){z-index:40}
.arena-planner-overlay{position:fixed;inset:0;z-index:70;background:#09080ed4;display:grid;place-items:center;padding:12px;box-sizing:border-box;touch-action:pan-y}
.match .arena-planner{box-sizing:border-box;width:min(760px,100%);max-height:calc(100dvh - 24px);overflow:auto;border:1px solid #97723d;border-radius:14px;background:#1a1412;color:#f5e1bc;padding:14px;font:14px/1.35 Arial,sans-serif;box-shadow:0 12px 50px #000b}
.arena-planner-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;border-bottom:1px solid #806440;padding-bottom:7px}
.arena-planner-heading h2{margin:0;color:#f1d09a;font:600 20px Arial,sans-serif}.arena-planner p{margin:6px 0}.arena-planner-heading p{font-size:12px;color:#d9c6a9}
.arena-planner-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:8px;align-items:start}
.arena-plan-step{font-weight:600;color:#f4d18c}
.arena-plan-board{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));width:100%;max-width:340px;aspect-ratio:1;border:2px solid #b98d48;overflow:hidden}
.match .arena-plan-board button{position:relative;display:grid;place-items:center;border:0;border-radius:0;padding:0;min-height:0;width:100%;height:100%;font-size:clamp(16px,5vw,31px);color:#1f1310;background:#bd8757;opacity:1;line-height:1}
.match .arena-plan-board button[data-light=true]{background:#e5c595}.match .arena-plan-board button[data-selected=true]{background:#a05aff;color:#160f22}.match .arena-plan-board button[data-target=true]{box-shadow:inset 0 0 0 3px #459834;background:#adcb84}
.match .arena-plan-board button small{position:absolute;bottom:1px;left:2px;font:8px/1 Arial,sans-serif;color:inherit;pointer-events:none}
.arena-plan-field{display:block;margin:7px 0;font:600 12px Arial,sans-serif;color:#f4d9af}.arena-plan-field select{display:block;width:100%;min-height:44px;background:#282019;border:1px solid #9a7a4d;border-radius:6px;color:#fbe2b7;font-size:14px;padding:4px;margin-top:4px}
.arena-plan-actions,.arena-plan-queued{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}.arena-plan-queued{margin:5px 0;padding:5px;border-bottom:1px solid #705638}.arena-plan-actions button{flex:1 1 auto}
.match .arena-planner .arena-plan-actions button,.match .arena-planner-heading button{min-height:44px;background:#53391e}.match .arena-planner .arena-plan-actions button:disabled{background:#27201c;color:#a89c83}
@media (max-width:620px) and (orientation:portrait){.arena-planner-body{grid-template-columns:1fr;gap:6px}.arena-plan-board{max-width:min(100%,280px);margin:auto}.arena-planner-heading h2{font-size:18px}}
@media (orientation:landscape) and (max-height:600px){.arena-planner{padding:9px!important}.arena-planner-body{grid-template-columns:minmax(0,44%) minmax(0,1fr);gap:9px}.arena-plan-board{max-width:min(100%,calc(100dvh - 125px));margin:auto}.arena-planner-heading p{margin:3px 0}}
@media print{main:has(.sheet)>*:not(.match),.match:has(.sheet)>*:not(.sheet){display:none!important}.match .sheet{display:block;color:black;background:white;padding:16px;white-space:pre-wrap}}
`;
