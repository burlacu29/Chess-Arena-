const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const ts = require("typescript");
const { Chess } = require("chess.js");
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText, filename);
const { createConditionalLine, conditionalReply, retainConditionalLines } = require("../app/ConditionalMoves.ts");
const copy = (game) => {
  const history=game.history({verbose:true});
  const result=new Chess(history[0]?.before || game.fen());
  for(const move of history) result.move(move.san);
  return result;
};
test("plan optional own move and match only exact opponent response", () => {
  const g = new Chess();
  const line = createConditionalLine(g, "e7e5", "g1f3", "e2e4");
  assert.equal(g.history().length, 0);
  assert.equal(line.anchorFen, g.fen());
  assert.equal(line.prepSan, "e4");
  assert.equal(line.expectedSan, "e5");
  assert.equal(line.replySan, "Nf3");
  const before = copy(g); before.move("e4");
  assert.equal(line.baseFen, before.fen());
  assert.deepEqual(retainConditionalLines([line], before), [line]);
  const after = copy(before); after.move("e5");
  const reply = conditionalReply([line], before, after);
  assert.deepEqual(reply.reply, {from:"g1",to:"f3"});
  assert.equal(after.history().length, 2);
  assert.deepEqual(retainConditionalLines([line], after), []);
  const different = copy(before); different.move("c5");
  assert.equal(conditionalReply([line], before, different), null);
  const wrongPrep = copy(g); wrongPrep.move("d4");
  assert.deepEqual(retainConditionalLines([line], wrongPrep), []);
});
test("no prep: use SAN and retain parallel lines, execute only the matched reply", () => {
  const g = new Chess(); g.move("e4");
  const a = createConditionalLine(g, "c5", "Nf3");
  const b = createConditionalLine(g, "e5", "Bc4");
  const after = copy(g); after.move("e5");
  assert.equal(conditionalReply([a,b], g, after).line.id, b.id);
  assert.equal(b.reply, "f1c4");
  assert.deepEqual(retainConditionalLines([a,b], g), [a,b]);
  assert.deepEqual(retainConditionalLines([a,b], after), []);
});
test("reject invalid lines, stale positions and wrong moves even with same pieces", () => {
  const g = new Chess();
  assert.throws(() => createConditionalLine(g, "e7e5", "g1f3"), /Expected move/);
  assert.throws(() => createConditionalLine(g, "e2e4", "e7e3"), /Conditional reply/);
  assert.throws(() => createConditionalLine(g, "e7e5", "g1f3", "e2e5"), /Initial move/);
  const valid = createConditionalLine(g, "e4", "e5");
  const later = new Chess(g.fen().replace("0 1", "4 3"));
  const after = copy(later); after.move("e4");
  assert.equal(conditionalReply([valid], later, after), null);
  assert.deepEqual(retainConditionalLines([valid], later), []);
  const wrong = copy(g); wrong.move("d4");
  assert.equal(conditionalReply([valid], g, wrong), null);
});
test("underpromotion is matched distinctly and can be used as automatic reply", () => {
  const g = new Chess("7k/P7/8/8/8/7K/6p1/8 w - - 0 1");
  const valid = createConditionalLine(g, "a7a8n", "g2g1r");
  assert.equal(valid.expected, "a7a8n");
  assert.equal(valid.reply, "g2g1r");
  const after = copy(g); after.move({from:"a7",to:"a8",promotion:"n"});
  assert.deepEqual(conditionalReply([valid],g,after).reply, {from:"g2",to:"g1",promotion:"r"});
  const different = copy(g); different.move({from:"a7",to:"a8",promotion:"q"});
  assert.equal(conditionalReply([valid],g,different), null);
});
