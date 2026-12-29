export type ClockSide="w"|"b";
export type ChessClock={w:number;b:number;active:ClockSide|null;since:number};
export const newChessClock=():ChessClock=>({w:600000,b:600000,active:null,since:0});
export function elapsedClock(c:ChessClock,now:number):ChessClock{return c.active?{...c,[c.active]:Math.max(0,c[c.active]-Math.max(0,now-c.since)),since:now}:c;}
export function switchChessClock(c:ChessClock,turn:ClockSide,now:number):ChessClock{return {...elapsedClock(c,now),active:turn,since:now};}
export function stopChessClock(c:ChessClock,now:number):ChessClock{return {...elapsedClock(c,now),active:null,since:0};}
export function flagSide(c:ChessClock,now:number):ClockSide|null{return c.active&&elapsedClock(c,now)[c.active]===0?c.active:null;}
export function displayTime(ms:number):string{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
