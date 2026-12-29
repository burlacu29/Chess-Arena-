export type GesturePoint={x:number;y:number};
export type BoardGestureMode="pending"|"pinch"|"orbit";
export function fingerGeometry(a:GesturePoint,b:GesturePoint){
  return {midX:(a.x+b.x)/2,midY:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
}
export function classifyBoardGesture(start:ReturnType<typeof fingerGeometry>,now:ReturnType<typeof fingerGeometry>,mode:BoardGestureMode):BoardGestureMode{
  if(mode!=="pending")return mode;
  const scale=Math.abs(now.distance-start.distance);
  const travel=Math.abs(now.midX-start.midX);
  if(scale>=8&&scale>travel*1.35)return "pinch";
  if(travel>=10&&travel>scale*1.15)return "orbit";
  return "pending";
}
export function zoomForPinch(startZoom:number,startDistance:number,distance:number,max:number){
  return Math.max(1,Math.min(max,startZoom*distance/Math.max(1,startDistance)));
}
