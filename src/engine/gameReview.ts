import { HybridChessEngine } from './hybridEngine';
import {
  AnalyzedMove,
  EvalScore,
  GameReviewReport,
  HistorySnapshot,
  MoveClassification,
} from './types';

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

export function classifyMove(
  cpLoss: number,
  playedUci: string | undefined,
  bestMoveUci: string | undefined,
  isSkillOrSacrifice: boolean,
  evalBeforeForMover: number,
  evalAfterForMover: number
): MoveClassification {
  // Exact engine best move or strong tactical skill find
  if (isSkillOrSacrifice && cpLoss <= 12 && evalAfterForMover >= evalBeforeForMover - 10 && evalAfterForMover >= 50) {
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
  // Chess.com-style estimated performance rating from accuracy %
  const baseFromAcc = 350 + Math.pow(accuracy / 100, 1.85) * 2450;
  const anchor = Math.max(600, Math.min(2800, opponentElo));
  const blended = baseFromAcc * 0.78 + anchor * 0.22;
  return Math.max(400, Math.min(2950, Math.round(blended / 25) * 25));
}

function emptyCounts(): Record<MoveClassification, number> {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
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

    const cpBeforeMover =
      snap.mover === 'w' ? scoreToNumericCp(evalBefore) : -scoreToNumericCp(evalBefore);
    const cpAfterMover =
      snap.mover === 'w' ? scoreToNumericCp(evalAfter) : -scoreToNumericCp(evalAfter);

    const cpLoss = Math.max(0, cpBeforeMover - cpAfterMover);
    const isSpecialTactic = Boolean(snap.move.skillId || snap.capturedPieces.length >= 2);
    const classification = classifyMove(
      cpLoss,
      snap.uci,
      evalBefore.bestMoveUci,
      isSpecialTactic,
      cpBeforeMover,
      cpAfterMover
    );

    const moveAcc = computeMoveAccuracy(moverWinBefore, moverWinAfter);

    if (snap.mover === 'w') {
      whiteCounts[classification] += 1;
      whiteAccList.push(moveAcc);
    } else {
      blackCounts[classification] += 1;
      blackAccList.push(moveAcc);
    }

    moves.push({
      ply: snap.ply,
      moveNumber: Math.floor(i / 2) + 1,
      mover: snap.mover,
      san: snap.san,
      uci: snap.uci,
      evalBefore,
      evalAfter,
      bestMoveUci: evalBefore.bestMoveUci,
      cpLoss,
      classification,
    });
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
