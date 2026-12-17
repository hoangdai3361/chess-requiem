import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSyncedClocks,
  createInitialClocks,
  createOnlineModeState,
  generateRoomCode,
  getActionCutsceneMs,
  getLiveClockRemainingMs,
  normalizeUsername,
  validateUsername,
} from './modes.ts';
import { isStrictlyOrthodoxPosition } from '../engine/rules.ts';

test('validateUsername enforces length, charset, and normalization', () => {
  assert.equal(normalizeUsername('  Gojo_Satoru  '), 'gojo_satoru');

  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('a'.repeat(19)).valid, false);
  assert.equal(validateUsername('bad name!').valid, false);
  assert.equal(validateUsername('bad-name').valid, false);

  const ok = validateUsername('  Sukuna_99 ');
  assert.equal(ok.valid, true);
  assert.equal(ok.trimmed, 'Sukuna_99');
  assert.equal(ok.normalized, 'sukuna_99');
});

test('createOnlineModeState builds valid orthodox normal, symmetric buffed, and symmetric requiem boards', () => {
  const normal = createOnlineModeState('normal', 12345);
  assert.equal(normal.pieces.length, 32);
  assert.equal(isStrictlyOrthodoxPosition(normal), true);
  assert.equal(normal.pieces.every((p) => p.tier === 'standard'), true);

  const buffed = createOnlineModeState('buffed', 12345);
  assert.equal(buffed.pieces.length, 32);
  assert.equal(buffed.pieces.every((p) => p.tier === 'buffed'), true);

  const requiem = createOnlineModeState('requiem', 12345);
  assert.equal(requiem.pieces.length, 32);
  assert.equal(requiem.pieces.every((p) => p.tier === 'requiem'), true);
});

test('anime_chaos places 5 heroes deterministically on randomized mirrored non-King slots (Levy Gotham on pawn rank)', () => {
  const stateA1 = createOnlineModeState('anime_chaos', 987654);
  const stateA2 = createOnlineModeState('anime_chaos', 987654);
  const stateB = createOnlineModeState('anime_chaos', 111222);

  // Determinism check: identical seed produces byte-for-byte identical pieces
  assert.deepEqual(stateA1.pieces, stateA2.pieces);

  // Different seeds should place heroes differently
  const whiteHeroesA = stateA1.pieces.filter((p) => p.color === 'w' && p.tier === 'anime');
  const whiteHeroesB = stateB.pieces.filter((p) => p.color === 'w' && p.tier === 'anime');
  const blackHeroesA = stateA1.pieces.filter((p) => p.color === 'b' && p.tier === 'anime');

  assert.equal(whiteHeroesA.length, 5);
  assert.equal(blackHeroesA.length, 5);

  const expectedHeroes = ['dio', 'gojo', 'levy_gotham', 'saitama', 'sukuna'];
  assert.deepEqual(
    whiteHeroesA.map((p) => p.heroId).sort(),
    expectedHeroes
  );
  assert.deepEqual(
    blackHeroesA.map((p) => p.heroId).sort(),
    expectedHeroes
  );

  // Levy Gotham must always spawn on a mirrored pawn slot (row 6 for White, row 1 for Black)
  const wLevy = whiteHeroesA.find((p) => p.heroId === 'levy_gotham');
  const bLevy = blackHeroesA.find((p) => p.heroId === 'levy_gotham');
  assert.ok(wLevy && wLevy.row === 6 && wLevy.type === 'p');
  assert.ok(bLevy && bLevy.row === 1 && bLevy.type === 'p' && bLevy.col === wLevy.col);

  // Kings must remain untouched at (7, 4) and (0, 4)
  const wKing = stateA1.pieces.find((p) => p.color === 'w' && p.type === 'k');
  const bKing = stateA1.pieces.find((p) => p.color === 'b' && p.type === 'k');
  assert.ok(wKing && wKing.row === 7 && wKing.col === 4 && wKing.tier === 'standard');
  assert.ok(bKing && bKing.row === 0 && bKing.col === 4 && bKing.tier === 'standard');

  // Mirror invariant: every Black hero is at (7 - white.row, white.col)
  for (const wh of whiteHeroesA) {
    const bh = blackHeroesA.find((p) => p.heroId === wh.heroId);
    assert.ok(bh, `Missing mirrored black hero ${wh.heroId}`);
    assert.equal(bh.row, 7 - wh.row);
    assert.equal(bh.col, wh.col);
  }

  // Verify seed actually varies placement
  const posKeyA = whiteHeroesA.map((p) => `${p.heroId}:${p.row},${p.col}`).sort().join('|');
  const posKeyB = whiteHeroesB.map((p) => `${p.heroId}:${p.row},${p.col}`).sort().join('|');
  assert.notEqual(posKeyA, posKeyB);
});

test('cutscene clock pause prevents losing time during Domain animations', () => {
  const start = 1_000_000;
  const clocks0 = createInitialClocks(300, start); // 5 min = 300_000 ms

  // White activates Malevolent Shrine 2s into their turn -> cutscene pauses clocks for 5500ms
  const shrineMs = getActionCutsceneMs('skill', {
    pieceId: 'w_anime_sukuna',
    fromRow: 7,
    fromCol: 3,
    toRow: 7,
    toCol: 3,
    skillId: 'malevolent_shrine',
  });
  assert.equal(shrineMs, 5500);

  const clocks1 = computeSyncedClocks(clocks0, 'w', start + 2000, shrineMs, 300);
  assert.equal(clocks1.whiteMs, 298_000);
  assert.equal(clocks1.blackMs, 300_000);
  assert.equal(clocks1.clockPausedUntil, start + 7500);

  // Mid-cutscene (3s after action): Black's clock MUST still be full 300_000ms and paused
  const midCutscene = getLiveClockRemainingMs(clocks1, 'b', start + 5000, 300, 'playing');
  assert.equal(midCutscene.isPaused, true);
  assert.equal(midCutscene.blackMs, 300_000);

  // 2s AFTER cutscene ends (start + 9500): Black only loses 2000ms, not 7500ms
  const afterCutscene = getLiveClockRemainingMs(clocks1, 'b', start + 9500, 300, 'playing');
  assert.equal(afterCutscene.isPaused, false);
  assert.equal(afterCutscene.blackMs, 298_000);
});

test('generateRoomCode creates valid 6-char uppercase room codes', () => {
  for (let i = 0; i < 20; i++) {
    const code = generateRoomCode();
    assert.match(code, /^[A-Z0-9]{6}$/);
  }
});

test('countActivePresence counts fresh and pending sessions while pruning stale ones', async () => {
  const { countActivePresence } = await import('./presence.ts');
  const now = 1_000_000;
  const count = countActivePresence(
    [
      { uid: 'u1', lastSeenMs: now - 10_000 }, // fresh
      { uid: 'u2', lastSeenMs: now - 119_000 }, // fresh edge
      { uid: 'u3', lastSeenMs: null }, // pending local serverTimestamp
      { uid: 'u4', lastSeenMs: now - 125_000 }, // stale -> excluded
      { uid: 'u1', lastSeenMs: now - 5_000 }, // duplicate uid -> deduped
    ],
    now,
    120_000
  );
  assert.equal(count, 3);
});

test('computePlayerStats accurately aggregates wins, streaks, recent form, and mode breakdown', async () => {
  const { computePlayerStats } = await import('../utils/matchHistory.ts');
  const stats = computePlayerStats([
    {
      id: 'm1',
      playedAt: 1000,
      modeLabel: 'Classic Chess',
      category: 'classic',
      opponentName: 'Stockfish 19',
      opponentElo: 1600,
      playerColor: 'w',
      result: 'win',
      outcome: 'checkmate',
      movesCount: 24,
      isOnline: false,
      timeControlSeconds: 300,
    },
    {
      id: 'm2',
      playedAt: 2000,
      modeLabel: 'Classic Chess',
      category: 'classic',
      opponentName: 'Stockfish 19',
      opponentElo: 1600,
      playerColor: 'b',
      result: 'win',
      outcome: 'resigned',
      movesCount: 16,
      isOnline: false,
      timeControlSeconds: 300,
    },
    {
      id: 'm3',
      playedAt: 3000,
      modeLabel: 'Online · Anime Chaos',
      category: 'online',
      opponentName: 'GojoFan',
      playerColor: 'w',
      result: 'loss',
      outcome: 'checkmate',
      movesCount: 30,
      isOnline: true,
      timeControlSeconds: 300,
    },
    {
      id: 'm4',
      playedAt: 4000,
      modeLabel: 'Requiem Chaos',
      category: 'requiem',
      opponentName: 'Stockfish 19 Hybrid',
      opponentElo: 1800,
      playerColor: 'w',
      result: 'win',
      outcome: 'king_captured',
      movesCount: 10,
      isOnline: false,
      timeControlSeconds: 300,
    },
  ]);

  assert.equal(stats.totalGames, 4);
  assert.equal(stats.wins, 3);
  assert.equal(stats.losses, 1);
  assert.equal(stats.draws, 0);
  assert.equal(stats.winRate, 75);
  assert.equal(stats.currentWinStreak, 1);
  assert.equal(stats.bestWinStreak, 2);
  assert.equal(stats.averageMoves, 20);
  assert.equal(stats.onlineGames, 1);
  assert.equal(stats.botGames, 3);
  assert.deepEqual(stats.recentForm, ['win', 'loss', 'win', 'win']);
  assert.equal(stats.byCategory.length, 3);
});

test('isAdminUsername grants ADMIN tag strictly to hdai3361 (case-insensitive)', async () => {
  const { isAdminUsername } = await import('./types.ts');
  assert.equal(isAdminUsername('hdai3361'), true);
  assert.equal(isAdminUsername('HDAI3361'), true);
  assert.equal(isAdminUsername('  hdai3361 '), true);
  assert.equal(isAdminUsername('GojoFan'), false);
  assert.equal(isAdminUsername(''), false);
  assert.equal(isAdminUsername(null), false);
});

test('serializePiecesToSpecs, buildCustomOnlineState, and mirrorPieceSpecs handle custom private room boards', async () => {
  const { buildCustomOnlineState, mirrorPieceSpecs, serializePiecesToSpecs } = await import('./modes.ts');
  const initial = createOnlineModeState('anime_chaos', 54321);
  const specs = serializePiecesToSpecs(initial.pieces);
  assert.equal(specs.length, 32);
  // Ensure no explicit undefined heroId property exists on standard/non-hero pieces
  for (const s of specs) {
    if (!s.heroId) {
      assert.equal('heroId' in s, false);
    }
  }

  // Custom minimalist duel with Gojo added and extra pawns removed
  const customSpecs = [
    { color: 'w' as const, type: 'k' as const, tier: 'standard' as const, row: 7, col: 4 },
    { color: 'w' as const, type: 'q' as const, tier: 'anime' as const, heroId: 'gojo' as const, row: 6, col: 3 },
  ];
  const mirrored = mirrorPieceSpecs(customSpecs);
  assert.equal(mirrored.length, 4);
  const built = buildCustomOnlineState(mirrored, 'b');
  assert.equal(built.turn, 'b');
  assert.equal(built.pieces.length, 4);
  assert.equal(built.castling.wK, false);
  const blackGojo = built.pieces.find((p) => p.color === 'b' && p.heroId === 'gojo');
  assert.ok(blackGojo);
  assert.equal(blackGojo.row, 1);
  assert.equal(blackGojo.col, 3);
});

test('sanitizeAvatarDataUrl accepts valid compact image data URLs and rejects invalid/oversized values', async () => {
  const { MAX_AVATAR_DATA_URL_LENGTH, sanitizeAvatarDataUrl } = await import('../utils/storage.ts');
  const valid = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.equal(sanitizeAvatarDataUrl(valid), valid);
  assert.equal(sanitizeAvatarDataUrl('data:image/webp;base64,UklGRh4AAABXRUJQVlA4'), 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4');
  assert.equal(sanitizeAvatarDataUrl(null), null);
  assert.equal(sanitizeAvatarDataUrl('https://example.com/evil.png'), null);
  assert.equal(sanitizeAvatarDataUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(
    sanitizeAvatarDataUrl('data:image/jpeg;base64,' + 'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH + 10)),
    null
  );
});

test('board orientation helpers always place the player side at the bottom', async () => {
  const {
    getBoardOrientationColors,
    shouldFlipBoardForPlayer,
    shouldFlipStagingBoard,
  } = await import('./modes.ts');

  assert.equal(shouldFlipBoardForPlayer('w'), false);
  assert.equal(shouldFlipBoardForPlayer('b'), true);

  assert.deepEqual(getBoardOrientationColors(shouldFlipBoardForPlayer('w')), {
    topColor: 'b',
    bottomColor: 'w',
  });
  assert.deepEqual(getBoardOrientationColors(shouldFlipBoardForPlayer('b')), {
    topColor: 'w',
    bottomColor: 'b',
  });

  // Private room staging: Host choosing Black sees Black at bottom; Host choosing White/random or Guest keeps White at bottom
  assert.equal(shouldFlipStagingBoard({ isHost: true, hostColorChoice: 'b' }), true);
  assert.equal(shouldFlipStagingBoard({ isHost: true, hostColorChoice: 'w' }), false);
  assert.equal(shouldFlipStagingBoard({ isHost: true, hostColorChoice: 'random' }), false);
  assert.equal(shouldFlipStagingBoard({ isHost: false, hostColorChoice: 'b' }), false);
});

test('online Action 1 stateSnapshot and lastAction payloads satisfy firestore.rules schemas', async () => {
  const { applyMove, generateLegalMoves } = await import('../engine/rules.ts');
  const { extractReadableErrorMessage, stripUndefined } = await import('../lib/firebase.ts');

  const initialState = createOnlineModeState('normal', 42);
  const legal = generateLegalMoves(initialState, true, { requireMovedForAnimeSkills: true });
  const e4 = legal.find((m) => m.fromRow === 6 && m.fromCol === 4 && m.toRow === 4 && m.toCol === 4);
  assert.ok(e4, 'Expected e2-e4 to be legal in initial online position');

  const applied = applyMove(initialState, e4, { requireMovedForAnimeSkills: true });
  const cleanSnapshot = stripUndefined(applied.state) as unknown as Record<string, unknown>;

  const requiredSnapshotKeys = [
    'pieces',
    'turn',
    'castling',
    'enPassantTarget',
    'halfmoveClock',
    'fullmoveNumber',
    'activeZones',
    'extraTurnsRemaining',
    'timeStopOwner',
    'positionCounts',
    'status',
    'winner',
    'inCheck',
  ];
  for (const key of requiredSnapshotKeys) {
    assert.equal(key in cleanSnapshot, true, `Missing required stateSnapshot key: ${key}`);
  }
  assert.equal(cleanSnapshot.turn, 'b');
  assert.equal(cleanSnapshot.status, 'playing');
  assert.equal(cleanSnapshot.winner, null);
  assert.equal(cleanSnapshot.inCheck, null);

  const nowMs = Date.now();
  const clocks0 = createInitialClocks(300, nowMs);
  const clocks1 = computeSyncedClocks(clocks0, 'w', nowMs + 1500, 0, 300);
  const clockKeys = Object.keys(clocks1).sort();
  assert.deepEqual(clockKeys, ['blackMs', 'clockPausedUntil', 'lastTickAt', 'whiteMs']);
  assert.equal(clocks1.whiteMs >= 0 && clocks1.whiteMs <= 86400000, true);
  assert.equal(clocks1.blackMs >= 0 && clocks1.blackMs <= 86400000, true);

  const lastAction = stripUndefined({
    seq: 1,
    actorUid: 'uid_white_123',
    type: 'move',
    payload: { move: e4 },
    cutsceneMs: 0,
    san: applied.san,
    serverTimestamp: nowMs,
  });
  const allowedActionKeys = new Set([
    'seq',
    'actorUid',
    'type',
    'payload',
    'cutsceneMs',
    'san',
    'serverTimestamp',
  ]);
  for (const key of Object.keys(lastAction)) {
    assert.equal(allowedActionKeys.has(key), true, `Unexpected lastAction key: ${key}`);
  }
  assert.equal(Number.isInteger(lastAction.serverTimestamp), true);

  const wrappedJsonErr = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      operationType: 'update',
      path: 'matches/m_123',
    })
  );
  assert.equal(
    extractReadableErrorMessage(wrappedJsonErr, 'Fallback'),
    'Missing or insufficient permissions.'
  );
  assert.equal(
    extractReadableErrorMessage(new Error('It is no longer your turn.'), 'Fallback'),
    'It is no longer your turn.'
  );
});

test('deriveOnlineMatchColor and resolveLiveActorUid prevent stale UID / cross-tab auth mismatches', async () => {
  const { deriveOnlineMatchColor, resolveLiveActorUid } = await import('./modes.ts');
  const { readFileSync } = await import('node:fs');

  const match = { whiteUid: 'uid_white_abc', blackUid: 'uid_black_xyz' };

  assert.equal(deriveOnlineMatchColor(match, 'uid_white_abc'), 'w');
  assert.equal(deriveOnlineMatchColor(match, 'uid_black_xyz'), 'b');
  assert.equal(deriveOnlineMatchColor(match, 'uid_intruder'), null);
  assert.equal(deriveOnlineMatchColor(match, null), null);
  assert.equal(deriveOnlineMatchColor(null, 'uid_white_abc'), null);

  assert.equal(resolveLiveActorUid('uid_white_abc', 'uid_white_abc'), 'uid_white_abc');
  assert.equal(resolveLiveActorUid('uid_black_xyz'), 'uid_black_xyz');

  assert.throws(
    () => resolveLiveActorUid(null, 'uid_white_abc'),
    /no longer signed in/i
  );
  assert.throws(
    () => resolveLiveActorUid('uid_black_xyz', 'uid_white_abc'),
    /changed in another tab/i
  );

  // Verify firestore.rules isSignedIn() permits any authenticated Firebase user without email_verified gate
  const rulesText = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
  assert.match(rulesText, /function isSignedIn\(\)\s*\{\s*return request\.auth != null;\s*\}/);
  assert.equal(rulesText.includes('email_verified'), false);
});

test('createOnlineModeState uses canonical rules.ts positionCounts key and preserves castling rights in anime_chaos', async () => {
  const { applyMove, createGameStateFromPieces, generateLegalMoves } = await import('../engine/rules.ts');

  const normal = createOnlineModeState('normal', 42);
  const canonical = createGameStateFromPieces(normal.pieces, 'w');
  assert.deepEqual(normal.positionCounts, canonical.positionCounts);
  assert.deepEqual(normal.castling, { wK: true, wQ: true, bK: true, bQ: true });

  // Shuffle knights back and forth (1. Nf3 Nf6 2. Ng1 Ng8) and verify threefold key increments to 2
  const findMove = (state: ReturnType<typeof createOnlineModeState>, fr: number, fc: number, tr: number, tc: number) => {
    const move = generateLegalMoves(state, true, { requireMovedForAnimeSkills: true }).find(
      (m) => m.fromRow === fr && m.fromCol === fc && m.toRow === tr && m.toCol === tc
    );
    assert.ok(move, `Expected move (${fr},${fc})->(${tr},${tc}) to be legal`);
    return applyMove(state, move, { requireMovedForAnimeSkills: true }).state;
  };
  let s = findMove(normal, 7, 6, 5, 5); // Nf3
  s = findMove(s, 0, 6, 2, 5); // Nf6
  s = findMove(s, 5, 5, 7, 6); // Ng1
  s = findMove(s, 2, 5, 0, 6); // Ng8
  const startKey = Object.keys(normal.positionCounts)[0];
  assert.equal(s.positionCounts[startKey], 2);

  // Even if anime_chaos replaces a corner rook at (7, 0) or (7, 7), castling rights remain enabled
  let foundCornerReplacement = false;
  for (let seed = 1; seed <= 50; seed++) {
    const chaos = createOnlineModeState('anime_chaos', seed);
    assert.deepEqual(chaos.castling, { wK: true, wQ: true, bK: true, bQ: true });
    const cornerHero = chaos.pieces.find(
      (p) => p.color === 'w' && p.row === 7 && (p.col === 0 || p.col === 7) && p.tier === 'anime'
    );
    if (cornerHero) {
      foundCornerReplacement = true;
    }
  }
  assert.equal(foundCornerReplacement, true, 'Expected at least one seed to place an anime hero on a corner rook');
});

test('computeLocalTurnElapsedMs and computeSyncedClocks resist cross-device clock skew and never move lastTickAt backwards', async () => {
  const { computeLocalTurnElapsedMs } = await import('./modes.ts');

  // Opponent device clock is 15,000ms ahead of mover's local clock
  const prev = {
    whiteMs: 300_000,
    blackMs: 280_000,
    lastTickAt: 2_015_000,
    clockPausedUntil: 2_020_500, // 5500ms cutscene pause on opponent's commit
  };

  // Mover received the turn locally at 2_000_000ms, waited through 5500ms cutscene + 2500ms thinking -> 2_008_000ms
  const localElapsed = computeLocalTurnElapsedMs({
    turnActivatedAtLocalMs: 2_000_000,
    cutscenePauseDurationMs: prev.clockPausedUntil - prev.lastTickAt,
    nowLocalMs: 2_008_000,
  });
  assert.equal(localElapsed, 2500);

  const next = computeSyncedClocks(prev, 'b', 2_008_000, 0, 300, localElapsed);
  assert.equal(next.blackMs, 277_500);
  assert.equal(next.whiteMs, 300_000);
  // lastTickAt must clamp to Math.max(prev.lastTickAt, nowMs) instead of stepping backwards
  assert.equal(next.lastTickAt, 2_015_000);
  assert.equal(next.clockPausedUntil, 2_015_000);
});

test('mirrorPieceSpecs ignores Black pieces on bottom half and only mirrors White row >= 4 pieces', async () => {
  const { mirrorPieceSpecs } = await import('./modes.ts');

  const specs = [
    { color: 'w' as const, type: 'k' as const, tier: 'standard' as const, row: 7, col: 4 },
    { color: 'w' as const, type: 'q' as const, tier: 'anime' as const, heroId: 'gojo' as const, row: 6, col: 3 },
    { color: 'b' as const, type: 'n' as const, tier: 'buffed' as const, row: 5, col: 2 }, // must be ignored!
    { color: 'w' as const, type: 'p' as const, tier: 'standard' as const, row: 2, col: 1 }, // top half white must be ignored
  ];

  const mirrored = mirrorPieceSpecs(specs);
  assert.equal(mirrored.length, 4);
  assert.equal(mirrored.filter((p) => p.color === 'w').length, 2);
  assert.equal(mirrored.filter((p) => p.color === 'b').length, 2);
  assert.equal(mirrored.some((p) => p.type === 'n'), false);
  const blackMirroredGojo = mirrored.find((p) => p.color === 'b' && p.heroId === 'gojo');
  assert.ok(blackMirroredGojo);
  assert.equal(blackMirroredGojo.row, 1);
  assert.equal(blackMirroredGojo.col, 3);
});

test('filterAndOrderQueueCandidates excludes stale/self tickets and prioritizes exact timeControl then freshest', async () => {
  const { filterAndOrderQueueCandidates, QUEUE_TICKET_MAX_AGE_MS } = await import('./modes.ts');
  const { readFileSync } = await import('node:fs');

  const now = 5_000_000;
  const candidates = filterAndOrderQueueCandidates(
    [
      {
        uid: 'me_uid',
        displayName: 'MePlayer',
        mode: 'anime_chaos',
        timeControl: 300,
        status: 'waiting',
        matchId: null,
        joinedAtMs: now - 1000,
      },
      {
        uid: 'stale_uid',
        displayName: 'StaleGhost',
        mode: 'anime_chaos',
        timeControl: 300,
        status: 'waiting',
        matchId: null,
        joinedAtMs: now - QUEUE_TICKET_MAX_AGE_MS - 5000,
      },
      {
        uid: 'diff_mode_uid',
        displayName: 'NormalFan',
        mode: 'normal',
        timeControl: 300,
        status: 'waiting',
        matchId: null,
        joinedAtMs: now - 500,
      },
      {
        uid: 'same_mode_diff_tc',
        displayName: 'ChaosBlitz',
        mode: 'anime_chaos',
        timeControl: 180,
        status: 'waiting',
        matchId: null,
        joinedAtMs: now - 200,
      },
      {
        uid: 'exact_older',
        displayName: 'ChaosOlder',
        mode: 'anime_chaos',
        timeControl: 300,
        status: 'waiting',
        matchId: null,
        joinedAtMs: now - 15_000,
      },
      {
        uid: 'exact_fresher',
        displayName: 'ChaosFresh',
        mode: 'anime_chaos',
        timeControl: 300,
        status: 'waiting',
        matchId: null,
        joinedAtMs: now - 2_000,
      },
    ],
    {
      myUid: 'me_uid',
      mode: 'anime_chaos',
      timeControl: 300,
      nowMs: now,
    }
  );

  assert.deepEqual(
    candidates.map((c) => c.uid),
    ['exact_fresher', 'exact_older', 'same_mode_diff_tc']
  );

  // Verify firestore.rules never uses invalid CEL `is number` type check
  const rulesText = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
  assert.equal(/\bis\s+number\b/.test(rulesText), false);
});

test('RTDB match and room normalization preserves stateSnapshot, positionCounts, and PFP avatarUrl and database.rules.json enforces auth and participant rules', async () => {
  const {
    encodeRtdbKey,
    decodeRtdbKey,
    sanitizeStateSnapshotForRtdb,
    normalizeMatchDocFromRtdb,
    normalizePrivateRoomDocFromRtdb,
  } = await import('./matchmaking.ts');
  const { readFileSync } = await import('node:fs');

  const rawPosKey = 'w|1111|-|rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR.0';
  const encodedKey = encodeRtdbKey(rawPosKey);
  assert.equal(/[.$#[\]/]/.test(encodedKey), false, 'Encoded RTDB key must not contain forbidden RTDB key chars');
  assert.equal(decodeRtdbKey(encodedKey), rawPosKey);

  const state = createOnlineModeState('anime_chaos', 777);
  const serializedSnapshot = sanitizeStateSnapshotForRtdb(state);

  // Simulate RTDB stripping empty objects/arrays like cooldowns: {}, usedOnce: {}, activeZones: []
  const simulatedRtdbVal = {
    id: 'm_rtdb_test',
    mode: 'anime_chaos',
    matchSeed: 777,
    timeControlSeconds: 300,
    status: 'playing',
    outcome: 'playing',
    whiteUid: 'uid_w',
    blackUid: 'uid_b',
    players: {
      w: {
        uid: 'uid_w',
        displayName: 'WhitePlayer',
        avatarUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      },
      b: {
        uid: 'uid_b',
        displayName: 'BlackPlayer',
        avatarUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4',
      },
    },
    activeTurn: 'w',
    stateVersion: 0,
    stateSnapshot: {
      ...serializedSnapshot,
      activeZones: undefined,
      pieces: (serializedSnapshot.pieces as Array<Record<string, unknown>>).map((p) => ({
        ...p,
        cooldowns: undefined,
        usedOnce: undefined,
      })),
    },
    clocks: createInitialClocks(300, 100000),
  };

  const restoredMatch = normalizeMatchDocFromRtdb(simulatedRtdbVal, 'm_rtdb_test');
  assert.ok(restoredMatch);
  assert.equal(restoredMatch.players.w.avatarUrl, 'data:image/jpeg;base64,/9j/4AAQSkZJRg==');
  assert.equal(restoredMatch.players.b.avatarUrl, 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4');
  assert.equal(Array.isArray(restoredMatch.stateSnapshot.activeZones), true);
  assert.deepEqual(restoredMatch.stateSnapshot.positionCounts, state.positionCounts);
  assert.equal(
    restoredMatch.stateSnapshot.pieces.every(
      (p) => typeof p.cooldowns === 'object' && typeof p.usedOnce === 'object'
    ),
    true
  );

  const restoredRoom = normalizePrivateRoomDocFromRtdb(
    {
      roomCode: 'ABC234',
      hostUid: 'uid_w',
      hostDisplayName: 'WhitePlayer',
      hostAvatarUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      guestUid: 'uid_b',
      guestDisplayName: 'BlackPlayer',
      guestAvatarUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4',
      mode: 'anime_chaos',
      timeControl: 180,
      status: 'ready',
    },
    'ABC234'
  );
  assert.ok(restoredRoom);
  assert.equal(restoredRoom.timeControl, 300); // anime_chaos normalized to 5m (300s)
  assert.equal(restoredRoom.hostAvatarUrl, 'data:image/jpeg;base64,/9j/4AAQSkZJRg==');
  assert.equal(restoredRoom.guestAvatarUrl, 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4');
  assert.deepEqual(restoredRoom.customPieces, []);

  const dbRulesRaw = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8');
  const dbRules = JSON.parse(dbRulesRaw) as {
    rules: {
      presence: { $uid: { '.write': string } };
      matches: { $matchId: { '.write': string } };
    };
  };
  assert.equal(dbRules.rules.presence.$uid['.write'].includes('$uid === auth.uid'), true);
  assert.equal(dbRules.rules.matches.$matchId['.write'].includes('whiteUid'), true);
  assert.equal(dbRules.rules.matches.$matchId['.write'].includes('blackUid'), true);
});

test('compact delta-move replay reconstructs stateSnapshot deterministically from initialPieces and /moves/{seq}', async () => {
  const {
    normalizeMatchDocFromRtdb,
    replayMoveDeltasThroughEngine,
  } = await import('./matchmaking.ts');
  const { applyMove, generateLegalMoves } = await import('../engine/rules.ts');
  const { DIRECTORY_CACHE_TTL_MS, PUBLIC_PLAYERS_QUERY_LIMIT } = await import('./players.ts');

  assert.equal(PUBLIC_PLAYERS_QUERY_LIMIT, 100);
  assert.equal(DIRECTORY_CACHE_TTL_MS, 120_000);

  const initialState = createOnlineModeState('normal', 101);
  const legal1 = generateLegalMoves(initialState, true, { requireMovedForAnimeSkills: true });
  const e4 = legal1.find((m) => m.fromRow === 6 && m.fromCol === 4 && m.toRow === 4 && m.toCol === 4)!;
  const afterE4 = applyMove(initialState, e4, { requireMovedForAnimeSkills: true });

  const legal2 = generateLegalMoves(afterE4.state, true, { requireMovedForAnimeSkills: true });
  const e5 = legal2.find((m) => m.fromRow === 1 && m.fromCol === 4 && m.toRow === 3 && m.toCol === 4)!;
  const afterE5 = applyMove(afterE4.state, e5, { requireMovedForAnimeSkills: true });

  const movesMap = {
    1: {
      seq: 1,
      actorUid: 'uid_w',
      type: 'move' as const,
      payload: { move: e4 },
      cutsceneMs: 0,
      san: afterE4.san,
      clocks: createInitialClocks(300, 1000),
      timestamp: 1000,
    },
    2: {
      seq: 2,
      actorUid: 'uid_b',
      type: 'move' as const,
      payload: { move: e5 },
      cutsceneMs: 0,
      san: afterE5.san,
      clocks: createInitialClocks(300, 2000),
      timestamp: 2000,
    },
  };

  const replayed = replayMoveDeltasThroughEngine(
    initialState,
    [movesMap[1], movesMap[2]],
    'uid_w'
  );
  assert.equal(replayed.turn, 'w');
  assert.deepEqual(replayed.pieces, afterE5.state.pieces);

  // Verify normalizeMatchDocFromRtdb reconstructs stateSnapshot purely from initialPieces + moves (without storing stateSnapshot per turn)
  const deltaOnlyRtdbVal = {
    id: 'm_delta_only',
    mode: 'normal',
    matchSeed: 101,
    timeControlSeconds: 300,
    status: 'playing',
    outcome: 'playing',
    whiteUid: 'uid_w',
    blackUid: 'uid_b',
    players: {
      w: { uid: 'uid_w', displayName: 'WhitePlayer', avatarUrl: null },
      b: { uid: 'uid_b', displayName: 'BlackPlayer', avatarUrl: null },
    },
    initialPieces: initialState.pieces,
    initialTurn: 'w',
    moves: movesMap,
    activeTurn: 'w',
    stateVersion: 2,
    clocks: createInitialClocks(300, 2000),
  };

  const normalized = normalizeMatchDocFromRtdb(deltaOnlyRtdbVal, 'm_delta_only');
  assert.ok(normalized);
  assert.equal(normalized.stateSnapshot.turn, 'w');
  assert.deepEqual(normalized.stateSnapshot.pieces, afterE5.state.pieces);
  assert.equal(Object.keys(normalized.moves ?? {}).length, 2);
});

test('Levy Gotham cutscene clock pauses and RTDB stateSnapshot sync preserve awakened and levy_annihilation', async () => {
  const { sanitizeStateSnapshotForRtdb, normalizeMatchDocFromRtdb } = await import('./matchmaking.ts');

  assert.equal(
    getActionCutsceneMs(
      'move',
      { pieceId: 'bp', fromRow: 3, fromCol: 3, toRow: 4, toCol: 4 },
      { levyAwakening: true }
    ),
    2400
  );
  assert.equal(
    getActionCutsceneMs('skill', {
      pieceId: 'w_levy',
      fromRow: 4,
      fromCol: 4,
      toRow: 0,
      toCol: 0,
      skillId: 'laser_eye',
    }),
    2050
  );
  assert.equal(
    getActionCutsceneMs('skill', {
      pieceId: 'w_levy',
      fromRow: 4,
      fromCol: 4,
      toRow: 4,
      toCol: 4,
      skillId: 'annihilation',
    }),
    7200
  );

  const base = createOnlineModeState('anime_chaos', 909);
  const wLevy = base.pieces.find((p) => p.color === 'w' && p.heroId === 'levy_gotham')!;
  wLevy.awakened = true;
  base.pieces = [wLevy];
  base.status = 'levy_annihilation';
  base.winner = 'w';

  const serialized = sanitizeStateSnapshotForRtdb(base);
  const restored = normalizeMatchDocFromRtdb(
    {
      id: 'm_levy_rtdb',
      mode: 'anime_chaos',
      matchSeed: 909,
      timeControlSeconds: 300,
      status: 'finished',
      outcome: 'levy_annihilation',
      winner: 'w',
      whiteUid: 'uid_w',
      blackUid: 'uid_b',
      players: {
        w: { uid: 'uid_w', displayName: 'WhitePlayer', avatarUrl: null },
        b: { uid: 'uid_b', displayName: 'BlackPlayer', avatarUrl: null },
      },
      activeTurn: 'w',
      stateVersion: 5,
      stateSnapshot: serialized,
      clocks: createInitialClocks(300, 1000),
    },
    'm_levy_rtdb'
  );

  assert.ok(restored);
  assert.equal(restored.stateSnapshot.status, 'levy_annihilation');
  assert.equal(restored.stateSnapshot.pieces.length, 1);
  assert.equal(restored.stateSnapshot.pieces[0].heroId, 'levy_gotham');
  assert.equal(restored.stateSnapshot.pieces[0].awakened, true);
});




