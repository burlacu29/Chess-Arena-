const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),ts=require("typescript");
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const {Chess}=require("chess.js");
const {checkmateSummary,threeResultSummary}=require("../app/GameResult.ts");
const {ThreeChess}=require("../app/ThreeChess.ts");
test("a real Fool's mate congratulates the winning Black player and identifies White loss",()=>{
 const g=new Chess();
 assert.equal(checkmateSummary(g,"local","w"),null);
 for(const m of ["f3","e5","g4","Qh4#"])g.move(m);
 assert.equal(g.isCheckmate(),true);
 const result=checkmateSummary(g,"local","w");
 assert.equal(result.title,"Congratulations, Black!");
 assert.match(result.description,/White has been checkmated/);
 assert.equal(result.celebrate,true);
});
test("AI results distinguish human win and loss, without applauding a loss",()=>{
 const g=new Chess();for(const m of ["f3","e5","g4","Qh4#"])g.move(m);
 assert.equal(checkmateSummary(g,"ai","b").title,"Congratulations!");
 const loss=checkmateSummary(g,"ai","w");
 assert.equal(loss.title,"Game over");
 assert.match(loss.description,/You lost as White/);
 assert.equal(loss.celebrate,false);
 assert.equal(checkmateSummary(g,"ai","w",true).title,"Congratulations, Black!");
});
test("three-player result does not appear midgame or mislabel eliminations as checkmate",()=>{
 const g=new ThreeChess();
 assert.equal(threeResultSummary(g,"three","w"),null);
 assert.equal(threeResultSummary(g,"three-ai","w"),null);
 const ended={winner:()=>"b",isGameOver:()=>true,eliminated:()=>["w","g"]};
 const r=threeResultSummary(ended,"three-ai","w");
 assert.equal(r.label,"Game complete");assert.equal(r.celebrate,false);
 assert.match(r.description,/Black wins/);
});
test("rematch only clears a finished local game and newsletter preference remains local",()=>{
 const match=fs.readFileSync(require.resolve("../app/MatchMenu.tsx"),"utf8");
 const result=fs.readFileSync(require.resolve("../app/ArenaResult.tsx"),"utf8");
 assert.match(match,/function rematch\(\)\{\s*if\(watch\|\|!room\|\|!outcome\)return false/);
 assert.match(result,/onClick=\{onRematch\}>Rematch/);
 assert.match(result,/localStorage.setItem\(preferenceKey/);
 assert.doesNotMatch(result,/fetch\(|mailto:|type="email"/);
});

test("render actual result card with applause, rematch, loser message and optional newsletter",()=>{
 require.extensions[".tsx"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
 const React=require("react"),{renderToStaticMarkup}=require("react-dom/server");
 const ArenaResult=require("../app/ArenaResult.tsx").default;
 const g=new Chess();for(const m of ["f3","e5","g4","Qh4#"])g.move(m);
 const result=checkmateSummary(g,"local","w");
 const markup=renderToStaticMarkup(React.createElement(ArenaResult,{summary:result,onRematch:()=>{}}));
 for(const text of ["👏","Congratulations, Black!","White has been checkmated","Rematch","Newsletter · preview","No email address is collected"])assert.ok(markup.includes(text));
 const watch=renderToStaticMarkup(React.createElement(ArenaResult,{summary:result}));
 assert.doesNotMatch(watch,/Rematch|Newsletter/);
});
