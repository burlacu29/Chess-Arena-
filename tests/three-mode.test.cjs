const assert=require("node:assert/strict");const test=require("node:test");const fs=require("node:fs");const ts=require("typescript");
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {isThreeAI,isThreeAITurn,isThreeMode,validMode}=require("../app/GameModes.ts");
const {ThreeChess}=require("../app/ThreeChess.ts");
test("two humans control White and Black, only Third is AI, successive moves legal",()=>{
  const board=new ThreeChess(),mode="three-coop-ai";
  assert.ok(isThreeMode(mode));assert.ok(isThreeAI(mode));assert.equal(validMode(mode),mode);
  for(const expected of ["w","b","g","w"]){
    assert.equal(board.turn(),expected);assert.equal(isThreeAITurn(mode,board.turn(),"w"),expected==="g");
    const [{from,to}]=board.moves({verbose:true});board.move({from,to});
  }
  assert.equal(board.history().length,4);
});
test("existing human-vs-two AI selection and local mode remain valid",()=>{
  assert.equal(isThreeAITurn("three-ai","w","b"),true);
  assert.equal(isThreeAITurn("three-ai","b","b"),false);
  assert.equal(isThreeAITurn("three","g","w"),false);
});

test("explicit colors never draw randomness; Random resolves to either legal side",()=>{
 const {resolveGameColor}=require("../app/GameModes.ts");
 assert.equal(resolveGameColor("w",()=>{throw Error("must not draw")}),"w");
 assert.equal(resolveGameColor("b",()=>{throw Error("must not draw")}),"b");
 assert.equal(resolveGameColor("random",()=>.1),"w");
 assert.equal(resolveGameColor("random",()=>.9),"b");
});
