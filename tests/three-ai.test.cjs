const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const ts=require("typescript");
require.extensions[".ts"]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {ThreeChess}=require("../app/ThreeChess.ts");
const {chooseThreeAIMove}=require("../app/ThreeAI.ts");
const {createThreeLine,resolveThreeLines}=require("../app/ThreeConditional.ts");
test("two separate AI armies move in sequence at all 4 levels, only legal moves",()=>{
 for(const difficulty of ["easy","medium","hard","very-hard"]){
   const game=new ThreeChess();game.move({from:"0:e2",to:"0:e4"});
   for(const side of ["b","g"]){
     assert.equal(game.turn(),side);
     const before=game.history().length,start=Date.now();
     const move=chooseThreeAIMove(game,difficulty);
     assert.ok(move);assert.equal(game.history().length,before);
     assert.ok(game.moves({verbose:true}).some(m=>m.from===move.from&&m.to===move.to));
     assert.ok(Date.now()-start<4500);
     const actual=game.move(move);assert.equal(actual.color,side);
   }
   assert.equal(game.turn(),"w");
 }
});
test("conditional reply requires BOTH predicted AI moves and correct human preparation",()=>{
 const g=new ThreeChess();
 const line=createThreeLine(g,"w","1:e2-1:e4,2:e2-2:e4","0:d2-0:d3","0:e2-0:e4");
 g.move({from:"0:e2",to:"0:e4"});assert.equal(resolveThreeLines(g,[line]).remaining.length,1);
 g.move({from:"1:e2",to:"1:e4"});assert.equal(resolveThreeLines(g,[line]).hit,undefined);
 g.move({from:"2:e2",to:"2:e4"});const resolved=resolveThreeLines(g,[line]);
 assert.equal(resolved.hit.id,line.id);g.move(resolved.hit.reply);assert.equal(g.turn(),"b");
});
test("incorrect opponent move cancels a pending conditional line",()=>{
 const g=new ThreeChess();g.move("0:e2-0:e4");
 const line=createThreeLine(g,"w","1:e2-1:e4,2:e2-2:e4","0:d2-0:d3");
 g.move("1:d2-1:d3");assert.deepEqual(resolveThreeLines(g,[line]),{remaining:[],hit:undefined});
});
test("cannot save insufficient predicted AI moves, invalid move or early reply",()=>{
 const g=new ThreeChess();g.move("0:e2-0:e4");
 assert.throws(()=>createThreeLine(g,"w","1:e2-1:e4","0:d2-0:d3"));
 assert.throws(()=>createThreeLine(g,"w","0:d2-0:d3,2:e2-2:e4","0:d2-0:d3"));
});
test("worker replays history and returns the corresponding legal AI move",()=>{
 const previous=global.self;let result;global.self={postMessage:x=>result=x};
 try{
   require("../app/ThreeAI.worker.ts");
   const history=[{from:"0:e2",to:"0:e4"}];const g=new ThreeChess();g.move(history[0]);
   global.self.onmessage({data:{id:1,history,difficulty:"medium"}});
   assert.equal(result.id,1);assert.equal(g.move(result.move).color,"b");
 }finally{global.self=previous;}
});
