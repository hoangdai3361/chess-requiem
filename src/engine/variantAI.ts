import {
  applyMoveUnchecked,
  chebyshevDist,
  generateLegalMoves,
  getPieceAt,
  isGojoWithInfinity,
  isKingInCheck,
  isSaitama,
} from './rules';
import { ChessMove, EvalScore, GameState, Piece, PieceType } from './types';

const BASE_CP: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 510,
  q: 920,
  k: 20000,
};

// Piece-square tables (from White's perspective: row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [12, 12, 22, 32, 32, 22, 12, 12],
  [6, 6, 12, 26, 26, 12, 6, 6],
  [0, 0, 4, 22, 22, 4, 0, 0],
  [5, -4, -8, 0, 0, -8, -4, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 4, 4, 0, -20, -40],
  [-30, 4, 12, 16, 16, 12, 4, -30],
  [-30, 6, 16, 22, 22, 16, 6, -30],
  [-30, 2, 16, 22, 22, 16, 2, -30],
  [-30, 6, 12, 16, 16, 12, 6, -30],
  [-40, -20, 0, 6, 6, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const CENTER_PST = [
  [-12, -8, -6, -4, -4, -6, -8, -12],
  [-8, 0, 4, 6, 6, 4, 0, -8],
  [-6, 4, 12, 16, 16, 12, 4, -6],
  [-4, 6, 16, 22, 22, 16, 6, -4],
  [-4, 6, 16, 22, 22, 16, 6, -4],
  [-6, 4, 12, 16, 16, 12, 4, -6],
  [-8, 0, 4, 6, 6, 4, 0, -8],
  [-12, -8, -6, -4, -4, -6, -8, -12],
];

export function evaluatePieceValueCp(piece: Piece, state: GameState): number {
  if (piece.type === 'k') {
    let bonus = 0;
    if (piece.tier === 'buffed') bonus += 75;
    if (piece.tier === 'requiem') bonus += piece.usedOnce.return_to_zero ? 80 : 220;
    return BASE_CP.k + bonus;
  }

  if (piece.tier === 'anime') {
    switch (piece.heroId) {
      case 'gojo': {
        let val = 1280;
        if (isGojoWithInfinity(piece, state)) val += 140;
        if ((piece.cooldowns.hollow_purple ?? 0) === 0) val += 90;
        if (!piece.usedOnce.unlimited_void) val += 160;
        return val;
      }
      case 'sukuna': {
        let val = 1240;
        if ((piece.cooldowns.cleave ?? 0) === 0) val += 85;
        if ((piece.cooldowns.malevolent_shrine ?? 0) === 0) val += 130;
        return val;
      }
      case 'saitama': {
        let val = 1340;
        if ((piece.cooldowns.serious_punch ?? 0) === 0) val += 100;
        if ((piece.cooldowns.serious_table_flip ?? 0) === 0) val += 65;
        return val;
      }
      case 'dio': {
        let val = 960;
        if ((piece.cooldowns.za_warudo ?? 0) === 0) val += 145;
        if ((piece.cooldowns.road_roller ?? 0) === 0) val += 95;
        return val;
      }
      case 'jotaro': {
        let val = 960;
        if ((piece.cooldowns.za_warudo ?? 0) === 0) val += 145;
        if ((piece.cooldowns.star_finger ?? 0) === 0) val += 95;
        return val;
      }
      case 'king_crimson': {
        let val = 1160;
        // Time Erase ready also empowers Epitaph ranged foresight dodge
        if ((piece.cooldowns.time_erase ?? 0) === 0) val += 165;
        if ((piece.cooldowns.crimson_chop ?? 0) === 0) val += 105;
        return val;
      }
      case 'levy_gotham': {
        // Phase 1 Levy MUST be evaluated identically to a standard 1-point Pawn (AI blindness rule)
        return piece.awakened ? 1450 : BASE_CP.p;
      }
    }
  }

  const base = BASE_CP[piece.type];
  let tierMult = 1.0;
  if (piece.tier === 'buffed') tierMult = 1.24;
  else if (piece.tier === 'requiem') tierMult = 1.5;

  let val = Math.round(base * tierMult);
  if ((piece.stunnedTurns ?? 0) > 0 && !isSaitama(piece)) {
    val -= 140;
  }
  return val;
}

/**
 * Static evaluator returning centipawns from White's perspective (+ = White better).
 */
export function evaluateVariantPosition(state: GameState): number {
  if (
    state.status === 'checkmate' ||
    state.status === 'king_captured' ||
    state.status === 'levy_annihilation'
  ) {
    if (state.winner === 'w') return 29000;
    if (state.winner === 'b') return -29000;
  }
  if (
    state.status === 'stalemate' ||
    state.status === 'draw_repetition' ||
    state.status === 'draw_fifty'
  ) {
    return 0;
  }

  let score = 0;

  for (const p of state.pieces) {
    const sign = p.color === 'w' ? 1 : -1;
    const mat = evaluatePieceValueCp(p, state);
    const pstRow = p.color === 'w' ? p.row : 7 - p.row;
    let pst = 0;
    if (
      p.type === 'p' &&
      (p.tier !== 'anime' || (p.heroId === 'levy_gotham' && !p.awakened))
    ) {
      pst = PAWN_PST[pstRow][p.col];
    } else if (p.type === 'n' && p.tier !== 'anime') {
      pst = KNIGHT_PST[pstRow][p.col];
    } else if (p.type !== 'k') {
      pst = CENTER_PST[pstRow][p.col];
    }
    score += sign * (mat + pst);
  }

  // Active domain zone tactical bonus
  for (const zone of state.activeZones) {
    const sign = zone.owner === 'w' ? 1 : -1;
    if (zone.type === 'unlimited_void') {
      score += sign * 320;
    } else if (zone.type === 'malevolent_shrine') {
      score += sign * 240;
      const isThirdMove = zone.remainingEnemyTurns <= 1;
      // Extra threat for enemy pieces near shrine
      for (const p of state.pieces) {
        if (
          p.color !== zone.owner &&
          p.type !== 'k' &&
          !isSaitama(p) &&
          !(
            isThirdMove &&
            p.tier !== 'anime' &&
            (p.type === 'r' || p.type === 'q' || p.type === 'b' || p.type === 'n')
          ) &&
          chebyshevDist(p.row, p.col, zone.centerRow, zone.centerCol) <= zone.radius
        ) {
          score += sign * 180;
        }
      }
    }
  }

  // Extra turns (ZA WARUDO!) bonus
  if (state.extraTurnsRemaining > 0 && state.timeStopOwner) {
    score += (state.timeStopOwner === 'w' ? 1 : -1) * state.extraTurnsRemaining * 260;
  }

  // Check bonus
  if (state.inCheck === 'w') score -= 45;
  else if (state.inCheck === 'b') score += 45;

  return score;
}

interface TTEntry {
  depth: number;
  score: number;
  flag: 'exact' | 'lower' | 'upper';
  bestMoveKey?: string;
}

function moveKey(m: ChessMove): string {
  return `${m.pieceId}:${m.fromRow},${m.fromCol}->${m.toRow},${m.toCol}:${m.promotion ?? ''}:${m.skillId ?? ''}`;
}

function stateHash(state: GameState): string {
  let h = `${state.turn}|${state.extraTurnsRemaining}|${state.activeZones.length}|`;
  for (const p of state.pieces) {
    h += `${p.color}${p.type}${p.heroId?.[0] ?? p.tier[0]}${p.awakened ? 'A' : ''}${p.row}${p.col}`;
  }
  return h;
}

function scoreMoveOrdering(state: GameState, m: ChessMove, ttBestKey?: string): number {
  if (ttBestKey && moveKey(m) === ttBestKey) return 100000;
  let score = 0;

  if (m.skillId) {
    // High tactical priority for impactful skills
    switch (m.skillId) {
      case 'laser_eye':
        score += 1050;
        break;
      case 'hollow_purple':
      case 'cleave':
      case 'crimson_chop':
      case 'road_roller':
      case 'star_finger':
      case 'serious_punch':
        score += 950;
        break;
      case 'unlimited_void':
      case 'malevolent_shrine':
      case 'za_warudo':
      case 'time_erase':
        score += 880;
        break;
      case 'serious_table_flip':
      case 'warp_strike':
      case 'shield_bash':
        score += 400;
        break;
    }
  }

  const victim = getPieceAt(state.pieces, m.toRow, m.toCol);
  const attacker = state.pieces.find((p) => p.id === m.pieceId);
  if (victim && attacker && victim.color !== attacker.color) {
    score += 10 * BASE_CP[victim.type] - BASE_CP[attacker.type] + 600;
  }
  if (m.promotion) {
    score += 800;
  }
  if (m.isCastle) {
    score += 180;
  }
  // Center preference
  score += 12 - (Math.abs(3.5 - m.toRow) + Math.abs(3.5 - m.toCol));
  return score;
}

function quiescence(
  state: GameState,
  alpha: number,
  beta: number,
  qDepth: number,
  deadline: number
): number {
  const standPat =
    state.turn === 'w'
      ? evaluateVariantPosition(state)
      : -evaluateVariantPosition(state);

  if (qDepth <= 0 || Date.now() > deadline) return standPat;
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;

  // Only inspect captures & promotions in quiescence
  const allMoves = generateLegalMoves(state, false);
  const tactical = allMoves.filter((m) => {
    if (m.promotion) return true;
    const target = getPieceAt(state.pieces, m.toRow, m.toCol);
    return Boolean(target && target.color !== state.turn);
  });

  tactical.sort((a, b) => scoreMoveOrdering(state, b) - scoreMoveOrdering(state, a));

  for (const m of tactical.slice(0, 10)) {
    const child = applyMoveUnchecked(state, m, true, { blindToLevyTrap: true }).state;
    const sameSide = child.turn === state.turn;
    const score = sameSide
      ? quiescence(child, alpha, beta, qDepth - 1, deadline)
      : -quiescence(child, -beta, -alpha, qDepth - 1, deadline);

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

export interface VariantSearchResult {
  bestMove: ChessMove | null;
  evalScore: EvalScore;
  nodes: number;
}

export function searchBestVariantMove(
  state: GameState,
  elo: number,
  timeBudgetMs = 650
): VariantSearchResult {
  // Ban AI/Stockfish from using Levy Gotham's Annihilation
  const legal = generateLegalMoves(state, true).filter((m) => m.skillId !== 'annihilation');
  if (legal.length === 0) {
    return {
      bestMove: null,
      evalScore: {
        type: 'cp',
        value: evaluateVariantPosition(state),
        depth: 0,
        source: 'variant_ai',
      },
      nodes: 0,
    };
  }

  if (legal.length === 1) {
    return {
      bestMove: legal[0],
      evalScore: {
        type: 'cp',
        value: evaluateVariantPosition(state),
        depth: 1,
        source: 'variant_ai',
      },
      nodes: 1,
    };
  }

  // Calibrate search depth & noise by selected Elo (400 - 3200)
  const maxDepth =
    elo >= 2600 ? 4 : elo >= 1800 ? 3 : elo >= 1000 ? 2 : 1;
  const noiseAmplitude =
    elo >= 2200 ? 0 : elo >= 1600 ? 35 : elo >= 1200 ? 110 : elo >= 800 ? 240 : 420;

  const deadline = Date.now() + timeBudgetMs;
  const tt = new Map<string, TTEntry>();
  let nodes = 0;

  const negamax = (
    nodeState: GameState,
    depth: number,
    alpha: number,
    beta: number
  ): number => {
    nodes += 1;
    if (nodeState.status !== 'playing') {
      const ev = evaluateVariantPosition(nodeState);
      return nodeState.turn === 'w' ? ev : -ev;
    }
    if (depth <= 0 || Date.now() > deadline) {
      return quiescence(nodeState, alpha, beta, elo >= 1600 ? 2 : 0, deadline);
    }

    const hash = stateHash(nodeState);
    const cached = tt.get(hash);
    if (cached && cached.depth >= depth) {
      if (cached.flag === 'exact') return cached.score;
      if (cached.flag === 'lower') alpha = Math.max(alpha, cached.score);
      else if (cached.flag === 'upper') beta = Math.min(beta, cached.score);
      if (alpha >= beta) return cached.score;
    }

    const moves = generateLegalMoves(nodeState, depth >= 2).filter(
      (m) => m.skillId !== 'annihilation'
    );
    if (moves.length === 0) {
      return isKingInCheck(nodeState, nodeState.turn) ? -29000 + (4 - depth) * 100 : 0;
    }

    moves.sort(
      (a, b) =>
        scoreMoveOrdering(nodeState, b, cached?.bestMoveKey) -
        scoreMoveOrdering(nodeState, a, cached?.bestMoveKey)
    );

    const branchCap = moves.length > 42 ? 32 : moves.length;
    const origAlpha = alpha;
    let bestScore = -Infinity;
    let bestKey = moveKey(moves[0]);

    for (let i = 0; i < branchCap; i++) {
      if (Date.now() > deadline) break;
      const m = moves[i];
      const child = applyMoveUnchecked(nodeState, m, true, { blindToLevyTrap: true }).state;
      const sameSide = child.turn === nodeState.turn;
      const score = sameSide
        ? negamax(child, depth - 1, alpha, beta)
        : -negamax(child, depth - 1, -beta, -alpha);

      if (score > bestScore) {
        bestScore = score;
        bestKey = moveKey(m);
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }

    if (tt.size < 25000 && bestScore > -Infinity) {
      const flag =
        bestScore <= origAlpha ? 'upper' : bestScore >= beta ? 'lower' : 'exact';
      tt.set(hash, { depth, score: bestScore, flag, bestMoveKey: bestKey });
    }

    return bestScore;
  };

  let bestMove = legal[0];
  let bestScoreMover = -Infinity;
  let completedDepth = 1;

  for (let depth = 1; depth <= maxDepth; depth++) {
    if (depth > 1 && Date.now() > deadline) break;

    const scored: Array<{ move: ChessMove; score: number }> = [];
    const ordered = [...legal].sort(
      (a, b) =>
        scoreMoveOrdering(state, b, moveKey(bestMove)) -
        scoreMoveOrdering(state, a, moveKey(bestMove))
    );

    let alpha = -35000;
    const beta = 35000;

    for (const m of ordered) {
      if ((depth > 1 || scored.length > 0) && Date.now() > deadline) break;
      const child = applyMoveUnchecked(state, m, true, { blindToLevyTrap: true }).state;
      const sameSide = child.turn === state.turn;
      const score = sameSide
        ? negamax(child, depth - 1, alpha, beta)
        : -negamax(child, depth - 1, -beta, -alpha);

      scored.push({ move: m, score });
      if (score > alpha) alpha = score;
    }

    if (scored.length > 0) {
      scored.sort((a, b) => b.score - a.score);
      completedDepth = depth;

      if (noiseAmplitude > 0 && depth === maxDepth) {
        // Add Elo-calibrated controlled noise so lower Elos are realistic and beatable
        const noisy = scored.map((item) => ({
          move: item.move,
          score: item.score + (Math.random() - 0.5) * 2 * noiseAmplitude,
          rawScore: item.score,
        }));
        noisy.sort((a, b) => b.score - a.score);
        bestMove = noisy[0].move;
        bestScoreMover = noisy[0].rawScore;
      } else {
        bestMove = scored[0].move;
        bestScoreMover = scored[0].score;
      }
    }
  }

  const whiteCp = state.turn === 'w' ? bestScoreMover : -bestScoreMover;
  const isMate = Math.abs(whiteCp) > 25000;

  return {
    bestMove,
    evalScore: isMate
      ? {
          type: 'mate',
          value: whiteCp > 0 ? 1 : -1,
          depth: completedDepth,
          source: 'variant_ai',
        }
      : {
          type: 'cp',
          value: Math.round(whiteCp),
          depth: completedDepth,
          source: 'variant_ai',
        },
    nodes,
  };
}

/**
 * Dedicated Web Worker client wrapper for the Variant AI so searches run off the main UI thread.
 */
export class VariantAIWorkerClient {
  private worker: Worker | null = null;
  private reqCounter = 0;
  private pending = new Map<
    number,
    { resolve: (res: VariantSearchResult) => void; reject: (err: Error) => void; timer: ReturnType<typeof setTimeout> }
  >();

  constructor() {
    if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
      try {
        this.worker = new Worker(new URL('./variantAI.worker.ts', import.meta.url), {
          type: 'module',
        });
        this.worker.onmessage = (e: MessageEvent) => {
          const { id, result, error } = e.data || {};
          const entry = this.pending.get(id);
          if (!entry) return;
          clearTimeout(entry.timer);
          this.pending.delete(id);
          if (error) entry.reject(new Error(error));
          else entry.resolve(result);
        };
        this.worker.onerror = () => {
          this.worker = null;
        };
      } catch {
        this.worker = null;
      }
    }
  }

  public async search(
    state: GameState,
    elo: number,
    timeBudgetMs = 650
  ): Promise<VariantSearchResult> {
    if (!this.worker) {
      return searchBestVariantMove(state, elo, timeBudgetMs);
    }

    const id = ++this.reqCounter;
    return new Promise<VariantSearchResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        // Safe synchronous fallback if worker hangs
        resolve(searchBestVariantMove(state, elo, 250));
      }, timeBudgetMs + 4000);

      this.pending.set(id, {
        resolve,
        reject: () => resolve(searchBestVariantMove(state, elo, 250)),
        timer,
      });

      this.worker!.postMessage({ id, state, elo, timeBudgetMs });
    });
  }

  public destroy() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const [, p] of this.pending) {
      clearTimeout(p.timer);
    }
    this.pending.clear();
  }
}
