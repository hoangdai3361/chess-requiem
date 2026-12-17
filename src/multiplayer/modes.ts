import { createGameStateFromPieces } from '../engine/rules';
import { AnimeHeroId, ChessMove, Color, GameState, Piece, PieceTier, PieceType } from '../engine/types';
import {
  OnlineActionType,
  OnlineMatchClocks,
  OnlineModeId,
  OnlineTimeControl,
  PrivateRoomPieceSpec,
} from './types';

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,18}$/;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): { valid: boolean; error?: string; trimmed: string; normalized: string } {
  const trimmed = raw.trim();
  const normalized = trimmed.toLowerCase();
  if (trimmed.length < 3) {
    return {
      valid: false,
      error: 'Username must be at least 3 characters.',
      trimmed,
      normalized,
    };
  }
  if (trimmed.length > 18) {
    return {
      valid: false,
      error: 'Username must be 18 characters or fewer.',
      trimmed,
      normalized,
    };
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: 'Only letters, numbers, and underscores (_) are allowed.',
      trimmed,
      normalized,
    };
  }
  return { valid: true, trimmed, normalized };
}

export function generateMatchSeed(): number {
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

export function generateRoomCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

/**
 * Deterministic Mulberry32 PRNG so both clients produce identical initial boards
 * from the same (mode, matchSeed).
 */
export function createSeededRng(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HERO_BASE_TYPES: Record<AnimeHeroId, PieceType> = {
  gojo: 'q',
  sukuna: 'q',
  saitama: 'q',
  dio: 'b',
  jotaro: 'b',
  king_crimson: 'q',
  levy_gotham: 'p',
};

function makeDeterministicPiece(
  id: string,
  type: PieceType,
  color: Color,
  row: number,
  col: number,
  tier: PieceTier,
  heroId?: AnimeHeroId
): Piece {
  const piece: Piece = {
    id,
    type,
    color,
    row,
    col,
    tier,
    hasMoved: false,
    cooldowns: {},
    usedOnce: {},
  };
  if (heroId) {
    piece.heroId = heroId;
  }
  return piece;
}

/**
 * Builds the deterministic initial GameState for any of the 4 online modes:
 * - `normal`: Pure orthodox chess
 * - `buffed`: Symmetric Buffed-tier armies
 * - `requiem`: Symmetric Requiem-tier armies
 * - `anime_chaos`: Randomized, mirrored non-King slots for Gojo, Sukuna, Saitama & DIO
 */
export function createOnlineModeState(mode: OnlineModeId, matchSeed: number): GameState {
  const backRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const baseTier: PieceTier =
    mode === 'buffed' ? 'buffed' : mode === 'requiem' ? 'requiem' : 'standard';

  const pieces: Piece[] = [];

  for (let col = 0; col < 8; col++) {
    pieces.push(
      makeDeterministicPiece(`b_${backRank[col]}_0_${col}`, backRank[col], 'b', 0, col, baseTier),
      makeDeterministicPiece(`b_p_1_${col}`, 'p', 'b', 1, col, baseTier),
      makeDeterministicPiece(`w_p_6_${col}`, 'p', 'w', 6, col, baseTier),
      makeDeterministicPiece(`w_${backRank[col]}_7_${col}`, backRank[col], 'w', 7, col, baseTier)
    );
  }

  if (mode === 'anime_chaos') {
    const rng = createSeededRng(matchSeed);
    // Pick a mirrored pawn slot (row 6 for White, row 1 for Black) for Levy Gotham
    // so Phase 1 Levy always starts as a valid Pawn (never on rank 1 or 8)
    const levyCol = Math.floor(rng() * 8);
    const levyWhiteSlot = { row: 6, col: levyCol };

    // Collect the remaining 14 non-King slots on White's side (rows 6 and 7, excluding King (7,4) and Levy's slot)
    const candidateSlots: Array<{ row: number; col: number }> = [];
    for (let col = 0; col < 8; col++) {
      if (col !== 4) {
        candidateSlots.push({ row: 7, col });
      }
      if (col !== levyCol) {
        candidateSlots.push({ row: 6, col });
      }
    }

    // Fisher-Yates shuffle using seeded PRNG
    for (let i = candidateSlots.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = candidateSlots[i];
      candidateSlots[i] = candidateSlots[j];
      candidateSlots[j] = tmp;
    }

    const otherHeroes: AnimeHeroId[] = ['gojo', 'sukuna', 'saitama', 'dio'];
    const placements: Array<{ heroId: AnimeHeroId; whiteSlot: { row: number; col: number } }> = [
      ...otherHeroes.map((heroId, idx) => ({ heroId, whiteSlot: candidateSlots[idx] })),
      { heroId: 'levy_gotham', whiteSlot: levyWhiteSlot },
    ];

    placements.forEach(({ heroId, whiteSlot }) => {
      const blackSlot = { row: 7 - whiteSlot.row, col: whiteSlot.col };
      const baseType = HERO_BASE_TYPES[heroId];

      // Replace White piece at whiteSlot
      const wIdx = pieces.findIndex(
        (p) => p.color === 'w' && p.row === whiteSlot.row && p.col === whiteSlot.col
      );
      if (wIdx >= 0) {
        pieces[wIdx] = makeDeterministicPiece(
          `w_anime_${heroId}`,
          baseType,
          'w',
          whiteSlot.row,
          whiteSlot.col,
          'anime',
          heroId
        );
      }

      // Mirror the exact same hero on Black's mirrored slot
      const bIdx = pieces.findIndex(
        (p) => p.color === 'b' && p.row === blackSlot.row && p.col === blackSlot.col
      );
      if (bIdx >= 0) {
        pieces[bIdx] = makeDeterministicPiece(
          `b_anime_${heroId}`,
          baseType,
          'b',
          blackSlot.row,
          blackSlot.col,
          'anime',
          heroId
        );
      }
    });
  }

  const baseState = createGameStateFromPieces(pieces, 'w');
  // Preserve full castling rights in online modes even if Anime Chaos replaces a corner rook
  return {
    ...baseState,
    castling: { wK: true, wQ: true, bK: true, bQ: true },
  };
}

/**
 * Converts runtime Piece instances into compact Firestore-safe PrivateRoomPieceSpec records
 * (never leaving undefined properties like heroId: undefined).
 */
export function serializePiecesToSpecs(pieces: Piece[]): PrivateRoomPieceSpec[] {
  return pieces.map((p) => {
    const spec: PrivateRoomPieceSpec = {
      color: p.color,
      type: p.type,
      tier: p.tier,
      row: p.row,
      col: p.col,
    };
    if (p.heroId) {
      spec.heroId = p.heroId;
    }
    return spec;
  });
}

/**
 * Reconstructs a deterministic GameState from Private Room custom piece specs.
 */
export function buildCustomOnlineState(
  specs: PrivateRoomPieceSpec[],
  turn: Color = 'w'
): GameState {
  const pieces: Piece[] = specs.map((spec, idx) =>
    makeDeterministicPiece(
      `${spec.color}_${spec.heroId ?? spec.type}_${idx}_${spec.row}_${spec.col}`,
      spec.type,
      spec.color,
      spec.row,
      spec.col,
      spec.tier,
      spec.heroId
    )
  );
  return createGameStateFromPieces(pieces, turn);
}

/**
 * Mirrors White pieces placed on White's half of the board (row >= 4 && color === 'w')
 * across to Black's side.
 */
export function mirrorPieceSpecs(specs: PrivateRoomPieceSpec[]): PrivateRoomPieceSpec[] {
  const bottom = specs.filter((p) => p.row >= 4 && p.color === 'w');
  const mirrored: PrivateRoomPieceSpec[] = bottom.map((p) => {
    const next: PrivateRoomPieceSpec = {
      color: 'b',
      type: p.type,
      tier: p.tier,
      row: 7 - p.row,
      col: p.col,
    };
    if (p.heroId) {
      next.heroId = p.heroId;
    }
    return next;
  });
  return [...bottom, ...mirrored];
}

/**
 * Duration (ms) to pause both players' clocks while an anime/tier cutscene plays out.
 */
export function getActionCutsceneMs(
  type: OnlineActionType,
  move?: ChessMove | null,
  extra?: { levyAwakening?: boolean }
): number {
  if (type === 'rewind') return 1400;
  if (extra?.levyAwakening) return 2400;
  if (type !== 'skill' || !move?.skillId) return 0;
  switch (move.skillId) {
    case 'unlimited_void':
      return 4400;
    case 'malevolent_shrine':
      return 5500;
    case 'serious_table_flip':
      return 3600;
    case 'road_roller':
      return 3600;
    case 'za_warudo':
      return 3300;
    case 'annihilation':
      return 7200;
    case 'time_erase':
      return 2300;
    case 'crimson_chop':
      return 1250;
    case 'serious_punch':
      return 1450;
    case 'hollow_purple':
      return 1350;
    case 'star_finger':
      return 1350;
    case 'laser_eye':
      return 2050;
    case 'cleave':
      return 950;
    case 'warp_strike':
      return 700;
    case 'shield_bash':
      return 600;
    case 'return_to_zero':
      return 1400;
    default:
      return 800;
  }
}

export const QUEUE_TICKET_MAX_AGE_MS = 180_000;

export interface CandidateQueueRecord {
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
  status: 'waiting' | 'matched';
  matchId: string | null;
  joinedAtMs: number | null;
}

/**
 * Filters out stale or self queue tickets and orders valid waiting candidates:
 * 1. Exact (mode + timeControl) matches first, followed by same-mode fallback matches.
 * 2. Freshest tickets (highest joinedAtMs, treating null pending timestamps as nowMs) first.
 */
export function filterAndOrderQueueCandidates(
  records: CandidateQueueRecord[],
  params: {
    myUid: string;
    mode: OnlineModeId;
    timeControl: OnlineTimeControl;
    nowMs: number;
    maxAgeMs?: number;
  }
): CandidateQueueRecord[] {
  const maxAge = params.maxAgeMs ?? QUEUE_TICKET_MAX_AGE_MS;
  const valid = records.filter((rec) => {
    if (!rec.uid || rec.uid === params.myUid) return false;
    if (rec.status !== 'waiting') return false;
    if (rec.mode !== params.mode) return false;
    if (rec.joinedAtMs !== null && params.nowMs - rec.joinedAtMs > maxAge) {
      return false;
    }
    return true;
  });

  return valid.sort((a, b) => {
    const aExactTc = a.timeControl === params.timeControl ? 1 : 0;
    const bExactTc = b.timeControl === params.timeControl ? 1 : 0;
    if (aExactTc !== bExactTc) {
      return bExactTc - aExactTc;
    }
    const aTime = a.joinedAtMs ?? params.nowMs;
    const bTime = b.joinedAtMs ?? params.nowMs;
    if (aTime !== bTime) {
      return bTime - aTime;
    }
    return a.uid.localeCompare(b.uid);
  });
}

export function createInitialClocks(
  timeControlSeconds: OnlineTimeControl,
  nowMs: number
): OnlineMatchClocks {
  const initialMs = Math.max(0, Math.round(timeControlSeconds * 1000));
  const safeNowMs = Math.max(0, Math.round(nowMs));
  return {
    whiteMs: initialMs,
    blackMs: initialMs,
    lastTickAt: safeNowMs,
    clockPausedUntil: safeNowMs,
  };
}

/**
 * Computes elapsed turn milliseconds strictly on the moving player's local device clock,
 * respecting any cutscene pause window without subtracting cross-device `Date.now()` values.
 */
export function computeLocalTurnElapsedMs(params: {
  turnActivatedAtLocalMs: number;
  cutscenePauseDurationMs: number;
  nowLocalMs: number;
}): number {
  const pauseMs = Math.max(0, params.cutscenePauseDurationMs);
  const effectiveStart = params.turnActivatedAtLocalMs + pauseMs;
  return Math.max(0, Math.round(params.nowLocalMs - effectiveStart));
}

/**
 * Computes updated authoritative clock values when `movingColor` commits an action.
 * Uses `localTurnElapsedMs` (measured on the moving player's own device) to avoid
 * cross-device `Date.now()` skew, and clamps `lastTickAt` so it never moves backwards.
 */
export function computeSyncedClocks(
  prev: OnlineMatchClocks,
  movingColor: Color,
  nowMs: number,
  cutsceneMs: number,
  timeControlSeconds: OnlineTimeControl,
  localTurnElapsedMs?: number
): OnlineMatchClocks {
  const clampedTickAt = Math.max(0, Math.round(Math.max(prev.lastTickAt, nowMs)));
  const nextPausedUntil = clampedTickAt + Math.max(0, Math.round(cutsceneMs));

  if (timeControlSeconds === 0) {
    return {
      whiteMs: 0,
      blackMs: 0,
      lastTickAt: clampedTickAt,
      clockPausedUntil: nextPausedUntil,
    };
  }

  const elapsedMs =
    typeof localTurnElapsedMs === 'number' && Number.isFinite(localTurnElapsedMs)
      ? Math.max(0, Math.round(localTurnElapsedMs))
      : Math.max(0, Math.round(nowMs - Math.max(prev.lastTickAt, prev.clockPausedUntil)));

  const whiteMs =
    movingColor === 'w'
      ? Math.max(0, Math.round(prev.whiteMs - elapsedMs))
      : Math.max(0, Math.round(prev.whiteMs));
  const blackMs =
    movingColor === 'b'
      ? Math.max(0, Math.round(prev.blackMs - elapsedMs))
      : Math.max(0, Math.round(prev.blackMs));

  return {
    whiteMs,
    blackMs,
    lastTickAt: clampedTickAt,
    clockPausedUntil: nextPausedUntil,
  };
}

/**
 * Pure helper to calculate live clock display values for both sides at `nowMs`.
 */
export function getLiveClockRemainingMs(
  clocks: OnlineMatchClocks,
  activeTurn: Color,
  nowMs: number,
  timeControlSeconds: OnlineTimeControl,
  status: 'playing' | 'finished'
): { whiteMs: number; blackMs: number; isPaused: boolean } {
  if (timeControlSeconds === 0) {
    return { whiteMs: 0, blackMs: 0, isPaused: false };
  }
  if (status !== 'playing') {
    return { whiteMs: clocks.whiteMs, blackMs: clocks.blackMs, isPaused: false };
  }
  const isPaused = nowMs < clocks.clockPausedUntil;
  const effectiveStart = Math.max(clocks.lastTickAt, clocks.clockPausedUntil);
  const elapsed = isPaused ? 0 : Math.max(0, nowMs - effectiveStart);

  return {
    whiteMs: activeTurn === 'w' ? Math.max(0, clocks.whiteMs - elapsed) : clocks.whiteMs,
    blackMs: activeTurn === 'b' ? Math.max(0, clocks.blackMs - elapsed) : clocks.blackMs,
    isPaused,
  };
}

/**
 * Returns true when the board should be flipped so the player's color sits at the bottom.
 */
export function shouldFlipBoardForPlayer(playerColor: Color): boolean {
  return playerColor === 'b';
}

/**
 * Resolves staging board orientation in Private Rooms before teams are finalized:
 * - Room Owner choosing 'b' sees Black at the bottom immediately.
 * - All other staging states keep White at the bottom until match assignment completes.
 */
export function shouldFlipStagingBoard(params: {
  isHost: boolean;
  hostColorChoice: Color | 'random';
}): boolean {
  if (!params.isHost) return false;
  return params.hostColorChoice === 'b';
}

/**
 * Returns top and bottom color assignments matching `flipped`.
 */
export function getBoardOrientationColors(flipped: boolean): {
  topColor: Color;
  bottomColor: Color;
} {
  return flipped ? { topColor: 'w', bottomColor: 'b' } : { topColor: 'b', bottomColor: 'w' };
}

/**
 * Always derives the player's match color strictly from the live match UIDs and
 * `auth.currentUser?.uid`. Returns `null` if unsigned or not a match participant.
 */
export function deriveOnlineMatchColor(
  match: {
    whiteUid?: string | null;
    blackUid?: string | null;
    activeTurn?: Color | null;
  } | null | undefined,
  currentUid: string | null | undefined
): Color | null {
  if (!match || !currentUid) return null;
  if (match.whiteUid === currentUid && match.blackUid === currentUid) {
    return match.activeTurn === 'b' ? 'b' : 'w';
  }
  return match.whiteUid === currentUid
    ? 'w'
    : match.blackUid === currentUid
    ? 'b'
    : null;
}

/**
 * Validates that a live `auth.currentUser?.uid` exists and has not drifted from any
 * React-cached actor UID due to a cross-tab account switch.
 */
export function resolveLiveActorUid(
  liveAuthUid: string | null | undefined,
  cachedActorUid?: string | null | undefined
): string {
  if (!liveAuthUid) {
    throw new Error('Your online session is no longer signed in. Please sign in to continue.');
  }
  if (cachedActorUid && cachedActorUid !== liveAuthUid) {
    throw new Error(
      'Your signed-in account changed in another tab. Refresh or switch back to the matching account before continuing.'
    );
  }
  return liveAuthUid;
}

