// ============================================================
// Motor de șah: negamax + alpha-beta + quiescence + iterative deepening
// Compatibil cu chess.js v1.x
// ============================================================

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const ORDER_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 100 };

const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0,
    0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20,
    15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0,
    -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0,
    -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5,
    5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40,
    -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
  ],
};

const KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10,
  30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50,
];

const MATE = 100000;
const INF = 1e9;
const MAX_PLY = 64;
const MAX_QDEPTH = 6;
const BIG_DELTA = 1100;
const TIMEOUT = Symbol("timeout");

const tt = new Map();
const MAX_TT = 150000;

function getTTKey(game, depth) {
  // Eliminăm contoarele halfmove/fullmove din FEN pentru o potrivire mai bună în cache
  const parts = game.fen().split(" ");
  return `${parts[0]}|${parts[1]}|${parts[2]}|${parts[3]}|${depth}`;
}

function setTT(key, val) {
  if (tt.size >= MAX_TT) tt.clear();
  tt.set(key, val);
}

export function evaluateFast(game) {
  const board = game.board();
  let score = 0;
  let nonPawnMaterial = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let wkIdx = 60;
  let bkIdx = 4;

  for (let row = 0; row < 8; row++) {
    const rowArr = board[row];
    for (let col = 0; col < 8; col++) {
      const piece = rowArr[col];
      if (!piece) continue;

      const isWhite = piece.color === "w";
      const idx = isWhite ? row * 8 + col : (7 - row) * 8 + col;
      const type = piece.type;

      if (type === "k") {
        if (isWhite) wkIdx = idx;
        else bkIdx = idx;
        continue;
      }

      if (type === "n") nonPawnMaterial += 1;
      else if (type === "b") {
        nonPawnMaterial += 1;
        if (isWhite) whiteBishops++;
        else blackBishops++;
      } else if (type === "r") nonPawnMaterial += 2;
      else if (type === "q") nonPawnMaterial += 4;

      const value = PIECE_VALUES[type] + PST[type][idx];
      score += isWhite ? value : -value;
    }
  }

  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;

  const phase = Math.min(24, nonPawnMaterial) / 24;
  const kingW = PST.k[wkIdx] * phase + KING_END[wkIdx] * (1 - phase);
  const kingB = PST.k[bkIdx] * phase + KING_END[bkIdx] * (1 - phase);
  score += kingW - kingB;

  return score;
}

export function evaluateBoard(game) {
  if (game.isCheckmate()) return game.turn() === "w" ? -MATE : MATE;
  if (game.isDraw()) return 0;
  return evaluateFast(game);
}

function moveScore(m, pvMove) {
  if (pvMove && m.from === pvMove.from && m.to === pvMove.to && m.promotion === pvMove.promotion) {
    return 1e7;
  }
  let s = 0;
  if (m.captured && ORDER_VALUES[m.captured]) {
    s += 10 * ORDER_VALUES[m.captured] - (ORDER_VALUES[m.piece] || 0) + 1000;
  }
  if (m.promotion) s += 800;
  if (typeof m.san === "string" && m.san.includes("+")) s += 50;
  return s;
}

function orderMoves(moves, pvMove = null) {
  return moves.sort((a, b) => moveScore(b, pvMove) - moveScore(a, pvMove));
}

function checkTime(state) {
  if ((++state.nodes & 1023) === 0 && Date.now() > state.deadline) {
    throw TIMEOUT;
  }
}

function quiescence(game, alpha, beta, qdepth, state) {
  checkTime(state);

  if (game.isCheckmate()) return -MATE;
  if (game.isDraw()) return 0;

  const standPat = evaluateFast(game) * (game.turn() === "w" ? 1 : -1);
  if (qdepth >= MAX_QDEPTH) return standPat;
  if (standPat >= beta) return beta;
  if (standPat + BIG_DELTA < alpha) return alpha;
  if (standPat > alpha) alpha = standPat;

  const tactical = orderMoves(game.moves({ verbose: true }).filter((m) => m.captured || m.promotion));

  for (const m of tactical) {
    game.move(m);
    const score = -quiescence(game, -beta, -alpha, qdepth + 1, state);
    game.undo();

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(game, depth, alpha, beta, ply, state) {
  checkTime(state);

  if (game.isInsufficientMaterial() || game.isDrawByFiftyMoves() || game.isThreefoldRepetition()) {
    return 0;
  }

  const moves = game.moves({ verbose: true });
  const inCheck = game.inCheck();
  if (moves.length === 0) {
    return inCheck ? -MATE + ply : 0;
  }

  let effectiveDepth = depth;
  if (inCheck && ply < MAX_PLY) effectiveDepth++;

  if (effectiveDepth <= 0) {
    return quiescence(game, alpha, beta, 0, state);
  }

  const origAlpha = alpha;
  const origBeta = beta;
  const ttKey = getTTKey(game, effectiveDepth);
  const cached = tt.get(ttKey);
  if (cached) {
    if (cached.flag === "EXACT") return cached.score;
    if (cached.flag === "LOWER") alpha = Math.max(alpha, cached.score);
    if (cached.flag === "UPPER") beta = Math.min(beta, cached.score);
    if (alpha >= beta) return cached.score;
  }

  orderMoves(moves);
  let best = -INF;

  for (const m of moves) {
    game.move(m);
    const score = -negamax(game, effectiveDepth - 1, -beta, -alpha, ply + 1, state);
    game.undo();

    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  let flag = "EXACT";
  if (best <= origAlpha) flag = "UPPER";
  else if (best >= origBeta) flag = "LOWER";
  setTT(ttKey, { score: best, flag });

  return best;
}

export function getBestMove(game, { maxDepth = 6, timeMs = 1500 } = {}) {
  const rootMoves = game.moves({ verbose: true });
  if (rootMoves.length === 0) return { move: null, score: 0, depth: 0, nodes: 0 };
  if (rootMoves.length === 1) return { move: rootMoves[0], score: 0, depth: 0, nodes: 0 };

  const sign = game.turn() === "w" ? 1 : -1;
  const startLen = game.history().length;
  const state = { nodes: 0, deadline: Date.now() + timeMs };

  let moves = orderMoves([...rootMoves]);
  let best = { move: moves[0], score: 0, depth: 0 };

  try {
    for (let depth = 1; depth <= maxDepth; depth++) {
      let alpha = -INF;
      let iterScore = -INF;
      let iterBest = moves[0];

      for (const m of moves) {
        game.move(m);
        const score = -negamax(game, depth - 1, -INF, -alpha, 1, state);
        game.undo();

        if (score > iterScore) {
          iterScore = score;
          iterBest = m;
          if (score > alpha) alpha = score;
        }
      }

      if (iterBest) {
        best = { move: iterBest, score: iterScore * sign, depth };
        moves = [iterBest, ...moves.filter((x) => x !== iterBest)];
      }

      if (Math.abs(iterScore) > MATE - MAX_PLY) break;
    }
  } catch (e) {
    if (e !== TIMEOUT) throw e;
  } finally {
    while (game.history().length > startLen) game.undo();
  }

  return { ...best, nodes: state.nodes };
}
