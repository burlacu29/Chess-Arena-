const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),ts=require("typescript"),vm=require("node:vm");
test("menu stays until a deliberate tap, hides only on tap and shows on the next tap with no idle timer",()=>{
 let visible,now=0,nextId=0,timers=new Map();
 const react={
   useState(v){visible=v;return [v,v=>{visible=v}]},
   useRef(v){return {current:v}},
   useCallback(fn){return fn}
 };
 const fakeTimeout=(fn,delay)=>{const id=++nextId;timers.set(id,{fn,at:now+delay});return id};
 function advance(ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=end;}
 const compilation=ts.transpileModule(fs.readFileSync(require.resolve("../app/ArenaChrome.ts"),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const mod={exports:{}};
 vm.runInNewContext(compilation,{exports:mod.exports,module:mod,require:id=>{assert.equal(id,"react");return react},setTimeout:fakeTimeout,clearTimeout:id=>timers.delete(id)});
 const controls=mod.exports.useArenaChrome();
 assert.equal(visible,true);assert.equal(timers.size,0);
 advance(60000);assert.equal(visible,true);
 controls.toggle();assert.equal(visible,false);assert.equal(timers.size,0);
 advance(60000);assert.equal(visible,false);
 controls.toggle();assert.equal(visible,true);
 advance(60000);assert.equal(visible,true);assert.equal(timers.size,0);
 controls.toggle();assert.equal(visible,false);controls.reveal();assert.equal(visible,true);
 controls.hide();assert.equal(visible,false);controls.toggle();assert.equal(visible,true);
});
