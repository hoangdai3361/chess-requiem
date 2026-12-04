import { searchBestVariantMove } from './variantAI';
import { GameState } from './types';

self.onmessage = (e: MessageEvent<{ id: number; state: GameState; elo: number; timeBudgetMs: number }>) => {
  const { id, state, elo, timeBudgetMs } = e.data;
  try {
    const result = searchBestVariantMove(state, elo, timeBudgetMs);
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({
      id,
      error: err instanceof Error ? err.message : 'Variant AI worker error',
    });
  }
};
