import * as T from "three";
import type { Chess, Square } from "chess.js";

type Side = "w" | "b";
type PawnHit = {square:Square;score:number};
export function squareAtBoardPoint(x:number,z:number,orientation:Side):Square|null{
  const file=Math.floor(x+4),rank=Math.floor(z+4);
  if(file<0||file>7||rank<0||rank>7)return null;
  return (orientation==="b"?"abcdefgh"[7-file]+(rank+1):"abcdefgh"[file]+(8-rank)) as Square;
}
export function squareFromObject(obj:T.Object3D|null):Square|null{
  for(let o=obj;o;o=o.parent)if(o.userData.chessSquare)return o.userData.chessSquare as Square;
  return null;
}
/** Distinguish an actual piece mesh hit from its square's board tile. */
export function isPieceObject(obj:T.Object3D|null):boolean{
  for(let o=obj;o;o=o.parent){
    if(o.userData.chessPiece)return true;
    if(o.userData.chessSquare)return false;
  }
  return false;
}
export function capsuleDistance(p:T.Vector2,a:T.Vector2,b:T.Vector2){
  const axis=b.clone().sub(a);
  const t=T.MathUtils.clamp(p.clone().sub(a).dot(axis)/Math.max(1e-6,axis.lengthSq()),0,1);
  return p.distanceTo(a.clone().addScaledVector(axis,t));
}
/** Legal exact targets and visible piece meshes always win. Pawn touch
 * assistance is a fallback for an otherwise empty/missed tile only. It must
 * never steal a deliberate touch of a knight, bishop, queen, king or rook. */
export function chooseBoardSquare(game:Chess,selected:Square|null,direct:Square|null,plane:Square|null,pawns:PawnHit[],directPiece=false){
  const active=game.turn();
  const isOwn=(s:Square|null)=>!!s&&game.get(s)?.color===active;
  const legal=new Set(selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[]);
  if(direct&&legal.has(direct))return direct;
  // A physically intersected piece is the primary target regardless of
  // nearby pawn capsules, rear-rank overlap, camera angle or orientation.
  if(direct&&directPiece&&game.get(direct))return direct;
  if(selected&&plane&&legal.has(plane)&&!isOwn(direct))return plane;
  if(direct&&game.get(direct))return direct;
  // Tapping an exposed occupied board tile is also more specific than the
  // forgiving halo around a neighboring pawn.
  if(plane&&isOwn(plane))return plane;
  const best=pawns.filter(p=>p.score<=1&&game.get(p.square)?.type==="p"&&isOwn(p.square)).sort((a,b)=>a.score-b.score)[0];
  if(best)return best.square;
  if(selected&&plane&&legal.has(plane))return plane;
  return direct??plane;
}

export function pickBoardSquare(args:{grid:T.Group;camera:T.Camera;pointer:T.Vector2;ray:T.Ray;direct:T.Object3D;size:{width:number;height:number};game:Chess;selected:Square|null;orientation:Side;touch:boolean}):Square|null{
  const {grid,camera,pointer,ray,direct,size,game,selected,orientation,touch}=args;
  grid.updateWorldMatrix(true,true);
  camera.updateMatrixWorld();
  const localRay=ray.clone().applyMatrix4(grid.matrixWorld.clone().invert());
  const localPoint=localRay.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.08),new T.Vector3());
  const plane=localPoint?squareAtBoardPoint(localPoint.x,localPoint.z,orientation):null;
  const hit=squareFromObject(direct);
  const screen=(v:T.Vector3)=>{const q=v.clone().project(camera);return new T.Vector2(q.x*size.width/2,q.y*size.height/2);};
  const pos=new T.Vector2(pointer.x*size.width/2,pointer.y*size.height/2);
  const pawns:PawnHit[]=[];
  for(const tile of grid.children){
    const square=tile.userData.chessSquare as Square|undefined;
    if(!square||game.get(square)?.type!=="p"||game.get(square)?.color!==game.turn())continue;
    const piece=tile.children.find(o=>o.userData.chessPiece);
    if(!piece)continue;
    const bounds=new T.Box3().setFromObject(piece);
    if(bounds.isEmpty())continue;
    const center=bounds.getCenter(new T.Vector3()),h=bounds.max.y-bounds.min.y;
    if(h<.05)continue;
    const a=screen(new T.Vector3(center.x,bounds.min.y+h*.18,center.z));
    const b=screen(new T.Vector3(center.x,bounds.min.y+h*.83,center.z));
    // Scale tolerance according to projected grid spacing at this pawn:
    // generous on a touch screen, never wider than adjacent pawn spacing.
    const x=piece.position.x,z=piece.position.z;
    const px=screen(grid.localToWorld(new T.Vector3(x+.5,.08,z))).distanceTo(screen(grid.localToWorld(new T.Vector3(x-.5,.08,z))));
    const pz=screen(grid.localToWorld(new T.Vector3(x,.08,z+.5))).distanceTo(screen(grid.localToWorld(new T.Vector3(x,.08,z-.5))));
    const spacing=Math.max(px,pz);
    const radius=Math.min(.46*spacing,Math.max(touch?12:8,.33*spacing));
    pawns.push({square,score:capsuleDistance(pos,a,b)/Math.max(radius,1)});
  }
  return chooseBoardSquare(game,selected,hit,plane,pawns,isPieceObject(direct));
}
