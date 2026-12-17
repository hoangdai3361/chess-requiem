import test from 'node:test';
import assert from 'node:assert/strict';
import { getAnimeMoveVfxPlan, isInstantTeleportHero } from './animeMoveVfx';
import {
  applyMove,
  createGameStateFromPieces,
  createModeState,
  generateLegalMoves,
  getBlockedCaptureAt,
  getBlockedCapturesForPiece,
  getMatchMoveCount,
  getPieceAt,
  getPieceSkills,
  groupHistoryIntoMoveRows,
  isSkillAvailable,
  isStrictlyOrthodoxPosition,
  SKILL_DEFINITIONS,
  toOrthodoxFen,
  toPhase1LevyStockfishFen,
  toSanitizedProjectionFen,
} from './rules';
import { searchBestVariantMove } from './variantAI';
import { HistorySnapshot, Piece } from './types';

function mk(
  id: string,
  color: 'w' | 'b',
  type: Piece['type'],
  row: number,
  col: number,
  tier: Piece['tier'] = 'standard',
  heroId?: Piece['heroId']
): Piece {
  return {
    id,
    color,
    type,
    tier,
    heroId,
    row,
    col,
    hasMoved: false,
    cooldowns: {},
    usedOnce: {},
  };
}

test('Classic initial position generates 20 orthodox legal moves and valid FEN', () => {
  const state = createModeState('classic');
  assert.equal(isStrictlyOrthodoxPosition(state), true);
  assert.equal(
    toOrthodoxFen(state),
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  );
  const moves = generateLegalMoves(state, true);
  assert.equal(moves.length, 20);
});

test('Fool’s Mate triggers checkmate cleanly', () => {
  let state = createModeState('classic');
  const playUci = (fromR: number, fromC: number, toR: number, toC: number) => {
    const legal = generateLegalMoves(state, false);
    const m = legal.find(
      (x) => x.fromRow === fromR && x.fromCol === fromC && x.toRow === toR && x.toCol === toC
    );
    assert.ok(m, `Expected move ${fromR},${fromC} -> ${toR},${toC} to be legal`);
    state = applyMove(state, m).state;
  };
  playUci(6, 5, 5, 5); // f3
  playUci(1, 4, 3, 4); // e5
  playUci(6, 6, 4, 6); // g4
  playUci(0, 3, 4, 7); // Qh4#
  assert.equal(state.status, 'checkmate');
  assert.equal(state.winner, 'b');
});

test('Buffed Pawn can double-step from any rank and promotes 1 rank earlier', () => {
  const state = createGameStateFromPieces([
    mk('wk', 'w', 'k', 7, 4),
    mk('bk', 'b', 'k', 0, 4),
    mk('bp1', 'w', 'p', 3, 0, 'buffed'),
  ]);
  const moves = generateLegalMoves(state, false).filter((m) => m.pieceId === 'bp1');
  // From row 3: can move to row 2 (normal) and row 1 (double step + early promotion x4 choices!)
  const promoMoves = moves.filter((m) => m.toRow === 1 && m.promotion);
  assert.equal(promoMoves.length, 4);
});

test('Requiem Bishop phases through 1 blocking piece along diagonals', () => {
  const state = createGameStateFromPieces([
    mk('wk', 'w', 'k', 7, 4),
    mk('bk', 'b', 'k', 0, 7),
    mk('rb', 'w', 'b', 7, 0, 'requiem'),
    mk('blocker', 'w', 'p', 6, 1, 'standard'),
  ]);
  const moves = generateLegalMoves(state, false).filter((m) => m.pieceId === 'rb');
  assert.ok(moves.some((m) => m.toRow === 5 && m.toCol === 2), 'Requiem Bishop should pass through friendly pawn');
});

test('Gojo Infinity blocks distant rook capture but allows adjacent capture and Sukuna Cleave', () => {
  const state = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 0),
      mk('bk', 'b', 'k', 0, 7),
      mk('gojo', 'w', 'q', 4, 4, 'anime', 'gojo'),
      mk('brook', 'b', 'r', 4, 0, 'standard'), // 4 squares away -> blocked by Infinity
      mk('sukuna', 'b', 'q', 2, 4, 'anime', 'sukuna'), // 2 squares away -> Cleave bypasses Infinity
    ],
    'b'
  );
  const rookMoves = generateLegalMoves(state, false).filter((m) => m.pieceId === 'brook');
  assert.equal(
    rookMoves.some((m) => m.toRow === 4 && m.toCol === 4),
    false,
    'Distant rook must NOT capture Gojo through Infinity'
  );

  const skillMoves = generateLegalMoves(state, true).filter(
    (m) => m.pieceId === 'sukuna' && m.skillId === 'cleave'
  );
  assert.equal(skillMoves.length, 1, 'Sukuna Cleave must target Gojo within 2 squares');
  const afterCleave = applyMove(state, skillMoves[0]).state;
  assert.equal(getPieceAt(afterCleave.pieces, 4, 4), undefined, 'Cleave destroys Gojo');
});

test('Gojo Hollow Purple vaporizes enemy non-King pieces in a line while sparing Saitama', () => {
  const state = createGameStateFromPieces([
    mk('wk', 'w', 'k', 7, 0),
    mk('bk', 'b', 'k', 0, 7),
    mk('gojo', 'w', 'q', 4, 1, 'anime', 'gojo'),
    mk('er1', 'b', 'r', 4, 3, 'standard'),
    mk('saitama', 'b', 'q', 4, 5, 'anime', 'saitama'),
    mk('eq1', 'b', 'q', 4, 7, 'standard'),
  ]);
  const hpMove = generateLegalMoves(state, true).find(
    (m) => m.skillId === 'hollow_purple' && m.skillDirection?.dr === 0 && m.skillDirection?.dc === 1
  );
  assert.ok(hpMove);
  const res = applyMove(state, hpMove);
  assert.equal(getPieceAt(res.state.pieces, 4, 3), undefined, 'Rook vaporized');
  assert.equal(getPieceAt(res.state.pieces, 4, 7), undefined, 'Queen vaporized');
  assert.ok(getPieceAt(res.state.pieces, 4, 5), 'Saitama is immune to ranged skills');
});

test('DIO ZA WARUDO grants 2 consecutive turns cleanly', () => {
  const state = createGameStateFromPieces([
    mk('wk', 'w', 'k', 7, 4),
    mk('bk', 'b', 'k', 0, 4),
    mk('dio', 'w', 'b', 5, 3, 'anime', 'dio'),
  ]);
  const zw = generateLegalMoves(state, true).find((m) => m.skillId === 'za_warudo');
  assert.ok(zw);
  const s1 = applyMove(state, zw).state;
  assert.equal(s1.turn, 'w', 'Still White turn after ZA WARUDO activation');
  assert.equal(s1.extraTurnsRemaining, 2);

  // First frozen turn move
  const m1 = generateLegalMoves(s1, false).find((m) => m.pieceId === 'dio')!;
  const s2 = applyMove(s1, m1).state;
  assert.equal(s2.turn, 'w', 'Still White turn for second consecutive frozen turn');
  assert.equal(s2.extraTurnsRemaining, 1);

  // Second frozen turn move -> passes to Black
  const m2 = generateLegalMoves(s2, false).find((m) => m.pieceId === 'dio')!;
  const s3 = applyMove(s2, m2).state;
  assert.equal(s3.turn, 'b', 'Turn passes to Black after second frozen turn');
  assert.equal(s3.extraTurnsRemaining, 0);
});

test('9 Extra Pieces rejects Stockfish FEN safely while Gojo vs Sukuna & Requiem produce valid projection FEN', () => {
  const nineExtra = createModeState('nine_extra');
  assert.equal(nineExtra.pieces.length, 32 + 9);
  assert.equal(isStrictlyOrthodoxPosition(nineExtra), false);
  assert.equal(toOrthodoxFen(nineExtra), null);
  assert.equal(toSanitizedProjectionFen(nineExtra), null, 'Over-16 piece army must not crash Stockfish 19');

  const gvs = createModeState('gojo_vs_sukuna');
  assert.equal(isStrictlyOrthodoxPosition(gvs), false);
  const proj = toSanitizedProjectionFen(gvs);
  assert.ok(proj && proj.includes(' w '), 'Gojo vs Sukuna produces valid Stockfish 19 structural probe FEN');
});

test('getMatchMoveCount and groupHistoryIntoMoveRows compute accurate full-move counts across standard games, DIO Time Stop, and Black-first starts', () => {
  assert.equal(getMatchMoveCount([]), 0);

  // Fool's Mate: 1. f3 e5 2. g4 Qh4# -> 4 plies = 2 full moves
  let state = createModeState('classic');
  const foolsHistory: HistorySnapshot[] = [];
  const playStep = (fromR: number, fromC: number, toR: number, toC: number) => {
    const legal = generateLegalMoves(state, false);
    const move = legal.find(
      (m) => m.fromRow === fromR && m.fromCol === fromC && m.toRow === toR && m.toCol === toC
    )!;
    const before = state;
    const res = applyMove(before, move);
    foolsHistory.push({
      ply: foolsHistory.length + 1,
      san: res.san,
      uci: res.uci,
      mover: before.turn,
      move,
      stateBefore: before,
      stateAfter: res.state,
      capturedPieces: res.capturedPieces,
    });
    state = res.state;
  };
  playStep(6, 5, 5, 5); // 1. f3
  assert.equal(getMatchMoveCount(foolsHistory), 1);
  playStep(1, 4, 3, 4); // 1... e5
  assert.equal(getMatchMoveCount(foolsHistory), 1);
  playStep(6, 6, 4, 6); // 2. g4
  assert.equal(getMatchMoveCount(foolsHistory), 2);
  playStep(0, 3, 4, 7); // 2... Qh4#
  assert.equal(getMatchMoveCount(foolsHistory), 2, 'Fool’s Mate is 2 moves, not 4');
  assert.equal(groupHistoryIntoMoveRows(foolsHistory).length, 2);

  // DIO ZA WARUDO consecutive White actions stay on Move 1 and keep Black's reply in Black's column
  let dioState = createGameStateFromPieces([
    mk('wk', 'w', 'k', 7, 4),
    mk('bk', 'b', 'k', 0, 4),
    mk('dio', 'w', 'b', 5, 3, 'anime', 'dio'),
  ]);
  const dioHistory: HistorySnapshot[] = [];
  const pushMove = (move: ReturnType<typeof generateLegalMoves>[number]) => {
    const before = dioState;
    const res = applyMove(before, move);
    dioHistory.push({
      ply: dioHistory.length + 1,
      san: res.san,
      uci: res.uci,
      mover: before.turn,
      move,
      stateBefore: before,
      stateAfter: res.state,
      capturedPieces: res.capturedPieces,
    });
    dioState = res.state;
  };
  pushMove(generateLegalMoves(dioState, true).find((m) => m.skillId === 'za_warudo')!);
  pushMove(generateLegalMoves(dioState, false).find((m) => m.pieceId === 'dio')!);
  pushMove(generateLegalMoves(dioState, false).find((m) => m.pieceId === 'dio')!);
  pushMove(generateLegalMoves(dioState, false)[0]); // Black's reply on Move 1

  assert.equal(dioHistory.length, 4);
  assert.equal(getMatchMoveCount(dioHistory), 1, 'DIO Time Stop extra turns stay on Move 1');
  const dioRows = groupHistoryIntoMoveRows(dioHistory);
  assert.equal(dioRows.length, 3);
  assert.equal(dioRows[0].white?.san, 'ZA WARUDO!');
  assert.equal(dioRows[0].black, undefined);
  assert.equal(dioRows[2].black?.mover, 'b', 'Black reply lands cleanly in Black column');
});

test('Anime hero move & capture VFX routing covers Gojo, Sukuna, Saitama, and DIO instant Time Skip', () => {
  assert.equal(getAnimeMoveVfxPlan(undefined, false), null);

  // Saitama unchanged
  const saitamaMove = getAnimeMoveVfxPlan('saitama', false);
  const saitamaCap = getAnimeMoveVfxPlan('saitama', true);
  assert.equal(saitamaMove?.vfxKind, 'saitama_dash');
  assert.equal(saitamaCap?.vfxKind, 'saitama_normal_punch');
  assert.equal(saitamaMove?.instantTeleport, false);

  // Gojo move & capture
  const gojoMove = getAnimeMoveVfxPlan('gojo', false);
  const gojoCap = getAnimeMoveVfxPlan('gojo', true);
  assert.equal(gojoMove?.vfxKind, 'gojo_move');
  assert.equal(gojoMove?.audioKind, 'gojo_move');
  assert.equal(gojoCap?.vfxKind, 'gojo_capture');
  assert.equal(gojoCap?.screenShake, true);

  // Sukuna move & capture
  const sukunaMove = getAnimeMoveVfxPlan('sukuna', false);
  const sukunaCap = getAnimeMoveVfxPlan('sukuna', true);
  assert.equal(sukunaMove?.vfxKind, 'sukuna_move');
  assert.equal(sukunaCap?.vfxKind, 'sukuna_capture');
  assert.equal(sukunaCap?.screenShake, true);

  // DIO instant teleport + Time Skip screen overlay on normal move, disabled during Time Stop, and MUDA SFX on capture
  const dioMove = getAnimeMoveVfxPlan('dio', false, { isTimeStopped: false });
  const dioMoveStopped = getAnimeMoveVfxPlan('dio', false, { isTimeStopped: true });
  const dioCap = getAnimeMoveVfxPlan('dio', true, { isTimeStopped: false });
  const dioCapStopped = getAnimeMoveVfxPlan('dio', true, { isTimeStopped: true });
  assert.equal(dioMove?.vfxKind, 'dio_timeskip_move');
  assert.equal(dioMove?.instantTeleport, true);
  assert.equal(dioMove?.dioTimeSkipScreen, true);
  assert.equal(dioMove?.audioKind, 'dio_timeskip');

  assert.equal(dioMoveStopped, null, 'DIO moving animation is disabled during Time Stop');

  assert.equal(dioCap?.vfxKind, 'dio_capture');
  assert.equal(dioCap?.instantTeleport, true);
  assert.equal(dioCap?.dioTimeSkipScreen, true);
  assert.equal(dioCap?.dioTimeSkipDurationMs, 400);
  assert.equal(dioCap?.screenShake, true);
  assert.equal(dioCap?.audioKind, 'dio_capture');

  assert.equal(dioCapStopped?.vfxKind, 'dio_capture');
  assert.equal(dioCapStopped?.dioTimeSkipScreen, false);
  assert.equal(dioCapStopped?.audioKind, 'dio_capture');

  assert.equal(isInstantTeleportHero('dio', false), true);
  assert.equal(isInstantTeleportHero('dio', true), false);
  assert.equal(isInstantTeleportHero('gojo'), false);
  assert.equal(isInstantTeleportHero('sukuna'), false);
  assert.equal(isInstantTeleportHero('saitama'), false);
});

test('Gojo Unlimited Void acts like a 3-turn time stop while protecting enemy Rooks, Queens, and Kings from capture', () => {
  const state = createGameStateFromPieces([
    mk('wk', 'w', 'k', 7, 4),
    mk('bk', 'b', 'k', 0, 4),
    mk('gojo', 'w', 'q', 4, 4, 'anime', 'gojo'),
    mk('wq', 'w', 'q', 6, 3, 'standard'),
    mk('br', 'b', 'r', 4, 2, 'standard'), // enemy Rook in Gojo's line
    mk('bp2', 'b', 'p', 3, 4, 'standard'), // enemy Pawn in front of Queen (allowed to vaporize)
    mk('bq', 'b', 'q', 2, 4, 'standard'), // enemy Queen in Gojo's line (protected)
    mk('bp', 'b', 'p', 4, 6, 'standard'), // enemy Pawn in Gojo's line (allowed to capture)
    mk('bn', 'b', 'n', 2, 3, 'standard'), // enemy Knight (allowed to capture)
  ]);

  const uv = generateLegalMoves(state, true).find(
    (m) => m.pieceId === 'gojo' && m.skillId === 'unlimited_void'
  );
  assert.ok(uv, 'Unlimited Void must be available');

  const s1 = applyMove(state, uv).state;
  assert.equal(s1.turn, 'w', 'Turn remains White immediately after Unlimited Void');
  assert.equal(s1.extraTurnsRemaining, 3, 'Grants 3 consecutive turns');
  assert.equal(s1.timeStopSource, 'unlimited_void');
  assert.ok(s1.activeZones.some((z) => z.type === 'unlimited_void'));
  assert.equal(getPieceAt(s1.pieces, 4, 2)?.stunnedTurns, 3, 'Enemy pieces stunned for 3 turns');
  assert.equal(getPieceAt(s1.pieces, 0, 4)?.stunnedTurns ?? 0, 0, 'Enemy King stays unstunned');

  // Cannot capture enemy Rook (4,2), Queen (2,4), or King (0,4) during Unlimited Void
  const legalTurn1 = generateLegalMoves(s1, true);
  assert.equal(
    legalTurn1.some((m) => m.toRow === 4 && m.toCol === 2),
    false,
    'Enemy Rook is protected from normal moves during Unlimited Void'
  );
  assert.equal(
    legalTurn1.some((m) => m.toRow === 2 && m.toCol === 4),
    false,
    'Enemy Queen is protected from normal moves during Unlimited Void'
  );
  assert.equal(
    legalTurn1.some((m) => !m.skillId && m.toRow === 0 && m.toCol === 4),
    false,
    'Enemy King cannot be captured during Unlimited Void'
  );
  assert.ok(
    legalTurn1.some((m) => m.pieceId === 'gojo' && m.toRow === 4 && m.toCol === 6),
    'Enemy Pawn CAN still be captured during Unlimited Void'
  );

  // Hollow Purple up toward Pawn (3,4), Queen (2,4) & King (0,4) vaporizes Pawn while sparing Queen & King
  const hpUp = legalTurn1.find(
    (m) => m.pieceId === 'gojo' && m.skillId === 'hollow_purple' && m.skillDirection?.dr === -1 && m.skillDirection?.dc === 0
  );
  assert.ok(hpUp);
  const s2 = applyMove(s1, hpUp).state;
  assert.equal(s2.turn, 'w', 'Still White turn after domain turn 1 (2 remaining)');
  assert.equal(s2.extraTurnsRemaining, 2);
  assert.equal(getPieceAt(s2.pieces, 3, 4), undefined, 'Hollow Purple vaporizes enemy Pawn');
  assert.ok(getPieceAt(s2.pieces, 2, 4), 'Hollow Purple must spare enemy Queen during Unlimited Void');
  assert.ok(getPieceAt(s2.pieces, 0, 4), 'Enemy King remains intact');

  // Turn 2: capture enemy Pawn (4,6)
  const capPawn = generateLegalMoves(s2, false).find(
    (m) => m.pieceId === 'gojo' && m.toRow === 4 && m.toCol === 6
  )!;
  assert.ok(capPawn);
  const s3 = applyMove(s2, capPawn).state;
  assert.equal(s3.turn, 'w', 'Still White turn after domain turn 2 (1 remaining)');
  assert.equal(s3.extraTurnsRemaining, 1);
  assert.equal(getPieceAt(s3.pieces, 4, 6)?.id, 'gojo', 'Enemy Pawn captured cleanly');

  // Turn 3: move White Queen -> Domain ends, turn passes to Black, ambient zone clears, protection lifted
  const wqMove = generateLegalMoves(s3, false).find((m) => m.pieceId === 'wq')!;
  assert.ok(wqMove);
  const s4 = applyMove(s3, wqMove).state;
  assert.equal(s4.turn, 'b', 'Turn passes to Black after 3rd domain turn');
  assert.equal(s4.extraTurnsRemaining, 0);
  assert.equal(s4.timeStopSource, null);
  assert.equal(s4.activeZones.some((z) => z.type === 'unlimited_void'), false);
  assert.equal(getPieceAt(s4.pieces, 4, 2)?.stunnedTurns ?? 0, 0, 'Enemy stun expires cleanly after 3rd turn');
});

test('Malevolent Shrine lasts 3 Sukuna moves after activation, kills R/Q/B/N on Move 1 and Move 2, and spares R/Q/B/N on Move 3 before expiring', () => {
  const state = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 7),
      mk('sukuna', 'w', 'q', 6, 3, 'anime', 'sukuna'),
      // Activation victim inside initial 5x5 around (6,3) -> rows 4..7, cols 1..5
      mk('br_cast', 'b', 'r', 5, 2),
      // Move 1 victim inside 5x5 when Sukuna advances (6,3) -> (5,3) -> rows 3..7, cols 1..5
      mk('bn_move1', 'b', 'n', 3, 2),
      // Move 2 victims inside 5x5 when Sukuna advances (5,3) -> (4,3) -> rows 2..6, cols 1..5 (MUST STILL BE KILLED ON MOVE 2!)
      mk('br_move2', 'b', 'r', 2, 1),
      mk('bq_move2', 'b', 'q', 2, 5),
      // Move 3 targets on row 1, brought into 5x5 when Sukuna advances (4,3) -> (3,3) on his 3rd move
      mk('br3', 'b', 'r', 1, 3),
      mk('bq3', 'b', 'q', 1, 1),
      mk('bb3', 'b', 'b', 1, 4),
      mk('bn3', 'b', 'n', 1, 2),
      mk('bp3', 'b', 'p', 1, 5),
    ],
    'w'
  );

  // Activation (White): Sukuna casts Malevolent Shrine at (6,3)
  const castShrine = generateLegalMoves(state, true).find(
    (m) => m.pieceId === 'sukuna' && m.skillId === 'malevolent_shrine'
  );
  assert.ok(castShrine, 'Sukuna can cast Malevolent Shrine');
  const s1 = applyMove(state, castShrine).state;
  const shrine1 = s1.activeZones.find((z) => z.type === 'malevolent_shrine');
  assert.ok(shrine1, 'Malevolent Shrine zone created');
  assert.equal(shrine1.remainingEnemyTurns, 3, 'Malevolent Shrine starts with 3 Sukuna moves remaining');
  assert.equal(getPieceAt(s1.pieces, 5, 2), undefined, 'Activation kills Rook inside 5x5');

  // Black response 1: Black King moves (0,7) -> (0,6); remaining Sukuna moves stays 3
  const bMove1 = generateLegalMoves(s1, false).find((m) => m.pieceId === 'bk' && m.toRow === 0 && m.toCol === 6)!;
  assert.ok(bMove1);
  const s2 = applyMove(s1, bMove1).state;
  assert.equal(
    s2.activeZones.find((z) => z.type === 'malevolent_shrine')?.remainingEnemyTurns,
    3,
    'Before Sukuna Move 1, 3 Sukuna moves remain'
  );

  // Sukuna Move 1 (White): Sukuna moves (6,3) -> (5,3), bringing bn_move1 at (3,2) into 5x5; decrements 3 -> 2
  const wMove1 = generateLegalMoves(s2, false).find((m) => m.pieceId === 'sukuna' && m.toRow === 5 && m.toCol === 3)!;
  assert.ok(wMove1);
  const s3 = applyMove(s2, wMove1).state;
  assert.equal(getPieceAt(s3.pieces, 3, 2), undefined, 'Sukuna Move 1 kills Knight inside 5x5');
  assert.equal(
    s3.activeZones.find((z) => z.type === 'malevolent_shrine')?.remainingEnemyTurns,
    2,
    'After Sukuna Move 1, 2 moves remain'
  );

  // Black response 2: Black King moves (0,6) -> (0,7); remaining Sukuna moves stays 2
  const bMove2 = generateLegalMoves(s3, false).find((m) => m.pieceId === 'bk' && m.toRow === 0 && m.toCol === 7)!;
  assert.ok(bMove2);
  const s4 = applyMove(s3, bMove2).state;
  assert.equal(
    s4.activeZones.find((z) => z.type === 'malevolent_shrine')?.remainingEnemyTurns,
    2,
    'Before Sukuna Move 2, 2 moves still remain (3rd-turn nerf must NOT activate on Move 2)'
  );

  // Sukuna Move 2 (White): Sukuna moves (5,3) -> (4,3), bringing br_move2 (2,1) and bq_move2 (2,5) into 5x5
  // On Sukuna's 2nd move, Rooks and Queens MUST STILL BE KILLED!
  const wMove2 = generateLegalMoves(s4, false).find((m) => m.pieceId === 'sukuna' && m.toRow === 4 && m.toCol === 3)!;
  assert.ok(wMove2);
  const s5 = applyMove(s4, wMove2).state;
  assert.equal(getPieceAt(s5.pieces, 2, 1), undefined, 'Sukuna Move 2 kills Rook inside 5x5');
  assert.equal(getPieceAt(s5.pieces, 2, 5), undefined, 'Sukuna Move 2 kills Queen inside 5x5');
  assert.equal(
    s5.activeZones.find((z) => z.type === 'malevolent_shrine')?.remainingEnemyTurns,
    1,
    'After Sukuna Move 2, 1 final move remains'
  );

  // Black response 3: Black King moves (0,7) -> (0,6)
  const bMove3 = generateLegalMoves(s5, false).find((m) => m.pieceId === 'bk' && m.toRow === 0 && m.toCol === 6)!;
  assert.ok(bMove3);
  const s6 = applyMove(s5, bMove3).state;

  // Sukuna Move 3 (White): Sukuna advances (4,3) -> (3,3), bringing row 1 (br3, bq3, bb3, bn3, bp3) into 5x5!
  // On Sukuna's 3rd move, Rook, Queen, Bishop, and Knight are spared, while Pawn is killed, and shrine expires!
  const wMove3 = generateLegalMoves(s6, false).find((m) => m.pieceId === 'sukuna' && m.toRow === 3 && m.toCol === 3)!;
  assert.ok(wMove3);
  const s7 = applyMove(s6, wMove3).state;
  assert.ok(getPieceAt(s7.pieces, 1, 3), 'Move 3 MUST spare Rook inside 5x5');
  assert.ok(getPieceAt(s7.pieces, 1, 1), 'Move 3 MUST spare Queen inside 5x5');
  assert.ok(getPieceAt(s7.pieces, 1, 4), 'Move 3 MUST spare Bishop inside 5x5');
  assert.ok(getPieceAt(s7.pieces, 1, 2), 'Move 3 MUST spare Knight inside 5x5');
  assert.equal(getPieceAt(s7.pieces, 1, 5), undefined, 'Move 3 still kills Pawn inside 5x5');
  assert.equal(
    s7.activeZones.some((z) => z.type === 'malevolent_shrine'),
    false,
    'Malevolent Shrine expires cleanly after Sukuna Move 3'
  );

  // Also verify Malevolent Shrine moves along with Sukuna inside Gojo's Unlimited Void (Anime Squad)
  const squadState = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 7),
      mk('gojo', 'w', 'q', 6, 4, 'anime', 'gojo'),
      mk('sukuna', 'w', 'q', 5, 2, 'anime', 'sukuna'),
      mk('bp1', 'b', 'p', 1, 2),
    ],
    'w'
  );
  const castMs = generateLegalMoves(squadState, true).find(
    (m) => m.pieceId === 'sukuna' && m.skillId === 'malevolent_shrine'
  )!;
  const afterMs = applyMove(squadState, castMs).state;
  const bkStep = generateLegalMoves(afterMs, false).find(
    (m) => m.pieceId === 'bk' && m.toRow === 0 && m.toCol === 6
  )!;
  const afterBk = applyMove(afterMs, bkStep).state;
  const castUv = generateLegalMoves(afterBk, true).find(
    (m) => m.pieceId === 'gojo' && m.skillId === 'unlimited_void'
  )!;
  const inUv = applyMove(afterBk, castUv).state;
  assert.equal(inUv.turn, 'w');
  assert.equal(inUv.extraTurnsRemaining, 3);

  // Move Sukuna inside Gojo's Unlimited Void from (5,2) -> (3,2)
  const sukunaStepInUv = generateLegalMoves(inUv, false).find(
    (m) => m.pieceId === 'sukuna' && m.toRow === 3 && m.toCol === 2
  )!;
  assert.ok(sukunaStepInUv);
  const afterSukunaStepInUv = applyMove(inUv, sukunaStepInUv).state;
  const movedShrine = afterSukunaStepInUv.activeZones.find((z) => z.type === 'malevolent_shrine');
  assert.ok(movedShrine);
  assert.equal(movedShrine.centerRow, 3, 'Malevolent Shrine moves along with Sukuna inside Gojo Unlimited Void');
  assert.equal(movedShrine.centerCol, 2);
  assert.equal(getPieceAt(afterSukunaStepInUv.pieces, 1, 2), undefined, 'Shrine slashes enemy Pawn brought into range inside Unlimited Void');
});

test('DIO cannot capture the enemy King during Time Stop (on either extra turn) and blocked anime captures report knockback reasons', () => {
  const state = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 4),
      mk('dio', 'w', 'q', 3, 1, 'anime', 'dio'),
      mk('wr', 'w', 'r', 7, 0),
      mk('wn', 'w', 'n', 5, 5),
      mk('b_gojo', 'b', 'q', 2, 0, 'anime', 'gojo'),
      mk('b_saitama', 'b', 'q', 3, 4, 'anime', 'saitama'),
    ],
    'w'
  );

  // 1. White Rook at (7,0) trying to capture Black Gojo at (2,0) from >1 square away is blocked by Infinity
  const gojoBlock = getBlockedCaptureAt(state, 'wr', 2, 0);
  assert.ok(gojoBlock, 'Rook attempting to capture Gojo from >1 square away returns a blocked capture rejection');
  assert.equal(
    gojoBlock.reason,
    'Due to Infinity, this piece cannot be taken from more than 1 square away.'
  );

  // 2. White Knight at (5,5) trying to capture Black Saitama at (3,4) is blocked by Saitama passive
  const saitamaBlock = getBlockedCaptureAt(state, 'wn', 3, 4);
  assert.ok(saitamaBlock, 'Knight attempting to capture Saitama returns a blocked capture rejection');
  assert.equal(
    saitamaBlock.reason,
    'This piece can only be taken using the King/Queen.'
  );

  // 3. DIO activates ZA WARUDO! (Time Stop) -> extraTurnsRemaining = 2
  const zaWarudo = generateLegalMoves(state, true).find(
    (m) => m.pieceId === 'dio' && m.skillId === 'za_warudo'
  );
  assert.ok(zaWarudo, 'DIO can activate ZA WARUDO');
  const ts1 = applyMove(state, zaWarudo).state;
  assert.equal(ts1.extraTurnsRemaining, 2);

  // Turn 1 of Time Stop: DIO moves diagonally (3,1) -> (1,3), which is 1 diagonal step from Black King at (0,4)
  const dioStep1 = generateLegalMoves(ts1, false).find(
    (m) => m.pieceId === 'dio' && m.toRow === 1 && m.toCol === 3
  );
  assert.ok(dioStep1, 'DIO can move to (1,3) on Time Stop turn 1');
  const ts2 = applyMove(ts1, dioStep1).state;
  assert.equal(ts2.turn, 'w', 'Still White turn on Time Stop turn 2');
  assert.equal(ts2.extraTurnsRemaining, 1);

  // Turn 2 of Time Stop: DIO at (1,3) CANNOT capture Black King at (0,4) while Time Stop is active!
  const legalTs2 = generateLegalMoves(ts2, true);
  assert.equal(
    legalTs2.some((m) => m.toRow === 0 && m.toCol === 4),
    false,
    'DIO cannot capture the enemy King on Time Stop turn 2'
  );

  const dioKingBlock = getBlockedCapturesForPiece(ts2, getPieceAt(ts2.pieces, 1, 3)!).find(
    (b) => b.toRow === 0 && b.toCol === 4
  );
  assert.ok(dioKingBlock, 'Attempting to capture King during Time Stop triggers blocked capture knockback');
  assert.equal(dioKingBlock.reason, 'During Time Stop, the enemy King cannot be captured.');
});

test('Online mode requires anime pieces to move at least once before activating skills, while offline modes allow immediate activation', () => {
  const state = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 4),
      mk('gojo', 'w', 'q', 6, 3, 'anime', 'gojo'),
      mk('sukuna', 'w', 'q', 6, 2, 'anime', 'sukuna'),
      mk('saitama', 'w', 'q', 6, 5, 'anime', 'saitama'),
      mk('dio', 'w', 'b', 6, 1, 'anime', 'dio'),
      mk('bp1', 'b', 'p', 2, 3),
      mk('bp2', 'b', 'p', 4, 2),
      mk('bp3', 'b', 'p', 3, 5),
    ],
    'w'
  );

  const onlineOpts = { requireMovedForAnimeSkills: true };
  const gojo = getPieceAt(state.pieces, 6, 3)!;
  const sukuna = getPieceAt(state.pieces, 6, 2)!;
  const saitama = getPieceAt(state.pieces, 6, 5)!;
  const dio = getPieceAt(state.pieces, 6, 1)!;

  // Offline / Bot / Custom / Party (default options): immediate activation allowed
  assert.equal(isSkillAvailable(gojo, 'unlimited_void', state), true);
  assert.equal(isSkillAvailable(sukuna, 'malevolent_shrine', state), true);
  assert.equal(isSkillAvailable(saitama, 'serious_table_flip', state), true);
  assert.equal(isSkillAvailable(dio, 'za_warudo', state), true);
  assert.ok(generateLegalMoves(state, true).some((m) => m.skillId === 'unlimited_void'));

  // Online mode (requireMovedForAnimeSkills: true): unmoved anime pieces cannot activate any skill
  assert.equal(isSkillAvailable(gojo, 'hollow_purple', state, false, onlineOpts), false);
  assert.equal(isSkillAvailable(gojo, 'unlimited_void', state, false, onlineOpts), false);
  assert.equal(isSkillAvailable(sukuna, 'cleave', state, false, onlineOpts), false);
  assert.equal(isSkillAvailable(sukuna, 'malevolent_shrine', state, false, onlineOpts), false);
  assert.equal(isSkillAvailable(saitama, 'serious_punch', state, false, onlineOpts), false);
  assert.equal(isSkillAvailable(saitama, 'serious_table_flip', state, false, onlineOpts), false);
  assert.equal(isSkillAvailable(dio, 'za_warudo', state, false, onlineOpts), false);
  assert.equal(isSkillAvailable(dio, 'road_roller', state, false, onlineOpts), false);
  assert.equal(
    generateLegalMoves(state, true, onlineOpts).some((m) => Boolean(m.skillId)),
    false,
    'Online legal moves exclude skills from unmoved anime pieces'
  );

  // Move Gojo once -> Black plays a pawn -> Gojo skills unlock while still-unmoved DIO remains locked
  const gojoStep = generateLegalMoves(state, true, onlineOpts).find(
    (m) => m.pieceId === 'gojo' && !m.skillId && m.toRow === 5 && m.toCol === 3
  )!;
  assert.ok(gojoStep);
  const afterGojoMove = applyMove(state, gojoStep, onlineOpts).state;
  const blackReply = generateLegalMoves(afterGojoMove, true, onlineOpts).find(
    (m) => m.pieceId === 'bp1'
  )!;
  assert.ok(blackReply);
  const backToWhite = applyMove(afterGojoMove, blackReply, onlineOpts).state;

  const movedGojo = getPieceAt(backToWhite.pieces, 5, 3)!;
  const unmovedDio = getPieceAt(backToWhite.pieces, 6, 1)!;
  assert.equal(movedGojo.hasMoved, true);
  assert.equal(isSkillAvailable(movedGojo, 'unlimited_void', backToWhite, false, onlineOpts), true);
  assert.equal(isSkillAvailable(movedGojo, 'hollow_purple', backToWhite, false, onlineOpts), true);
  assert.equal(isSkillAvailable(unmovedDio, 'za_warudo', backToWhite, false, onlineOpts), false);
});

test('Diavolo Prototype mode, movement, Epitaph passive, Time Erase phasing, and Crimson Chop work end-to-end', () => {
  // 1. king_crimson_lab mode places White Diavolo on d1 (7,3) and Black DIO on d8 (0,3)
  const lab = createModeState('king_crimson_lab');
  assert.equal(isStrictlyOrthodoxPosition(lab), false);
  const kcLab = getPieceAt(lab.pieces, 7, 3);
  const dioLab = getPieceAt(lab.pieces, 0, 3);
  assert.equal(kcLab?.heroId, 'king_crimson');
  assert.equal(kcLab?.color, 'w');
  assert.equal(dioLab?.heroId, 'dio');
  assert.equal(dioLab?.color, 'b');

  // 2. Movement (2-tile Queen + Knight leaps) and Epitaph passive (blocks >=2 square standard attacks when Time Erase is off CD)
  const state = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 4),
      mk('kc', 'w', 'q', 4, 4, 'anime', 'king_crimson'),
      mk('wp_block', 'w', 'p', 3, 4), // blocks (2,4) normally, passable during Time Erase
      mk('br_far', 'b', 'r', 4, 0), // 4 squares away -> blocked by Epitaph while Time Erase is ready
      mk('bp_adj', 'b', 'p', 3, 3), // adjacent diagonal -> can capture Diavolo
      mk('b_gojo', 'b', 'q', 2, 2, 'anime', 'gojo'), // 2 squares away -> valid Crimson Chop target (bypasses Infinity)
      mk('b_saitama', 'b', 'q', 2, 6, 'anime', 'saitama'), // 2 squares away -> immune to Crimson Chop
    ],
    'b'
  );

  // Distant Black Rook (4,0) is blocked by Epitaph while Time Erase CD === 0
  const farRookMoves = generateLegalMoves(state, false).filter((m) => m.pieceId === 'br_far');
  assert.equal(
    farRookMoves.some((m) => m.toRow === 4 && m.toCol === 4),
    false,
    'Epitaph blocks distant Rook capture while Time Erase is ready'
  );
  const epitaphBlock = getBlockedCaptureAt(state, 'br_far', 4, 4);
  assert.ok(epitaphBlock, 'Blocked distant capture reports Epitaph knockback reason');
  assert.match(epitaphBlock.reason, /Diavolo foresaw.*Time Erase/i);

  // Adjacent Black Pawn (3,3) CAN capture King Crimson (4,4)
  const adjPawnMoves = generateLegalMoves(state, false).filter((m) => m.pieceId === 'bp_adj');
  assert.equal(
    adjPawnMoves.some((m) => m.toRow === 4 && m.toCol === 4),
    true,
    'Adjacent enemy can capture King Crimson past Epitaph'
  );

  // Switch to White to verify normal movement (blocked by wp_block at 3,4, can Knight-leap to 2,3)
  const whiteState = { ...state, turn: 'w' as const };
  const normalKcMoves = generateLegalMoves(whiteState, false).filter((m) => m.pieceId === 'kc');
  assert.equal(
    normalKcMoves.some((m) => m.toRow === 2 && m.toCol === 4),
    false,
    'Without Time Erase, King Crimson cannot phase through friendly pawn at (3,4)'
  );
  assert.equal(
    normalKcMoves.some((m) => m.toRow === 2 && m.toCol === 3),
    true,
    'King Crimson can make Knight ambush leap to (2,3)'
  );
  assert.equal(
    normalKcMoves.some((m) => m.toRow === 1 && m.toCol === 4),
    false,
    'King Crimson Queen slide is capped at 2 tiles'
  );

  // 3. Activate Time Erase -> extraTurnsRemaining = 2, timeStopSource = 'time_erase', phasing unlocked
  const teMove = generateLegalMoves(whiteState, true).find(
    (m) => m.pieceId === 'kc' && m.skillId === 'time_erase'
  );
  assert.ok(teMove, 'King Crimson can activate Time Erase');
  const te1 = applyMove(whiteState, teMove).state;
  assert.equal(te1.turn, 'w');
  assert.equal(te1.extraTurnsRemaining, 2);
  assert.equal(te1.timeStopSource, 'time_erase');
  const kcAfterTe = getPieceAt(te1.pieces, 4, 4)!;
  assert.equal(kcAfterTe.cooldowns.time_erase, 5);

  // During Time Erase, King Crimson phases through wp_block at (3,4) to reach (2,4)!
  const phasedMove = generateLegalMoves(te1, false).find(
    (m) => m.pieceId === 'kc' && m.toRow === 2 && m.toCol === 4
  );
  assert.ok(phasedMove, 'During Time Erase, King Crimson phases through 1 blocker to (2,4)');

  // Crimson Chop targets enemy Gojo (2,2) bypassing Infinity, and spares Saitama (2,6)
  const chopMoves = generateLegalMoves(te1, true).filter(
    (m) => m.pieceId === 'kc' && m.skillId === 'crimson_chop'
  );
  assert.equal(
    chopMoves.some((m) => m.toRow === 2 && m.toCol === 2),
    true,
    'Crimson Chop can target enemy Gojo within 2 squares (bypasses Infinity)'
  );
  assert.equal(
    chopMoves.some((m) => m.toRow === 2 && m.toCol === 6),
    false,
    'Crimson Chop spares Saitama'
  );

  // Execute Crimson Chop onto Gojo (2,2) on erased turn 1 -> teleports to (2,2), destroys Gojo, reduces Time Erase CD by 1
  const chopGojo = chopMoves.find((m) => m.toRow === 2 && m.toCol === 2)!;
  const te2 = applyMove(te1, chopGojo).state;
  assert.equal(te2.turn, 'w', 'Still White turn for erased turn 2');
  assert.equal(te2.extraTurnsRemaining, 1);
  const kcAfterChop = getPieceAt(te2.pieces, 2, 2);
  assert.equal(kcAfterChop?.id, 'kc', 'King Crimson teleports onto chopped target square');
  assert.equal(te2.pieces.some((p) => p.id === 'b_gojo'), false, 'Gojo obliterated by Crimson Chop');
  assert.equal(
    kcAfterChop?.cooldowns.time_erase,
    3,
    'Crimson Chop reduces Time Erase cooldown by 1 extra turn on top of the turn tick (5 -> 4 -> 3)'
  );

  // Enemy King at (0,4) cannot be captured on erased turn 2 (even though KC at (2,2) is 2 diagonal tiles away!)
  const legalTe2 = generateLegalMoves(te2, true);
  assert.equal(
    legalTe2.some((m) => m.toRow === 0 && m.toCol === 4),
    false,
    'Enemy King cannot be captured during Time Erase'
  );

  // Finish erased turn 2 by moving King Crimson (2,2) -> (4,2); turn passes to Black
  const kcStep2 = legalTe2.find((m) => m.pieceId === 'kc' && !m.skillId && m.toRow === 4 && m.toCol === 2)!;
  assert.ok(kcStep2);
  const afterTe = applyMove(te2, kcStep2).state;
  assert.equal(afterTe.turn, 'b', 'Turn passes to Black after second erased turn');
  assert.equal(afterTe.extraTurnsRemaining, 0);
  assert.equal(afterTe.timeStopSource, null);

  // Because Time Erase is now on cooldown, Epitaph is inactive and Black Rook at (4,0) CAN capture KC at (4,2)
  const rookCaptureAfterCd = generateLegalMoves(afterTe, false).find(
    (m) => m.pieceId === 'br_far' && m.toRow === 4 && m.toCol === 2
  );
  assert.ok(rookCaptureAfterCd, 'Distant Rook can capture King Crimson while Time Erase is on cooldown');

  // 4. Move & Capture VFX routing
  const kcMoveVfx = getAnimeMoveVfxPlan('king_crimson', false);
  const kcCapVfx = getAnimeMoveVfxPlan('king_crimson', true);
  assert.equal(kcMoveVfx?.vfxKind, 'king_crimson_move');
  assert.equal(kcMoveVfx?.audioKind, 'king_crimson_move');
  assert.equal(kcMoveVfx?.instantTeleport, true);
  assert.equal(kcCapVfx?.vfxKind, 'king_crimson_capture');
  assert.equal(kcCapVfx?.audioKind, 'king_crimson_capture');
  assert.equal(kcCapVfx?.screenShake, true);
  assert.equal(isInstantTeleportHero('king_crimson'), true);
});

test('Jotaro Kujo matches DIO moves/passive/ZA WARUDO/SFX exactly and replaces Road Roller with 3-square Star Finger', () => {
  // 1. jotaro_vs_dio mode places White Jotaro on d1 (7,3) and Black DIO on d8 (0,3)
  const modeState = createModeState('jotaro_vs_dio');
  const jotaroStart = getPieceAt(modeState.pieces, 7, 3);
  const dioStart = getPieceAt(modeState.pieces, 0, 3);
  assert.equal(jotaroStart?.heroId, 'jotaro');
  assert.equal(jotaroStart?.type, 'b');
  assert.equal(dioStart?.heroId, 'dio');

  // 2. Movement matches DIO (Bishop + Knight) and skills are ZA WARUDO + Star Finger (no Road Roller)
  const state = createGameStateFromPieces([
    mk('wk', 'w', 'k', 7, 0),
    mk('bk', 'b', 'k', 0, 7),
    mk('jotaro', 'w', 'b', 4, 3, 'anime', 'jotaro'),
    mk('b_gojo', 'b', 'q', 2, 3, 'anime', 'gojo'), // 2 squares north -> hit by Star Finger (bypasses Infinity)
    mk('bp_3', 'b', 'p', 1, 3, 'standard'), // 3 squares north -> hit by Star Finger
    mk('br_4', 'b', 'r', 0, 3, 'standard'), // 4 squares north -> OUT OF RANGE of 3-square Star Finger!
    mk('b_saitama', 'b', 'q', 4, 5, 'anime', 'saitama'), // 2 squares east -> spared by Star Finger
    mk('bp_diag', 'b', 'p', 2, 1, 'standard'), // diagonal bishop target for capture cooldown passive check
  ]);

  const legal = generateLegalMoves(state, true).filter((m) => m.pieceId === 'jotaro');
  // Knight move (4,3) -> (2,4) & Bishop move (4,3) -> (2,1) both legal
  assert.ok(legal.some((m) => !m.skillId && m.toRow === 2 && m.toCol === 4), 'Jotaro has Knight jump');
  assert.ok(legal.some((m) => !m.skillId && m.toRow === 2 && m.toCol === 1), 'Jotaro has Bishop diagonal');
  assert.ok(legal.some((m) => m.skillId === 'za_warudo'), 'Jotaro has ZA WARUDO');
  assert.ok(legal.some((m) => m.skillId === 'star_finger'), 'Jotaro has Star Finger');
  assert.equal(legal.some((m) => m.skillId === 'road_roller'), false, 'Jotaro does NOT have Road Roller');

  // 3. Fire Star Finger North (-1, 0): kills Gojo (2,3) bypassing Infinity and Pawn (1,3), spares Rook (0,3) at distance 4
  const sfNorth = legal.find(
    (m) => m.skillId === 'star_finger' && m.skillDirection?.dr === -1 && m.skillDirection?.dc === 0
  );
  assert.ok(sfNorth, 'Star Finger north ray is available');
  const afterSf = applyMove(state, sfNorth).state;
  assert.equal(getPieceAt(afterSf.pieces, 2, 3), undefined, 'Star Finger impales Gojo through Infinity');
  assert.equal(getPieceAt(afterSf.pieces, 1, 3), undefined, 'Star Finger impales Pawn at distance 3');
  assert.ok(getPieceAt(afterSf.pieces, 0, 3), 'Rook at distance 4 is beyond Star Finger 3-square reach');
  assert.equal(getPieceAt(afterSf.pieces, 4, 3)?.id, 'jotaro', 'Jotaro stays on his square after Star Finger');
  assert.equal(getPieceAt(afterSf.pieces, 4, 3)?.cooldowns.star_finger, 3, 'Star Finger CD ticks from 4 -> 3 at end of cast turn');

  // Star Finger East does NOT generate a hit against Saitama alone
  assert.equal(
    legal.some((m) => m.skillId === 'star_finger' && m.skillDirection?.dr === 0 && m.skillDirection?.dc === 1),
    false,
    'Star Finger spares Saitama'
  );

  // 4. Black replies, then compare Jotaro quiet move (3 -> 2) vs capture passive (3 -> 1)
  const bReply = generateLegalMoves(afterSf, false).find((m) => m.pieceId === 'bk')!;
  const backToWhite = applyMove(afterSf, bReply).state;
  const jotaroQuiet = generateLegalMoves(backToWhite, false).find(
    (m) => m.pieceId === 'jotaro' && m.toRow === 2 && m.toCol === 4
  )!;
  assert.ok(jotaroQuiet);
  const afterQuiet = applyMove(backToWhite, jotaroQuiet).state;
  assert.equal(
    getPieceAt(afterQuiet.pieces, 2, 4)?.cooldowns.star_finger,
    2,
    'Quiet move ticks Star Finger CD by 1 (3 -> 2)'
  );

  const jotaroCap = generateLegalMoves(backToWhite, false).find(
    (m) => m.pieceId === 'jotaro' && m.toRow === 2 && m.toCol === 1
  )!;
  assert.ok(jotaroCap);
  const afterCap = applyMove(backToWhite, jotaroCap).state;
  assert.equal(
    getPieceAt(afterCap.pieces, 2, 1)?.cooldowns.star_finger,
    1,
    'Jotaro capture passive shaves 1 extra turn off Star Finger CD (3 -> 2 passive -> 1 turn tick)'
  );

  // 4b. Jotaro ZA WARUDO grants 2 consecutive turns identically to DIO
  const zwMove = legal.find((m) => m.skillId === 'za_warudo')!;
  const afterZw = applyMove(state, zwMove).state;
  assert.equal(afterZw.turn, 'w');
  assert.equal(afterZw.extraTurnsRemaining, 2);
  assert.equal(afterZw.timeStopOwner, 'w');
  assert.equal(afterZw.timeStopSource, 'za_warudo');

  // 5. Move & Capture VFX + SFX routing matches DIO identically
  assert.deepEqual(
    getAnimeMoveVfxPlan('jotaro', false, { isTimeStopped: false }),
    getAnimeMoveVfxPlan('dio', false, { isTimeStopped: false })
  );
  assert.deepEqual(
    getAnimeMoveVfxPlan('jotaro', false, { isTimeStopped: true }),
    getAnimeMoveVfxPlan('dio', false, { isTimeStopped: true })
  );
  assert.deepEqual(
    getAnimeMoveVfxPlan('jotaro', true, { isTimeStopped: false }),
    getAnimeMoveVfxPlan('dio', true, { isTimeStopped: false })
  );
  assert.equal(isInstantTeleportHero('jotaro', false), true);
  assert.equal(isInstantTeleportHero('jotaro', true), false);
});

test('Levy Gotham Phase 1 behaves as a Pawn, fools Stockfish/AI, rejects undefended captures with counter-laser, and unlocks Phase 2 teleport/Laser Eye/Annihilation', () => {
  // 1. levy_gotham_lab mode places Phase 1 Levy on e2 (6,4) and encodes as standard Pawn FEN for Stockfish
  const lab = createModeState('levy_gotham_lab');
  const levyStart = getPieceAt(lab.pieces, 6, 4);
  assert.equal(levyStart?.heroId, 'levy_gotham');
  assert.equal(levyStart?.type, 'p');
  assert.equal(Boolean(levyStart?.awakened), false);
  assert.deepEqual(getPieceSkills(levyStart!), [], 'Phase 1 Levy has no active skills');
  assert.equal(toOrthodoxFen(lab), null, 'Strict orthodox FEN excludes anime pieces');
  assert.equal(
    toPhase1LevyStockfishFen(lab),
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'Phase 1 Levy passes to Stockfish strictly as standard Pawn P'
  );

  // Phase 1 Levy moves like a standard Pawn: e2->e3 and e2->e4
  const e2Moves = generateLegalMoves(lab, true).filter((m) => m.pieceId === levyStart!.id);
  assert.equal(e2Moves.length, 2);
  const e2e4 = e2Moves.find((m) => m.toRow === 4 && m.toCol === 4)!;
  assert.ok(e2e4);

  // 2. Defended Phase 1 Levy ALSO rejects capture, disintegrates attacker, and awakens into Phase 2
  const defendedBoard = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 4),
      mk('levy', 'w', 'p', 4, 4, 'anime', 'levy_gotham'),
      mk('wp_def', 'w', 'p', 5, 3, 'standard'), // defends (4,4)
      mk('bp_att', 'b', 'p', 3, 3, 'standard'), // attacks (4,4)
    ],
    'b'
  );
  const defendedCap = generateLegalMoves(defendedBoard, false).find(
    (m) => m.pieceId === 'bp_att' && m.toRow === 4 && m.toCol === 4
  )!;
  assert.ok(defendedCap);
  const afterDefended = applyMove(defendedBoard, defendedCap);
  assert.ok(afterDefended.levyAwakening, 'Defended Phase 1 Levy ALSO rejects capture and awakens');
  assert.equal(afterDefended.levyAwakening.alreadyAwakened, false);
  assert.equal(afterDefended.levyAwakening.attackerPiece.id, 'bp_att');
  assert.equal(getPieceAt(afterDefended.state.pieces, 4, 4)?.id, 'levy');
  assert.equal(getPieceAt(afterDefended.state.pieces, 4, 4)?.awakened, true);
  assert.equal(afterDefended.state.pieces.some((p) => p.id === 'bp_att'), false);

  // 3. Undefended Phase 1 Levy fools Hybrid AI (blind to trap!) into capturing him as a free pawn
  const trapBoard = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 4),
      mk('levy', 'w', 'p', 4, 4, 'anime', 'levy_gotham'),
      mk('bq_att', 'b', 'q', 2, 4, 'standard'), // hanging free pawn on (4,4)
      mk('bp_other', 'b', 'p', 1, 0, 'standard'),
    ],
    'b'
  );
  const aiBest = searchBestVariantMove(trapBoard, 2200, 120);
  assert.ok(aiBest && aiBest.bestMove, 'Variant AI finds a move');
  assert.equal(aiBest.bestMove.pieceId, 'bq_att');
  assert.equal(aiBest.bestMove.toRow, 4);
  assert.equal(aiBest.bestMove.toCol, 4, 'Variant AI blindly takes undefended Phase 1 Levy as a free pawn');

  // Executing that capture triggers capture rejection, awakening, and attacker disintegration on its own square!
  const awakenedRes = applyMove(trapBoard, aiBest.bestMove);
  assert.ok(awakenedRes.levyAwakening, 'Undefended capture triggers Levy awakening');
  assert.equal(awakenedRes.levyAwakening.attackerPiece.id, 'bq_att');
  assert.equal(awakenedRes.levyAwakening.fromRow, 2);
  assert.equal(awakenedRes.levyAwakening.fromCol, 4);
  const levyP2 = getPieceAt(awakenedRes.state.pieces, 4, 4);
  assert.ok(levyP2 && levyP2.id === 'levy' && levyP2.awakened === true, 'Levy remains on e4 and awakens to Phase 2');
  assert.equal(
    awakenedRes.state.pieces.some((p) => p.id === 'bq_att'),
    false,
    'Attacking Black Queen is disintegrated on its own square'
  );
  assert.equal(
    toPhase1LevyStockfishFen(awakenedRes.state),
    null,
    'Phase 2 awakened Levy routes to Variant AI (not Stockfish Pawn FEN)'
  );

  // 4. Phase 2 Levy: unrestricted teleport movement to ANY empty square OR capture ANY enemy piece on the board + Laser Eye (0 CD) + Annihilation (blank description)
  const p2Skills = getPieceSkills(levyP2!);
  assert.deepEqual(
    p2Skills.map((s) => s.id),
    ['laser_eye', 'annihilation']
  );
  assert.equal(SKILL_DEFINITIONS.laser_eye.cooldown, 0);
  assert.equal(SKILL_DEFINITIONS.annihilation.description, '', 'Annihilation must have blank description');
  assert.equal(awakenedRes.levyAwakening.alreadyAwakened, false, 'Initial awakening sets alreadyAwakened=false');

  const p2Legal = generateLegalMoves(awakenedRes.state, true).filter((m) => m.pieceId === 'levy');
  const teleportMoves = p2Legal.filter((m) => !m.skillId);
  // 64 squares minus 2 friendly pieces (wk, levy) = 62 squares (60 empty + 2 enemy pieces: bk & bp_other)!
  assert.equal(teleportMoves.length, 62, 'Phase 2 Levy can move to every empty square and capture every enemy piece on the board');
  assert.ok(
    teleportMoves.some((m) => m.toRow === 0 && m.toCol === 0),
    'Phase 2 Levy can teleport across the entire board to empty a8'
  );
  const distantCapture = teleportMoves.find((m) => m.toRow === 1 && m.toCol === 0);
  assert.ok(distantCapture, 'Phase 2 Levy can directly capture any distant enemy piece on the board');
  const afterDistantCapture = applyMove(awakenedRes.state, distantCapture!);
  assert.equal(getPieceAt(afterDistantCapture.state.pieces, 1, 0)?.id, 'levy');
  assert.equal(
    afterDistantCapture.state.pieces.some((p) => p.id === 'bp_other'),
    false,
    'Distant enemy piece is captured by Phase 2 Levy'
  );

  // Phase 2 Levy capturing enemy King ends the match cleanly with king_captured
  const kingCapture = teleportMoves.find((m) => m.toRow === 0 && m.toCol === 4);
  assert.ok(kingCapture, 'Phase 2 Levy can capture enemy King anywhere on the board');
  const afterKingCap = applyMove(awakenedRes.state, kingCapture!);
  assert.equal(afterKingCap.state.status, 'king_captured');
  assert.equal(afterKingCap.state.winner, 'w');

  // 5. Phase 2 Passive: ANY enemy piece attempting to capture Phase 2 Levy (even when defended!) is rejected & counter-lasered
  const p2PassiveBoard = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 4),
      { ...mk('levy_p2', 'w', 'p', 4, 4, 'anime', 'levy_gotham'), awakened: true },
      mk('wp_def', 'w', 'p', 5, 3, 'standard'), // Levy IS defended — Phase 2 passive still triggers!
      mk('br_att', 'b', 'r', 4, 7, 'standard'), // Rook attempts to capture Phase 2 Levy
    ],
    'b'
  );
  const p2AttackMove = generateLegalMoves(p2PassiveBoard, false).find(
    (m) => m.pieceId === 'br_att' && m.toRow === 4 && m.toCol === 4
  )!;
  assert.ok(p2AttackMove, 'Enemy piece can attempt to capture Phase 2 Levy');
  const afterP2Counter = applyMove(p2PassiveBoard, p2AttackMove);
  assert.ok(afterP2Counter.levyAwakening, 'Phase 2 Levy passive triggers counter-laser on capture attempt');
  assert.equal(afterP2Counter.levyAwakening.alreadyAwakened, true, 'alreadyAwakened=true distinguishes Phase 2 passive from Phase 1 awakening');
  assert.equal(afterP2Counter.levyAwakening.attackerPiece.id, 'br_att');
  assert.equal(getPieceAt(afterP2Counter.state.pieces, 4, 4)?.id, 'levy_p2', 'Phase 2 Levy remains unharmed');
  assert.equal(
    afterP2Counter.state.pieces.some((p) => p.id === 'br_att'),
    false,
    'Attacking Rook is vaporized by Phase 2 passive counter-laser'
  );

  // Fire Laser Eye at Black pawn on (1, 0): vaporizes pawn, 0 CD, counts as White's move (turn passes to Black)
  const afterLaser = applyMove(awakenedRes.state, {
    pieceId: 'levy',
    fromRow: 4,
    fromCol: 4,
    toRow: 1,
    toCol: 0,
    skillId: 'laser_eye',
  });
  assert.equal(afterLaser.state.turn, 'b', 'Laser Eye counts as a move and passes the turn');
  assert.equal(afterLaser.state.pieces.some((p) => p.id === 'bp_other'), false, 'Laser Eye vaporizes enemy non-King');
  assert.equal(
    getPieceAt(afterLaser.state.pieces, 4, 4)?.cooldowns.laser_eye ?? 0,
    0,
    'Laser Eye remains at 0 cooldown'
  );

  // Black replies with a King step so it is White's turn again
  const bkStep = generateLegalMoves(afterLaser.state, false).find((m) => m.pieceId === 'bk')!;
  assert.ok(bkStep);
  const backToWhite = applyMove(afterLaser.state, bkStep).state;

  // Fire Laser Eye immediately again on the very next turn (0 CD!) at Black King: King is immune, turn passes to Black
  const afterLaserKing = applyMove(backToWhite, {
    pieceId: 'levy',
    fromRow: 4,
    fromCol: 4,
    toRow: bkStep.toRow,
    toCol: bkStep.toCol,
    skillId: 'laser_eye',
  });
  assert.ok(
    afterLaserKing.state.pieces.some((p) => p.id === 'bk'),
    'Laser Eye spares enemy King'
  );
  assert.equal(afterLaserKing.state.turn, 'b', 'Second Laser Eye also counts as a move');

  // Black steps again, then White activates Annihilation
  const bkStep2 = generateLegalMoves(afterLaserKing.state, false).find((m) => m.pieceId === 'bk')!;
  assert.ok(bkStep2);
  const readyForAnnih = applyMove(afterLaserKing.state, bkStep2).state;

  // Activate Annihilation: erases EVERY piece except Levy Gotham (including both Kings!) and ends match with levy_annihilation
  const afterAnnihilation = applyMove(readyForAnnih, {
    pieceId: 'levy',
    fromRow: 4,
    fromCol: 4,
    toRow: 4,
    toCol: 4,
    skillId: 'annihilation',
  });
  assert.equal(afterAnnihilation.state.pieces.length, 1, 'Only Levy Gotham survives Annihilation');
  assert.equal(afterAnnihilation.state.pieces[0].id, 'levy');
  assert.equal(afterAnnihilation.state.status, 'levy_annihilation');
  assert.equal(afterAnnihilation.state.winner, 'w');

  // 6. Stockfish / Variant AI is strictly BANNED from using Annihilation even when controlling Phase 2 Levy
  const aiLevyBoard = createGameStateFromPieces(
    [
      mk('wk', 'w', 'k', 7, 4),
      mk('bk', 'b', 'k', 0, 4),
      { ...mk('b_levy', 'b', 'p', 3, 4, 'anime', 'levy_gotham'), awakened: true },
      mk('wr', 'w', 'r', 7, 0, 'standard'),
    ],
    'b'
  );
  const aiMoveWithLevy = searchBestVariantMove(aiLevyBoard, 3200, 150);
  assert.ok(aiMoveWithLevy.bestMove, 'AI still chooses a legal move when controlling Phase 2 Levy');
  assert.notEqual(
    aiMoveWithLevy.bestMove.skillId,
    'annihilation',
    'AI / Stockfish is banned from using Annihilation'
  );

  // 7. Phase 2 Levy captures trigger explosion VFX & SFX; Phase 1 & non-captures stay normal
  const p2CapPlan = getAnimeMoveVfxPlan('levy_gotham', true, { awakened: true });
  assert.equal(p2CapPlan?.vfxKind, 'levy_capture_explosion');
  assert.equal(p2CapPlan?.audioKind, 'levy_explosion');
  assert.equal(p2CapPlan?.screenShake, true);
  assert.equal(getAnimeMoveVfxPlan('levy_gotham', false, { awakened: true }), null);
  assert.equal(getAnimeMoveVfxPlan('levy_gotham', true, { awakened: false }), null);
});



