import { useState, useEffect, useRef, useMemo } from "react";
import { Chess } from "chess.js";
import { requestBestMove, stopEngine } from "./ai/chessClient.js";
import "./index.css";

const MOVE_DURATION_MS = 480;
const DEPTH_TIME_MS = { 2: 500, 3: 1200, 4: 2500 };

const PIECE_TYPES = ["p", "r", "n", "b", "q", "k"];
const PIECE_COLORS = ["w", "b"];

const INITIAL_COUNTS = {
  w: { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 },
  b: { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 },
};

const PIECE_ORDER = ["q", "r", "b", "n", "p"];

const BOARD_THEMES = {
  walnutWarm: {
    name: "Walnut Warm",
    light: "linear-gradient(145deg, #eadbc2 0%, #cfb893 100%)",
    dark: "linear-gradient(145deg, #6e4730 0%, #4a2e1d 100%)",
    lightCoord: "#473423",
    darkCoord: "#f3e5d0",
  },
  teakSlate: {
    name: "Teak Slate",
    light: "linear-gradient(145deg, #e4e7dc 0%, #c3cab8 100%)",
    dark: "linear-gradient(145deg, #4a5848 0%, #313b30 100%)",
    lightCoord: "#2d362c",
    darkCoord: "#e2e8de",
  },
  warmCharcoal: {
    name: "Warm Charcoal",
    light: "linear-gradient(145deg, #e5dec9 0%, #c7bba0 100%)",
    dark: "linear-gradient(145deg, #3b4452 0%, #252b36 100%)",
    lightCoord: "#3c3528",
    darkCoord: "#cbd5e1",
  },
  terracottaDusk: {
    name: "Terracotta Dusk",
    light: "linear-gradient(145deg, #efe0d1 0%, #d4b99e 100%)",
    dark: "linear-gradient(145deg, #7c3f2a 0%, #522718 100%)",
    lightCoord: "#4a2c1d",
    darkCoord: "#fde8d7",
  },
  obsidianIvory: {
    name: "Obsidian & Ivory",
    light: "linear-gradient(145deg, #e2d5bc 0%, #c8b694 100%)",
    dark: "linear-gradient(145deg, #16202c 0%, #0d131b 100%)",
    lightCoord: "#3f3628",
    darkCoord: "#94a3b8",
  },
  emeraldSlate: {
    name: "Emerald Slate",
    light: "linear-gradient(145deg, #d8eee4 0%, #9fd4be 100%)",
    dark: "linear-gradient(145deg, #11382d 0%, #09201a 100%)",
    lightCoord: "#183b30",
    darkCoord: "#86efac",
  },
  crimsonNocturne: {
    name: "Crimson Nocturne",
    light: "linear-gradient(145deg, #f3dede 0%, #dfa9a9 100%)",
    dark: "linear-gradient(145deg, #3b151c 0%, #210a0f 100%)",
    lightCoord: "#4a1b22",
    darkCoord: "#fca5a5",
  },
  cobaltAbyss: {
    name: "Cobalt Abyss",
    light: "linear-gradient(145deg, #dbeafe 0%, #93c5fd 100%)",
    dark: "linear-gradient(145deg, #172554 0%, #0b132b 100%)",
    lightCoord: "#1e3a8a",
    darkCoord: "#93c5fd",
  },
};

function getPieceImageSrc(color, type) {
  return `/pieces/${color}-${type}.png`;
}

function RealisticPiece3D({ type, color }) {
  const isWhite = color === "w";

  const lightTone = isWhite ? "#ffffff" : "#64748b";
  const midTone = isWhite ? "#e8dec8" : "#2f3a4a";
  const darkTone = isWhite ? "#b5a484" : "#11151c";
  const deepShadow = isWhite ? "#8c7b5c" : "#07090d";
  const rimHighlight = isWhite ? "#ffffff" : "#94a3b8";
  const contourStroke = isWhite ? "#5c4d36" : "#d8e2ee";

  const bodyGradId = `real-body-${color}-${type}`;
  const capGradId = `real-cap-${color}-${type}`;
  const specGradId = `real-spec-${color}-${type}`;

  const renderBase = (yBase = 86, rx = 28) => (
    <g>
      <ellipse cx="50" cy={yBase + 2} rx={rx + 1} ry="5" fill={deepShadow} opacity="0.65" stroke="none" />
      <ellipse cx="50" cy={yBase} rx={rx} ry="5.5" fill={darkTone} stroke={contourStroke} strokeWidth="1.6" />
      <path
        d={`M${50 - rx} ${yBase - 1} C${50 - rx + 1} ${yBase - 9}, 33 ${yBase - 12}, 39 ${yBase - 13} L61 ${yBase - 13} C67 ${yBase - 12}, ${50 + rx - 1} ${yBase - 9}, ${50 + rx} ${yBase - 1} Z`}
        fill={`url(#${bodyGradId})`}
        stroke={contourStroke}
        strokeWidth="1.6"
      />
      <ellipse cx="50" cy={yBase - 13} rx={rx - 7} ry="3" fill={midTone} stroke={contourStroke} strokeWidth="1.2" />
    </g>
  );

  const renderStauntonShape = () => {
    switch (type) {
      case "p":
        return (
          <g stroke={contourStroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            {renderBase(85, 25)}
            <path d="M39 72 C41 61, 43 52, 42 46 L58 46 C57 52, 59 61, 61 72 Z" fill={`url(#${bodyGradId})`} />
            <ellipse cx="50" cy="45" rx="12.5" ry="3.6" fill={lightTone} />
            <circle cx="50" cy="30" r="12.5" fill={`url(#${capGradId})`} />
            <ellipse cx="45.5" cy="25.5" rx="4.2" ry="2.6" fill={`url(#${specGradId})`} stroke="none" />
          </g>
        );

      case "r":
        return (
          <g stroke={contourStroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            {renderBase(86, 28)}
            <path d="M34 73 L37 37 L63 37 L66 73 Z" fill={`url(#${bodyGradId})`} />
            <line x1="42" y1="42" x2="41" y2="69" stroke={contourStroke} strokeWidth="1" opacity="0.45" />
            <line x1="58" y1="42" x2="59" y2="69" stroke={rimHighlight} strokeWidth="1.1" opacity="0.45" />
            <ellipse cx="50" cy="37" rx="15.5" ry="3.6" fill={midTone} />
            <path d="M28 37 L28 20 L36 20 L36 26.5 L45 26.5 L45 20 L55 20 L55 26.5 L64 26.5 L64 20 L72 20 L72 37 Z" fill={`url(#${capGradId})`} />
            <ellipse cx="50" cy="20" rx="22" ry="3.4" fill={lightTone} />
          </g>
        );

      case "n":
        return (
          <g stroke={contourStroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            {renderBase(86, 28)}
            <path
              d="M35 73 C34 60, 38 50, 44 43 C35 45, 26 44, 23 37 C21 31, 29 23, 39 18 L43 10 L51 17 C60 17, 69 25, 70 39 C71 51, 65 62, 65 73 Z"
              fill={`url(#${bodyGradId})`}
            />
            <path d="M62 22 C67 33, 66 49, 61 65" fill="none" stroke={rimHighlight} strokeWidth="1.6" opacity="0.65" />
            <path d="M24 37 C28 37, 31 36, 33 34" fill="none" stroke={contourStroke} strokeWidth="1.3" />
            <circle cx="35" cy="28" r="2.1" fill={contourStroke} stroke="none" />
            <ellipse cx="47" cy="24" rx="5" ry="3" fill={`url(#${specGradId})`} stroke="none" />
          </g>
        );

      case "b":
        return (
          <g stroke={contourStroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            {renderBase(86, 27)}
            <path d="M36 73 C38 61, 35 50, 38 41 L62 41 C65 50, 62 61, 64 73 Z" fill={`url(#${bodyGradId})`} />
            <ellipse cx="50" cy="40" rx="13.5" ry="3.5" fill={midTone} />
            <path d="M38 39 C35 28, 43 20, 50 15 C57 20, 65 28, 62 39 Z" fill={`url(#${capGradId})`} />
            <path d="M45 25 L55 34" stroke={contourStroke} strokeWidth="1.8" />
            <circle cx="50" cy="11.5" r="4.4" fill={lightTone} />
            <ellipse cx="45" cy="48" rx="2.5" ry="12" fill={`url(#${specGradId})`} stroke="none" />
          </g>
        );

      case "q":
        return (
          <g stroke={contourStroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            {renderBase(86, 28)}
            <path d="M36 73 C39 58, 37 44, 34 34 L66 34 C63 44, 61 58, 64 73 Z" fill={`url(#${bodyGradId})`} />
            <ellipse cx="50" cy="34" rx="16.5" ry="3.5" fill={midTone} />
            <path d="M33 34 L24 18 L38 28 L50 14 L62 28 L76 18 L67 34 Z" fill={`url(#${capGradId})`} />
            <circle cx="24" cy="16" r="3.4" fill={lightTone} />
            <circle cx="38" cy="26.5" r="2.3" fill={lightTone} />
            <circle cx="50" cy="11.5" r="4" fill={lightTone} />
            <circle cx="62" cy="26.5" r="2.3" fill={lightTone} />
            <circle cx="76" cy="16" r="3.4" fill={lightTone} />
          </g>
        );

      case "k":
      default:
        return (
          <g stroke={contourStroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            {renderBase(86, 29)}
            <path d="M35 73 C38 57, 35 42, 32 32 L68 32 C65 42, 62 57, 65 73 Z" fill={`url(#${bodyGradId})`} />
            <path d="M29 32 C31 24, 40 22, 50 22 C60 22, 69 24, 71 32 Z" fill={`url(#${capGradId})`} />
            <ellipse cx="50" cy="22" rx="11" ry="2.6" fill={midTone} />
            <path d="M47 22 L47 15 L40.5 15 L40.5 9.5 L47 9.5 L47 4.5 L53 4.5 L53 9.5 L59.5 9.5 L59.5 15 L53 15 L53 22 Z" fill={lightTone} />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 100"
      style={{
        width: "90%",
        height: "90%",
        overflow: "visible",
        filter: isWhite
          ? "drop-shadow(0 6px 7px rgba(0, 0, 0, 0.58))"
          : "drop-shadow(0 6px 7px rgba(0, 0, 0, 0.78)) drop-shadow(0 0 2.5px rgba(241, 245, 249, 0.35))",
      }}
    >
      <defs>
        <linearGradient id={bodyGradId} x1="12%" y1="8%" x2="88%" y2="95%">
          <stop offset="0%" stopColor={lightTone} />
          <stop offset="52%" stopColor={midTone} />
          <stop offset="100%" stopColor={darkTone} />
        </linearGradient>
        <linearGradient id={capGradId} x1="18%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stopColor={rimHighlight} />
          <stop offset="58%" stopColor={midTone} />
          <stop offset="100%" stopColor={darkTone} />
        </linearGradient>
        <linearGradient id={specGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {renderStauntonShape()}
    </svg>
  );
}

function ChessPiece({ type, color, brokenImages, onImageError }) {
  const key = `${color}-${type}`;
  const useFallback = brokenImages.has(key);

  if (useFallback) {
    return <RealisticPiece3D type={type} color={color} />;
  }

  return (
    <img
      className="chess-piece-img"
      src={getPieceImageSrc(color, type)}
      alt={`${color === "w" ? "White" : "Black"} ${type}`}
      draggable={false}
      onError={() => onImageError(key)}
      style={{
        objectPosition: "center",
        pointerEvents: "none",
        userSelect: "none",
        filter:
          color === "w"
            ? "drop-shadow(0 4px 5px rgba(0, 0, 0, 0.55))"
            : "drop-shadow(0 4px 5px rgba(0, 0, 0, 0.78)) drop-shadow(0 0 2px rgba(241, 245, 249, 0.25))",
      }}
    />
  );
}

function squareToCoords(square) {
  const col = square.charCodeAt(0) - 97;
  const row = 8 - Number(square[1]);
  return { row, col };
}

export default function App() {
  const [game, setGame] = useState(() => new Chess());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [lastMoveSquares, setLastMoveSquares] = useState(null);
  const [depth, setDepth] = useState(3);
  const [themeKey, setThemeKey] = useState("walnutWarm");
  const [isThinking, setIsThinking] = useState(false);
  const [stats, setStats] = useState({ lastTime: 0, lastMove: "-" });
  const [slidingMove, setSlidingMove] = useState(null);
  const [brokenImages, setBrokenImages] = useState(() => new Set());
  const slideTimerRef = useRef(null);

  const currentTheme = BOARD_THEMES[themeKey] ?? BOARD_THEMES.obsidianIvory;

  const handleImageError = (key) => {
    setBrokenImages((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  useEffect(() => {
    for (const color of PIECE_COLORS) {
      for (const type of PIECE_TYPES) {
        const img = new Image();
        img.src = getPieceImageSrc(color, type);
      }
    }

    return () => {
      stopEngine();
      if (slideTimerRef.current) clearTimeout(slideTimerRef.current);
    };
  }, []);

  const board = game.board();

  const capturedPieces = useMemo(() => {
    const remaining = {
      w: { p: 0, r: 0, n: 0, b: 0, q: 0, k: 0 },
      b: { p: 0, r: 0, n: 0, b: 0, q: 0, k: 0 },
    };

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p) {
          remaining[p.color][p.type] = (remaining[p.color][p.type] || 0) + 1;
        }
      }
    }

    const buildList = (color) => {
      const list = [];
      for (const type of PIECE_ORDER) {
        const missing = Math.max(0, (INITIAL_COUNTS[color][type] || 0) - (remaining[color][type] || 0));
        for (let i = 0; i < missing; i++) {
          list.push({ color, type, id: `${color}-${type}-${i}` });
        }
      }
      return list;
    };

    return {
      capturedBlackByWhite: buildList("b"),
      capturedWhiteByBlack: buildList("w"),
    };
  }, [board]);

  const triggerSlowMove = (moveObj, currentGame) => {
    const piece = currentGame.get(moveObj.from);
    const { row: fromRow, col: fromCol } = squareToCoords(moveObj.from);
    const { row: toRow, col: toCol } = squareToCoords(moveObj.to);

    const updated = new Chess(currentGame.fen());
    const applied = updated.move(moveObj);
    if (!applied) return;

    setLastMoveSquares({ from: applied.from, to: applied.to });
    setGame(updated);

    if (piece) {
      setSlidingMove({
        piece,
        fromRow,
        fromCol,
        toRow,
        toCol,
        active: false,
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSlidingMove((prev) => (prev ? { ...prev, active: true } : null));
        });
      });

      if (slideTimerRef.current) clearTimeout(slideTimerRef.current);
      slideTimerRef.current = setTimeout(() => {
        setSlidingMove(null);
      }, MOVE_DURATION_MS + 40);
    }
  };

  useEffect(() => {
    if (game.turn() !== "b" || game.isGameOver() || slidingMove || isThinking) return;

    let cancelled = false;
    setIsThinking(true);
    const t0 = performance.now();

    requestBestMove(game.fen(), {
      maxDepth: depth,
      timeMs: DEPTH_TIME_MS[depth] ?? 1500,
    })
      .then((res) => {
        if (cancelled) return;
        const elapsed = Math.round(performance.now() - t0);
        if (res.move) {
          triggerSlowMove(res.move, game);
          setStats({ lastTime: elapsed, lastMove: res.move.san || `${res.move.from}-${res.move.to}` });
        }
      })
      .catch((err) => {
        if (!cancelled && err?.message !== "Căutare anulată") {
          console.error(err);
        }
      })
      .finally(() => {
        if (!cancelled) setIsThinking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [game, depth, slidingMove]);

  const handleSquareClick = (square) => {
    if (isThinking || slidingMove || game.turn() !== "w" || game.isGameOver()) return;

    if (selectedSquare) {
      const gameCopy = new Chess(game.fen());
      try {
        const move = gameCopy.move({
          from: selectedSquare,
          to: square,
          promotion: "q",
        });

        if (move) {
          setSelectedSquare(null);
          triggerSlowMove(move, game);
          return;
        }
      } catch {
        // Mutare invalidă
      }
    }

    const piece = game.get(square);
    if (piece && piece.color === "w") {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  };

  const resetGame = () => {
    stopEngine();
    if (slideTimerRef.current) clearTimeout(slideTimerRef.current);
    setSlidingMove(null);
    setGame(new Chess());
    setSelectedSquare(null);
    setLastMoveSquares(null);
    setIsThinking(false);
    setStats({ lastTime: 0, lastMove: "-" });
  };

  const isCheckmate = game.isCheckmate();

  const getStatusMessage = () => {
    if (isCheckmate) return `Șah Mat! ${game.turn() === "w" ? "AI-ul (Negru)" : "Tu (Alb)"} a câștigat.`;
    if (game.isDraw()) return "Remiză!";
    if (isThinking) return "AI-ul calculează...";
    if (game.inCheck()) return "Ești în ȘAH!";
    return "Rândul tău (Alb)";
  };

  let checkedKingSquare = null;
  if (game.inCheck()) {
    const turnColor = game.turn();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === "k" && p.color === turnColor) {
          checkedKingSquare = `${String.fromCharCode(97 + c)}${8 - r}`;
        }
      }
    }
  }

  const boardSize = "min(98.5dvh, 72vw)";

  const currentRow = slidingMove ? (slidingMove.active ? slidingMove.toRow : slidingMove.fromRow) : 0;
  const currentCol = slidingMove ? (slidingMove.active ? slidingMove.toCol : slidingMove.fromCol) : 0;

  return (
    <div
      className="chess-layout"
      style={{
        width: "100%",
        height: "100dvh",
        overflow: "hidden",
        background: "radial-gradient(circle at 45% 50%, #111b27 0%, #070a0f 100%)",
        color: "#e2e8f0",
        display: "grid",
        gridTemplateColumns: "190px minmax(0, 1fr) 210px",
        alignItems: "center",
        justifyItems: "center",
        fontFamily: "system-ui, sans-serif",
        boxSizing: "border-box",
        padding: "4px 10px",
        gap: "12px",
      }}
    >
      <style>{`
        @keyframes checkmatePulse {
          0%, 100% {
            opacity: 1;
            box-shadow: inset 0 0 22px rgba(254, 202, 202, 0.95), 0 0 18px rgba(239, 68, 68, 0.8);
          }
          50% {
            opacity: 0.22;
            box-shadow: inset 0 0 4px rgba(254, 202, 202, 0.15), 0 0 0 rgba(239, 68, 68, 0);
          }
        }

        .checkmate-flash {
          position: absolute;
          inset: 0;
          background: linear-gradient(145deg, rgba(239, 68, 68, 0.95) 0%, rgba(153, 27, 27, 0.98) 100%);
          animation: checkmatePulse 1.15s ease-in-out infinite;
          pointer-events: none;
          z-index: 1;
        }

        @media (max-width: 820px) {
          .chess-layout {
            grid-template-columns: 1fr !important;
            height: auto !important;
            min-height: 100dvh !important;
            overflow: auto !important;
            padding: 6px 8px !important;
            gap: 10px !important;
          }
          .chess-board-box {
            width: min(72dvh, 96vw) !important;
            height: min(72dvh, 96vw) !important;
          }
          .chess-side-rail {
            width: 100% !important;
            max-width: min(96vw, 520px) !important;
            height: auto !important;
            border-left: none !important;
            border-top: 1px solid rgba(148, 163, 184, 0.16) !important;
            padding-left: 0 !important;
            padding-top: 10px !important;
            flex-direction: row !important;
            flex-wrap: wrap !important;
            align-items: center !important;
            justify-content: space-between !important;
          }
        }
      `}</style>

      {/* Stânga: Piese capturate */}
      <aside
        className="chess-left-rail"
        style={{
          width: "100%",
          height: boardSize,
          borderRight: "1px solid rgba(148, 163, 184, 0.16)",
          paddingRight: "12px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "12px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <span
            style={{
              color: "#1BF5AF",
              letterSpacing: "1.2px",
              fontSize: "0.74rem",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            Capturate de tine
          </span>
          <div
            style={{
              minHeight: "88px",
              padding: "8px",
              borderRadius: "8px",
              background: "rgba(15, 23, 42, 0.55)",
              border: "1px solid rgba(148, 163, 184, 0.14)",
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "4px",
              alignContent: "start",
            }}
          >
            {capturedPieces.capturedBlackByWhite.length === 0 ? (
              <span style={{ gridColumn: "1 / -1", fontSize: "0.76rem", color: "#64748b" }}>Nicio piesă</span>
            ) : (
              capturedPieces.capturedBlackByWhite.map((item) => (
                <div
                  key={item.id}
                  style={{
                    aspectRatio: "1 / 1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "rgba(30, 41, 59, 0.45)",
                    borderRadius: "4px",
                  }}
                >
                  <ChessPiece type={item.type} color={item.color} brokenImages={brokenImages} onImageError={handleImageError} />
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <span
            style={{
              color: "#f59e0b",
              letterSpacing: "1.2px",
              fontSize: "0.74rem",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            Capturate de AI
          </span>
          <div
            style={{
              minHeight: "88px",
              padding: "8px",
              borderRadius: "8px",
              background: "rgba(15, 23, 42, 0.55)",
              border: "1px solid rgba(148, 163, 184, 0.14)",
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "4px",
              alignContent: "start",
            }}
          >
            {capturedPieces.capturedWhiteByBlack.length === 0 ? (
              <span style={{ gridColumn: "1 / -1", fontSize: "0.76rem", color: "#64748b" }}>Nicio piesă</span>
            ) : (
              capturedPieces.capturedWhiteByBlack.map((item) => (
                <div
                  key={item.id}
                  style={{
                    aspectRatio: "1 / 1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "rgba(30, 41, 59, 0.45)",
                    borderRadius: "4px",
                  }}
                >
                  <ChessPiece type={item.type} color={item.color} brokenImages={brokenImages} onImageError={handleImageError} />
                </div>
              ))
            )}
          </div>
        </div>
      </aside>

      {/* Centru: Tabla de șah */}
      <div
        className="chess-board-box"
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: "repeat(8, minmax(0, 1fr))",
          gridTemplateRows: "repeat(8, minmax(0, 1fr))",
          width: boardSize,
          height: boardSize,
          aspectRatio: "1 / 1",
          margin: "0 auto",
          border: "2px solid #2a3544",
          borderRadius: "6px",
          overflow: "hidden",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.78)",
          userSelect: "none",
        }}
      >
        {board.map((row, rIdx) =>
          row.map((cell, cIdx) => {
            const fileChar = String.fromCharCode(97 + cIdx);
            const rankChar = `${8 - rIdx}`;
            const square = `${fileChar}${rankChar}`;
            const isDark = (rIdx + cIdx) % 2 === 1;
            const isSelected = selectedSquare === square;
            const isLastMove = lastMoveSquares && (lastMoveSquares.from === square || lastMoveSquares.to === square);
            const isInCheck = checkedKingSquare === square;
            const isCheckmateSquare = isInCheck && isCheckmate;

            const hidePieceDuringSlide = slidingMove && slidingMove.toRow === rIdx && slidingMove.toCol === cIdx;

            let bg = isDark ? currentTheme.dark : currentTheme.light;

            if (isLastMove) {
              bg = isDark
                ? "linear-gradient(145deg, rgba(161, 124, 24, 0.55) 0%, rgba(113, 63, 18, 0.72) 100%)"
                : "linear-gradient(145deg, rgba(254, 240, 138, 0.78) 0%, rgba(250, 204, 21, 0.58) 100%)";
            }

            if (isSelected) {
              bg = "linear-gradient(145deg, #2dd4bf 0%, #0f766e 100%)";
            }

            if (isInCheck && !isCheckmateSquare) {
              bg = "linear-gradient(145deg, rgba(239, 68, 68, 0.85) 0%, rgba(153, 27, 27, 0.95) 100%)";
            }

            const squareClass = [isSelected ? "selected-square-glow" : "", !isSelected && isLastMove ? "last-move-glow" : ""].filter(Boolean).join(" ");

            return (
              <div
                key={square}
                className={squareClass || undefined}
                onClick={() => handleSquareClick(square)}
                style={{
                  width: "100%",
                  height: "100%",
                  minWidth: 0,
                  minHeight: 0,
                  background: bg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  position: "relative",
                  transition: "box-shadow 160ms ease, background 180ms ease",
                  boxShadow:
                    isInCheck && !isCheckmateSquare
                      ? "inset 0 0 16px rgba(254, 202, 202, 0.75), 0 0 10px rgba(239, 68, 68, 0.45)"
                      : "inset 0 1px 1px rgba(255, 255, 255, 0.14)",
                }}
              >
                {isCheckmateSquare && <div className="checkmate-flash" />}

                {cIdx === 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "3px",
                      left: "5px",
                      fontSize: "clamp(10px, 1.4vmin, 14px)",
                      fontWeight: "700",
                      color: isSelected ? "#042f2e" : isDark ? currentTheme.darkCoord : currentTheme.lightCoord,
                      opacity: 0.9,
                      pointerEvents: "none",
                      zIndex: 2,
                    }}
                  >
                    {rankChar}
                  </span>
                )}
                {rIdx === 7 && (
                  <span
                    style={{
                      position: "absolute",
                      bottom: "3px",
                      right: "5px",
                      fontSize: "clamp(10px, 1.4vmin, 14px)",
                      fontWeight: "700",
                      color: isSelected ? "#042f2e" : isDark ? currentTheme.darkCoord : currentTheme.lightCoord,
                      opacity: 0.9,
                      pointerEvents: "none",
                      zIndex: 2,
                    }}
                  >
                    {fileChar}
                  </span>
                )}

                {cell && !hidePieceDuringSlide && (
                  <div
                    style={{ position: "relative", zIndex: 2, width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
                  >
                    <ChessPiece type={cell.type} color={cell.color} brokenImages={brokenImages} onImageError={handleImageError} />
                  </div>
                )}
              </div>
            );
          }),
        )}

        {slidingMove && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "12.5%",
              height: "12.5%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
              zIndex: 10,
              transform: `translate3d(${currentCol * 100}%, ${currentRow * 100}%, 0) scale(${slidingMove.active ? 1 : 1.06})`,
              transition: slidingMove.active ? `transform ${MOVE_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)` : "none",
            }}
          >
            <ChessPiece type={slidingMove.piece.type} color={slidingMove.piece.color} brokenImages={brokenImages} onImageError={handleImageError} />
          </div>
        )}
      </div>

      {/* Dreapta: Status, culoare tablă, adâncime AI, reset */}
      <aside
        className="chess-side-rail"
        style={{
          width: "100%",
          height: boardSize,
          borderLeft: "1px solid rgba(148, 163, 184, 0.16)",
          paddingLeft: "14px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "10px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <span
            style={{
              color: "#1BF5AF",
              letterSpacing: "1.4px",
              fontSize: "0.78rem",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            Staunton 3D
          </span>
          <div
            style={{
              fontWeight: 600,
              fontSize: "0.95rem",
              lineHeight: 1.35,
              color: isCheckmate ? "#f87171" : "#f8fafc",
              paddingBottom: "8px",
              borderBottom: "1px solid rgba(148, 163, 184, 0.14)",
            }}
          >
            {getStatusMessage()}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "0.8rem", color: "#94a3b8" }}>
            <span>Culoare tablă</span>
            <select
              value={themeKey}
              onChange={(e) => setThemeKey(e.target.value)}
              style={{
                backgroundColor: "rgba(17, 24, 39, 0.9)",
                color: "#f8fafc",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                padding: "7px 9px",
                borderRadius: "6px",
                fontSize: "0.84rem",
                outline: "none",
              }}
            >
              {Object.entries(BOARD_THEMES).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.name}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "0.8rem", color: "#94a3b8" }}>
            <span>Adâncime AI</span>
            <select
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              style={{
                backgroundColor: "rgba(17, 24, 39, 0.9)",
                color: "#1BF5AF",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                padding: "7px 9px",
                borderRadius: "6px",
                fontSize: "0.84rem",
                outline: "none",
              }}
            >
              <option value={2}>Depth 2 (Rapid)</option>
              <option value={3}>Depth 3 (Mediu)</option>
              <option value={4}>Depth 4 (Avansat)</option>
            </select>
          </label>

          <button
            onClick={resetGame}
            style={{
              backgroundColor: "#1BF5AF",
              color: "#070a0f",
              border: "none",
              padding: "9px 12px",
              borderRadius: "6px",
              fontWeight: 700,
              fontSize: "0.88rem",
              cursor: "pointer",
              width: "100%",
            }}
          >
            Joc Nou
          </button>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            fontSize: "0.8rem",
            color: "#94a3b8",
            borderTop: "1px solid rgba(148, 163, 184, 0.14)",
            paddingTop: "8px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
            <span>Mutare AI</span>
            <strong style={{ color: "#1BF5AF" }}>{stats.lastMove}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
            <span>Timp</span>
            <strong style={{ color: "#e2e8f0" }}>{stats.lastTime} ms</strong>
          </div>
        </div>
      </aside>
    </div>
  );
}
