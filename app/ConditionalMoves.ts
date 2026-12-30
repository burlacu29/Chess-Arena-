import { Chess, type Move } from "chess.js";

export type ConditionalLine = {
  id: string;
  baseFen: string;
  expected: string;
  reply: string;
  expectedSan: string;
  replySan: string;
  prepSan?: string;
  anchorFen?: string;
};
type MoveObject = { from: string; to: string; promotion?: string };
let nextId = 0;

const uci = (m: Move) => m.from + m.to + (m.promotion || "");
const asMove = (s: string): MoveObject => ({
  from: s.slice(0, 2), to: s.slice(2, 4), ...(s.length > 4 ? { promotion: s.slice(4) } : {})
});
function copy(game: Chess): Chess {
  const history = game.history({ verbose: true });
  const result = new Chess(history[0]?.before || game.fen());
  for (const m of history) result.move(asMove(uci(m)));
  return result;
}
function play(game: Chess, input: string, label: string): Move {
  const text = input.trim();
  if (!text) throw new Error(label + " is required.");
  if (game.isGameOver()) throw new Error("Cannot plan moves after the game has ended.");
  try {
    return game.move(/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(text)
      ? asMove(text.toLowerCase()) : text);
  } catch {
    throw new Error(label + ' "' + text + '" is not legal in this position.');
  }
}
/**
 * Record a single if-then line without changing the source game. Optionally
 * simulate an initial move (for example one's own move before an AI turn).
 * Each step can be SAN (e4, Nf3) or UCI coordinates (e2e4, g1f3). FEN binds
 * the conditional line to an exact position, including castling and move
 * counters; normalized UCI binds it to the opponent's precise move.
 */
export function createConditionalLine(game: Chess, expected: string, reply: string, prep?: string): ConditionalLine {
  const board = copy(game);
  let prepMove: Move | undefined;
  if (prep?.trim()) prepMove = play(board, prep, "Initial move");
  const baseFen = board.fen();
  const expectedMove = play(board, expected, "Expected move");
  const replyMove = play(board, reply, "Conditional reply");
  const id = typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID() : "conditional-" + Date.now() + "-" + (++nextId);
  return {
    id, baseFen, expected: uci(expectedMove), reply: uci(replyMove),
    expectedSan: expectedMove.san, replySan: replyMove.san,
    ...(prepMove ? { prepSan: prepMove.san, anchorFen: game.fen() } : {}),
  };
}
/**
 * Return the first matching line only when the exact expected opponent move
 * occurred at its recorded FEN and the reply is still legal in the current
 * position. Test the reply on a copy: match controller alone mutates games.
 */
export function conditionalReply(
  lines: ConditionalLine[], before: Chess, after: Chess
): { line: ConditionalLine; reply: MoveObject } | null {
  if (after.isGameOver()) return null;
  const history = after.history({ verbose: true });
  const last = history[history.length - 1];
  for (const line of lines) {
    if (line.baseFen !== before.fen()) continue;
    try {
      if (last && (last.before !== before.fen() || uci(last) !== line.expected)) continue;
      const predicted = copy(before);
      const played = predicted.move(asMove(line.expected));
      if (uci(played) !== line.expected || predicted.fen() !== after.fen()) continue;
      const reply = asMove(line.reply);
      const legal = copy(after);
      const actual = legal.move(reply);
      if (uci(actual) !== line.reply) continue;
      return { line, reply };
    } catch { /* stale or illegal: no execution */ }
  }
  return null;
}
/** Remove lines after any move that makes their recorded plan stale. */
export function retainConditionalLines(lines: ConditionalLine[], game: Chess): ConditionalLine[] {
  if (game.isGameOver()) return [];
  const fen = game.fen();
  return lines.filter(line => line.baseFen === fen || line.anchorFen === fen);
}

export type ConditionalMoveOption={value:string;san:string;from:string;to:string;promotion?:string};
const choices=(board:Chess):ConditionalMoveOption[]=>board.isGameOver()?[]:board.moves({verbose:true}).map(m=>({value:uci(m),san:m.san,from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})}));
export type PlannerPhase="prep"|"expected"|"reply"|"complete";
/** Sequential legal choices from a private clone. The board returned is the
 * position after only the selected hypothetical moves, never the live board. */
export function previewConditionalBranch(game:Chess,needsPrep:boolean,prep="",expected="",reply=""){
 const board=copy(game);
 let first:ConditionalMoveOption[]=[],opponent:ConditionalMoveOption[]=[],response:ConditionalMoveOption[]=[];
 const result=(phase:PlannerPhase,error="")=>({board,first,opponent,response,phase,error,complete:phase==="complete"&&!error});
 const apply=(value:string,options:ConditionalMoveOption[])=>{const chosen=options.find(m=>m.value===value);if(!chosen)return false;board.move(asMove(chosen.value));return true;};
 if(needsPrep){
  first=choices(board);
  if(!prep)return result("prep");
  if(!apply(prep,first))return result("prep","Your intended move is no longer legal.");
 }
 opponent=choices(board);
 if(!expected)return result("expected",opponent.length?"":"The hypothetical line ends here; choose a different move.");
 if(!apply(expected,opponent))return result("expected","Choose a legal opponent move from this hypothetical position.");
 response=choices(board);
 if(!reply)return result("reply",response.length?"":"The hypothetical line ends here; choose a different prediction.");
 if(!apply(reply,response))return result("reply","Choose a legal reply from the predicted position.");
 return result("complete");
}
