export type ClockSide="w"|"b";
export type ChessClock={w:number;b:number;active:ClockSide|null;since:number;perMove?:number};
export type TimeControl="10m"|"2d"|"3d";
export const timeControlMs=(control:TimeControl)=>control==="2d"?172800000:control==="3d"?259200000:600000;
export const newChessClock=(control:TimeControl="10m"):ChessClock=>({w:timeControlMs(control),b:timeControlMs(control),active:null,since:0,...(control!=="10m"?{perMove:timeControlMs(control)}:{})});
export function elapsedClock(c:ChessClock,now:number):ChessClock{return c.active?{...c,[c.active]:Math.max(0,c[c.active]-Math.max(0,now-c.since)),since:now}:c;}
export function switchChessClock(c:ChessClock,turn:ClockSide,now:number):ChessClock{return c.perMove?{...c,w:c.perMove,b:c.perMove,active:turn,since:now}:{...elapsedClock(c,now),active:turn,since:now};}
export function stopChessClock(c:ChessClock,now:number):ChessClock{return {...elapsedClock(c,now),active:null,since:0};}
export function flagSide(c:ChessClock,now:number):ClockSide|null{return c.active&&elapsedClock(c,now)[c.active]===0?c.active:null;}
export function displayTime(ms:number):string{const s=Math.max(0,Math.ceil(ms/1000));if(s>=86400)return Math.floor(s/86400)+"d "+String(Math.floor(s%86400/3600)).padStart(2,"0")+"h";if(s>=3600)return Math.floor(s/3600)+"h "+String(Math.floor(s%3600/60)).padStart(2,"0")+"m";return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
