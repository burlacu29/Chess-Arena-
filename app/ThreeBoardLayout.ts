// The three-sector surface consists of 96 contiguous quadrilaterals.
// Alternate sides of the regular hex are each a straight eight-file home rank.
// Each inner rank folds from the midpoint of the neighboring hex edge to the
// center and back to the other midpoint, matching ThreeChess's mirrored seam.
export type PointXZ={x:number,z:number};
export const THREE_BOARD_RADIUS=5.15;
export const THREE_FRAME_RADIUS=5.48;
export const THREE_CAMERA_SCALE=1.065;
export const THREE_FRAME_DROP=.11;
const lerp=(a:PointXZ,b:PointXZ,t:number):PointXZ=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
export function hexVertex(i:number,r=THREE_BOARD_RADIUS):PointXZ{
 const angle=2*Math.PI/3-i*Math.PI/3;
 return {x:r*Math.cos(angle),z:r*Math.sin(angle)};
}
function vertex(sector:number,file:number,rank:number):PointXZ{
 const a=hexVertex(sector*2),b=hexVertex(sector*2+1);
 const first=lerp(hexVertex(sector*2-1),a,.5),last=lerp(b,hexVertex(sector*2+2),.5);
 const outer=lerp(a,b,file/8);
 const inner=file<=4?lerp(first,{x:0,z:0},file/4):lerp({x:0,z:0},last,(file-4)/4);
 return lerp(outer,inner,rank/4);
}
export function threeCellPolygon(sector:number,file:number,rank:number):PointXZ[]{
 return [vertex(sector,file,rank),vertex(sector,file+1,rank),vertex(sector,file+1,rank+1),vertex(sector,file,rank+1)];
}
export function cellCenter(poly:PointXZ[]):PointXZ{
 return {x:poly.reduce((n,p)=>n+p.x,0)/poly.length,z:poly.reduce((n,p)=>n+p.z,0)/poly.length};
}
export function pointInCell(p:PointXZ,poly:PointXZ[]):boolean{
 let sign=0;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],k=(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
  if(Math.abs(k)<1e-8)continue;
  const next=Math.sign(k);if(sign&&next!==sign)return false;sign=next;
 }
 return true;
}
export function threeCells(){
 return Array.from({length:3},(_,sector)=>Array.from({length:4},(_,rank)=>Array.from({length:8},(_,file)=>{
  const polygon=threeCellPolygon(sector,file,rank),center=cellCenter(polygon);
  return {cell:`${sector}:${"abcdefgh"[file]}${rank+1}`,sector,rank,file,light:(file+rank)%2===0,polygon,center};
 }))).flat(2);
}
