import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove,
  createGameStateFromPieces,
  createModeState,
  generateLegalMoves,
  getPieceAt,
  isStrictlyOrthodoxPosition,
  toOrthodoxFen,
  toSanitizedProjectionFen,
} from './rules';
import { Piece } from './types';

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
