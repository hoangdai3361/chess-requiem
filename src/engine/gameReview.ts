import { HybridChessEngine } from './hybridEngine';
import {
  algebraicToSquare,
  applyMove,
  generateLegalMoves,
  getPieceAt,
  getPieceById,
  getPieceDisplayName,
  isStrictlyOrthodoxPosition,
  SKILL_DEFINITIONS,
  squareToAlgebraic,
} from './rules';
import {
  AnalyzedMove,
  Color,
  EvalScore,
  GameReviewReport,
  GameState,
  HistorySnapshot,
  MoveClassification,
  Piece,
  PieceType,
  SquareArrowCoords,
} from './types';

export interface MoveClassificationMeta {
  label: string;
  symbol: string;
  color: string;
  bg: string;
  tintFrom: string;
  tintTo: string;
  ringColor: string;
  isKeyMoment: boolean;
  isError: boolean;
}

export const MOVE_CLASSIFICATION_META: Record<MoveClassification, MoveClassificationMeta> = {
  brilliant: {
    label: 'Brilliant',
    symbol: '!!',
    color: '#1baca6',
    bg: 'rgba(27, 172, 166, 0.2)',
    tintFrom: 'rgba(27, 172, 166, 0.24)',
    tintTo: 'rgba(27, 172, 166, 0.44)',
    ringColor: '#1baca6',
    isKeyMoment: true,
    isError: false,
  },
  great: {
    label: 'Great',
    symbol: '!',
    color: '#5c8bb0',
    bg: 'rgba(92, 139, 176, 0.2)',
    tintFrom: 'rgba(92, 139, 176, 0.22)',
    tintTo: 'rgba(92, 139, 176, 0.42)',
    ringColor: '#5c8bb0',
    isKeyMoment: true,
    isError: false,
  },
  best: {
    label: 'Best',
    symbol: '★',
    color: '#96bc4b',
    bg: 'rgba(150, 188, 75, 0.2)',
    tintFrom: 'rgba(150, 188, 75, 0.22)',
    tintTo: 'rgba(150, 188, 75, 0.4)',
    ringColor: '#96bc4b',
    isKeyMoment: false,
    isError: false,
  },
  excellent: {
    label: 'Excellent',
    symbol: '✓',
    color: '#96bc4b',
    bg: 'rgba(150, 188, 75, 0.16)',
    tintFrom: 'rgba(150, 188, 75, 0.18)',
    tintTo: 'rgba(150, 188, 75, 0.34)',
    ringColor: '#96bc4b',
    isKeyMoment: false,
    isError: false,
  },
  good: {
    label: 'Good',
    symbol: '✓',
    color: '#81b64c',
    bg: 'rgba(129, 182, 76, 0.14)',
    tintFrom: 'rgba(129, 182, 76, 0.16)',
    tintTo: 'rgba(129, 182, 76, 0.3)',
    ringColor: '#81b64c',
    isKeyMoment: false,
    isError: false,
  },
  book: {
    label: 'Book',
    symbol: 'B',
    color: '#a88865',
    bg: 'rgba(168, 136, 101, 0.2)',
    tintFrom: 'rgba(168, 136, 101, 0.2)',
    tintTo: 'rgba(168, 136, 101, 0.36)',
    ringColor: '#a88865',
    isKeyMoment: false,
    isError: false,
  },
  inaccuracy: {
    label: 'Inaccuracy',
    symbol: '?!',
    color: '#f7c631',
    bg: 'rgba(247, 198, 49, 0.2)',
    tintFrom: 'rgba(247, 198, 49, 0.22)',
    tintTo: 'rgba(247, 198, 49, 0.42)',
    ringColor: '#f7c631',
    isKeyMoment: false,
    isError: true,
  },
  mistake: {
    label: 'Mistake',
    symbol: '?',
    color: '#e68a2e',
    bg: 'rgba(230, 138, 46, 0.2)',
    tintFrom: 'rgba(230, 138, 46, 0.24)',
    tintTo: 'rgba(230, 138, 46, 0.44)',
    ringColor: '#e68a2e',
    isKeyMoment: true,
    isError: true,
  },
  miss: {
    label: 'Miss',
    symbol: '✕',
    color: '#ff7769',
    bg: 'rgba(255, 119, 105, 0.2)',
    tintFrom: 'rgba(255, 119, 105, 0.24)',
    tintTo: 'rgba(255, 119, 105, 0.44)',
    ringColor: '#ff7769',
    isKeyMoment: true,
    isError: true,
  },
  blunder: {
    label: 'Blunder',
    symbol: '??',
    color: '#ca3431',
    bg: 'rgba(202, 52, 49, 0.22)',
    tintFrom: 'rgba(202, 52, 49, 0.26)',
    tintTo: 'rgba(202, 52, 49, 0.48)',
    ringColor: '#ca3431',
    isKeyMoment: true,
    isError: true,
  },
};

export const MOVE_CLASSIFICATION_ORDER: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'miss',
  'blunder',
];

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const HERO_LABELS: Record<string, string> = {
  gojo: 'Gojo Satoru',
  sukuna: 'Ryomen Sukuna',
  saitama: 'Saitama',
  dio: 'DIO',
  jotaro: 'Jotaro Kujo',
  king_crimson: 'Diavolo',
  levy_gotham: 'Levy Gotham',
};

const COMMON_BOOK_UCIS = new Set([
  'e2e4', 'd2d4', 'c2c4', 'g1f3', 'b1c3', 'f1c4', 'f1b5', 'e1g1',
  'e7e5', 'c7c5', 'd7d5', 'e7e6', 'c7c6', 'g8f6', 'b8c6', 'd7d6', 'g7g6', 'f8e7', 'f8c5', 'e8g8',
  'd2d3', 'f2f4', 'b2b3', 'g2g3', 'f1g2', 'c1f4', 'c1g5', 'b8d7',
]);

/**
 * Converts White-perspective centipawns into White's win probability (0..100)
 * using the standard Chess.com / Lichess logistic curve.
 */
export function evalToWhiteWinProb(score: EvalScore): number {
  if (score.type === 'mate') {
    return score.value > 0 ? 100 : 0;
  }
  const clamped = Math.max(-1500, Math.min(1500, score.value));
  const win = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
  return Math.max(0, Math.min(100, win));
}

export function scoreToNumericCp(score: EvalScore): number {
  if (score.type === 'mate') {
    return score.value > 0 ? 1800 : -1800;
  }
  return Math.max(-1800, Math.min(1800, score.value));
}

export function formatEvalLabel(score: EvalScore): string {
  if (score.type === 'mate') {
    const sign = score.value > 0 ? '+' : '-';
    return `${sign}M${Math.abs(score.value)}`;
  }
  const pawns = score.value / 100;
  if (Math.abs(score.value) < 5) return '0.0';
  const absStr = Math.abs(pawns) >= 10 ? Math.abs(pawns).toFixed(0) : Math.abs(pawns).toFixed(1);
  return score.value > 0 ? `+${absStr}` : `-${absStr}`;
}

export function formatEvalDeltaLabel(evalBefore: EvalScore, evalAfter: EvalScore, mover: Color): string {
  const beforeMover = mover === 'w' ? scoreToNumericCp(evalBefore) : -scoreToNumericCp(evalBefore);
  const afterMover = mover === 'w' ? scoreToNumericCp(evalAfter) : -scoreToNumericCp(evalAfter);
  const diffPawns = (afterMover - beforeMover) / 100;
  if (Math.abs(diffPawns) < 0.05) return '0.0';
  return diffPawns > 0 ? `+${diffPawns.toFixed(1)}` : diffPawns.toFixed(1);
}

export interface ClassifyMoveOptions {
  isBookMove?: boolean;
  missedWin?: boolean;
  isCheckmate?: boolean;
}

export function classifyMove(
  cpLoss: number,
  playedUci: string | undefined,
  bestMoveUci: string | undefined,
  isSkillOrSacrifice: boolean,
  evalBeforeForMover: number,
  evalAfterForMover: number,
  options?: ClassifyMoveOptions
): MoveClassification {
  if (options?.isCheckmate) {
    return isSkillOrSacrifice ? 'brilliant' : 'best';
  }
  if (options?.isBookMove && cpLoss <= 22) {
    return 'book';
  }
  // Exact engine best move or strong tactical skill find
  if (
    isSkillOrSacrifice &&
    cpLoss <= 12 &&
    evalAfterForMover >= evalBeforeForMover - 10 &&
    evalAfterForMover >= 50
  ) {
    return 'brilliant';
  }
  if (playedUci && bestMoveUci && playedUci === bestMoveUci) {
    if (evalBeforeForMover < -50 && evalAfterForMover >= -30) {
      return 'great';
    }
    return 'best';
  }
  if (cpLoss <= 10) return 'best';
  if (cpLoss <= 25) return 'excellent';
  if (cpLoss <= 55) return 'good';
  if (cpLoss <= 115) return 'inaccuracy';

  // Missed decisive win / forced mate that allowed the opponent back into the game
  if (
    options?.missedWin ||
    (evalBeforeForMover >= 260 && evalAfterForMover <= 110 && evalAfterForMover >= -90 && cpLoss >= 150)
  ) {
    return 'miss';
  }

  if (cpLoss <= 225) return 'mistake';
  return 'blunder';
}

export function computeMoveAccuracy(winProbBeforeMover: number, winProbAfterMover: number): number {
  const loss = Math.max(0, winProbBeforeMover - winProbAfterMover);
  if (loss <= 0.5) return 100;
  const raw = 103.1668 * Math.exp(-0.04354 * loss) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

export function estimateGameRating(accuracy: number, opponentElo: number): number {
  const baseFromAcc = 350 + Math.pow(accuracy / 100, 1.85) * 2450;
  const anchor = Math.max(600, Math.min(2800, opponentElo));
  const blended = baseFromAcc * 0.78 + anchor * 0.22;
  return Math.max(400, Math.min(2950, Math.round(blended / 25) * 25));
}

export function parseUciCoords(uci: string | undefined): SquareArrowCoords | undefined {
  if (!uci || uci.length < 4) return undefined;
  const from = algebraicToSquare(uci.slice(0, 2));
  const to = algebraicToSquare(uci.slice(2, 4));
  if (!from || !to) return undefined;
  return { fromRow: from.row, fromCol: from.col, toRow: to.row, toCol: to.col };
}

/**
 * Resolves a UCI string (e.g. "c4f7") into human-readable SAN (e.g. "Bxf7+")
 * against the given board state without mutating state.
 */
export function resolveUciToSan(stateBefore: GameState, uci: string | undefined): string | undefined {
  const coords = parseUciCoords(uci);
  if (!coords) return undefined;
  const legal = generateLegalMoves(stateBefore, true);
  const promoChar = uci && uci.length >= 5 ? (uci[4].toLowerCase() as PieceType) : undefined;
  const match = legal.find(
    (m) =>
      !m.skillId &&
      m.fromRow === coords.fromRow &&
      m.fromCol === coords.fromCol &&
      m.toRow === coords.toRow &&
      m.toCol === coords.toCol &&
      (!promoChar || m.promotion === promoChar)
  );
  if (!match) return uci;
  try {
    return applyMove(stateBefore, match).san;
  } catch {
    return uci;
  }
}

/**
 * Detects whether the played move left a valuable friendly piece hanging or
 * created an immediate capture threat for the opponent.
 */
export function findTacticalThreatArrow(
  stateAfter: GameState,
  mover: Color,
  movedToRow: number,
  movedToCol: number
): (SquareArrowCoords & { targetName?: string }) | undefined {
  if (stateAfter.status !== 'playing' || stateAfter.turn === mover) return undefined;
  const opponentMoves = generateLegalMoves(stateAfter, false).filter((m) => !m.skillId);

  let bestThreat: { score: number; arrow: SquareArrowCoords & { targetName?: string } } | null = null;

  for (const oppMove of opponentMoves) {
    const victim = getPieceAt(stateAfter.pieces, oppMove.toRow, oppMove.toCol);
    if (!victim || victim.color !== mover) continue;
    const attacker = getPieceById(stateAfter.pieces, oppMove.pieceId);
    if (!attacker) continue;

    const victimVal = PIECE_VALUES[victim.type] + (victim.tier === 'anime' ? 350 : victim.tier === 'requiem' ? 180 : 0);
    const attackerVal = PIECE_VALUES[attacker.type];
    const isMovedPiece = victim.row === movedToRow && victim.col === movedToCol;

    // Prioritize hanging moved piece or high-value winning captures
    const score =
      victimVal - attackerVal * 0.45 + (isMovedPiece ? 220 : 0);

    if (victimVal >= 300 && (!bestThreat || score > bestThreat.score)) {
      bestThreat = {
        score,
        arrow: {
          fromRow: oppMove.fromRow,
          fromCol: oppMove.fromCol,
          toRow: oppMove.toRow,
          toCol: oppMove.toCol,
          targetName: getPieceDisplayName(victim),
        },
      };
    }
  }

  return bestThreat?.arrow;
}

function getVariantTag(snap: HistorySnapshot): string | undefined {
  const actor = getPieceById(snap.stateBefore.pieces, snap.move.pieceId);
  if (snap.move.skillId) {
    const skillDef = SKILL_DEFINITIONS[snap.move.skillId];
    const heroName = actor?.heroId ? HERO_LABELS[actor.heroId] ?? actor.heroId : undefined;
    if (heroName && skillDef) return `${heroName} · ${skillDef.name}`;
    if (actor && skillDef) return `${getPieceDisplayName(actor)} · ${skillDef.name}`;
    return skillDef?.name ?? snap.move.skillId;
  }
  if (snap.move.isKnightHop) return 'Buffed Queen · Knight Hop';
  if (snap.move.isKingDash) return 'Buffed King · Royal Dash';
  if (actor && actor.tier === 'requiem' && actor.type === 'n' && snap.capturedPieces.length > 1) {
    return 'Requiem Knight · Dimensional Shockwave';
  }
  if (actor && actor.tier === 'anime' && actor.heroId) {
    return `${HERO_LABELS[actor.heroId] ?? actor.heroId} · Anime Move`;
  }
  if (actor && (actor.tier === 'requiem' || actor.tier === 'buffed')) {
    const tierLabel = actor.tier === 'requiem' ? 'Requiem' : 'Buffed';
    if (snap.capturedPieces.length > 0 || snap.stateAfter.inCheck) {
      return `${tierLabel} ${getPieceDisplayName(actor)}`;
    }
  }
  return undefined;
}

export interface CoachFeedbackInput {
  snap: HistorySnapshot;
  classification: MoveClassification;
  evalBefore: EvalScore;
  evalAfter: EvalScore;
  cpLoss: number;
  bestMoveSan?: string;
  threatArrow?: SquareArrowCoords & { targetName?: string };
}

export interface CoachFeedbackOutput {
  isVariantSpecial: boolean;
  variantTag?: string;
  coachHeadline: string;
  coachExplanation: string;
  coachTip?: string;
}

/**
 * Generates deterministic, position-aware Chess.com-style Coach explanations
 * for both orthodox moves and Anime / Buffed / Requiem variant skills.
 */
export function generateCoachFeedback(input: CoachFeedbackInput): CoachFeedbackOutput {
  const { snap, classification, evalBefore, evalAfter, cpLoss, bestMoveSan, threatArrow } = input;
  const meta = MOVE_CLASSIFICATION_META[classification];
  const beforeLbl = formatEvalLabel(evalBefore);
  const afterLbl = formatEvalLabel(evalAfter);
  const variantTag = getVariantTag(snap);
  const isVariantSpecial = Boolean(
    snap.move.skillId ||
      snap.move.isKnightHop ||
      snap.move.isKingDash ||
      (variantTag && variantTag.includes('Shockwave'))
  );

  const san = snap.san;
  const isMate = snap.stateAfter.status === 'checkmate' || snap.stateAfter.status === 'king_captured';
  const isCheck = Boolean(snap.stateAfter.inCheck && !isMate);
  const capCount = snap.capturedPieces.length;
  const bestHint =
    bestMoveSan && bestMoveSan !== san ? `${bestMoveSan} was stronger.` : undefined;

  // 1. Checkmate / King Eliminated
  if (isMate) {
    if (snap.move.skillId) {
      const skillName = SKILL_DEFINITIONS[snap.move.skillId]?.name ?? san;
      return {
        isVariantSpecial: true,
        variantTag,
        coachHeadline: `${skillName} ends the match!`,
        coachExplanation: `${variantTag ?? skillName} sealed the victory immediately—decisive finish!`,
      };
    }
    return {
      isVariantSpecial,
      variantTag,
      coachHeadline: `${san} is checkmate!`,
      coachExplanation: `${san} is checkmate—clean finish!`,
    };
  }

  // 2. Active Character Skill / Special Variant Effect Commentary
  if (snap.move.skillId) {
    const skillDef = SKILL_DEFINITIONS[snap.move.skillId];
    const skillName = skillDef?.name ?? san;
    const actor = getPieceById(snap.stateBefore.pieces, snap.move.pieceId);
    const actorLabel = actor?.heroId ? HERO_LABELS[actor.heroId] ?? actor.heroId : actor ? getPieceDisplayName(actor) : 'Your piece';

    if (snap.move.skillId === 'za_warudo') {
      return {
        isVariantSpecial: true,
        variantTag,
        coachHeadline: `${skillName} — ${meta.label}`,
        coachExplanation: `${actorLabel} stopped time with ${skillName}, unlocking 2 consecutive extra turns to seize the initiative (${beforeLbl} → ${afterLbl}).`,
        coachTip: 'Use Time Stop turns to eliminate key defenders or set up an unstoppable attack.',
      };
    }

    if (snap.move.skillId === 'unlimited_void') {
      return {
        isVariantSpecial: true,
        variantTag,
        coachHeadline: `${skillName} — ${meta.label}`,
        coachExplanation: `${actorLabel} expanded ${skillName}, freezing the opponent for 3 consecutive turns while protecting enemy Rooks, Queens, and Kings (${beforeLbl} → ${afterLbl}).`,
        coachTip: 'Use the 3 frozen turns to capture unprotected minor pieces and pawns or claim key space.',
      };
    }

    if (snap.move.skillId === 'malevolent_shrine') {
      return {
        isVariantSpecial: true,
        variantTag,
        coachHeadline: `${skillName} — ${meta.label}`,
        coachExplanation: `${actorLabel} opened ${skillName}${capCount > 0 ? `, slicing through ${capCount} target${capCount > 1 ? 's' : ''}` : ''} and creating a 5×5 danger zone (${beforeLbl} → ${afterLbl}).`,
      };
    }

    if (capCount > 0) {
      const victims = snap.capturedPieces.map((p: Piece) => getPieceDisplayName(p)).slice(0, 3).join(', ');
      const impact =
        classification === 'brilliant' || classification === 'great' || classification === 'best'
          ? `Devastating timing—this swings the evaluation from ${beforeLbl} to ${afterLbl}.`
          : `It removed ${victims}, shifting the evaluation from ${beforeLbl} to ${afterLbl}.${bestHint ? ` ${bestHint}` : ''}`;
      return {
        isVariantSpecial: true,
        variantTag,
        coachHeadline: `${skillName} is ${meta.label}`,
        coachExplanation: `${actorLabel} unleashed ${skillName}, wiping out ${capCount} piece${capCount > 1 ? 's' : ''} (${victims}). ${impact}`,
      };
    }

    return {
      isVariantSpecial: true,
      variantTag,
      coachHeadline: `${skillName} is ${meta.label}`,
      coachExplanation: `${actorLabel} activated ${skillName} (${beforeLbl} → ${afterLbl}).${meta.isError && bestHint ? ` ${bestHint}` : ' Watch cooldown timing so your hero stays protected.'}`,
    };
  }

  // 3. Buffed / Requiem Special Movement Commentary
  if (isVariantSpecial && variantTag) {
    return {
      isVariantSpecial: true,
      variantTag,
      coachHeadline: `${san} is ${meta.label}`,
      coachExplanation: `${variantTag} in action! ${san}${capCount > 0 ? ` cleared ${capCount} piece${capCount > 1 ? 's' : ''}` : ''} and moved the evaluation from ${beforeLbl} to ${afterLbl}.${meta.isError && bestHint ? ` ${bestHint}` : ''}`,
    };
  }

  // 4. Standard Chess Moves — Position-Aware Commentary
  const headline = `${san} is ${classification === 'inaccuracy' ? 'an Inaccuracy' : classification === 'excellent' ? 'an Excellent move' : classification === 'book' ? 'a Book move' : `a ${meta.label}`}`;

  if (classification === 'book') {
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: `${san} is a Book move`,
      coachExplanation: `${san} follows solid opening principles, developing cleanly and contesting the center (${afterLbl}).`,
    };
  }

  if (classification === 'brilliant') {
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: `${san} is Brilliant!!`,
      coachExplanation: `Incredible find! ${san} delivers a decisive tactical blow, driving the evaluation from ${beforeLbl} to ${afterLbl}.`,
    };
  }

  if (classification === 'great') {
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: `${san} is a Great move!`,
      coachExplanation: `Clutch accuracy—${san} was the key move to stabilize and fight back from ${beforeLbl} to ${afterLbl}.`,
    };
  }

  if (classification === 'best') {
    if (snap.move.isCastle) {
      return {
        isVariantSpecial: false,
        variantTag,
        coachHeadline: `${san} is the Best move`,
        coachExplanation: `Smart castling! ${san} tucks your King to safety and activates your Rook (${afterLbl}).`,
      };
    }
    if (snap.move.promotion) {
      return {
        isVariantSpecial: false,
        variantTag,
        coachHeadline: `${san} is the Best move`,
        coachExplanation: `Clinical pawn promotion with ${san}, locking in a commanding ${afterLbl} evaluation.`,
      };
    }
    if (capCount > 0) {
      const capName = getPieceDisplayName(snap.capturedPieces[0]);
      return {
        isVariantSpecial: false,
        variantTag,
        coachHeadline: `${san} is the Best move`,
        coachExplanation: `${san} cleanly captures the ${capName}${isCheck ? ' with check' : ''}—the engine's top choice (${afterLbl}).`,
      };
    }
    if (isCheck) {
      return {
        isVariantSpecial: false,
        variantTag,
        coachHeadline: `${san} is the Best move`,
        coachExplanation: `Sharp check! ${san} keeps the opponent on the back foot and maintains ${afterLbl}.`,
      };
    }
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: `${san} is the Best move`,
      coachExplanation: `${san} is the strongest move in the position, keeping your evaluation at ${afterLbl}.`,
    };
  }

  if (classification === 'excellent' || classification === 'good') {
    const tone =
      classification === 'excellent'
        ? `${san} is a very strong choice (${beforeLbl} → ${afterLbl}).`
        : `${san} is a playable move (${beforeLbl} → ${afterLbl}).`;
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: headline,
      coachExplanation: `${tone}${bestHint && cpLoss > 18 ? ` ${bestHint}` : ''}`,
    };
  }

  // Error tiers: Inaccuracy, Mistake, Miss, Blunder
  const missedMate =
    evalBefore.type === 'mate' &&
    ((snap.mover === 'w' && evalBefore.value > 0) || (snap.mover === 'b' && evalBefore.value < 0)) &&
    evalAfter.type !== 'mate';

  if (missedMate) {
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: `${san} is a ${meta.label}`,
      coachExplanation: `${san} missed a forced checkmate sequence (${beforeLbl} → ${afterLbl}).${bestHint ? ` ${bestHint}` : ''}`,
      coachTip: 'Click Show Best or Retry to find the winning finish.',
    };
  }

  if (classification === 'miss') {
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: `${san} is a Miss`,
      coachExplanation: `You had a winning chance here, but ${san} lets the advantage slip from ${beforeLbl} to ${afterLbl}.${bestHint ? ` ${bestHint}` : ''}`,
      coachTip: 'Try Retry to spot the tactic you missed.',
    };
  }

  if (threatArrow && (classification === 'blunder' || classification === 'mistake')) {
    const sq = squareToAlgebraic(threatArrow.toRow, threatArrow.toCol);
    const threatText = `It leaves your ${threatArrow.targetName ?? 'piece'} on ${sq} vulnerable to capture, swinging the eval from ${beforeLbl} to ${afterLbl}.`;
    return {
      isVariantSpecial: false,
      variantTag,
      coachHeadline: headline,
      coachExplanation: `${san} is a ${meta.label}. ${threatText}${bestHint ? ` ${bestHint}` : ''}`,
      coachTip: 'Red arrow shows the opponent threat; green arrow shows the stronger move.',
    };
  }

  return {
    isVariantSpecial: false,
    variantTag,
    coachHeadline: headline,
    coachExplanation: `${san} is ${classification === 'inaccuracy' ? 'an Inaccuracy' : `a ${meta.label}`}. It shifts the evaluation from ${beforeLbl} to ${afterLbl}.${bestHint ? ` ${bestHint}` : ''}`,
    coachTip: 'Use Retry to test a stronger idea directly on the board.',
  };
}

function emptyCounts(): Record<MoveClassification, number> {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    book: 0,
    inaccuracy: 0,
    mistake: 0,
    miss: 0,
    blunder: 0,
  };
}

export function buildAnalyzedMove(
  snap: HistorySnapshot,
  index: number,
  evalBefore: EvalScore,
  evalAfter: EvalScore
): AnalyzedMove {
  const cpBeforeMover =
    snap.mover === 'w' ? scoreToNumericCp(evalBefore) : -scoreToNumericCp(evalBefore);
  const cpAfterMover =
    snap.mover === 'w' ? scoreToNumericCp(evalAfter) : -scoreToNumericCp(evalAfter);

  const cpLoss = Math.max(0, cpBeforeMover - cpAfterMover);
  const isSpecialTactic = Boolean(snap.move.skillId || snap.capturedPieces.length >= 2);
  const isMate =
    snap.stateAfter.status === 'checkmate' || snap.stateAfter.status === 'king_captured';

  const isBookMove =
    snap.ply <= 6 &&
    !snap.move.skillId &&
    Boolean(snap.uci && COMMON_BOOK_UCIS.has(snap.uci)) &&
    isStrictlyOrthodoxPosition(snap.stateBefore);

  const missedMate =
    evalBefore.type === 'mate' &&
    ((snap.mover === 'w' && evalBefore.value > 0) || (snap.mover === 'b' && evalBefore.value < 0)) &&
    evalAfter.type !== 'mate';

  const classification = classifyMove(
    cpLoss,
    snap.uci,
    evalBefore.bestMoveUci,
    isSpecialTactic,
    cpBeforeMover,
    cpAfterMover,
    {
      isBookMove,
      missedWin: missedMate,
      isCheckmate: isMate,
    }
  );

  const bestMoveCoords = parseUciCoords(evalBefore.bestMoveUci);
  const bestMoveSan = resolveUciToSan(snap.stateBefore, evalBefore.bestMoveUci);
  const threatArrow =
    classification === 'blunder' || classification === 'mistake'
      ? findTacticalThreatArrow(snap.stateAfter, snap.mover, snap.move.toRow, snap.move.toCol)
      : undefined;

  const feedback = generateCoachFeedback({
    snap,
    classification,
    evalBefore,
    evalAfter,
    cpLoss,
    bestMoveSan,
    threatArrow,
  });

  const meta = MOVE_CLASSIFICATION_META[classification];

  return {
    ply: snap.ply,
    moveNumber: snap.stateBefore.fullmoveNumber,
    mover: snap.mover,
    san: snap.san,
    uci: snap.uci,
    fromRow: snap.move.fromRow,
    fromCol: snap.move.fromCol,
    toRow: snap.move.toRow,
    toCol: snap.move.toCol,
    evalBefore,
    evalAfter,
    evalBeforeLabel: formatEvalLabel(evalBefore),
    evalAfterLabel: formatEvalLabel(evalAfter),
    evalDeltaLabel: formatEvalDeltaLabel(evalBefore, evalAfter, snap.mover),
    bestMoveUci: evalBefore.bestMoveUci,
    bestMoveSan,
    bestMoveCoords,
    threatArrow,
    cpLoss,
    classification,
    isKeyMoment: meta.isKeyMoment,
    isVariantSpecial: feedback.isVariantSpecial,
    variantTag: feedback.variantTag,
    coachHeadline: feedback.coachHeadline,
    coachExplanation: feedback.coachExplanation,
    coachTip: feedback.coachTip,
  };
}

export async function runGameReview(
  history: HistorySnapshot[],
  engine: HybridChessEngine,
  opponentElo: number,
  onProgress?: (completed: number, total: number) => void
): Promise<GameReviewReport> {
  if (history.length === 0) {
    return {
      whiteAccuracy: 100,
      blackAccuracy: 100,
      whiteEstimatedElo: estimateGameRating(100, opponentElo),
      blackEstimatedElo: estimateGameRating(100, opponentElo),
      whiteCounts: emptyCounts(),
      blackCounts: emptyCounts(),
      moves: [],
    };
  }

  const totalPositions = history.length + 1;
  const evals: EvalScore[] = [];

  // Evaluate starting position (index 0) and every post-move position (1..N)
  const startEval = await engine.evaluatePosition(history[0].stateBefore, 9);
  evals.push(startEval);
  onProgress?.(1, totalPositions);

  for (let i = 0; i < history.length; i++) {
    const snap = history[i];
    const ev = await engine.evaluatePosition(snap.stateAfter, 9);
    evals.push(ev);
    onProgress?.(i + 2, totalPositions);
  }

  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();
  const whiteAccList: number[] = [];
  const blackAccList: number[] = [];
  const moves: AnalyzedMove[] = [];

  for (let i = 0; i < history.length; i++) {
    const snap = history[i];
    const evalBefore = evals[i];
    const evalAfter = evals[i + 1];

    const whiteWinBefore = evalToWhiteWinProb(evalBefore);
    const whiteWinAfter = evalToWhiteWinProb(evalAfter);
    const moverWinBefore = snap.mover === 'w' ? whiteWinBefore : 100 - whiteWinBefore;
    const moverWinAfter = snap.mover === 'w' ? whiteWinAfter : 100 - whiteWinAfter;

    const analyzed = buildAnalyzedMove(snap, i, evalBefore, evalAfter);
    const moveAcc = computeMoveAccuracy(moverWinBefore, moverWinAfter);

    if (snap.mover === 'w') {
      whiteCounts[analyzed.classification] += 1;
      whiteAccList.push(moveAcc);
    } else {
      blackCounts[analyzed.classification] += 1;
      blackAccList.push(moveAcc);
    }

    moves.push(analyzed);
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 100 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

  const whiteAccuracy = avg(whiteAccList);
  const blackAccuracy = avg(blackAccList);

  return {
    whiteAccuracy,
    blackAccuracy,
    whiteEstimatedElo: estimateGameRating(whiteAccuracy, opponentElo),
    blackEstimatedElo: estimateGameRating(blackAccuracy, opponentElo),
    whiteCounts,
    blackCounts,
    moves,
  };
}
