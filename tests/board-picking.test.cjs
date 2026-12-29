const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const ts=require("typescript");
const T=require("three");
const {Chess}=require("chess.js");
require.extensions[".ts"]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
}).outputText,filename);
const {chooseBoardSquare,pickBoardSquare,isPieceObject,squareAtBoardPoint}=require("../app/BoardPicking.ts");
test("a direct back-rank piece or occupied tile cannot be stolen by the pawn touch halo",()=>{
 const game=new Chess();
 for(const target of ["a1","b1","c1","d1","e1","f1","g1","h1"]){
  const pawn=target[0]+"2";
  assert.equal(chooseBoardSquare(game,null,target,pawn,[{square:pawn,score:0}],true),target);
  assert.equal(chooseBoardSquare(game,null,target,pawn,[{square:pawn,score:0}],false),target);
 }
 assert.equal(chooseBoardSquare(game,"e2","g1","g2",[{square:"g2",score:0}],true),"g1");
 assert.equal(chooseBoardSquare(game,null,null,"g1",[{square:"g2",score:0}],false),"g1");
});
test("legal moves win and pawn assistance is retained for near misses only",()=>{
 const game=new Chess();
 assert.equal(chooseBoardSquare(game,"e2","e4","e3",[{square:"f2",score:.05}]),"e4");
 assert.equal(chooseBoardSquare(game,"g1","f3","g2",[{square:"g2",score:0}]),"f3");
 assert.equal(chooseBoardSquare(game,null,"f3","f3",[{square:"f2",score:.4}]),"f2");
 assert.equal(chooseBoardSquare(game,null,"e2","e3",[{square:"d2",score:.01}],true),"e2");
 game.move("e4");
 assert.equal(chooseBoardSquare(game,null,"g8","g7",[{square:"g7",score:0}],true),"g8");
 assert.equal(squareAtBoardPoint(3.5,3.5,"w"),"h1");
 assert.equal(squareAtBoardPoint(3.5,3.5,"b"),"a8");
});
test("ray picking on a transformed 3D board distinguishes the piece mesh from its tile",()=>{
 const game=new Chess(),grid=new T.Group();
 grid.scale.set(.9,1,.9);grid.rotation.y=.35;
 const tile=new T.Group();tile.userData.chessSquare="g1";grid.add(tile);
 const surface=new T.Mesh(new T.BoxGeometry(1,.16,1));surface.position.set(2.5,0,3.5);tile.add(surface);
 const piece=new T.Group();piece.userData.chessPiece=true;piece.position.set(2.5,.08,3.5);tile.add(piece);
 const body=new T.Mesh(new T.BoxGeometry(.6,1.4,.6));body.position.y=.7;piece.add(body);
 const pawnTile=new T.Group();pawnTile.userData.chessSquare="g2";grid.add(pawnTile);
 const pawn=new T.Group();pawn.userData.chessPiece=true;pawn.position.set(2.5,.08,2.5);pawnTile.add(pawn);
 const pawnBody=new T.Mesh(new T.BoxGeometry(.55,.65,.55));pawnBody.position.y=.325;pawn.add(pawnBody);
 assert.equal(isPieceObject(body),true);assert.equal(isPieceObject(surface),false);
 grid.updateMatrixWorld(true);
 for(const [width,height] of [[393,873],[873,393],[1440,810]]){
  const camera=new T.PerspectiveCamera(35,width/height,.1,100);
  camera.position.set(0,14,18);camera.lookAt(0,0,0);camera.updateMatrixWorld();camera.updateProjectionMatrix();
  const world=body.getWorldPosition(new T.Vector3()),projected=world.project(camera);
  const pointer=new T.Vector2(projected.x,projected.y),raycaster=new T.Raycaster();raycaster.setFromCamera(pointer,camera);
  const direct=raycaster.intersectObject(grid,true)[0].object;
  assert.equal(direct,body);
  assert.equal(pickBoardSquare({grid,camera,pointer,ray:raycaster.ray,direct,size:{width,height},game,selected:null,orientation:"w",touch:width<900}),"g1");
 }
});
