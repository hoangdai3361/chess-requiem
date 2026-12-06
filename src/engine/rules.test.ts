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
  groupHistoryIntoMoveRows,
  isSkillAvailable,
  isStrictlyOrthodoxPosition,
  toOrthodoxFen,
  toSanitizedProjectionFen,
} from './rules';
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
