"use client";
import {displayTime,type ChessClock} from "./ChessClock";

/** Display the same match clock at the edges without a second timer. */
export default function ArenaClocks({clock,visible}:{clock:ChessClock;visible:boolean}) {
  if(!visible)return null;
  return <div className="arena-clocks" aria-label="Match clocks">
    {(["w","b"] as const).map(side=><div key={side} className={`arena-clock arena-clock-${side}`} data-active={clock.active===side} aria-label={(side==="w"?"White":"Black")+" clock"}>
      <span>{side==="w"?"White":"Black"}</span><time>{displayTime(clock[side])}</time>
    </div>)}
  </div>;
}
