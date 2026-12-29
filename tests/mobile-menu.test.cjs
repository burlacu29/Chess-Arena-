const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const app=path.join(__dirname,"..","app");
test("new game choices are separate from the primary menu",()=>{
  const text=fs.readFileSync(path.join(app,"ChessArenaMenu.tsx"),"utf8");
  const primary=text.split("const entries = [")[1].split("];")[0];
  const sub=text.split("const gameEntries = [")[1].split("];")[0];
  for(const name of ["Two players","Three players","1 Human vs AI","2 Humans vs AI","Play for Money"]){
    assert.ok(!primary.includes(name));assert.ok(sub.includes(name));
  }
  assert.ok(primary.includes("New Game"));
  assert.ok(!primary.includes("Prizes"));assert.ok(!primary.includes("Play Online"));
});
test("landscape layout fills viewport with no broad sidebar or title",()=>{
  const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
  const landscape=css.split("/* Landscape uses")[1];
  assert.match(landscape,/height:100dvh/);
  assert.match(landscape,/\.arena-header h1,\.arena-header > p \{display:none/);
  assert.match(landscape,/\.arena-details-link \{display:block/);
  assert.match(landscape,/\.arena-clocks \{inset:auto/);
  assert.doesNotMatch(landscape,/grid-template-columns/);
});
