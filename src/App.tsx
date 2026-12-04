import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { EditorBrush } from './components/BoardEditor';
import { ChessBoard } from './components/ChessBoard';
import { EvalBar } from './components/EvalBar';
import { GameReviewModal } from './components/GameReviewModal';
import { DyingPiece } from './components/PieceLayer';
import { PlayerBar } from './components/PlayerBar';
import { SidePanel, SideTabId } from './components/SidePanel';
import { SkillBar } from './components/SkillBar';
import { ChessPieceSvg } from './data/skins';
import { runGameReview } from './engine/gameReview';
import { getHybridEngine } from './engine/hybridEngine';
import {
  algebraicToSquare,
  applyMove,
  cloneState,
  computeMaterialSummary,
  createGameStateFromPieces,
  createModeState,
  DEFAULT_NINE_EXTRA,
  generateLegalMoves,
  getAreaSquares,
  getCleaveTargets,
  getHollowPurpleRay,
  getPieceAt,
  getPieceById,
  getSeriousPunchCone,
  getShieldBashTargets,
  isStrictlyOrthodoxPosition,
  isValidRoadRollerAnchor,
  makePieceId,
  SKILL_DEFINITIONS,
} from './engine/rules';
import { EngineHealth } from './engine/stockfishWorker';
import {
  BoardSkinId,
  ChessMove,
  Color,
  CustomPreset,
  EvalScore,
  GameModeId,
  GameReviewReport,
  GameState,
  HistorySnapshot,
  MatchSettings,
  Piece,
  PieceSkinId,
  PieceType,
  SkillId,
  VfxOverlay,
} from './engine/types';
import {
  loadBoardSkin,
  loadCustomPresets,
  loadElo,
  loadMuted,
  loadPieceSkin,
  saveBoardSkin,
  saveCustomPresets,
  saveElo,
  saveMuted,
  savePieceSkin,
} from './utils/storage';
import {
  BarChart3,
  BookOpen,
  Cpu,
  LayoutGrid,
  Palette,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

const INITIAL_EVAL: EvalScore = {
  type: 'cp',
  value: 18,
  depth: 1,
  source: 'stockfish19',
};

const MODE_LABELS: Record<GameModeId, string> = {
  classic: 'Classic Chess',
  requiem_vs_standard: 'Requiem vs Standard',
  buffed_opponent: 'Buffed Opponent',
  requiem_opponent: 'Requiem Opponent',
  nine_extra: '9 Extra Pieces',
  requiem_chaos: 'Requiem Chaos',
  gojo_vs_sukuna: 'Gojo vs Sukuna',
  anime_squad: 'Full Anime Squad',
  custom: 'Custom Position',
};

export default function App() {
  const engine = useMemo(() => getHybridEngine(), []);

  // Visual skins & audio preferences persisted to localStorage
  const [boardSkin, setBoardSkin] = useState<BoardSkinId>(() => loadBoardSkin());
  const [pieceSkin, setPieceSkin] = useState<PieceSkinId>(() => loadPieceSkin());
  const [muted, setMuted] = useState<boolean>(() => {
    const m = loadMuted();
    soundEngine.setMuted(m);
    return m;
  });

  // Match configuration
  const [settings, setSettings] = useState<MatchSettings>(() => ({
    mode: 'classic',
    playerColor: 'w',
    elo: loadElo(),
    timeControlSeconds: 300,
    incrementSeconds: 0,
    vsHuman: false,
    flipSides: false,
    nineExtra: {
      recipient: 'b',
      pieceTypes: [...DEFAULT_NINE_EXTRA],
    },
  }));

  // Core game state & move history
  const [gameState, setGameState] = useState<GameState>(() => createModeState('classic'));
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [viewPly, setViewPly] = useState<number | null>(null); // null = live latest board
  const [flipped, setFlipped] = useState<boolean>(false);

  // Selection, skills, promotion, animations & VFX
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [activeSkill, setActiveSkill] = useState<{ piece: Piece; skillId: SkillId } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    baseMove: ChessMove;
    piece: Piece;
  } | null>(null);
  const [dyingPieces, setDyingPieces] = useState<DyingPiece[]>([]);
  const [vfxList, setVfxList] = useState<VfxOverlay[]>([]);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Clocks (in seconds; null when unlimited)
  const [whiteTime, setWhiteTime] = useState<number | null>(300);
  const [blackTime, setBlackTime] = useState<number | null>(300);

  // Engine state
  const [engineHealth, setEngineHealth] = useState<EngineHealth>(() => engine.getStockfishHealth());
  const [evalScore, setEvalScore] = useState<EvalScore>(INITIAL_EVAL);
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const aiTurnTokenRef = useRef<number>(0);

  // Right panel tabs & modals
  const [activeTab, setActiveTab] = useState<SideTabId>('play');
  const [gameOverModalOpen, setGameOverModalOpen] = useState<boolean>(false);

  // Game Review state
  const [reviewOpen, setReviewOpen] = useState<boolean>(false);
  const [reviewAnalyzing, setReviewAnalyzing] = useState<boolean>(false);
  const [reviewProgress, setReviewProgress] = useState({ completed: 0, total: 0 });
  const [reviewReport, setReviewReport] = useState<GameReviewReport | null>(null);

  // Custom Board Editor state
  const [editorState, setEditorState] = useState<GameState>(() => createModeState('classic'));
  const [editorBrush, setEditorBrush] = useState<EditorBrush>({
    kind: 'piece',
    color: 'w',
    type: 'q',
    tier: 'requiem',
  });
  const [editorTurn, setEditorTurn] = useState<Color>('w');
  const [presets, setPresets] = useState<CustomPreset[]>(() => loadCustomPresets());

  const isEditorActive = activeTab === 'editor';

  // Subscribe to Stockfish 19 worker readiness
  useEffect(() => {
    return engine.onHealthChange((h) => setEngineHealth(h));
  }, [engine]);

  // Sync body state attribute for accessibility & testability
  useEffect(() => {
    document.body.dataset.state = gameState.status === 'playing' ? 'playing' : 'gameover';
  }, [gameState.status]);

  // Display state: editor canvas when Editor tab active, historical snapshot when scrubbing, otherwise live gameState
  const displayedState: GameState = useMemo(() => {
    if (isEditorActive) return editorState;
    if (viewPly !== null) {
      if (viewPly === 0 && history.length > 0) {
        return history[0].stateBefore;
      }
      const snap = history.find((h) => h.ply === viewPly);
      if (snap) return snap.stateAfter;
    }
    return gameState;
  }, [isEditorActive, editorState, viewPly, history, gameState]);

  const isViewingLive = !isEditorActive && viewPly === null;

  const isPureStockfish = useMemo(
    () => isStrictlyOrthodoxPosition(gameState),
    [gameState]
  );

  // Trigger a temporary VFX overlay
  const spawnVfx = useCallback((vfx: Omit<VfxOverlay, 'id'>, durationMs = 700) => {
    const id = `vfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setVfxList((prev) => [...prev, { ...vfx, id }]);
    setTimeout(() => {
      setVfxList((prev) => prev.filter((item) => item.id !== id));
    }, durationMs);
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setBannerNotice(msg);
    setTimeout(() => {
      setBannerNotice((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  // Evaluate live position whenever gameState changes
  useEffect(() => {
    let cancelled = false;
    const runEval = async () => {
      const score = await engine.evaluatePosition(gameState, 9);
      if (!cancelled) {
        setEvalScore(score);
      }
    };
    runEval();
    return () => {
      cancelled = true;
    };
  }, [engine, gameState]);

  // Chess clock countdown timer (runs only during active play once first move is made)
  useEffect(() => {
    if (
      gameState.status !== 'playing' ||
      settings.timeControlSeconds === 0 ||
      history.length === 0 ||
      isEditorActive
    ) {
      return;
    }

    const interval = setInterval(() => {
      if (gameState.turn === 'w') {
        setWhiteTime((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            setGameState((cur) =>
              cur.status === 'playing'
                ? { ...cur, status: 'timeout', winner: 'b' }
                : cur
            );
            setGameOverModalOpen(true);
            soundEngine.playGameEnd(settings.playerColor === 'b');
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            setGameState((cur) =>
              cur.status === 'playing'
                ? { ...cur, status: 'timeout', winner: 'w' }
                : cur
            );
            setGameOverModalOpen(true);
            soundEngine.playGameEnd(settings.playerColor === 'w');
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState.status, gameState.turn, settings.timeControlSeconds, settings.playerColor, history.length, isEditorActive]);

  // Commit any move (player or AI) with smooth piece glide + delayed capture fade + audio + VFX
  const commitMove = useCallback(
    (move: ChessMove, fromAI = false) => {
      const before = gameState;
      const result = applyMove(before, move);

      // Keep captured pieces mounted for 230ms so they stay visible while attacker glides into square
      if (result.capturedPieces.length > 0) {
        const now = Date.now();
        const dying: DyingPiece[] = result.capturedPieces.map((p) => ({
          piece: p,
          capturedAt: now,
        }));
        setDyingPieces((prev) => [...prev, ...dying]);
        setTimeout(() => {
          setDyingPieces((prev) => prev.filter((d) => d.capturedAt !== now));
        }, 250);
      }

      // Spawn skill VFX & SFX
      if (move.skillId) {
        soundEngine.playSkill(move.skillId);
        const kindMap: Record<SkillId, VfxOverlay['kind']> = {
          hollow_purple: 'hollow_purple',
          unlimited_void: 'unlimited_void',
          cleave: 'cleave',
          malevolent_shrine: 'malevolent_shrine',
          serious_punch: 'serious_punch',
          serious_table_flip: 'table_flip',
          za_warudo: 'za_warudo',
          road_roller: 'road_roller',
          return_to_zero: 'return_to_zero',
          shield_bash: 'shield_bash',
          warp_strike: 'warp_strike',
        };
        spawnVfx(
          {
            kind: kindMap[move.skillId],
            originRow: move.fromRow,
            originCol: move.fromCol,
            targetRow: move.toRow,
            targetCol: move.toCol,
            direction: move.skillDirection,
            squares: result.vfxSquares,
          },
          760
        );
      } else {
        // Play arrival sound synchronized cleanly with the 240ms piece glide
        const playArrivalAudio = () => {
          if (result.state.status !== 'playing') {
            soundEngine.playGameEnd(result.state.winner === settings.playerColor);
          } else if (result.state.inCheck) {
            soundEngine.playCheck();
          } else if (move.promotion) {
            soundEngine.playPromote();
          } else if (move.isCastle) {
            soundEngine.playCastle();
          } else if (result.capturedPieces.length > 0) {
            soundEngine.playCapture();
          } else {
            soundEngine.playMove();
          }
        };

        if (fromAI) {
          setTimeout(playArrivalAudio, 180);
        } else {
          playArrivalAudio();
        }

        // Requiem Knight Dimensional Shockwave visual feedback
        if (result.vfxSquares && result.vfxSquares.length > 0 && !move.skillId) {
          spawnVfx(
            {
              kind: 'shockwave',
              originRow: move.toRow,
              originCol: move.toCol,
              squares: result.vfxSquares,
            },
            560
          );
        }
      }

      const snap: HistorySnapshot = {
        ply: history.length + 1,
        san: result.san,
        uci: result.uci,
        mover: before.turn,
        move,
        stateBefore: before,
        stateAfter: result.state,
        capturedPieces: result.capturedPieces,
      };

      setGameState(result.state);
      setHistory((prev) => [...prev, snap]);
      setViewPly(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setReviewReport(null);

      if (result.state.status !== 'playing') {
        setTimeout(() => setGameOverModalOpen(true), 420);
      }
    },
    [gameState, history.length, settings.playerColor, spawnVfx]
  );

  // Trigger AI opponent move with natural 180ms+ pacing beat
  useEffect(() => {
    const isAiTurn =
      !settings.vsHuman &&
      !isEditorActive &&
      gameState.status === 'playing' &&
      gameState.turn !== settings.playerColor;

    if (!isAiTurn) {
      setAiThinking(false);
      return;
    }

    const token = ++aiTurnTokenRef.current;
    setAiThinking(true);
    const startTs = performance.now();

    const runAi = async () => {
      try {
        const res = await engine.chooseMove(gameState, settings.elo);
        if (token !== aiTurnTokenRef.current) return;

        // Enforce a brief ~220ms natural pacing beat so opponent pieces glide visibly
        const elapsed = performance.now() - startTs;
        const waitMs = Math.max(0, 220 - elapsed);
        if (waitMs > 0) {
          await new Promise((r) => setTimeout(r, waitMs));
        }
        if (token !== aiTurnTokenRef.current) return;

        setAiThinking(false);
        if (res.move) {
          commitMove(res.move, true);
        }
      } catch (err) {
        console.warn('[App] AI move error:', err);
        if (token === aiTurnTokenRef.current) {
          setAiThinking(false);
        }
      }
    };

    runAi();
  }, [
    gameState,
    settings.vsHuman,
    settings.playerColor,
    settings.elo,
    isEditorActive,
    engine,
    commitMove,
  ]);

  // All legal moves for current live board
  const allLegalMoves = useMemo(
    () => (isViewingLive && gameState.status === 'playing' ? generateLegalMoves(gameState, true) : []),
    [gameState, isViewingLive]
  );

  const selectedPiece = useMemo(
    () => (selectedPieceId ? getPieceById(displayedState.pieces, selectedPieceId) ?? null : null),
    [displayedState.pieces, selectedPieceId]
  );

  const legalMovesForSelected = useMemo(() => {
    if (!selectedPieceId || !isViewingLive) return [];
    return allLegalMoves.filter((m) => m.pieceId === selectedPieceId);
  }, [allLegalMoves, selectedPieceId, isViewingLive]);

  const canHumanInteract =
    isViewingLive &&
    gameState.status === 'playing' &&
    !aiThinking &&
    (settings.vsHuman || gameState.turn === settings.playerColor);

  const tryExecutePieceMove = useCallback(
    (pieceId: string, toRow: number, toCol: number) => {
      if (!canHumanInteract) return;
      const candidates = allLegalMoves.filter(
        (m) => m.pieceId === pieceId && !m.skillId && m.toRow === toRow && m.toCol === toCol
      );
      if (candidates.length === 0) return;

      // Check if promotion choice is needed
      if (candidates.length > 1 && candidates.some((c) => c.promotion)) {
        const piece = getPieceById(gameState.pieces, pieceId);
        if (piece) {
          setPendingPromotion({ baseMove: candidates[0], piece });
          return;
        }
      }

      commitMove(candidates[0], false);
    },
    [allLegalMoves, canHumanInteract, commitMove, gameState.pieces]
  );

  // Handle board square clicks (Play Mode + Editor Mode)
  const handleSquareClick = useCallback(
    (row: number, col: number) => {
      if (isEditorActive) {
        setEditorState((prev) => {
          const next = cloneState(prev);
          const existingIdx = next.pieces.findIndex((p) => p.row === row && p.col === col);
          if (editorBrush.kind === 'erase') {
            if (existingIdx !== -1) next.pieces.splice(existingIdx, 1);
            return next;
          }
          if (existingIdx !== -1) next.pieces.splice(existingIdx, 1);
          // Enforce single King per color for clean custom games
          if (editorBrush.type === 'k' && editorBrush.tier !== 'anime') {
            next.pieces = next.pieces.filter(
              (p) => !(p.color === editorBrush.color && p.type === 'k')
            );
          }
          next.pieces.push({
            id: makePieceId(`${editorBrush.color}${editorBrush.heroId ?? editorBrush.type}`),
            color: editorBrush.color,
            type: editorBrush.type,
            tier: editorBrush.tier,
            heroId: editorBrush.heroId,
            row,
            col,
            hasMoved: false,
            cooldowns: {},
            usedOnce: {},
          });
          return next;
        });
        return;
      }

      if (!canHumanInteract) return;

      // If clicking a legal destination of currently selected piece -> move!
      if (selectedPieceId) {
        const isDest = legalMovesForSelected.some(
          (m) => !m.skillId && m.toRow === row && m.toCol === col
        );
        if (isDest) {
          tryExecutePieceMove(selectedPieceId, row, col);
          return;
        }
      }

      // Otherwise select friendly piece on square (or deselect)
      const clickedPiece = getPieceAt(gameState.pieces, row, col);
      if (clickedPiece && clickedPiece.color === gameState.turn) {
        setSelectedPieceId(clickedPiece.id === selectedPieceId ? null : clickedPiece.id);
        setActiveSkill(null);
      } else {
        setSelectedPieceId(null);
        setActiveSkill(null);
      }
    },
    [
      isEditorActive,
      editorBrush,
      canHumanInteract,
      selectedPieceId,
      legalMovesForSelected,
      tryExecutePieceMove,
      gameState.pieces,
      gameState.turn,
    ]
  );

  // Handle pointer drag-and-drop (Play Mode + Editor Mode)
  const handlePieceDragDrop = useCallback(
    (pieceId: string, toRow: number, toCol: number) => {
      if (isEditorActive) {
        setEditorState((prev) => {
          const next = cloneState(prev);
          const dragged = next.pieces.find((p) => p.id === pieceId);
          if (!dragged) return prev;
          if (dragged.row === toRow && dragged.col === toCol) return prev;
          next.pieces = next.pieces.filter(
            (p) => p.id === pieceId || !(p.row === toRow && p.col === toCol)
          );
          const moved = next.pieces.find((p) => p.id === pieceId);
          if (moved) {
            moved.row = toRow;
            moved.col = toCol;
          }
          return next;
        });
        return;
      }
      tryExecutePieceMove(pieceId, toRow, toCol);
    },
    [isEditorActive, tryExecutePieceMove]
  );

  const handleEditorRightClick = useCallback((row: number, col: number) => {
    setEditorState((prev) => {
      const next = cloneState(prev);
      next.pieces = next.pieces.filter((p) => !(p.row === row && p.col === col));
      return next;
    });
  }, []);

  // Activate a skill from SkillBar
  const handleSelectSkill = useCallback(
    (piece: Piece, skillId: SkillId) => {
      if (!canHumanInteract) return;

      // Requiem King: Return to Zero — rewinds last full turn (undoing opponent's move & restoring pieces)
      if (skillId === 'return_to_zero') {
        if (history.length < 1) return;
        const rewindSteps = history.length >= 2 ? 2 : 1;
        const targetIndex = history.length - rewindSteps;
        const restored = cloneState(history[targetIndex].stateBefore);
        // Mark Return to Zero used on the Requiem King
        const reqKing = restored.pieces.find(
          (p) => p.color === piece.color && p.type === 'k' && p.tier === 'requiem'
        );
        if (reqKing) {
          reqKing.usedOnce.return_to_zero = true;
        }
        soundEngine.playSkill('return_to_zero');
        spawnVfx(
          {
            kind: 'return_to_zero',
            originRow: piece.row,
            originCol: piece.col,
          },
          750
        );
        aiTurnTokenRef.current += 1;
        setGameState(restored);
        setHistory((prev) => prev.slice(0, targetIndex));
        setSelectedPieceId(null);
        setActiveSkill(null);
        flashNotice('Requiem King activated Return to Zero! Turn rewound.');
        return;
      }

      const def = SKILL_DEFINITIONS[skillId];
      // Instant skills fire immediately
      if (def.targeting === 'instant') {
        const move: ChessMove = {
          pieceId: piece.id,
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId,
        };
        commitMove(move, false);
        return;
      }

      // Toggle targeting mode for targeted skills
      if (activeSkill?.piece.id === piece.id && activeSkill.skillId === skillId) {
        setActiveSkill(null);
      } else {
        setActiveSkill({ piece, skillId });
      }
    },
    [activeSkill, canHumanInteract, commitMove, flashNotice, history, spawnVfx]
  );

  // Confirm targeted skill on board click
  const handleSkillConfirmSquare = useCallback(
    (row: number, col: number) => {
      if (!activeSkill || !canHumanInteract) return;
      const { piece, skillId } = activeSkill;

      switch (skillId) {
        case 'shield_bash': {
          const valid = getShieldBashTargets(gameState, piece).find(
            (t) => t.target.row === row && t.target.col === col
          );
          if (!valid) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
              targetPieceId: valid.target.id,
            },
            false
          );
          break;
        }
        case 'warp_strike': {
          const ally = getPieceAt(gameState.pieces, row, col);
          if (!ally || ally.color !== piece.color || ally.id === piece.id || ally.type === 'k') {
            return;
          }
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
              targetPieceId: ally.id,
            },
            false
          );
          break;
        }
        case 'cleave': {
          const target = getCleaveTargets(gameState, piece).find(
            (t) => t.row === row && t.col === col
          );
          if (!target) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
              targetPieceId: target.id,
            },
            false
          );
          break;
        }
        case 'hollow_purple': {
          const drRaw = row - piece.row;
          const dcRaw = col - piece.col;
          if (drRaw === 0 && dcRaw === 0) return;
          const isValidDir = drRaw === 0 || dcRaw === 0 || Math.abs(drRaw) === Math.abs(dcRaw);
          if (!isValidDir) return;
          const dr = Math.sign(drRaw);
          const dc = Math.sign(dcRaw);
          const ray = getHollowPurpleRay(piece.row, piece.col, dr, dc);
          if (ray.length === 0) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: ray[ray.length - 1].row,
              toCol: ray[ray.length - 1].col,
              skillId,
              skillDirection: { dr, dc },
            },
            false
          );
          break;
        }
        case 'serious_punch': {
          const drRaw = row - piece.row;
          const dcRaw = col - piece.col;
          if (drRaw === 0 && dcRaw === 0) return;
          const dr = Math.abs(drRaw) >= Math.abs(dcRaw) ? Math.sign(drRaw) : 0;
          const dc = dr === 0 ? Math.sign(dcRaw) : 0;
          const cone = getSeriousPunchCone(piece.row, piece.col, dr, dc);
          if (cone.length === 0) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: piece.row + dr,
              toCol: piece.col + dc,
              skillId,
              skillDirection: { dr, dc },
            },
            false
          );
          break;
        }
        case 'serious_table_flip': {
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: row,
              toCol: col,
              skillId,
            },
            false
          );
          break;
        }
        case 'road_roller': {
          if (!isValidRoadRollerAnchor(piece, row, col)) return;
          const topR = Math.min(Math.max(row, 0), 6);
          const leftC = Math.min(Math.max(col, 0), 6);
          if (getAreaSquares(topR, leftC, 2).length === 0) return;
          commitMove(
            {
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: topR,
              toCol: leftC,
              skillId,
            },
            false
          );
          break;
        }
      }
    },
    [activeSkill, canHumanInteract, commitMove, gameState]
  );

  // Start a new match in any mode
  const startMode = useCallback(
    (mode: GameModeId, override?: Partial<MatchSettings>) => {
      const merged: MatchSettings = { ...settings, ...override, mode };
      setSettings(merged);
      saveElo(merged.elo);

      aiTurnTokenRef.current += 1;
      const fresh = createModeState(mode, {
        flipSides: merged.flipSides,
        nineExtra: merged.nineExtra,
      });
      setGameState(fresh);
      setHistory([]);
      setViewPly(null);
      setSelectedPieceId(null);
      setActiveSkill(null);
      setPendingPromotion(null);
      setDyingPieces([]);
      setGameOverModalOpen(false);
      setReviewOpen(false);
      setReviewReport(null);
      setFlipped(merged.playerColor === 'b');
      setWhiteTime(merged.timeControlSeconds > 0 ? merged.timeControlSeconds : null);
      setBlackTime(merged.timeControlSeconds > 0 ? merged.timeControlSeconds : null);
      setActiveTab('moves');
    },
    [settings]
  );

  const handleUpdateSettings = useCallback((partial: Partial<MatchSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (partial.elo !== undefined) saveElo(partial.elo);
      return next;
    });
  }, []);

  // Editor controls
  const handleClearEditor = () => {
    setEditorState(createGameStateFromPieces([], editorTurn));
  };

  const handleDefaultEditor = () => {
    setEditorState(createModeState('classic'));
    setEditorTurn('w');
  };

  const handleMirrorEditor = () => {
    setEditorState((prev) => {
      const bottomPieces = prev.pieces.filter((p) => p.row >= 4);
      const mirrored: Piece[] = bottomPieces.map((p) => ({
        ...p,
        id: makePieceId(`${p.color === 'w' ? 'b' : 'w'}${p.heroId ?? p.type}`),
        color: p.color === 'w' ? 'b' : 'w',
        row: 7 - p.row,
        col: p.col,
        hasMoved: false,
        cooldowns: {},
        usedOnce: {},
      }));
      return createGameStateFromPieces([...bottomPieces, ...mirrored], editorTurn);
    });
  };

  const handlePlayCustomPosition = (vsHuman: boolean) => {
    const hasWKing = editorState.pieces.some((p) => p.color === 'w' && p.type === 'k');
    const hasBKing = editorState.pieces.some((p) => p.color === 'b' && p.type === 'k');
    if (!hasWKing || !hasBKing) {
      flashNotice('Place both a White King and a Black King to play this custom position.');
      return;
    }

    aiTurnTokenRef.current += 1;
    const piecesCopy = editorState.pieces.map((p) => ({
      ...p,
      id: makePieceId(`${p.color}${p.heroId ?? p.type}`),
      cooldowns: {},
      usedOnce: {},
    }));
    const fresh = createGameStateFromPieces(piecesCopy, editorTurn);
    setSettings((prev) => ({ ...prev, mode: 'custom', vsHuman }));
    setGameState(fresh);
    setHistory([]);
    setViewPly(null);
    setSelectedPieceId(null);
    setActiveSkill(null);
    setGameOverModalOpen(false);
    setReviewReport(null);
    setWhiteTime(settings.timeControlSeconds > 0 ? settings.timeControlSeconds : null);
    setBlackTime(settings.timeControlSeconds > 0 ? settings.timeControlSeconds : null);
    setActiveTab('moves');
  };

  const handleSavePreset = (name: string) => {
    const preset: CustomPreset = {
      id: `preset_${Date.now()}`,
      name,
      createdAt: Date.now(),
      turn: editorTurn,
      pieces: editorState.pieces.map((p) => ({
        color: p.color,
        type: p.type,
        tier: p.tier,
        heroId: p.heroId,
        row: p.row,
        col: p.col,
      })),
    };
    const next = [preset, ...presets];
    setPresets(next);
    saveCustomPresets(next);
    flashNotice(`Saved preset "${name}".`);
  };

  const handleLoadPreset = (preset: CustomPreset) => {
    const pieces = preset.pieces.map((spec) => ({
      id: makePieceId(`${spec.color}${spec.heroId ?? spec.type}`),
      color: spec.color,
      type: spec.type,
      tier: spec.tier,
      heroId: spec.heroId,
      row: spec.row,
      col: spec.col,
      hasMoved: false,
      cooldowns: {},
      usedOnce: {},
    }));
    setEditorTurn(preset.turn);
    setEditorState(createGameStateFromPieces(pieces, preset.turn));
    flashNotice(`Loaded preset "${preset.name}".`);
  };

  const handleDeletePreset = (id: string) => {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    saveCustomPresets(next);
  };

  // Takeback / Undo
  const handleUndo = () => {
    if (history.length === 0) return;
    aiTurnTokenRef.current += 1;
    setAiThinking(false);
    const steps = !settings.vsHuman && history.length >= 2 && gameState.turn === settings.playerColor ? 2 : 1;
    const targetIdx = Math.max(0, history.length - steps);
    const restored = cloneState(history[targetIdx].stateBefore);
    setGameState(restored);
    setHistory((prev) => prev.slice(0, targetIdx));
    setViewPly(null);
    setSelectedPieceId(null);
    setActiveSkill(null);
    setGameOverModalOpen(false);
  };

  const handleResign = () => {
    if (gameState.status !== 'playing') return;
    aiTurnTokenRef.current += 1;
    setAiThinking(false);
    const loser = settings.vsHuman ? gameState.turn : settings.playerColor;
    const winner: Color = loser === 'w' ? 'b' : 'w';
    setGameState((prev) => ({ ...prev, status: 'resigned', winner }));
    soundEngine.playGameEnd(false);
    setGameOverModalOpen(true);
  };

  // Post-Match Stockfish 19 Game Review
  const handleOpenGameReview = async () => {
    setGameOverModalOpen(false);
    setReviewOpen(true);
    if (reviewReport && !reviewAnalyzing) return;

    setReviewAnalyzing(true);
    setReviewProgress({ completed: 0, total: history.length + 1 });
    try {
      const report = await runGameReview(history, engine, settings.elo, (completed, total) => {
        setReviewProgress({ completed, total });
      });
      setReviewReport(report);
      if (report.moves.length > 0) {
        setViewPly(report.moves[report.moves.length - 1].ply);
      }
    } finally {
      setReviewAnalyzing(false);
    }
  };

  // Best-move arrow during Game Review scrubbing
  const reviewBestMoveArrow = useMemo(() => {
    if (!reviewOpen || !reviewReport || viewPly === null) return null;
    const analyzed = reviewReport.moves.find((m) => m.ply === viewPly);
    if (!analyzed?.bestMoveUci || analyzed.bestMoveUci.length < 4) return null;
    const from = algebraicToSquare(analyzed.bestMoveUci.slice(0, 2));
    const to = algebraicToSquare(analyzed.bestMoveUci.slice(2, 4));
    if (!from || !to) return null;
    return { fromRow: from.row, fromCol: from.col, toRow: to.row, toCol: to.col };
  }, [reviewOpen, reviewReport, viewPly]);

  // Captured pieces lists for top/bottom PlayerBars
  const { capturedByWhite, capturedByBlack, material } = useMemo(() => {
    const byW: Piece[] = [];
    const byB: Piece[] = [];
    const limitPly = viewPly ?? history.length;
    for (const snap of history) {
      if (snap.ply > limitPly) break;
      for (const cap of snap.capturedPieces) {
        if (cap.color === 'b') byW.push(cap);
        else byB.push(cap);
      }
    }
    return {
      capturedByWhite: byW,
      capturedByBlack: byB,
      material: computeMaterialSummary(displayedState.pieces),
    };
  }, [history, viewPly, displayedState.pieces]);

  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor: Color = flipped ? 'b' : 'w';

  const getPlayerMeta = (c: Color) => {
    const isHuman = settings.vsHuman || c === settings.playerColor;
    const engineName = isPureStockfish ? 'Stockfish 19' : 'Stockfish 19 Hybrid';
    return {
      name: isHuman ? (c === 'w' ? 'Player (White)' : 'Player (Black)') : engineName,
      eloLabel: isHuman ? 'You' : settings.elo >= 3200 ? '3200 Max' : `${settings.elo}`,
      isAI: !isHuman,
      captured: c === 'w' ? capturedByWhite : capturedByBlack,
      adv: c === 'w' ? Math.max(0, material.advantage) : Math.max(0, -material.advantage),
      time: c === 'w' ? whiteTime : blackTime,
    };
  };

  const topMeta = getPlayerMeta(topColor);
  const bottomMeta = getPlayerMeta(bottomColor);

  const canPassTurn = useMemo(
    () => canHumanInteract && allLegalMoves.some((m) => m.isPassTurn),
    [canHumanInteract, allLegalMoves]
  );

  const handlePassTurn = () => {
    const passMove = allLegalMoves.find((m) => m.isPassTurn);
    if (passMove) commitMove(passMove, false);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    saveMuted(next);
  };

  const engineBadgeText = isPureStockfish ? 'Stockfish 19' : 'Stockfish 19 Hybrid';

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#302e2b] text-[#f1f1f1] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Slim Chess.com-Style Left Navigation Rail */}
      <nav
        aria-label="Primary Navigation"
        className="flex shrink-0 items-center justify-between border-b border-white/8 bg-[#262421] px-3 py-2 lg:w-[196px] lg:flex-col lg:items-stretch lg:border-r lg:border-b-0 lg:px-3 lg:py-4"
      >
        <div className="flex items-center gap-3 lg:flex-col lg:items-stretch lg:gap-4">
          {/* Custom SVG Brand Lockup */}
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className="flex items-center gap-2 text-left focus:outline-none"
          >
            <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" aria-hidden="true">
              <rect width="36" height="36" rx="7" fill="#81b64c" />
              <path
                d="M11 28 L25 28 L25 25 C25 25 23.5 21.5 23.5 17.5 C23.5 11.5 20 8.5 16 8 L14.5 6 L13.5 8.5 C11 10 9.8 13 9.5 16 C9.4 17.5 10.7 18.5 12 17.9 C13.2 17.4 14.5 16.3 15.8 15.8 C15 18.8 12.4 21.5 11 25 Z"
                fill="#ffffff"
              />
              <circle cx="26.5" cy="9.5" r="3" fill="#f59e0b" />
            </svg>
            <div className="leading-tight">
              <div className="text-[15px] font-extrabold tracking-tight text-white whitespace-nowrap">
                Chess Requiem
              </div>
              <div className="text-[10px] font-semibold text-[#9e9b96] whitespace-nowrap">
                {MODE_LABELS[settings.mode]}
              </div>
            </div>
          </button>

          {/* Left Rail Quick Links */}
          <div className="hidden flex-col gap-1 lg:flex">
            {[
              { id: 'play' as SideTabId, label: 'Play & Modes', icon: <Swords className="h-4 w-4" /> },
              { id: 'editor' as SideTabId, label: 'Board Designer', icon: <LayoutGrid className="h-4 w-4" /> },
              { id: 'skins' as SideTabId, label: 'Board Skins', icon: <Palette className="h-4 w-4" /> },
              { id: 'codex' as SideTabId, label: 'Piece Codex', icon: <BookOpen className="h-4 w-4" /> },
            ].map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#383531] text-white'
                      : 'text-[#b8b5b0] hover:bg-[#302e2b] hover:text-white'
                  }`}
                >
                  <span className={active ? 'text-[#81b64c]' : 'text-[#8b8884]'}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Rail: Engine Status Badge + Audio Toggle */}
        <div className="flex items-center gap-2 lg:flex-col lg:items-stretch lg:gap-2">
          <div
            data-testid="engine-status-badge"
            className="flex items-center gap-2 rounded-[5px] border border-white/8 bg-[#211f1c] px-2.5 py-2 text-[11px]"
          >
            <Cpu className="h-3.5 w-3.5 shrink-0 text-[#81b64c]" />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-bold text-[#e7e5e2]">{engineBadgeText}</div>
              <div className="text-[10px] text-[#9e9b96]">
                {engineHealth === 'loading'
                  ? 'Loading WASM…'
                  : engineHealth === 'restarting'
                  ? 'Recovering…'
                  : engineHealth === 'ready'
                  ? 'Engine Ready'
                  : 'Variant Engine'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex items-center justify-center gap-2 rounded-[5px] bg-[#302e2b] px-2.5 py-2 text-xs font-semibold text-[#d6d3cd] hover:bg-[#3c3935] hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-[#81b64c]" />}
            <span className="hidden lg:inline">{muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </nav>

      {/* Main Chess.com Workspace: Eval Bar + Board Column + Right Tabbed Panel */}
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-3 sm:p-4 lg:flex-row lg:items-stretch lg:justify-center lg:gap-5 lg:overflow-hidden">
        {/* Left + Center: EvalBar & ChessBoard Column */}
        <div className="flex w-full max-w-[660px] flex-col justify-center lg:h-full lg:w-auto lg:max-w-none">
          {/* Transient Notice Toast */}
          {bannerNotice && (
            <div className="mb-2 flex items-center justify-between rounded-[5px] border border-amber-400/35 bg-[#211f1c] px-3 py-1.5 text-xs font-semibold text-amber-200">
              <span>{bannerNotice}</span>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => setBannerNotice(null)}
                className="ml-2 text-[#9e9b96] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Responsive Board Container Sizing */}
          <div className="flex flex-col items-center">
            {/* Top Player Bar aligned over the board (offset by eval bar width + gap) */}
            <div className="flex w-full items-center gap-2.5">
              <div className="w-7 shrink-0" aria-hidden="true" />
              <div className="w-[min(88vw,calc(100vh-175px),680px)]">
                <PlayerBar
                  name={topMeta.name}
                  eloLabel={topMeta.eloLabel}
                  color={topColor}
                  isAI={topMeta.isAI}
                  isActiveTurn={gameState.status === 'playing' && gameState.turn === topColor && !isEditorActive}
                  timeSeconds={topMeta.time}
                  capturedByThisPlayer={topMeta.captured}
                  materialAdvantage={topMeta.adv}
                  pieceSkin={pieceSkin}
                  thinking={aiThinking && gameState.turn === topColor}
                />
              </div>
            </div>

            {/* EvalBar + Square Interactive Chessboard (exact height lock) */}
            <div className="flex items-stretch justify-center gap-2.5">
              <EvalBar evalScore={evalScore} flipped={flipped} />

              <div className="relative w-[min(88vw,calc(100vh-175px),680px)]">
                <ChessBoard
                  state={displayedState}
                  dyingPieces={isViewingLive ? dyingPieces : []}
                  boardSkin={boardSkin}
                  pieceSkin={pieceSkin}
                  flipped={flipped}
                  selectedPieceId={isViewingLive ? selectedPieceId : null}
                  legalMovesForSelected={legalMovesForSelected}
                  activeSkill={isViewingLive ? activeSkill : null}
                  vfxList={vfxList}
                  bestMoveArrow={reviewBestMoveArrow}
                  interactive={isEditorActive || canHumanInteract}
                  editorMode={isEditorActive}
                  onSquareClick={handleSquareClick}
                  onPieceDragDrop={handlePieceDragDrop}
                  onSkillConfirmSquare={handleSkillConfirmSquare}
                  onEditorRightClick={handleEditorRightClick}
                />

                {/* Pawn Promotion Picker Overlay */}
                {pendingPromotion && (
                  <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55">
                    <div className="rounded-[8px] border border-white/15 bg-[#262421] p-4 shadow-2xl">
                      <div className="mb-3 text-center text-xs font-bold text-[#e7e5e2]">
                        Choose Promotion Piece
                      </div>
                      <div className="flex items-center gap-2">
                        {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                          <button
                            key={pt}
                            type="button"
                            aria-label={`Promote to ${pt.toUpperCase()}`}
                            onClick={() => {
                              commitMove(
                                { ...pendingPromotion.baseMove, promotion: pt },
                                false
                              );
                            }}
                            className="flex h-16 w-16 items-center justify-center rounded-[6px] border border-white/10 bg-[#383531] p-1.5 hover:border-[#81b64c] hover:bg-[#494540]"
                          >
                            <ChessPieceSvg
                              piece={{
                                type: pt,
                                color: pendingPromotion.piece.color,
                                tier: pendingPromotion.piece.tier,
                              }}
                              skin={pieceSkin}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Game Over Outcome Modal Overlay */}
                {gameOverModalOpen && gameState.status !== 'playing' && !isEditorActive && (
                  <div
                    data-testid="game-over-modal"
                    className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                  >
                    <div className="w-full max-w-[320px] rounded-[8px] border border-white/15 bg-[#262421] p-5 text-center shadow-2xl">
                      <div className="text-lg font-extrabold text-white">
                        {gameState.winner === 'draw'
                          ? 'Draw'
                          : `${gameState.winner === 'w' ? 'White' : 'Black'} Won!`}
                      </div>
                      <div className="mt-1 text-xs font-medium capitalize text-[#b8b5b0]">
                        by {gameState.status.replace('_', ' ')} · {history.length} moves
                      </div>

                      <div className="mt-4 space-y-2">
                        <button
                          type="button"
                          onClick={handleOpenGameReview}
                          className="btn-chess-green flex w-full items-center justify-center gap-2 rounded-[6px] py-2.5 text-sm font-extrabold"
                        >
                          <BarChart3 className="h-4 w-4" />
                          Game Review
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => startMode(settings.mode)}
                            className="btn-chess-dark flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-xs font-bold"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Rematch
                          </button>
                          <button
                            type="button"
                            onClick={() => setGameOverModalOpen(false)}
                            className="btn-chess-dark rounded-[6px] py-2 text-xs font-bold"
                          >
                            Inspect Board
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Player Bar + Active Skill Bar aligned directly beneath the board */}
            <div className="flex w-full items-start gap-2.5">
              <div className="w-7 shrink-0" aria-hidden="true" />
              <div className="w-[min(88vw,calc(100vh-175px),680px)]">
                <PlayerBar
                  name={bottomMeta.name}
                  eloLabel={bottomMeta.eloLabel}
                  color={bottomColor}
                  isAI={bottomMeta.isAI}
                  isActiveTurn={gameState.status === 'playing' && gameState.turn === bottomColor && !isEditorActive}
                  timeSeconds={bottomMeta.time}
                  capturedByThisPlayer={bottomMeta.captured}
                  materialAdvantage={bottomMeta.adv}
                  pieceSkin={pieceSkin}
                  thinking={aiThinking && gameState.turn === bottomColor}
                />

                {!isEditorActive && (
                  <SkillBar
                    state={gameState}
                    selectedPiece={selectedPiece}
                    activeSkill={activeSkill}
                    canRewind={history.length >= 1}
                    canPassTurn={canPassTurn}
                    onSelectSkill={handleSelectSkill}
                    onCancelSkill={() => setActiveSkill(null)}
                    onPassTurn={handlePassTurn}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Chess.com-Style Tabbed Panel */}
        <div className="w-full max-w-[660px] shrink-0 lg:h-full lg:w-auto">
          <SidePanel
            activeTab={activeTab}
            onSelectTab={(tab) => {
              if (tab === 'editor' && activeTab !== 'editor') {
                setEditorState(cloneState(gameState));
                setEditorTurn(gameState.turn);
              }
              setActiveTab(tab);
            }}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onStartMode={startMode}
            state={gameState}
            history={history}
            viewPly={viewPly}
            onSelectViewPly={setViewPly}
            onFlipBoard={() => setFlipped((f) => !f)}
            onUndo={handleUndo}
            onResign={handleResign}
            onOpenReview={handleOpenGameReview}
            boardSkin={boardSkin}
            pieceSkin={pieceSkin}
            onSelectBoardSkin={(s) => {
              setBoardSkin(s);
              saveBoardSkin(s);
            }}
            onSelectPieceSkin={(s) => {
              setPieceSkin(s);
              savePieceSkin(s);
            }}
            editorBrush={editorBrush}
            onSelectEditorBrush={setEditorBrush}
            editorTurn={editorTurn}
            onChangeEditorTurn={setEditorTurn}
            presets={presets}
            onClearBoard={handleClearEditor}
            onDefaultSetup={handleDefaultEditor}
            onMirrorArmy={handleMirrorEditor}
            onPlayCustomPosition={handlePlayCustomPosition}
            onSavePreset={handleSavePreset}
            onLoadPreset={handleLoadPreset}
            onDeletePreset={handleDeletePreset}
          />
        </div>
      </main>

      {/* Post-Match Stockfish 19 Game Review Dashboard */}
      <GameReviewModal
        open={reviewOpen}
        analyzing={reviewAnalyzing}
        progress={reviewProgress}
        report={reviewReport}
        selectedPly={viewPly}
        onSelectPly={(ply) => setViewPly(ply)}
        onClose={() => {
          setReviewOpen(false);
          setViewPly(null);
        }}
      />
    </div>
  );
}
