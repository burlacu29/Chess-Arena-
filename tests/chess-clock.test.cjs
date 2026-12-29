const assert=require("node:assert/strict");const test=require("node:test");const fs=require("node:fs");const ts=require("typescript");
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {newChessClock,elapsedClock,switchChessClock,stopChessClock,flagSide,displayTime}=require("../app/ChessClock.ts");
test("both start at 10:00 and opening a board does not start clock",()=>{const c=newChessClock();assert.equal(displayTime(c.w),"10:00");assert.equal(displayTime(c.b),"10:00");assert.deepEqual(elapsedClock(c,10000),c);});
test("first move starts next side and debits correctly",()=>{let c=switchChessClock(newChessClock(),"b",1000);c=switchChessClock(c,"w",4500);assert.equal(c.b,596500);assert.equal(elapsedClock(c,6500).w,598000);});
test("expiry flags active side and stopped clocks never decrease",()=>{const c=switchChessClock(newChessClock(),"w",2000);assert.equal(flagSide(c,602000),"w");assert.equal(flagSide(c,601999),null);const paused=stopChessClock(c,15000);assert.equal(paused.w,587000);assert.deepEqual(elapsedClock(paused,900000),paused);});

test("correspondence clocks reset each move and expire from persistent timestamp",()=>{
  for(const period of ["2d","3d"]){
    const c=newChessClock(period);
    const length=(period==="2d"?2:3)*86400000;
    let running=switchChessClock(c,"b",1000);
    assert.equal(running.perMove,length);
    running=switchChessClock(running,"w",86401000);
    assert.equal(running.w,length);assert.equal(running.b,length);
    const reload=JSON.parse(JSON.stringify(running));
    assert.equal(flagSide(reload,running.since+length-1),null);
    assert.equal(flagSide(reload,running.since+length),"w");
  }
});
