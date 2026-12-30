const test=require("node:test");const assert=require("node:assert/strict");const fs=require("node:fs"),ts=require("typescript");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const {shouldPlayMoveSound,playMoveSound,SOUND_PREFERENCE_KEY}=require("../app/ArenaMoveSound.ts");
test("optional sound only follows completed moves, not reset, initial restore or disabled preference",()=>{
 assert.equal(SOUND_PREFERENCE_KEY,"cesarena-move-sound");
 assert.equal(shouldPlayMoveSound(null,{serial:2,count:10},true),false);
 assert.equal(shouldPlayMoveSound({serial:1,count:0},{serial:1,count:1},false),false);
 assert.equal(shouldPlayMoveSound({serial:1,count:0},{serial:1,count:1},true),true);
 assert.equal(shouldPlayMoveSound({serial:1,count:1},{serial:1,count:1},true),false);
 assert.equal(shouldPlayMoveSound({serial:1,count:1},{serial:2,count:0},true),false);
});
test("move sound emits brief generated click and never plays while audio is suspended",()=>{
 let starts=0,stops=0;const controls={setValueAtTime(){},exponentialRampToValueAtTime(){}};
 const context={state:"suspended",currentTime:0,destination:{},createOscillator(){return {frequency:controls,connect(){},start(){starts++},stop(){stops++}}},createGain(){return {gain:controls,connect(){}}}};
 playMoveSound(context);assert.equal(starts,0);context.state="running";playMoveSound(context);assert.equal(starts,1);assert.equal(stops,1);
});
