import test from 'node:test';
import assert from 'node:assert/strict';
import { createModeState } from './rules';
import { evaluateVariantPosition, searchBestVariantMove } from './variantAI';
import { classifyMove, computeMoveAccuracy, estimateGameRating, evalToWhiteWinProb } from './gameReview';

test('Variant AI finds legal moves quickly in Anime Squad and 9 Extra Pieces modes', () => {
  const animeState = createModeState('anime_squad');
  const res1 = searchBestVariantMove(animeState, 1600, 180);
  assert.ok(res1.bestMove, 'Variant AI must return a legal move for Anime Squad');

  const nineExtra = createModeState('nine_extra');
  const evalVal = evaluateVariantPosition(nineExtra);
  assert.ok(evalVal < -1500, 'Black with 9 extra pieces should evaluate strongly negative for White');
  const res2 = searchBestVariantMove(nineExtra, 1200, 180);
  assert.ok(res2.bestMove, 'Variant AI must return a legal move for 9 Extra Pieces');
});

test('Game Review accuracy, win probability, and move classification math are bounded and monotonic', () => {
  const even = evalToWhiteWinProb({ type: 'cp', value: 0, depth: 10, source: 'stockfish19' });
  assert.ok(Math.abs(even - 50) < 0.1);

  const winning = evalToWhiteWinProb({ type: 'cp', value: 500, depth: 10, source: 'stockfish19' });
  assert.ok(winning > 80 && winning < 100);

  assert.equal(computeMoveAccuracy(50, 50), 100);
  assert.ok(computeMoveAccuracy(60, 40) < computeMoveAccuracy(60, 55));

  assert.equal(classifyMove(0, 'e2e4', 'e2e4', false, 20, 20), 'best');
  assert.equal(classifyMove(250, 'f2f3', 'e2e4', false, 20, -230), 'blunder');
  assert.equal(classifyMove(0, undefined, undefined, true, 50, 240), 'brilliant');

  const highElo = estimateGameRating(96, 2000);
  const lowElo = estimateGameRating(45, 800);
  assert.ok(highElo > lowElo + 800);
});
