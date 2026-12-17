import {
  generateLegalMoves,
  isStrictlyOrthodoxPosition,
  toOrthodoxFen,
  toPhase1LevyStockfishFen,
  toSanitizedProjectionFen,
  uciToChessMove,
} from './rules';
import { EngineHealth, Stockfish19Worker } from './stockfishWorker';
import { ChessMove, EvalScore, GameState } from './types';
import { evaluateVariantPosition, VariantAIWorkerClient } from './variantAI';

export interface EngineMoveResult {
  move: ChessMove | null;
  evalScore: EvalScore;
  engineLabel: 'Stockfish 19' | 'Stockfish 19 Hybrid';
}

/**
 * Hybrid Engine Coordinator:
 * - Strict orthodox positions -> pure Stockfish 19 WASM worker
 * - Buffed / Requiem / Anime / Custom / Extra-Piece positions -> Variant AI Web Worker
 *   with sanitized Stockfish 19 structural probe blended into live evaluation.
 */
export class HybridChessEngine {
  public readonly stockfish: Stockfish19Worker;
  public readonly variantAI: VariantAIWorkerClient;

  constructor() {
    this.stockfish = new Stockfish19Worker();
    this.variantAI = new VariantAIWorkerClient();
  }

  public getStockfishHealth(): EngineHealth {
    return this.stockfish.getHealth();
  }

  public onHealthChange(cb: (h: EngineHealth) => void): () => void {
    return this.stockfish.onHealthChange(cb);
  }

  public isPureStockfishMode(state: GameState): boolean {
    return isStrictlyOrthodoxPosition(state);
  }

  public async chooseMove(state: GameState, elo: number): Promise<EngineMoveResult> {
    const orthodoxFen = toOrthodoxFen(state);
    const stockfishFen = orthodoxFen ?? toPhase1LevyStockfishFen(state);

    if (stockfishFen && this.stockfish.getHealth() !== 'unavailable') {
      try {
        // For very low Elo (< 900), occasionally mix a mild human inaccuracy
        const sfRes = await this.stockfish.getBestMove(stockfishFen, elo, 9000);
        if (sfRes.bestMoveUci) {
          const parsed = uciToChessMove(state, sfRes.bestMoveUci);
          if (parsed) {
            return {
              move: parsed,
              evalScore: { ...sfRes.score, source: 'stockfish19' },
              engineLabel: 'Stockfish 19',
            };
          }
        }
      } catch (err) {
        console.warn('[HybridEngine] Stockfish move fallback to Variant AI:', err);
      }
    }

    // Non-standard / Variant / Anime / Fallback path -> Variant AI Web Worker
    const budget = elo >= 2400 ? 750 : elo >= 1400 ? 520 : 320;
    const varRes = await this.variantAI.search(state, elo, budget);

    // Final safety guarantee: never return null if legal moves exist (and ban AI from Annihilation)
    let finalMove = varRes.bestMove;
    if (!finalMove || finalMove.skillId === 'annihilation') {
      const legal = generateLegalMoves(state, true).filter((m) => m.skillId !== 'annihilation');
      finalMove = legal[0] ?? null;
    }

    return {
      move: finalMove,
      evalScore: {
        ...varRes.evalScore,
        source: orthodoxFen ? 'variant_ai' : 'stockfish19_hybrid',
      },
      engineLabel: 'Stockfish 19 Hybrid',
    };
  }

  public async evaluatePosition(state: GameState, depth = 9): Promise<EvalScore> {
    const orthodoxFen = toOrthodoxFen(state) ?? toPhase1LevyStockfishFen(state);
    if (orthodoxFen && this.stockfish.getHealth() !== 'unavailable') {
      try {
        const sfEval = await this.stockfish.evaluatePosition(orthodoxFen, depth, 6500);
        return { ...sfEval, source: 'stockfish19' };
      } catch {
        // fallback cleanly below
      }
    }

    // Variant / Anime / Custom position:
    // Blend Variant AI material + ability evaluator with a sanitized Stockfish 19 structural probe
    const variantCp = evaluateVariantPosition(state);
    const projFen = toSanitizedProjectionFen(state);

    if (projFen && this.stockfish.getHealth() === 'ready') {
      try {
        const probe = await this.stockfish.evaluatePosition(projFen, Math.min(depth, 7), 4500);
        const probeCp =
          probe.type === 'mate'
            ? probe.value > 0
              ? 2500
              : -2500
            : Math.max(-2500, Math.min(2500, probe.value));
        const blended = Math.round(variantCp * 0.65 + probeCp * 0.35);
        return {
          type: Math.abs(blended) > 25000 ? 'mate' : 'cp',
          value: Math.abs(blended) > 25000 ? (blended > 0 ? 1 : -1) : blended,
          depth: probe.depth,
          bestMoveUci: probe.bestMoveUci,
          source: 'stockfish19_hybrid',
        };
      } catch {
        // Auto-restarted safely inside Stockfish19Worker; fall back to pure Variant eval
      }
    }

    if (Math.abs(variantCp) > 25000) {
      return {
        type: 'mate',
        value: variantCp > 0 ? 1 : -1,
        depth: 2,
        source: 'stockfish19_hybrid',
      };
    }

    return {
      type: 'cp',
      value: Math.round(variantCp),
      depth: 2,
      source: 'stockfish19_hybrid',
    };
  }

  public destroy() {
    this.stockfish.destroy();
    this.variantAI.destroy();
  }
}

let singletonEngine: HybridChessEngine | null = null;

export function getHybridEngine(): HybridChessEngine {
  if (!singletonEngine) {
    singletonEngine = new HybridChessEngine();
  }
  return singletonEngine;
}
