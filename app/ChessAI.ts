import { Chess, type Move, type PieceSymbol } from "chess.js";

export type AIDifficulty = "easy" | "medium" | "hard";
export type AIMove = { from: string; to: string; promotion?: string };

const material: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const difficultySettings = {
  easy: { depth: 1, milliseconds: 180, nodes: 100 },
  medium: { depth: 2, milliseconds: 450, nodes: 1000 },
  hard: { depth: 4, milliseconds: 1050, nodes: 3500 },
};
const MATE = 100000;
const STOP = Symbol("search budget exhausted");

function output(move: Move): AIMove {
  return move.promotion
    ? { from: move.from, to: move.to, promotion: move.promotion }
    : { from: move.from, to: move.to };
}
function evaluate(game: Chess): number {
  let score = 0, nonPawnMaterial = 0;
  let whiteBishops = 0, blackBishops = 0;
  const board = game.board();
  for (const row of board) for (const p of row)
    if (p && p.type !== "p" && p.type !== "k") nonPawnMaterial += material[p.type];
  for (let rank = 0; rank < 8; rank++) for (let file = 0; file < 8; file++) {
    const p = board[rank][file];
    if (!p) continue;
    const advance = p.color === "w" ? 6 - rank : rank - 1;
    const centre = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
    let extra = 0;
    switch (p.type) {
      case "p": extra = advance * 10 + Math.max(0, centre - 2) * 4; break;
      case "n": extra = centre * 12; break;
      case "b": extra = centre * 6; if (p.color === "w") whiteBishops++; else blackBishops++; break;
      case "r": extra = advance === 5 ? 20 : centre * 2; break;
      case "q": extra = centre * 2; break;
      case "k": extra = nonPawnMaterial > 2500
        ? -centre * 10 - Math.max(0, advance + 1) * 12
        : centre * 8; break;
    }
    score += (material[p.type] + extra) * (p.color === "w" ? 1 : -1);
  }
  score += (whiteBishops >= 2 ? 22 : 0) - (blackBishops >= 2 ? 22 : 0);
  return game.turn() === "w" ? score : -score;
}
function priority(m: Move): number {
  return (m.san.endsWith("#") ? 100000 : 0)
    + (m.promotion ? material[m.promotion] + 900 : 0)
    + (m.captured ? 1000 + material[m.captured] * 10 - material[m.piece] : 0)
    + (m.san.endsWith("+") ? 120 : 0)
    + (m.san.startsWith("O-O") ? 55 : 0)
    + (7 - Math.abs(m.to.charCodeAt(0) - 100.5) - Math.abs(Number(m.to[1]) - 4.5)) * 3;
}
function orderMoves(game: Chess, preferred?: Move): Move[] {
  return game.moves({ verbose: true }).sort((a, b) => {
    const pa = preferred && a.lan === preferred.lan ? 1000000 : priority(a);
    const pb = preferred && b.lan === preferred.lan ? 1000000 : priority(b);
    return pb - pa || a.lan.localeCompare(b.lan);
  });
}
function isDraw(game: Chess) {
  return game.isInsufficientMaterial() || game.isDrawByFiftyMoves() || game.isThreefoldRepetition();
}
/**
 * Small, original, offline alpha-beta chess engine. It searches only legal
 * chess.js moves, stopping at a deadline/node cap and returning the best move
 * from the last fully completed depth (or a legal ordered fallback).
 * The browser UI should call this through ChessAI.worker.ts to keep orbit and
 * touch interaction responsive. FEN includes the fifty-move counter, but not
 * historical repetitions; the match controller is authoritative for those.
 */
export function chooseAIMove(fen: string, difficulty: AIDifficulty): AIMove | null {
  const game = new Chess(fen);
  if (isDraw(game)) return null;
  let legal = orderMoves(game);
  if (!legal.length) return null;
  const immediateMate = legal.find(m => m.san.endsWith("#"));
  if (immediateMate) return output(immediateMate);
  const settings = difficultySettings[difficulty] || difficultySettings.medium;
  const deadline = Date.now() + settings.milliseconds;
  let visited = 0;
  let best = legal[0];
  const budget = () => {
    if (++visited > settings.nodes || Date.now() >= deadline) throw STOP;
  };
  function search(depth: number, alpha: number, beta: number, ply: number): number {
    budget();
    if (isDraw(game)) return 0;
    const moves = orderMoves(game);
    if (!moves.length) return game.isCheck() ? -MATE + ply : 0;
    if (depth <= 0) return evaluate(game);
    let value = -Infinity;
    for (const move of moves) {
      budget();
      game.move(output(move));
      let next: number;
      try { next = -search(depth - 1, -beta, -alpha, ply + 1); }
      finally { game.undo(); }
      value = Math.max(value, next);
      alpha = Math.max(alpha, next);
      if (alpha >= beta) break;
    }
    return value;
  }
  for (let depth = 1; depth <= settings.depth; depth++) {
    let candidate = best, value = -Infinity;
    try {
      legal = orderMoves(game, best);
      for (const move of legal) {
        budget();
        game.move(output(move));
        let next: number;
        try { next = -search(depth - 1, -Infinity, -value, 1); }
        finally { game.undo(); }
        if (next > value) { value = next; candidate = move; }
      }
      best = candidate;
      if (Math.abs(value) > MATE - 100) break;
    } catch (error) {
      if (error !== STOP) throw error;
      break;
    }
  }
  return output(best);
}
