// Rulează în thread separat, deci interfața nu îngheață.
import { Chess } from "chess.js";
import { getBestMove } from "./engine.js";

self.onmessage = (e) => {
  const { id, fen, maxDepth, timeMs } = e.data;

  try {
    const game = new Chess(fen);
    const result = getBestMove(game, { maxDepth, timeMs });

    // Trimitem un obiect simplu (nu instanța Move din chess.js)
    const move = result.move
      ? {
          from: result.move.from,
          to: result.move.to,
          promotion: result.move.promotion,
          san: result.move.san,
        }
      : null;

    self.postMessage({ id, move, score: result.score, depth: result.depth, nodes: result.nodes });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
