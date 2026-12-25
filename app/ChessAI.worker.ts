import { chooseAIMove, type AIDifficulty } from "./ChessAI";

type Request = { id: string | number; fen: string; difficulty: AIDifficulty };
// The structural interface avoids relying on conflicting DOM/WebWorker lib
// declarations in the application's normal TypeScript build.
const worker = self as unknown as {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage: (value: unknown) => void;
};
worker.onmessage = ({ data }) => {
  const { id, fen, difficulty } = data;
  try {
    worker.postMessage({ id, move: chooseAIMove(fen, difficulty) });
  } catch (error) {
    worker.postMessage({ id, error: error instanceof Error ? error.message : "AI search failed." });
  }
};
export {};
