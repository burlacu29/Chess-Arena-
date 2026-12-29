"use client";
import {useCallback,useEffect,useRef,useState} from "react";
export const CHROME_IDLE_MS=4000;

/** Board/menu visibility is independent of the 3D canvas and match. */
export function useArenaChrome(){
 const mainRef=useRef<HTMLElement|null>(null);
 const [visible,setVisible]=useState(true);
 const visibleRef=useRef(true);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const controlHeld=useRef(false);
 const hide=useCallback(()=>{
  if(timer.current!==null)clearTimeout(timer.current);
  timer.current=null;visibleRef.current=false;setVisible(false);
 },[]);
 const schedule=useCallback(()=>{
  if(timer.current!==null)clearTimeout(timer.current);
  function expire(){
   const root=mainRef.current;
   // Do not interrupt a held pointer, native dropdown, live editor or modal.
   // An open but idle navigation panel is allowed to hide without losing state.
   const focused=document.activeElement;
   const editing=!!(focused&&root?.contains(focused)&&focused.matches("input:not([type=checkbox]):not([type=button]):not([type=range]),textarea,[contenteditable=true]"));
   let nativeOpen=false;
   try{nativeOpen=!!root?.querySelector("select:open");}catch{ /* Older browsers */ }
   const modal=!!root?.querySelector("dialog[open],[role=dialog][aria-modal=true]");
   if(controlHeld.current||editing||nativeOpen||modal){timer.current=setTimeout(expire,CHROME_IDLE_MS);return;}
   hide();
  }
  timer.current=setTimeout(expire,CHROME_IDLE_MS);
 },[hide]);
 const reveal=useCallback(()=>{visibleRef.current=true;setVisible(true);schedule();},[schedule]);
 const toggle=useCallback(()=>{if(visibleRef.current)hide();else reveal();},[hide,reveal]);
 useEffect(()=>{
   schedule();
   const release=()=>{if(controlHeld.current){controlHeld.current=false;schedule();}};
   window.addEventListener("pointerup",release);
   window.addEventListener("pointercancel",release);
   return()=>{if(timer.current!==null)clearTimeout(timer.current);window.removeEventListener("pointerup",release);window.removeEventListener("pointercancel",release);};
 },[schedule]);
 return {mainRef,visible,reveal,hide,toggle,schedule,controlHeld};
}
