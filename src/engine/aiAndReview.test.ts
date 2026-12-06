import test from 'node:test';
import assert from 'node:assert/strict';
import { applyMove, createModeState, getHollowPurpleRay, getPieceAt } from './rules';
import { evaluateVariantPosition, searchBestVariantMove } from './variantAI';
import {
  buildAnalyzedMove,
  classifyMove,
  computeMoveAccuracy,
  estimateGameRating,
  evalToWhiteWinProb,
  MOVE_CLASSIFICATION_META,
  MOVE_CLASSIFICATION_ORDER,
} from './gameReview';
import {
  formatCoachTextForSpeech,
  getDeliveryProfile,
  scoreEnglishVoice,
} from '../audio/coachVoice';
import { EvalScore, HistorySnapshot } from './types';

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
  assert.equal(classifyMove(8, 'e2e4', 'd2d4', false, 20, 12, { isBookMove: true }), 'book');
  assert.equal(classifyMove(280, 'a2a3', 'd1h5', false, 340, 60), 'miss');

  for (const cls of MOVE_CLASSIFICATION_ORDER) {
    assert.ok(MOVE_CLASSIFICATION_META[cls].label.length > 0);
    assert.ok(MOVE_CLASSIFICATION_META[cls].color.startsWith('#'));
  }

  const highElo = estimateGameRating(96, 2000);
  const lowElo = estimateGameRating(45, 800);
  assert.ok(highElo > lowElo + 800);
});

test('Coach review generates accurate metadata and explanations for standard moves and Anime skills', () => {
  // 1. Standard opening book move (1. e4)
  const classicStart = createModeState('classic');
  const e2Pawn = getPieceAt(classicStart.pieces, 6, 4);
  assert.ok(e2Pawn);
  const e4Move = { pieceId: e2Pawn.id, fromRow: 6, fromCol: 4, toRow: 4, toCol: 4 };
  const e4Res = applyMove(classicStart, e4Move);
  const e4Snap: HistorySnapshot = {
    ply: 1,
    san: e4Res.san,
    uci: e4Res.uci,
    mover: 'w',
    move: e4Move,
    stateBefore: classicStart,
    stateAfter: e4Res.state,
    capturedPieces: e4Res.capturedPieces,
  };
  const evalStart: EvalScore = { type: 'cp', value: 25, depth: 10, bestMoveUci: 'e2e4', source: 'stockfish19' };
  const evalAfterE4: EvalScore = { type: 'cp', value: 22, depth: 10, bestMoveUci: 'e7e5', source: 'stockfish19' };
  const analyzedE4 = buildAnalyzedMove(e4Snap, 0, evalStart, evalAfterE4);

  assert.equal(analyzedE4.classification, 'book');
  assert.equal(analyzedE4.toRow, 4);
  assert.equal(analyzedE4.toCol, 4);
  assert.ok(analyzedE4.coachExplanation.includes('e4'));
  assert.equal(analyzedE4.isVariantSpecial, false);

  // 2. Standard tactical blunder hanging the Queen (1. e4 d5 2. Qg4?? hangs Q to Bxg4!)
  const d7Pawn = getPieceAt(e4Res.state.pieces, 1, 3)!;
  const d5Res = applyMove(e4Res.state, { pieceId: d7Pawn.id, fromRow: 1, fromCol: 3, toRow: 3, toCol: 3 });
  const wQueen = getPieceAt(d5Res.state.pieces, 7, 3)!;
  const qg4Move = { pieceId: wQueen.id, fromRow: 7, fromCol: 3, toRow: 4, toCol: 6 }; // Qg4?? (hanging to c8 bishop!)
  const qg4Res = applyMove(d5Res.state, qg4Move);
  const blunderSnap: HistorySnapshot = {
    ply: 3,
    san: qg4Res.san,
    uci: qg4Res.uci,
    mover: 'w',
    move: qg4Move,
    stateBefore: d5Res.state,
    stateAfter: qg4Res.state,
    capturedPieces: qg4Res.capturedPieces,
  };
  const analyzedBlunder = buildAnalyzedMove(
    blunderSnap,
    2,
    { type: 'cp', value: 65, depth: 10, bestMoveUci: 'e4d5', source: 'stockfish19' },
    { type: 'cp', value: -820, depth: 10, bestMoveUci: 'c8g4', source: 'stockfish19' }
  );
  assert.equal(analyzedBlunder.classification, 'blunder');
  assert.equal(analyzedBlunder.isKeyMoment, true);
  assert.equal(analyzedBlunder.bestMoveSan, 'exd5');
  assert.ok(analyzedBlunder.bestMoveCoords, 'Blunder should include engine best move arrow coords');
  assert.ok(analyzedBlunder.threatArrow, 'Hanging Queen blunder should include a red threat arrow');
  assert.equal(analyzedBlunder.threatArrow?.fromRow, 0);
  assert.equal(analyzedBlunder.threatArrow?.fromCol, 2);
  assert.equal(analyzedBlunder.threatArrow?.toRow, 4);
  assert.equal(analyzedBlunder.threatArrow?.toCol, 6);
  assert.ok(analyzedBlunder.coachExplanation.includes('exd5'), 'Coach should recommend exd5 in SAN');

  // 3. Anime Hero active skill (Gojo Hollow Purple)
  const animeStart = createModeState('anime_squad');
  const gojo = getPieceAt(animeStart.pieces, 7, 3);
  assert.ok(gojo && gojo.heroId === 'gojo');
  const ray = getHollowPurpleRay(gojo.row, gojo.col, -1, 0);
  const hpMove = {
    pieceId: gojo.id,
    fromRow: gojo.row,
    fromCol: gojo.col,
    toRow: ray[ray.length - 1].row,
    toCol: ray[ray.length - 1].col,
    skillId: 'hollow_purple' as const,
    skillDirection: { dr: -1, dc: 0 },
  };
  const hpRes = applyMove(animeStart, hpMove);
  const hpSnap: HistorySnapshot = {
    ply: 1,
    san: hpRes.san,
    uci: hpRes.uci,
    mover: 'w',
    move: hpMove,
    stateBefore: animeStart,
    stateAfter: hpRes.state,
    capturedPieces: hpRes.capturedPieces,
  };
  const analyzedHp = buildAnalyzedMove(
    hpSnap,
    0,
    { type: 'cp', value: 40, depth: 8, source: 'variant_ai' },
    { type: 'cp', value: 980, depth: 8, source: 'variant_ai' }
  );
  assert.equal(analyzedHp.classification, 'brilliant');
  assert.equal(analyzedHp.isVariantSpecial, true);
  assert.ok(analyzedHp.variantTag?.includes('Gojo'));
  assert.ok(analyzedHp.variantTag?.includes('Hollow Purple'));
  assert.ok(analyzedHp.coachExplanation.includes('Hollow Purple'));

  // 4. Anime Hero Time Stop (DIO ZA WARUDO!)
  const dio = getPieceAt(animeStart.pieces, 7, 1);
  assert.ok(dio && dio.heroId === 'dio');
  const zwMove = {
    pieceId: dio.id,
    fromRow: dio.row,
    fromCol: dio.col,
    toRow: dio.row,
    toCol: dio.col,
    skillId: 'za_warudo' as const,
  };
  const zwRes = applyMove(animeStart, zwMove);
  const zwSnap: HistorySnapshot = {
    ply: 1,
    san: zwRes.san,
    uci: zwRes.uci,
    mover: 'w',
    move: zwMove,
    stateBefore: animeStart,
    stateAfter: zwRes.state,
    capturedPieces: zwRes.capturedPieces,
  };
  const analyzedZw = buildAnalyzedMove(
    zwSnap,
    0,
    { type: 'cp', value: 20, depth: 8, source: 'variant_ai' },
    { type: 'cp', value: 360, depth: 8, source: 'variant_ai' }
  );
  assert.equal(analyzedZw.isVariantSpecial, true);
  assert.ok(analyzedZw.variantTag?.includes('DIO'));
  assert.ok(analyzedZw.coachExplanation.includes('2 consecutive extra turns'));
});

test('Coach voiceover speech formatter converts chess notation, evals, badges, and DIO cleanly', () => {
  // Castling
  assert.equal(formatCoachTextForSpeech('O-O-O'), 'castles queenside');
  assert.equal(formatCoachTextForSpeech('O-O'), 'castles kingside');
  assert.equal(formatCoachTextForSpeech('O-O+'), 'castles kingside, check');

  // Piece captures, checks, checkmates, disambiguation, promotions
  assert.equal(formatCoachTextForSpeech('Nxf7+'), 'Knight takes f 7, check');
  assert.equal(formatCoachTextForSpeech('Qxh7#'), 'Queen takes h 7, checkmate');
  assert.equal(formatCoachTextForSpeech('e8=Q'), 'e 8 promotes to a Queen');
  assert.equal(formatCoachTextForSpeech('Bxc6'), 'Bishop takes c 6');
  assert.equal(formatCoachTextForSpeech('Rbd1'), 'b-file Rook to d 1');
  assert.equal(formatCoachTextForSpeech('exd5'), 'e takes d 5');

  // Evaluation notation
  assert.equal(
    formatCoachTextForSpeech('It swings from +2.4 to -1.5, missing M3.'),
    'It swings from plus 2 point 4 to minus 1 point 5, missing mate in 3.'
  );
  assert.equal(
    formatCoachTextForSpeech('Nc3 is a Mistake. It drops the advantage from +2.1 to -0.8; Bxf7+ was stronger.'),
    'Knight to c 3 is a Mistake. It drops the advantage from plus 2 point 1 to minus 0 point 8; Bishop takes f 7, check was stronger.'
  );

  // Character pronunciation & badge/emoji stripping
  const dioSpoken = formatCoachTextForSpeech('DIO stopped time with ZA WARUDO! ★ !! (Gojo, Sukuna, Saitama) ✕ ?!');
  assert.ok(dioSpoken.includes('Dio stopped time with Za Warudo!'));
  assert.ok(!dioSpoken.includes('DIO'));
  assert.ok(dioSpoken.includes('Gojo, Sukuna, Saitama'));
  assert.ok(!dioSpoken.includes('★') && !dioSpoken.includes('!!') && !dioSpoken.includes('?!') && !dioSpoken.includes('✕'));

  // Expressive delivery & smart English voice ranking
  const brilliantProfile = getDeliveryProfile('brilliant', 1.05);
  const blunderProfile = getDeliveryProfile('blunder', 1.05);
  assert.ok(brilliantProfile.rate > blunderProfile.rate);
  assert.ok(brilliantProfile.pitch > blunderProfile.pitch);

  const naturalScore = scoreEnglishVoice({
    name: 'Microsoft Aria Online (Natural) - English (United States)',
    lang: 'en-US',
    localService: false,
  });
  const googleUsScore = scoreEnglishVoice({
    name: 'Google US English',
    lang: 'en-US',
    localService: false,
  });
  const genericEnScore = scoreEnglishVoice({
    name: 'eSpeak English',
    lang: 'en-US',
    localService: true,
  });
  const nonEnglishScore = scoreEnglishVoice({
    name: 'Google Deutsch',
    lang: 'de-DE',
    localService: false,
  });
  assert.ok(naturalScore > googleUsScore);
  assert.ok(googleUsScore > genericEnScore);
  assert.equal(nonEnglishScore, -1);
});
