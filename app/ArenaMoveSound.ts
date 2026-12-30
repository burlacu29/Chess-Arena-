"use client";
import {useEffect,useRef,useState} from "react";

export const SOUND_PREFERENCE_KEY="cesarena-move-sound";
export function shouldPlayMoveSound(previous:{serial:number;count:number}|null,current:{serial:number;count:number},enabled:boolean){
  return enabled&&previous!==null&&previous.serial===current.serial&&current.count>previous.count;
}

/** One short, original percussive tap for a completed legal move. No music, network or audio files. */
export function playMoveSound(context:AudioContext){
  if(context.state!=="running")return;
  const now=context.currentTime,osc=context.createOscillator(),gain=context.createGain();
  osc.type="triangle";osc.frequency.setValueAtTime(410,now);osc.frequency.exponentialRampToValueAtTime(170,now+.075);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.075,now+.007);gain.gain.exponentialRampToValueAtTime(.0001,now+.095);
  osc.connect(gain);gain.connect(context.destination);osc.start(now);osc.stop(now+.105);
}

export function useArenaMoveSound(serial:number,count:number,ready:boolean){
  const [enabled,setEnabled]=useState(false);
  const audio=useRef<AudioContext|null>(null);
  const previous=useRef<{serial:number;count:number}|null>(null);
  useEffect(()=>{try{setEnabled(localStorage.getItem(SOUND_PREFERENCE_KEY)==="on");}catch{}},[]);
  const unlock=()=>{
    try{
      if(typeof AudioContext==="undefined")return;
      if(!audio.current)audio.current=new AudioContext();
      if(audio.current.state==="suspended")void audio.current.resume().catch(()=>{});
    }catch{}
  };
  useEffect(()=>{
    if(!enabled)return;
    const activate=()=>unlock();
    window.addEventListener("pointerdown",activate,{passive:true});
    window.addEventListener("keydown",activate);
    return()=>{window.removeEventListener("pointerdown",activate);window.removeEventListener("keydown",activate);};
  },[enabled]);
  useEffect(()=>{
    const current={serial,count};
    if(ready&&shouldPlayMoveSound(previous.current,current,enabled)&&audio.current){try{playMoveSound(audio.current);}catch{}}
    previous.current=ready?current:null;
  },[serial,count,ready,enabled]);
  useEffect(()=>()=>{if(audio.current)void audio.current.close().catch(()=>{});audio.current=null;},[]);
  return {enabled,setEnabled:(value:boolean)=>{
    if(value)unlock();
    setEnabled(value);try{localStorage.setItem(SOUND_PREFERENCE_KEY,value?"on":"off");}catch{}
  }};
}
