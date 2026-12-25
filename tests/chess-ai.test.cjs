const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const ts = require("typescript");
const { Chess } = require("chess.js");
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText, filename);
const { chooseAIMove } = require("../app/ChessAI.ts");

function assertLegal(fen, move) {
  assert.ok(move, "Expected a legal AI move");
  const board = new Chess(fen);
  assert.doesNotThrow(() => board.move(move));
}
test("every difficulty responds legally without changing the source position", () => {
  for (const difficulty of ["easy", "medium", "hard"]) {
    const board = new Chess();
    const before = board.fen();
    const start = Date.now();
    const first = chooseAIMove(before, difficulty);
    assertLegal(before, first);
    assert.equal(board.fen(), before);
    assert.ok(Date.now()-start < 2500, "AI should respect a bounded search time");
    board.move("e4");
    assertLegal(board.fen(), chooseAIMove(board.fen(), difficulty));
  }
});
test("find mate in one even on easy", () => {
  const board = new Chess("7k/5Q2/6K1/8/8/8/8/8 w - - 0 1");
  const result = chooseAIMove(board.fen(), "easy");
  board.move(result);
  assert.equal(board.isCheckmate(), true);
});
test("returns null in mate, stalemate, insufficient material and fifty-move draws", () => {
  const stalemate = new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
  assert.ok(stalemate.isStalemate());
  const mate = new Chess("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1");
  assert.ok(mate.isCheckmate());
  for (const board of [
    stalemate, mate,
    new Chess("7k/8/6K1/8/8/8/8/8 w - - 0 1"),
    new Chess("7k/8/6K1/8/8/8/8/R7 w - - 100 1")
  ]) assert.equal(chooseAIMove(board.fen(), "hard"), null);
});
test("worker entry receives request and responds with same id and a legal move", () => {
  const oldSelf = global.self;
  let result;
  global.self = { postMessage: (value) => { result = value; } };
  try {
    require("../app/ChessAI.worker.ts");
    const board = new Chess();
    global.self.onmessage({data: { id: 12, fen: board.fen(), difficulty: "easy" }});
    assert.equal(result.id, 12);
    assertLegal(board.fen(), result.move);
    global.self.onmessage({data: { id: 13, fen: "invalid", difficulty: "easy" }});
    assert.equal(result.id, 13);
    assert.ok(result.error);
  } finally { global.self = oldSelf; }
});
