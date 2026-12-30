"use client";
import {useCallback,useRef,useState} from "react";

/** A deliberate board tap toggles the complete menu. Never hide on a clock,
 * timeout, pointer movement, focus change, or an idle period. */
export function useArenaChrome(){
 const [visible,setVisible]=useState(true);
 const visibleRef=useRef(true);
 const hide=useCallback(()=>{visibleRef.current=false;setVisible(false);},[]);
 const reveal=useCallback(()=>{visibleRef.current=true;setVisible(true);},[]);
 const toggle=useCallback(()=>{if(visibleRef.current)hide();else reveal();},[hide,reveal]);
 return {visible,reveal,hide,toggle};
}
