const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),ts=require("typescript");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const {Chess}=require("chess.js");
const {ThreeChess}=require("../app/ThreeChess.ts");
const {newChessClock,switchChessClock}=require("../app/ChessClock.ts");
const {restoreMatch,latestOpponentMove}=require("../app/MatchPersistence.ts");
const initial={version:1,room:"12-34-56-78",mode:"ai",serial:2,result:"",moves:[],threeMoves:[],clock:newChessClock(),timeControl:"10m",humanSide:"w",threeHumanSide:"w",aiRandom:false,difficulty:"hard",threeDifficulty:"medium"};
test("refresh replays exact ordinary chess position, preserves clock, mode and last AI move",()=>{
 const g=new Chess();for(const m of ["e4","e5","Nf3","Nc6"])g.move(m);
 const clock=switchChessClock(newChessClock(),"w",10000);
 const saved={...initial,moves:g.history(),clock};
 const restored=restoreMatch(JSON.stringify(saved));
 assert.ok(restored);assert.equal(restored.game.fen(),g.fen());assert.deepEqual(restored.saved.clock,clock);
 assert.equal(restored.saved.mode,"ai");assert.equal(restored.saved.difficulty,"hard");assert.equal(restored.saved.room,initial.room);
 assert.deepEqual(restored.game.history(),g.history());
 assert.deepEqual(latestOpponentMove(restored.game.history({verbose:true}),"ai","w","w"),g.history({verbose:true}).at(-1));
 g.move("Bb5");assert.equal(latestOpponentMove(g.history({verbose:true}),"ai","w","w").san,"Nc6");
 assert.equal(latestOpponentMove(g.history({verbose:true}),"local","w","w").san,"Bb5");
 assert.equal(latestOpponentMove([], "ai","w","w"),null);
});
test("refresh restores Black player perspective and day-based clock without restarting deadline",()=>{
 const clock=switchChessClock(newChessClock("2d"),"b",20000);
 const s={...initial,mode:"local",humanSide:"b",timeControl:"2d",aiRandom:true,moves:["e4"],clock};
 const r=restoreMatch(JSON.stringify(s));
 assert.ok(r);assert.equal(r.saved.humanSide,"b");assert.equal(r.saved.aiRandom,true);assert.equal(r.saved.clock.since,20000);
 assert.equal(r.game.turn(),"b");assert.equal(r.saved.clock.perMove,172800000);
});
test("three-player refresh preserves exact history and last opponent, not a simultaneous trail",()=>{
 const g=new ThreeChess();
 for(let i=0;i<5;i++){const m=g.moves({verbose:true})[0];g.move({from:m.from,to:m.to});}
 const data={...initial,mode:"three-ai",threeMoves:g.history({verbose:true}).map(({from,to})=>({from,to})),threeHumanSide:"w"};
 const r=restoreMatch(JSON.stringify(data));assert.ok(r);assert.deepEqual(r.threeGame.history(),g.history());
 assert.deepEqual(r.threeGame.history({verbose:true}),g.history({verbose:true}));
 assert.notEqual(latestOpponentMove(r.threeGame.history({verbose:true}),"three-ai","w","w").color,"w");
 assert.equal(latestOpponentMove(r.threeGame.history({verbose:true}),"three-coop-ai","w","w").color,"g");
});
test("invalid saved moves, unsupported mode, malformed clock and room never overwrite a match",()=>{
 for(const data of [{...initial,moves:["e9"]},{...initial,mode:"bad"},{...initial,clock:{w:-1,b:20,active:"x",since:1}},{...initial,room:"invalid"}])assert.equal(restoreMatch(JSON.stringify(data)),null);
 assert.equal(restoreMatch("!bad JSON"),null);
});
test("all six 3D styles and the alternate 2D view use the same markers, storage is local, and spectator does not save",()=>{
 const page=fs.readFileSync(require.resolve("../app/page.tsx"),"utf8"),match=fs.readFileSync(require.resolve("../app/MatchMenu.tsx"),"utf8");
 assert.equal((page.match(/orientation=\{boardSide\} lastMove=\{lastOpponent\}/g)||[]).length,7);
 assert.match(page,/name="Last opponent move"/);assert.match(page,/raycast=\{\(\)=>null\} renderOrder=\{11\}/);
 assert.match(match,/sessionStorage.setItem\(MATCH_SESSION_KEY,JSON.stringify\(data\)\)/);
 assert.match(match,/if\(!room\|\|watch\)return;\s*try\{\s*const data:SavedMatch/);
});
