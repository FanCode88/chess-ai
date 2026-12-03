// Interfața dintre UI și worker.
//
// Utilizare:
//   import { requestBestMove, stopEngine } from "./chessClient";
//
//   const result = await requestBestMove(game.fen(), { maxDepth: 6, timeMs: 1500 });
//   if (result.move) game.move(result.move); // { from, to, promotion }

let worker = null;
let nextId = 0;
const pending = new Map();

function createWorker() {
  // Sintaxa asta e recunoscută de Vite și webpack 5
  const w = new Worker(new URL("./chess.worker.js", import.meta.url), { type: "module" });

  w.onmessage = (e) => {
    const { id, error, ...result } = e.data;
    const p = pending.get(id);
    if (!p) return; // răspuns la o cerere anulată
    pending.delete(id);
    if (error) p.reject(new Error(error));
    else p.resolve(result);
  };

  w.onerror = (err) => {
    const msg = err?.message || `Worker error in ${err?.filename || "worker"} at line ${err?.lineno || "?"}`;
    const errorObj = new Error(msg);
    for (const p of pending.values()) p.reject(errorObj);
    pending.clear();
  };

  return w;
}

export function requestBestMove(fen, { maxDepth = 6, timeMs = 1500 } = {}) {
  if (!worker) worker = createWorker();

  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, fen, maxDepth, timeMs });
  });
}

// Oprește calculul curent (ex: utilizatorul apasă "Undo" sau "Joc nou")
export function stopEngine() {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  for (const p of pending.values()) p.reject(new Error("Căutare anulată"));
  pending.clear();
}
