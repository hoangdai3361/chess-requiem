import { onAuthStateChanged } from 'firebase/auth';
import {
  get,
  limitToLast,
  onDisconnect,
  onValue,
  push,
  query,
  ref,
  remove,
  runTransaction,
  serverTimestamp as rtdbServerTimestamp,
  set,
  update,
} from 'firebase/database';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot as firestoreOnSnapshot,
  query as firestoreQuery,
  serverTimestamp as firestoreServerTimestamp,
  setDoc as firestoreSetDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  rtdb,
  stripUndefined,
} from '../lib/firebase';
import {
  applyMove,
  cloneState,
  getPieceAt,
  getPieceById,
} from '../engine/rules';
import { ActiveZone, ChessMove, Color, GameState, Piece } from '../engine/types';
import { sanitizeAvatarDataUrl } from '../utils/storage';
import {
  buildCustomOnlineState,
  CandidateQueueRecord,
  computeLocalTurnElapsedMs,
  computeSyncedClocks,
  createInitialClocks,
  createOnlineModeState,
  deriveOnlineMatchColor,
  filterAndOrderQueueCandidates,
  generateMatchSeed,
  generateRoomCode,
  normalizeRoomCode,
  QUEUE_TICKET_MAX_AGE_MS,
  resolveLiveActorUid,
  serializePiecesToSpecs,
  validateUsername,
} from './modes';
import {
  normalizeOnlineTimeControl,
  OnlineActionType,
  OnlineLastAction,
  OnlineMatchClocks,
  OnlineMatchDoc,
  OnlineModeId,
  OnlineMoveDelta,
  OnlineTimeControl,
  PrivateRoomDoc,
  PrivateRoomPieceSpec,
  QueueCounts,
  QueueEntryDoc,
} from './types';

export const MATCHMAKING_QUEUE_QUERY_LIMIT = 20;

function makeMatchId(): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `m_${Date.now().toString(36)}_${rand}`;
}

function extractTimestampMs(raw: unknown): number | null {
  if (!raw) return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'toMillis' in raw &&
    typeof (raw as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return null;
}

/**
 * Encodes object keys (such as `positionCounts` FEN/board keys) so they never contain
 * characters disallowed by Firebase Realtime Database (`.`, `$`, `#`, `[`, `]`, `/`).
 */
export function encodeRtdbKey(key: string): string {
  return encodeURIComponent(key).replace(/\./g, '%2E');
}

export function decodeRtdbKey(encoded: string): string {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return encoded;
  }
}

function toArrayFromRtdb<T>(raw: unknown): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter((item) => item !== undefined && item !== null) as T[];
  }
  if (typeof raw === 'object') {
    return Object.values(raw as Record<string, T>).filter(
      (item) => item !== undefined && item !== null
    );
  }
  return [];
}

interface LocalTurnClockTracker {
  stateVersion: number;
  activeTurn: Color;
  turnActivatedAtLocalMs: number;
  cutscenePauseDurationMs: number;
}

const localTurnClockByMatchId = new Map<string, LocalTurnClockTracker>();

function recordLocalTurnActivation(match: OnlineMatchDoc): void {
  const prev = localTurnClockByMatchId.get(match.id);
  if (
    prev &&
    prev.stateVersion === match.stateVersion &&
    prev.activeTurn === match.activeTurn
  ) {
    return;
  }
  const cutscenePauseDurationMs = Math.max(
    0,
    (match.clocks?.clockPausedUntil ?? 0) - (match.clocks?.lastTickAt ?? 0)
  );
  localTurnClockByMatchId.set(match.id, {
    stateVersion: match.stateVersion,
    activeTurn: match.activeTurn,
    turnActivatedAtLocalMs: Date.now(),
    cutscenePauseDurationMs,
  });
}

export function sanitizeStateSnapshotForRtdb(state: GameState): Record<string, unknown> {
  const encodedPositionCounts: Record<string, number> = {};
  if (state.positionCounts && typeof state.positionCounts === 'object') {
    for (const [k, v] of Object.entries(state.positionCounts)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        encodedPositionCounts[encodeRtdbKey(k)] = v;
      }
    }
  }

  return stripUndefined({
    pieces: (state.pieces ?? []).map((p) => {
      const piece: Record<string, unknown> = {
        id: p.id,
        type: p.type,
        color: p.color,
        row: p.row,
        col: p.col,
        tier: p.tier,
        hasMoved: Boolean(p.hasMoved),
        cooldowns: p.cooldowns ?? {},
        usedOnce: p.usedOnce ?? {},
      };
      if (p.heroId) {
        piece.heroId = p.heroId;
      }
      if (p.awakened) {
        piece.awakened = true;
      }
      return piece;
    }),
    turn: state.turn,
    castling: {
      wK: Boolean(state.castling?.wK),
      wQ: Boolean(state.castling?.wQ),
      bK: Boolean(state.castling?.bK),
      bQ: Boolean(state.castling?.bQ),
    },
    enPassantTarget: state.enPassantTarget ?? null,
    halfmoveClock: state.halfmoveClock ?? 0,
    fullmoveNumber: state.fullmoveNumber ?? 1,
    activeZones: state.activeZones ?? [],
    extraTurnsRemaining: state.extraTurnsRemaining ?? 0,
    timeStopOwner: state.timeStopOwner ?? null,
    timeStopSource: state.timeStopSource ?? null,
    positionCounts: encodedPositionCounts,
    status: state.status,
    winner: state.winner ?? null,
    inCheck: state.inCheck ?? null,
  });
}

export function normalizeStateSnapshotFromRtdb(raw: unknown): GameState {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawPieces = toArrayFromRtdb<Record<string, unknown>>(s.pieces);
  const pieces: Piece[] = rawPieces.map((p, idx) => {
    const piece: Piece = {
      id: typeof p.id === 'string' ? p.id : `p_${idx}`,
      type: (p.type as Piece['type']) ?? 'p',
      color: p.color === 'b' ? 'b' : 'w',
      row: typeof p.row === 'number' ? p.row : 0,
      col: typeof p.col === 'number' ? p.col : 0,
      tier: (p.tier as Piece['tier']) ?? 'standard',
      hasMoved: Boolean(p.hasMoved),
      cooldowns:
        p.cooldowns && typeof p.cooldowns === 'object'
          ? (p.cooldowns as Record<string, number>)
          : {},
      usedOnce:
        p.usedOnce && typeof p.usedOnce === 'object'
          ? (p.usedOnce as Record<string, boolean>)
          : {},
    };
    if (typeof p.heroId === 'string' && p.heroId) {
      piece.heroId = p.heroId as Piece['heroId'];
    }
    if (p.awakened === true) {
      piece.awakened = true;
    }
    return piece;
  });

  const decodedPositionCounts: Record<string, number> = {};
  if (s.positionCounts && typeof s.positionCounts === 'object') {
    for (const [k, v] of Object.entries(s.positionCounts as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        decodedPositionCounts[decodeRtdbKey(k)] = v;
      }
    }
  }

  const rawCastling =
    s.castling && typeof s.castling === 'object'
      ? (s.castling as Record<string, unknown>)
      : {};

  return {
    pieces,
    turn: s.turn === 'b' ? 'b' : 'w',
    castling: {
      wK: Boolean(rawCastling.wK),
      wQ: Boolean(rawCastling.wQ),
      bK: Boolean(rawCastling.bK),
      bQ: Boolean(rawCastling.bQ),
    },
    enPassantTarget:
      s.enPassantTarget &&
      typeof s.enPassantTarget === 'object' &&
      typeof (s.enPassantTarget as { row?: unknown }).row === 'number' &&
      typeof (s.enPassantTarget as { col?: unknown }).col === 'number'
        ? {
            row: (s.enPassantTarget as { row: number }).row,
            col: (s.enPassantTarget as { col: number }).col,
          }
        : null,
    halfmoveClock: typeof s.halfmoveClock === 'number' ? s.halfmoveClock : 0,
    fullmoveNumber: typeof s.fullmoveNumber === 'number' ? s.fullmoveNumber : 1,
    activeZones: toArrayFromRtdb<ActiveZone>(s.activeZones),
    extraTurnsRemaining:
      typeof s.extraTurnsRemaining === 'number' ? s.extraTurnsRemaining : 0,
    timeStopOwner:
      s.timeStopOwner === 'w' || s.timeStopOwner === 'b' ? s.timeStopOwner : null,
    timeStopSource:
      s.timeStopSource === 'za_warudo' ||
      s.timeStopSource === 'unlimited_void' ||
      s.timeStopSource === 'time_erase'
        ? s.timeStopSource
        : null,
    positionCounts: decodedPositionCounts,
    status: (typeof s.status === 'string' ? s.status : 'playing') as GameState['status'],
    winner:
      s.winner === 'w' || s.winner === 'b' || s.winner === 'draw' ? s.winner : null,
    inCheck: s.inCheck === 'w' || s.inCheck === 'b' ? s.inCheck : null,
  };
}

function parsePieceSpecsFromRtdb(raw: unknown): PrivateRoomPieceSpec[] {
  const rawPieces = toArrayFromRtdb<Record<string, unknown>>(raw);
  return rawPieces.map((p) => {
    const spec: PrivateRoomPieceSpec = {
      color: p.color === 'b' ? 'b' : 'w',
      type: (p.type as PrivateRoomPieceSpec['type']) ?? 'p',
      tier: (p.tier as PrivateRoomPieceSpec['tier']) ?? 'standard',
      row: typeof p.row === 'number' ? p.row : 0,
      col: typeof p.col === 'number' ? p.col : 0,
    };
    if (typeof p.heroId === 'string' && p.heroId) {
      spec.heroId = p.heroId as PrivateRoomPieceSpec['heroId'];
    }
    return spec;
  });
}

function parseMoveDeltasFromRtdb(raw: unknown): OnlineMoveDelta[] {
  if (!raw || typeof raw !== 'object') return [];
  const entries = Array.isArray(raw)
    ? raw
    : Object.values(raw as Record<string, unknown>);
  const parsed: OnlineMoveDelta[] = [];

  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    if (typeof m.seq !== 'number' || typeof m.actorUid !== 'string') continue;
    const rawClocks =
      m.clocks && typeof m.clocks === 'object'
        ? (m.clocks as Record<string, unknown>)
        : {};
    const delta: OnlineMoveDelta = {
      seq: m.seq,
      actorUid: m.actorUid,
      type: (typeof m.type === 'string' ? m.type : 'move') as OnlineActionType,
      payload:
        m.payload && typeof m.payload === 'object'
          ? (m.payload as Record<string, unknown>)
          : null,
      cutsceneMs: typeof m.cutsceneMs === 'number' ? m.cutsceneMs : 0,
      clocks: {
        whiteMs: typeof rawClocks.whiteMs === 'number' ? rawClocks.whiteMs : 300_000,
        blackMs: typeof rawClocks.blackMs === 'number' ? rawClocks.blackMs : 300_000,
        lastTickAt:
          typeof rawClocks.lastTickAt === 'number' ? rawClocks.lastTickAt : Date.now(),
        clockPausedUntil:
          typeof rawClocks.clockPausedUntil === 'number'
            ? rawClocks.clockPausedUntil
            : Date.now(),
      },
      timestamp: typeof m.timestamp === 'number' ? m.timestamp : Date.now(),
    };
    if (typeof m.san === 'string') {
      delta.san = m.san;
    }
    parsed.push(delta);
  }

  parsed.sort((a, b) => a.seq - b.seq);
  return parsed;
}

/**
 * Applies a sequence of compact `OnlineMoveDelta` records sequentially through
 * the local deterministic `rules.ts` engine starting from `baseState`.
 */
export function replayMoveDeltasThroughEngine(
  baseState: GameState,
  deltas: OnlineMoveDelta[],
  whiteUid: string
): GameState {
  let currentState = cloneState(baseState);
  const historyStack: GameState[] = [];

  for (const delta of deltas) {
    if (delta.type === 'move' || delta.type === 'skill' || delta.type === 'pass') {
      const rawMove = delta.payload?.move as ChessMove | undefined;
      if (!rawMove) continue;
      historyStack.push(cloneState(currentState));

      let resolvedMove: ChessMove = { ...rawMove };
      if (!rawMove.isPassTurn) {
        const piece =
          getPieceById(currentState.pieces, rawMove.pieceId) ??
          getPieceAt(currentState.pieces, rawMove.fromRow, rawMove.fromCol);
        if (piece) {
          resolvedMove = { ...resolvedMove, pieceId: piece.id };
        }
        if (rawMove.targetPieceId) {
          const target =
            getPieceById(currentState.pieces, rawMove.targetPieceId) ??
            getPieceAt(currentState.pieces, rawMove.toRow, rawMove.toCol);
          if (target) {
            resolvedMove = { ...resolvedMove, targetPieceId: target.id };
          }
        }
      }

      currentState = applyMove(currentState, resolvedMove, {
        requireMovedForAnimeSkills: true,
      }).state;
    } else if (delta.type === 'rewind') {
      const rewindSteps =
        typeof delta.payload?.rewindSteps === 'number'
          ? Math.max(1, Math.min(4, Math.floor(delta.payload.rewindSteps)))
          : 2;
      const targetIdx = Math.max(0, historyStack.length - rewindSteps);
      const restored = historyStack[targetIdx]
        ? cloneState(historyStack[targetIdx])
        : cloneState(currentState);
      historyStack.length = targetIdx;

      const actorColor: Color = delta.actorUid === whiteUid ? 'w' : 'b';
      for (const p of restored.pieces) {
        if (p.color === actorColor && p.type === 'k' && p.tier === 'requiem') {
          p.usedOnce = { ...p.usedOnce, return_to_zero: true };
        }
      }
      currentState = restored;
    } else if (delta.type === 'resign') {
      const actorColor: Color = delta.actorUid === whiteUid ? 'w' : 'b';
      const winner: Color = actorColor === 'w' ? 'b' : 'w';
      currentState = {
        ...currentState,
        status: 'resigned',
        winner,
      };
    } else if (delta.type === 'draw') {
      currentState = {
        ...currentState,
        status: 'draw_agreement',
        winner: 'draw',
      };
    } else if (delta.type === 'timeout') {
      const flaggedColor: Color =
        delta.payload?.flaggedColor === 'w'
          ? 'w'
          : delta.payload?.flaggedColor === 'b'
          ? 'b'
          : currentState.turn;
      const winner: Color = flaggedColor === 'w' ? 'b' : 'w';
      currentState = {
        ...currentState,
        status: 'timeout',
        winner,
      };
    }
  }

  return currentState;
}

export function normalizeMatchDocFromRtdb(
  raw: unknown,
  fallbackMatchId?: string
): OnlineMatchDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const whiteUid = typeof d.whiteUid === 'string' ? d.whiteUid : '';
  const blackUid = typeof d.blackUid === 'string' ? d.blackUid : '';
  if (!whiteUid || !blackUid) return null;

  const mode: OnlineModeId =
    d.mode === 'normal' ||
    d.mode === 'buffed' ||
    d.mode === 'requiem' ||
    d.mode === 'anime_chaos'
      ? d.mode
      : 'normal';
  const matchSeed = typeof d.matchSeed === 'number' ? d.matchSeed : 1;

  const rawPlayers =
    d.players && typeof d.players === 'object'
      ? (d.players as Record<string, Record<string, unknown>>)
      : {};
  const rawW = rawPlayers.w && typeof rawPlayers.w === 'object' ? rawPlayers.w : {};
  const rawB = rawPlayers.b && typeof rawPlayers.b === 'object' ? rawPlayers.b : {};

  const rawClocks =
    d.clocks && typeof d.clocks === 'object'
      ? (d.clocks as Record<string, unknown>)
      : {};
  const rawRematch =
    d.rematchOffers && typeof d.rematchOffers === 'object'
      ? (d.rematchOffers as Record<string, unknown>)
      : {};

  const initialPieces = parsePieceSpecsFromRtdb(d.initialPieces);
  const initialTurn: Color = d.initialTurn === 'b' ? 'b' : 'w';
  const isCustomSetup = Boolean(d.isCustomSetup);

  let baseState: GameState;
  if (initialPieces.length > 0) {
    if (isCustomSetup) {
      baseState = buildCustomOnlineState(initialPieces, initialTurn);
    } else {
      baseState = createOnlineModeState(mode, matchSeed);
    }
  } else if (d.stateSnapshot && typeof d.stateSnapshot === 'object') {
    baseState = normalizeStateSnapshotFromRtdb(d.stateSnapshot);
  } else {
    baseState = createOnlineModeState(mode, matchSeed);
  }

  const deltas = parseMoveDeltasFromRtdb(d.moves);
  const stateSnapshot =
    deltas.length > 0
      ? replayMoveDeltasThroughEngine(baseState, deltas, whiteUid)
      : d.stateSnapshot && typeof d.stateSnapshot === 'object'
      ? normalizeStateSnapshotFromRtdb(d.stateSnapshot)
      : baseState;

  const latestDelta = deltas.length > 0 ? deltas[deltas.length - 1] : null;
  const effectiveVersion =
    latestDelta !== null
      ? Math.max(
          typeof d.stateVersion === 'number' ? d.stateVersion : 0,
          latestDelta.seq
        )
      : typeof d.stateVersion === 'number'
      ? d.stateVersion
      : 0;

  const effectiveClocks: OnlineMatchClocks = latestDelta
    ? latestDelta.clocks
    : {
        whiteMs: typeof rawClocks.whiteMs === 'number' ? rawClocks.whiteMs : 300_000,
        blackMs: typeof rawClocks.blackMs === 'number' ? rawClocks.blackMs : 300_000,
        lastTickAt:
          typeof rawClocks.lastTickAt === 'number' ? rawClocks.lastTickAt : Date.now(),
        clockPausedUntil:
          typeof rawClocks.clockPausedUntil === 'number'
            ? rawClocks.clockPausedUntil
            : Date.now(),
      };

  const effectiveLastAction: OnlineLastAction | null = latestDelta
    ? {
        seq: latestDelta.seq,
        actorUid: latestDelta.actorUid,
        type: latestDelta.type,
        payload: latestDelta.payload,
        cutsceneMs: latestDelta.cutsceneMs,
        ...(latestDelta.san ? { san: latestDelta.san } : {}),
        serverTimestamp: latestDelta.timestamp,
      }
    : d.lastAction && typeof d.lastAction === 'object'
    ? (d.lastAction as OnlineLastAction)
    : null;

  const effectiveStatus: 'playing' | 'finished' =
    d.status === 'finished' || stateSnapshot.status !== 'playing'
      ? 'finished'
      : 'playing';

  const effectiveOutcome: GameState['status'] =
    stateSnapshot.status !== 'playing'
      ? stateSnapshot.status
      : ((typeof d.outcome === 'string'
          ? d.outcome
          : stateSnapshot.status) as GameState['status']);

  const effectiveWinner: Color | 'draw' | null =
    stateSnapshot.winner ??
    (d.winner === 'w' || d.winner === 'b' || d.winner === 'draw' ? d.winner : null);

  const movesMap: Record<string, OnlineMoveDelta> = {};
  for (const delta of deltas) {
    movesMap[String(delta.seq)] = delta;
  }

  return {
    id: typeof d.id === 'string' ? d.id : fallbackMatchId ?? '',
    mode,
    matchSeed,
    timeControlSeconds:
      d.timeControlSeconds === 0 ||
      d.timeControlSeconds === 180 ||
      d.timeControlSeconds === 300 ||
      d.timeControlSeconds === 600
        ? d.timeControlSeconds
        : 300,
    initialPieces:
      initialPieces.length > 0
        ? initialPieces
        : serializePiecesToSpecs(baseState.pieces),
    initialTurn,
    isCustomMatch: Boolean(d.isCustomMatch || d.isCustomSetup),
    moves: movesMap,
    status: effectiveStatus,
    outcome: effectiveOutcome,
    winner: effectiveWinner,
    whiteUid,
    blackUid,
    players: {
      w: {
        uid: typeof rawW.uid === 'string' ? rawW.uid : whiteUid,
        displayName:
          typeof rawW.displayName === 'string' ? rawW.displayName : 'White',
        avatarUrl: sanitizeAvatarDataUrl(rawW.avatarUrl),
      },
      b: {
        uid: typeof rawB.uid === 'string' ? rawB.uid : blackUid,
        displayName:
          typeof rawB.displayName === 'string' ? rawB.displayName : 'Black',
        avatarUrl: sanitizeAvatarDataUrl(rawB.avatarUrl),
      },
    },
    activeTurn: stateSnapshot.turn,
    stateVersion: effectiveVersion,
    stateSnapshot,
    lastAction: effectiveLastAction,
    clocks: effectiveClocks,
    drawOfferBy:
      d.drawOfferBy === 'w' || d.drawOfferBy === 'b' ? d.drawOfferBy : null,
    rematchOffers: {
      w: Boolean(rawRematch.w),
      b: Boolean(rawRematch.b),
    },
    rematchMatchId:
      typeof d.rematchMatchId === 'string' ? d.rematchMatchId : null,
    createdAt: d.createdAt ?? Date.now(),
    updatedAt: d.updatedAt ?? Date.now(),
  };
}

export function normalizePrivateRoomDocFromRtdb(
  raw: unknown,
  fallbackRoomCode?: string
): PrivateRoomDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const roomCode =
    typeof d.roomCode === 'string' ? d.roomCode : fallbackRoomCode ?? '';
  const hostUid = typeof d.hostUid === 'string' ? d.hostUid : '';
  if (!roomCode || !hostUid) return null;

  const customPieces = parsePieceSpecsFromRtdb(d.customPieces);

  const mode: OnlineModeId =
    d.mode === 'normal' ||
    d.mode === 'buffed' ||
    d.mode === 'requiem' ||
    d.mode === 'anime_chaos'
      ? d.mode
      : 'normal';

  const rawTc =
    d.timeControl === 0 ||
    d.timeControl === 180 ||
    d.timeControl === 300 ||
    d.timeControl === 600
      ? d.timeControl
      : 300;

  return {
    roomCode,
    hostUid,
    hostDisplayName:
      typeof d.hostDisplayName === 'string' ? d.hostDisplayName : 'Host',
    hostAvatarUrl: sanitizeAvatarDataUrl(d.hostAvatarUrl),
    guestUid: typeof d.guestUid === 'string' ? d.guestUid : null,
    guestDisplayName:
      typeof d.guestDisplayName === 'string' ? d.guestDisplayName : null,
    guestAvatarUrl: sanitizeAvatarDataUrl(d.guestAvatarUrl),
    invitedUid: typeof d.invitedUid === 'string' && d.invitedUid ? d.invitedUid : null,
    invitedDisplayName:
      typeof d.invitedDisplayName === 'string' && d.invitedDisplayName
        ? d.invitedDisplayName
        : null,
    invitedNormalizedName:
      typeof d.invitedNormalizedName === 'string' && d.invitedNormalizedName
        ? d.invitedNormalizedName.trim().toLowerCase()
        : typeof d.invitedDisplayName === 'string' && d.invitedDisplayName
        ? d.invitedDisplayName.trim().toLowerCase()
        : null,
    mode,
    timeControl: normalizeOnlineTimeControl(mode, rawTc),
    status:
      d.status === 'ready' ||
      d.status === 'started' ||
      d.status === 'cancelled'
        ? d.status
        : 'open',
    matchId: typeof d.matchId === 'string' ? d.matchId : null,
    customPieces,
    customTurn: d.customTurn === 'b' ? 'b' : 'w',
    createdAt: d.createdAt ?? Date.now(),
    updatedAt: d.updatedAt ?? Date.now(),
  };
}

export function getLiveMatchColor(
  match: Pick<OnlineMatchDoc, 'whiteUid' | 'blackUid'> | null | undefined
): Color | null {
  return deriveOnlineMatchColor(match, auth.currentUser?.uid ?? null);
}

/**
 * Creates the initial RTDB match payload storing the starting board configuration
 * (`initialPieces`, `initialTurn`, `mode`, `matchSeed`, `timeControlSeconds`, `players: { w, b }`) ONCE.
 * Turn actions append compact deltas to `/matches/{matchId}/moves/{seq}` instead of re-uploading the full board.
 */
function buildNewMatchPayload(params: {
  matchId: string;
  mode: OnlineModeId;
  timeControlSeconds: OnlineTimeControl;
  white: { uid: string; displayName: string; avatarUrl?: string | null };
  black: { uid: string; displayName: string; avatarUrl?: string | null };
  initialStateOverride?: GameState;
  isCustomMatch?: boolean;
}): Record<string, unknown> {
  const matchSeed = generateMatchSeed();
  const initialState =
    params.initialStateOverride ?? createOnlineModeState(params.mode, matchSeed);
  const initialPieces = serializePiecesToSpecs(initialState.pieces);
  const nowMs = Date.now();
  const nowTs = rtdbServerTimestamp();

  return stripUndefined({
    id: params.matchId,
    mode: params.mode,
    matchSeed,
    timeControlSeconds: params.timeControlSeconds,
    initialPieces,
    initialTurn: initialState.turn,
    isCustomSetup: Boolean(params.initialStateOverride),
    isCustomMatch: Boolean(params.isCustomMatch || params.initialStateOverride),
    status: 'playing',
    outcome: 'playing',
    winner: null,
    whiteUid: params.white.uid,
    blackUid: params.black.uid,
    players: {
      w: {
        uid: params.white.uid,
        displayName: params.white.displayName,
        avatarUrl: sanitizeAvatarDataUrl(params.white.avatarUrl),
      },
      b: {
        uid: params.black.uid,
        displayName: params.black.displayName,
        avatarUrl: sanitizeAvatarDataUrl(params.black.avatarUrl),
      },
    },
    activeTurn: initialState.turn,
    stateVersion: 0,
    lastAction: null,
    clocks: createInitialClocks(params.timeControlSeconds, nowMs),
    drawOfferBy: null,
    rematchOffers: { w: false, b: false },
    rematchMatchId: null,
    createdAt: nowTs,
    updatedAt: nowTs,
  });
}

/**
 * Live RTDB listener for waiting players across all 4 online modes (excluding stale abandoned tickets).
 */
export function subscribeQueueCounts(
  onCounts: (counts: QueueCounts) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    ref(rtdb, 'matchmaking_queue'),
    limitToLast(MATCHMAKING_QUEUE_QUERY_LIMIT)
  );
  return onValue(
    q,
    (snapshot) => {
      const nowMs = Date.now();
      const counts: QueueCounts = {
        normal: 0,
        buffed: 0,
        requiem: 0,
        anime_chaos: 0,
      };
      const val = snapshot.val() as Record<string, Partial<QueueEntryDoc>> | null;
      if (val && typeof val === 'object') {
        for (const data of Object.values(val)) {
          if (!data || data.status !== 'waiting') continue;
          const joinedAtMs = extractTimestampMs(data.joinedAt);
          if (joinedAtMs !== null && nowMs - joinedAtMs > QUEUE_TICKET_MAX_AGE_MS) {
            continue;
          }
          if (
            data.mode === 'normal' ||
            data.mode === 'buffed' ||
            data.mode === 'requiem' ||
            data.mode === 'anime_chaos'
          ) {
            counts[data.mode] += 1;
          }
        }
      }
      onCounts(counts);
    },
    (err) => {
      console.warn('RTDB queue count listener error:', err);
      onError?.(err);
    }
  );
}

async function tryPairWithCandidate(params: {
  liveUid: string;
  displayName: string;
  cleanAvatar: string | null;
  mode: OnlineModeId;
  opponentUid: string;
}): Promise<string | null> {
  const { liveUid, displayName, cleanAvatar, mode, opponentUid } = params;
  if (!opponentUid || opponentUid === liveUid) return null;

  const oppQueueRef = ref(rtdb, `matchmaking_queue/${opponentUid}`);
  const matchId = makeMatchId();
  const matchRef = ref(rtdb, `matches/${matchId}`);

  try {
    const preSnap = await get(oppQueueRef);
    if (!preSnap.exists()) return null;
    const preData = preSnap.val() as QueueEntryDoc;
    if (preData.status !== 'waiting' || preData.mode !== mode) {
      return null;
    }
    const oppJoinedMs = extractTimestampMs(preData.joinedAt);
    if (oppJoinedMs !== null && Date.now() - oppJoinedMs > QUEUE_TICKET_MAX_AGE_MS) {
      return null;
    }

    const iAmWhite = Math.random() < 0.5;
    const oppAvatar = sanitizeAvatarDataUrl(preData.avatarUrl);
    const oppUid = preData.uid || opponentUid;
    const white = iAmWhite
      ? { uid: liveUid, displayName, avatarUrl: cleanAvatar }
      : { uid: oppUid, displayName: preData.displayName, avatarUrl: oppAvatar };
    const black = iAmWhite
      ? { uid: oppUid, displayName: preData.displayName, avatarUrl: oppAvatar }
      : { uid: liveUid, displayName, avatarUrl: cleanAvatar };

    const matchDoc = buildNewMatchPayload({
      matchId,
      mode,
      timeControlSeconds: normalizeOnlineTimeControl(mode, preData.timeControl),
      white,
      black,
    });

    await set(matchRef, matchDoc);

    const txResult = await runTransaction(oppQueueRef, (current: unknown) => {
      if (current === null) return current;
      const opp = current as QueueEntryDoc;
      if (opp.status !== 'waiting' || opp.mode !== mode) {
        return;
      }
      const joinedMs = extractTimestampMs(opp.joinedAt);
      if (joinedMs !== null && Date.now() - joinedMs > QUEUE_TICKET_MAX_AGE_MS) {
        return;
      }
      return {
        ...opp,
        status: 'matched',
        matchId,
      };
    });

    const afterVal = txResult.snapshot.val() as QueueEntryDoc | null;
    if (txResult.committed && afterVal?.status === 'matched' && afterVal?.matchId === matchId) {
      await remove(ref(rtdb, `matchmaking_queue/${liveUid}`)).catch(() => {});
      return matchId;
    }
  } catch (err) {
    console.warn('Quick Match RTDB candidate pairing attempt failed:', err);
  }

  return null;
}

export async function joinQuickMatchQueue(params: {
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
}): Promise<{ matched: boolean; matchId: string | null }> {
  const { displayName, mode } = params;
  const timeControl = normalizeOnlineTimeControl(mode, params.timeControl);
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.uid);
  const cleanAvatar = sanitizeAvatarDataUrl(params.avatarUrl);

  // Clear any stale previous queue ticket before scanning so an old matched ticket cannot linger
  const myQueueRef = ref(rtdb, `matchmaking_queue/${liveUid}`);
  await remove(myQueueRef).catch(() => {});

  const waitingQuery = query(
    ref(rtdb, 'matchmaking_queue'),
    limitToLast(MATCHMAKING_QUEUE_QUERY_LIMIT)
  );

  const rawRecords: CandidateQueueRecord[] = [];
  try {
    const snap = await get(waitingQuery);
    const val = snap.val() as Record<string, QueueEntryDoc> | null;
    if (val && typeof val === 'object') {
      for (const [key, data] of Object.entries(val)) {
        if (!data || typeof data !== 'object') continue;
        rawRecords.push({
          uid: data.uid ?? key,
          displayName: data.displayName,
          avatarUrl: sanitizeAvatarDataUrl(data.avatarUrl),
          mode: data.mode,
          timeControl: data.timeControl,
          status: data.status,
          matchId: data.matchId ?? null,
          joinedAtMs: extractTimestampMs(data.joinedAt),
        });
      }
    }
  } catch (err) {
    console.warn('Could not read RTDB matchmaking_queue:', err);
  }

  const candidates = filterAndOrderQueueCandidates(rawRecords, {
    myUid: liveUid,
    mode,
    timeControl,
    nowMs: Date.now(),
  });

  for (const opponent of candidates) {
    const pairedMatchId = await tryPairWithCandidate({
      liveUid,
      displayName,
      cleanAvatar,
      mode,
      opponentUid: opponent.uid,
    });
    if (pairedMatchId) {
      return { matched: true, matchId: pairedMatchId };
    }
  }

  onDisconnect(myQueueRef)
    .remove()
    .catch(() => {});

  await set(myQueueRef, {
    uid: liveUid,
    displayName,
    avatarUrl: cleanAvatar,
    mode,
    timeControl,
    status: 'waiting',
    matchId: null,
    joinedAt: rtdbServerTimestamp(),
  });

  return { matched: false, matchId: null };
}

export function subscribeMyQueueTicket(
  uid: string,
  onMatched: (matchId: string) => void,
  onError?: (err: Error) => void,
  ignoredMatchIds?: ReadonlySet<string>
): () => void {
  const ticketRef = ref(rtdb, `matchmaking_queue/${uid}`);
  let resolvedMatch = false;
  let pairingInFlight = false;
  let myWaitingTicket: QueueEntryDoc | null = null;
  let deferredPairTimer: number | null = null;
  let unsubSnap: (() => void) | null = null;
  let unsubPool: (() => void) | null = null;
  let unsubAuth: (() => void) | null = null;
  const failedPairAttemptAtByUid = new Map<string, number>();
  const PAIR_RETRY_COOLDOWN_MS = 10_000;

  const cleanupListeners = () => {
    if (deferredPairTimer !== null) {
      window.clearTimeout(deferredPairTimer);
      deferredPairTimer = null;
    }
    if (unsubSnap) {
      unsubSnap();
      unsubSnap = null;
    }
    if (unsubPool) {
      unsubPool();
      unsubPool = null;
    }
    if (unsubAuth) {
      unsubAuth();
      unsubAuth = null;
    }
  };

  const completeMatch = (matchId: string) => {
    if (resolvedMatch) return;
    resolvedMatch = true;
    cleanupListeners();
    onMatched(matchId);
    if (auth.currentUser?.uid === uid) {
      onDisconnect(ticketRef)
        .cancel()
        .catch(() => {});
      remove(ticketRef).catch(() => {});
    }
  };

  unsubSnap = onValue(
    ticketRef,
    (snap) => {
      if (!snap.exists() || resolvedMatch) {
        myWaitingTicket = null;
        return;
      }
      const data = snap.val() as QueueEntryDoc;
      if (data.status === 'matched' && data.matchId) {
        if (ignoredMatchIds?.has(data.matchId)) {
          return;
        }
        completeMatch(data.matchId);
        return;
      }
      if (data.status === 'waiting') {
        myWaitingTicket = data;
      }
    },
    (err) => {
      console.warn('RTDB queue ticket listener error:', err);
      onError?.(err);
    }
  );

  const waitingPoolQuery = query(
    ref(rtdb, 'matchmaking_queue'),
    limitToLast(MATCHMAKING_QUEUE_QUERY_LIMIT)
  );
  unsubPool = onValue(
    waitingPoolQuery,
    (poolSnap) => {
      if (resolvedMatch || pairingInFlight || !myWaitingTicket) return;
      if (auth.currentUser?.uid !== uid) return;

      const records: CandidateQueueRecord[] = [];
      const val = poolSnap.val() as Record<string, QueueEntryDoc> | null;
      if (val && typeof val === 'object') {
        for (const [key, data] of Object.entries(val)) {
          if (!data || typeof data !== 'object') continue;
          records.push({
            uid: data.uid ?? key,
            displayName: data.displayName,
            avatarUrl: sanitizeAvatarDataUrl(data.avatarUrl),
            mode: data.mode,
            timeControl: data.timeControl,
            status: data.status,
            matchId: data.matchId ?? null,
            joinedAtMs: extractTimestampMs(data.joinedAt),
          });
        }
      }

      const nowMs = Date.now();
      const candidates = filterAndOrderQueueCandidates(records, {
        myUid: uid,
        mode: myWaitingTicket.mode,
        timeControl: myWaitingTicket.timeControl,
        nowMs,
      }).filter((candidate) => {
        const lastFailedAt = failedPairAttemptAtByUid.get(candidate.uid) ?? 0;
        return nowMs - lastFailedAt >= PAIR_RETRY_COOLDOWN_MS;
      });
      if (candidates.length === 0) return;

      const topCandidate = candidates[0];
      const ticketSnapshot = myWaitingTicket;

      const runAttempt = async () => {
        if (resolvedMatch || pairingInFlight || !myWaitingTicket) return;
        if (auth.currentUser?.uid !== uid) return;
        pairingInFlight = true;
        try {
          const pairedId = await tryPairWithCandidate({
            liveUid: uid,
            displayName: ticketSnapshot.displayName,
            cleanAvatar: sanitizeAvatarDataUrl(ticketSnapshot.avatarUrl),
            mode: ticketSnapshot.mode,
            opponentUid: topCandidate.uid,
          });
          if (pairedId) {
            completeMatch(pairedId);
          } else {
            failedPairAttemptAtByUid.set(topCandidate.uid, Date.now());
          }
        } finally {
          pairingInFlight = false;
        }
      };

      if (uid < topCandidate.uid) {
        void runAttempt();
      } else {
        if (deferredPairTimer !== null) {
          window.clearTimeout(deferredPairTimer);
        }
        deferredPairTimer = window.setTimeout(() => {
          deferredPairTimer = null;
          void runAttempt();
        }, 900);
      }
    },
    () => {
      // Ignore transient pool listener errors
    }
  );

  unsubAuth = onAuthStateChanged(auth, (user) => {
    const nextUid = user?.uid ?? null;
    if (nextUid !== uid) {
      resolvedMatch = true;
      cleanupListeners();
      onError?.(
        new Error(
          'Signed-in account changed in another tab while queued. Cancel and re-join with your active account.'
        )
      );
    }
  });

  return () => {
    resolvedMatch = true;
    cleanupListeners();
  };
}

export async function leaveQuickMatchQueue(uid: string): Promise<void> {
  const targetUid = auth.currentUser?.uid ?? uid;
  const ticketRef = ref(rtdb, `matchmaking_queue/${targetUid}`);
  try {
    await onDisconnect(ticketRef).cancel();
  } catch {
    // Ignore
  }
  try {
    await remove(ticketRef);
  } catch {
    // Ignore if already deleted
  }
}

/**
 * Private Rooms (Play a Friend)
 * Note: `usernames` and `public_players` stay in Firestore per architecture.
 */
export async function lookupPlayerByUsername(
  rawUsername: string
): Promise<{ uid: string; displayName: string; normalizedName: string }> {
  const check = validateUsername(rawUsername);
  if (!check.valid) {
    throw new Error(check.error || 'Enter a valid username (3–18 letters, numbers, or _).');
  }

  // 1. Check live Realtime Database /presence first so currently online players always resolve their exact live project UID
  try {
    const presenceSnap = await get(ref(rtdb, 'presence'));
    const presenceVal = presenceSnap.val() as Record<string, Record<string, unknown>> | null;
    if (presenceVal && typeof presenceVal === 'object') {
      for (const [key, item] of Object.entries(presenceVal)) {
        if (!item || typeof item !== 'object') continue;
        const itemDisplayName =
          typeof item.displayName === 'string' ? item.displayName.trim() : '';
        const itemNorm =
          typeof item.normalizedName === 'string'
            ? item.normalizedName.trim().toLowerCase()
            : itemDisplayName.toLowerCase();
        if (itemNorm === check.normalized) {
          const targetUid =
            typeof item.uid === 'string' && item.uid ? item.uid : key;
          return {
            uid: targetUid,
            displayName: itemDisplayName || check.trimmed,
            normalizedName: check.normalized,
          };
        }
      }
    }
  } catch {
    // Fall through to Firestore lookups
  }

  // 2. Check Firestore usernames/{normalized}
  try {
    const snap = await getDoc(doc(db, 'usernames', check.normalized));
    if (snap.exists()) {
      const data = snap.data();
      const targetUid = typeof data.uid === 'string' ? data.uid : '';
      const targetDisplayName =
        typeof data.displayName === 'string' ? data.displayName : check.trimmed;
      if (targetUid) {
        return {
          uid: targetUid,
          displayName: targetDisplayName,
          normalizedName: check.normalized,
        };
      }
    }
  } catch {
    // Fall through to public_players lookup
  }

  // 3. Check Firestore public_players where normalizedName == check.normalized
  try {
    const pubSnap = await getDocs(
      firestoreQuery(
        collection(db, 'public_players'),
        where('normalizedName', '==', check.normalized),
        limit(1)
      )
    );
    if (!pubSnap.empty) {
      const d = pubSnap.docs[0].data();
      const targetUid = typeof d.uid === 'string' ? d.uid : pubSnap.docs[0].id;
      const targetDisplayName =
        typeof d.displayName === 'string' ? d.displayName : check.trimmed;
      return {
        uid: targetUid,
        displayName: targetDisplayName,
        normalizedName: check.normalized,
      };
    }
  } catch {
    // Fall through to normalizedName-based invite fallback
  }

  // 4. Fallback: still allow sending the invite by normalized username so the recipient receives it by username match
  return {
    uid: '',
    displayName: check.trimmed,
    normalizedName: check.normalized,
  };
}

async function broadcastRoomInviteSignal(params: {
  roomCode: string;
  senderUid: string;
  invitedUid?: string | null;
  invitedNormalizedName?: string | null;
}): Promise<void> {
  const { roomCode, senderUid, invitedUid, invitedNormalizedName } = params;
  const tasks: Promise<unknown>[] = [];

  if (invitedNormalizedName) {
    const normChannel = `invite_norm_${encodeRtdbKey(invitedNormalizedName.trim().toLowerCase())}`;
    const msgRef = push(ref(rtdb, `messages/${normChannel}`));
    tasks.push(
      set(msgRef, {
        senderUid,
        roomCode,
        createdAt: rtdbServerTimestamp(),
      }).catch(() => {})
    );
  }

  if (invitedUid) {
    const uidChannel = `invite_uid_${encodeRtdbKey(invitedUid)}`;
    const msgRef = push(ref(rtdb, `messages/${uidChannel}`));
    tasks.push(
      set(msgRef, {
        senderUid,
        roomCode,
        createdAt: rtdbServerTimestamp(),
      }).catch(() => {})
    );
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

const INVITE_STALE_TTL_MS = 30 * 60_000;

/**
 * Mirrors a lightweight invite card to Firestore `/rooms/{roomCode}` so signed-in recipients
 * receive match invites immediately even while offline on RTDB (e.g., home screen or Bot Match).
 */
async function syncFirestoreRoomInviteDoc(params: {
  roomCode: string;
  hostUid: string;
  hostDisplayName: string;
  invitedUid?: string | null;
  invitedDisplayName?: string | null;
  invitedNormalizedName?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
}): Promise<void> {
  const cleanCode = normalizeRoomCode(params.roomCode);
  if (cleanCode.length !== 6) return;
  try {
    await firestoreSetDoc(
      doc(db, 'rooms', cleanCode),
      {
        roomCode: cleanCode,
        hostUid: params.hostUid,
        hostDisplayName: params.hostDisplayName,
        guestUid: null,
        invitedUid: params.invitedUid || null,
        invitedDisplayName: params.invitedDisplayName || null,
        invitedNormalizedName: params.invitedNormalizedName
          ? params.invitedNormalizedName.trim().toLowerCase()
          : null,
        mode: params.mode,
        timeControl: normalizeOnlineTimeControl(params.mode, params.timeControl),
        status: 'open',
        matchId: null,
        updatedAt: firestoreServerTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-fatal: RTDB invite channel still delivers when recipient is online
  }
}

async function clearFirestoreRoomInviteDoc(
  roomCode: string,
  patch: {
    status?: 'open' | 'ready' | 'started' | 'cancelled';
    guestUid?: string | null;
    matchId?: string | null;
  } = {}
): Promise<void> {
  const cleanCode = normalizeRoomCode(roomCode);
  if (cleanCode.length !== 6) return;
  try {
    await firestoreSetDoc(
      doc(db, 'rooms', cleanCode),
      {
        roomCode: cleanCode,
        invitedUid: null,
        invitedDisplayName: null,
        invitedNormalizedName: null,
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.guestUid !== undefined ? { guestUid: patch.guestUid } : {}),
        ...(patch.matchId !== undefined ? { matchId: patch.matchId } : {}),
        updatedAt: firestoreServerTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-fatal
  }
}

export async function createPrivateRoom(params: {
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
  invitedUid?: string | null;
  invitedDisplayName?: string | null;
}): Promise<{ roomCode: string; inviteUrl: string; room: PrivateRoomDoc }> {
  const { displayName, mode } = params;
  const timeControl = normalizeOnlineTimeControl(mode, params.timeControl);
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.uid);
  const cleanAvatar = sanitizeAvatarDataUrl(params.avatarUrl);
  const invitedUid = params.invitedUid ? params.invitedUid : null;
  const invitedDisplayName = params.invitedDisplayName?.trim()
    ? params.invitedDisplayName.trim()
    : null;
  const invitedNormalizedName = invitedDisplayName
    ? invitedDisplayName.toLowerCase()
    : null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const roomCode = generateRoomCode();
    const roomRef = ref(rtdb, `rooms/${roomCode}`);
    const existing = await get(roomRef);
    if (existing.exists()) continue;

    const initialState = createOnlineModeState(mode, generateMatchSeed());
    const customPieces = serializePiecesToSpecs(initialState.pieces);
    const nowTs = rtdbServerTimestamp();

    await set(roomRef, {
      roomCode,
      hostUid: liveUid,
      hostDisplayName: displayName,
      hostAvatarUrl: cleanAvatar,
      guestUid: null,
      guestDisplayName: null,
      guestAvatarUrl: null,
      invitedUid,
      invitedDisplayName,
      invitedNormalizedName,
      mode,
      timeControl,
      status: 'open',
      matchId: null,
      customPieces,
      customTurn: initialState.turn,
      createdAt: nowTs,
      updatedAt: nowTs,
    });

    if (invitedUid || invitedNormalizedName) {
      await Promise.all([
        broadcastRoomInviteSignal({
          roomCode,
          senderUid: liveUid,
          invitedUid,
          invitedNormalizedName,
        }),
        syncFirestoreRoomInviteDoc({
          roomCode,
          hostUid: liveUid,
          hostDisplayName: displayName,
          invitedUid,
          invitedDisplayName,
          invitedNormalizedName,
          mode,
          timeControl,
        }),
      ]);
    }

    const localNow = Date.now();
    const room: PrivateRoomDoc = {
      roomCode,
      hostUid: liveUid,
      hostDisplayName: displayName,
      hostAvatarUrl: cleanAvatar,
      guestUid: null,
      guestDisplayName: null,
      guestAvatarUrl: null,
      invitedUid,
      invitedDisplayName,
      invitedNormalizedName,
      mode,
      timeControl,
      status: 'open',
      matchId: null,
      customPieces,
      customTurn: initialState.turn,
      createdAt: localNow,
      updatedAt: localNow,
    };

    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    return { roomCode, inviteUrl: url.toString(), room };
  }

  throw new Error('Could not allocate a unique room code. Please try again.');
}

export async function sendPrivateRoomInvite(params: {
  roomCode: string;
  invitedUid?: string | null;
  invitedDisplayName: string;
}): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid);
  const cleanCode = normalizeRoomCode(params.roomCode);
  if (cleanCode.length !== 6) {
    throw new Error('Room code must be 6 letters/numbers.');
  }
  const cleanDisplayName = params.invitedDisplayName.trim();
  const cleanNorm = cleanDisplayName.toLowerCase();
  const cleanInvitedUid = params.invitedUid ? params.invitedUid : null;

  let roomMeta: PrivateRoomDoc | null = null;
  try {
    const existingSnap = await get(ref(rtdb, `rooms/${cleanCode}`));
    if (existingSnap.exists()) {
      roomMeta = normalizePrivateRoomDocFromRtdb(existingSnap.val(), cleanCode);
    }
  } catch {
    // Fall back to default metadata below
  }

  await update(ref(rtdb, `rooms/${cleanCode}`), {
    invitedUid: cleanInvitedUid,
    invitedDisplayName: cleanDisplayName,
    invitedNormalizedName: cleanNorm,
    updatedAt: rtdbServerTimestamp(),
  });

  await Promise.all([
    broadcastRoomInviteSignal({
      roomCode: cleanCode,
      senderUid: liveUid,
      invitedUid: cleanInvitedUid,
      invitedNormalizedName: cleanNorm,
    }),
    syncFirestoreRoomInviteDoc({
      roomCode: cleanCode,
      hostUid: roomMeta?.hostUid ?? liveUid,
      hostDisplayName:
        roomMeta?.hostDisplayName ?? auth.currentUser?.displayName ?? 'Host',
      invitedUid: cleanInvitedUid,
      invitedDisplayName: cleanDisplayName,
      invitedNormalizedName: cleanNorm,
      mode: roomMeta?.mode ?? 'normal',
      timeControl: roomMeta?.timeControl ?? 300,
    }),
  ]);
}

export async function sendPrivateRoomInviteByUsername(params: {
  roomCode: string;
  rawUsername: string;
}): Promise<{ invitedUid: string; invitedDisplayName: string }> {
  resolveLiveActorUid(auth.currentUser?.uid);
  const target = await lookupPlayerByUsername(params.rawUsername);
  await sendPrivateRoomInvite({
    roomCode: params.roomCode,
    invitedUid: target.uid || null,
    invitedDisplayName: target.displayName,
  });
  return { invitedUid: target.uid, invitedDisplayName: target.displayName };
}

export async function declinePrivateRoomInvite(roomCode: string): Promise<void> {
  const cleanCode = normalizeRoomCode(roomCode);
  if (cleanCode.length !== 6) return;
  await Promise.all([
    clearFirestoreRoomInviteDoc(cleanCode),
    update(ref(rtdb, `rooms/${cleanCode}`), {
      invitedUid: null,
      invitedDisplayName: null,
      invitedNormalizedName: null,
      updatedAt: rtdbServerTimestamp(),
    }).catch(() => {
      // Ignore if RTDB is currently offline or room already closed/started
    }),
  ]);
}

export function subscribeIncomingMatchInvites(
  myUid: string,
  myNormalizedName: string | null | undefined,
  onUpdate: (invites: PrivateRoomDoc[]) => void,
  onError?: (err: Error) => void
): () => void {
  const cleanNorm = myNormalizedName ? myNormalizedName.trim().toLowerCase() : '';
  const allRoomsMap = new Map<string, PrivateRoomDoc>();
  const targetedRoomsMap = new Map<string, PrivateRoomDoc>();
  const targetedRoomUnsubs = new Map<string, () => void>();
  let unmounted = false;

  const isInvitedMe = (d: PrivateRoomDoc): boolean => {
    const liveAuthUid = auth.currentUser?.uid ?? null;
    if (d.hostUid === myUid || (liveAuthUid && d.hostUid === liveAuthUid)) {
      return false;
    }
    if (d.status !== 'open' || Boolean(d.guestUid)) {
      return false;
    }
    if (d.invitedUid && (d.invitedUid === myUid || (liveAuthUid && d.invitedUid === liveAuthUid))) {
      return true;
    }
    if (cleanNorm) {
      if (d.invitedNormalizedName && d.invitedNormalizedName.trim().toLowerCase() === cleanNorm) {
        return true;
      }
      if (d.invitedDisplayName && d.invitedDisplayName.trim().toLowerCase() === cleanNorm) {
        return true;
      }
    }
    return false;
  };

  const emitMerged = () => {
    if (unmounted) return;
    const merged = new Map<string, { doc: PrivateRoomDoc; updatedAtMs: number }>();

    for (const d of allRoomsMap.values()) {
      if (isInvitedMe(d)) {
        const updatedAtMs =
          extractTimestampMs(d.updatedAt) ??
          extractTimestampMs(d.createdAt) ??
          Date.now();
        merged.set(d.roomCode, { doc: d, updatedAtMs });
      }
    }

    for (const d of targetedRoomsMap.values()) {
      if (isInvitedMe(d)) {
        const updatedAtMs =
          extractTimestampMs(d.updatedAt) ??
          extractTimestampMs(d.createdAt) ??
          Date.now();
        merged.set(d.roomCode, { doc: d, updatedAtMs });
      } else {
        merged.delete(d.roomCode);
      }
    }

    const sorted = Array.from(merged.values()).sort(
      (a, b) => b.updatedAtMs - a.updatedAtMs
    );
    onUpdate(sorted.map((item) => item.doc));
  };

  const watchTargetedRoom = (rawCode: unknown) => {
    if (unmounted || typeof rawCode !== 'string') return;
    const code = normalizeRoomCode(rawCode);
    if (code.length !== 6 || targetedRoomUnsubs.has(code)) return;

    const unsubRoom = onValue(
      ref(rtdb, `rooms/${code}`),
      (snap) => {
        if (!snap.exists()) {
          targetedRoomsMap.delete(code);
          allRoomsMap.delete(code);
          emitMerged();
          return;
        }
        const parsed = normalizePrivateRoomDocFromRtdb(snap.val(), code);
        if (parsed && isInvitedMe(parsed)) {
          targetedRoomsMap.set(code, parsed);
        } else {
          targetedRoomsMap.delete(code);
          allRoomsMap.delete(code);
        }
        emitMerged();
      },
      () => {}
    );
    targetedRoomUnsubs.set(code, unsubRoom);
  };

  // 1. Listen to /rooms collection directly (without alphabetical limitToLast truncation)
  const unsubAllRooms = onValue(
    ref(rtdb, 'rooms'),
    (snap) => {
      allRoomsMap.clear();
      const val = snap.val() as Record<string, unknown> | null;
      if (val && typeof val === 'object') {
        for (const [key, rawRoom] of Object.entries(val)) {
          const d = normalizePrivateRoomDocFromRtdb(rawRoom, key);
          if (d && d.roomCode && isInvitedMe(d)) {
            allRoomsMap.set(d.roomCode, d);
          }
        }
      }
      emitMerged();
    },
    (err) => {
      console.warn('Incoming RTDB match invites listener error:', err);
      onError?.(err);
    }
  );

  // 2. Listen to per-recipient invite inbox channels under /messages/invite_norm_* and /messages/invite_uid_*
  const inboxUnsubs: Array<() => void> = [];
  if (cleanNorm) {
    const normChannel = `invite_norm_${encodeRtdbKey(cleanNorm)}`;
    inboxUnsubs.push(
      onValue(
        query(ref(rtdb, `messages/${normChannel}`), limitToLast(25)),
        (snap) => {
          const val = snap.val() as Record<string, Record<string, unknown>> | null;
          if (val && typeof val === 'object') {
            for (const item of Object.values(val)) {
              if (item && typeof item === 'object') {
                watchTargetedRoom(item.roomCode);
              }
            }
          }
        },
        () => {}
      )
    );
  }

  if (myUid) {
    const uidChannel = `invite_uid_${encodeRtdbKey(myUid)}`;
    inboxUnsubs.push(
      onValue(
        query(ref(rtdb, `messages/${uidChannel}`), limitToLast(25)),
        (snap) => {
          const val = snap.val() as Record<string, Record<string, unknown>> | null;
          if (val && typeof val === 'object') {
            for (const item of Object.values(val)) {
              if (item && typeof item === 'object') {
                watchTargetedRoom(item.roomCode);
              }
            }
          }
        },
        () => {}
      )
    );
  }

  return () => {
    unmounted = true;
    unsubAllRooms();
    inboxUnsubs.forEach((u) => u());
    targetedRoomUnsubs.forEach((u) => u());
    targetedRoomUnsubs.clear();
  };
}

/**
 * Lightweight always-on Firestore invite listener using single-field `where` queries
 * (requires ZERO composite indexes and ZERO RTDB connections) so signed-in players
 * immediately see incoming match invites even on the Home Screen or in Bot Play.
 */
export function subscribeIncomingMatchInvitesFirestore(
  myUid: string,
  myNormalizedName: string | null | undefined,
  onUpdate: (invites: PrivateRoomDoc[]) => void,
  onError?: (err: Error) => void
): () => void {
  const cleanNorm = myNormalizedName ? myNormalizedName.trim().toLowerCase() : '';
  const byUidMap = new Map<string, PrivateRoomDoc>();
  const byNormMap = new Map<string, PrivateRoomDoc>();
  let unmounted = false;

  const isEligible = (d: PrivateRoomDoc): boolean => {
    const liveAuthUid = auth.currentUser?.uid ?? null;
    if (d.hostUid === myUid || (liveAuthUid && d.hostUid === liveAuthUid)) return false;
    if (d.status !== 'open' || Boolean(d.guestUid)) return false;
    const updatedMs = extractTimestampMs(d.updatedAt) ?? extractTimestampMs(d.createdAt);
    if (updatedMs !== null && Date.now() - updatedMs > INVITE_STALE_TTL_MS) {
      return false;
    }
    return true;
  };

  const emitMerged = () => {
    if (unmounted) return;
    const merged = new Map<string, { doc: PrivateRoomDoc; updatedAtMs: number }>();
    for (const d of [...byUidMap.values(), ...byNormMap.values()]) {
      if (!isEligible(d)) continue;
      const updatedAtMs =
        extractTimestampMs(d.updatedAt) ?? extractTimestampMs(d.createdAt) ?? Date.now();
      const prev = merged.get(d.roomCode);
      if (!prev || updatedAtMs >= prev.updatedAtMs) {
        merged.set(d.roomCode, { doc: d, updatedAtMs });
      }
    }
    const sorted = Array.from(merged.values())
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .map((item) => item.doc);
    onUpdate(sorted);
  };

  const unsubs: Array<() => void> = [];

  const qByUid = firestoreQuery(
    collection(db, 'rooms'),
    where('invitedUid', '==', myUid),
    limit(20)
  );
  unsubs.push(
    firestoreOnSnapshot(
      qByUid,
      (snap) => {
        byUidMap.clear();
        snap.forEach((docSnap) => {
          const parsed = normalizePrivateRoomDocFromRtdb(docSnap.data(), docSnap.id);
          if (parsed && parsed.roomCode) {
            byUidMap.set(parsed.roomCode, parsed);
          }
        });
        emitMerged();
      },
      (err) => {
        onError?.(err);
      }
    )
  );

  if (cleanNorm) {
    const qByNorm = firestoreQuery(
      collection(db, 'rooms'),
      where('invitedNormalizedName', '==', cleanNorm),
      limit(20)
    );
    unsubs.push(
      firestoreOnSnapshot(
        qByNorm,
        (snap) => {
          byNormMap.clear();
          snap.forEach((docSnap) => {
            const parsed = normalizePrivateRoomDocFromRtdb(docSnap.data(), docSnap.id);
            if (parsed && parsed.roomCode) {
              byNormMap.set(parsed.roomCode, parsed);
            }
          });
          emitMerged();
        },
        (err) => {
          onError?.(err);
        }
      )
    );
  }

  return () => {
    unmounted = true;
    unsubs.forEach((u) => u());
  };
}

/**
 * Pure helper: merges incoming match invites from RTDB and Firestore mirror channels,
 * deduplicating by `roomCode` and filtering out locally declined codes.
 */
export function mergeIncomingMatchInvites(
  rtdbInvites: PrivateRoomDoc[],
  firestoreInvites: PrivateRoomDoc[],
  declinedCodes?: ReadonlySet<string>
): PrivateRoomDoc[] {
  const merged = new Map<string, { doc: PrivateRoomDoc; updatedAtMs: number }>();

  const upsert = (d: PrivateRoomDoc, preferOnTie: boolean) => {
    if (!d.roomCode) return;
    if (declinedCodes?.has(d.roomCode)) return;
    if (d.status !== 'open' || Boolean(d.guestUid)) return;
    const updatedAtMs =
      extractTimestampMs(d.updatedAt) ?? extractTimestampMs(d.createdAt) ?? 0;
    const prev = merged.get(d.roomCode);
    if (!prev || updatedAtMs > prev.updatedAtMs || (preferOnTie && updatedAtMs >= prev.updatedAtMs)) {
      merged.set(d.roomCode, { doc: d, updatedAtMs });
    }
  };

  for (const inv of firestoreInvites) upsert(inv, false);
  for (const inv of rtdbInvites) upsert(inv, true);

  return Array.from(merged.values())
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs || a.doc.roomCode.localeCompare(b.doc.roomCode))
    .map((entry) => entry.doc);
}

export function subscribePrivateRoom(
  roomCode: string,
  onRoom: (room: PrivateRoomDoc | null) => void,
  onError?: (err: Error) => void
): () => void {
  const cleanCode = normalizeRoomCode(roomCode);
  let lastAuthUid: string | null = auth.currentUser?.uid ?? null;
  let latestRoom: PrivateRoomDoc | null = null;

  const unsubSnap = onValue(
    ref(rtdb, `rooms/${cleanCode}`),
    (snap) => {
      if (!snap.exists()) {
        latestRoom = null;
        onRoom(null);
        return;
      }
      latestRoom = normalizePrivateRoomDocFromRtdb(snap.val(), cleanCode);
      onRoom(latestRoom);
    },
    (err) => {
      console.warn('Private RTDB room listener error:', err);
      onError?.(err);
    }
  );

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    const nextUid = user?.uid ?? null;
    if (lastAuthUid !== null && nextUid !== lastAuthUid) {
      lastAuthUid = nextUid;
      if (
        !nextUid ||
        (latestRoom && latestRoom.hostUid !== nextUid && latestRoom.guestUid !== nextUid)
      ) {
        unsubSnap();
      }
      if (latestRoom) {
        onRoom({ ...latestRoom });
      }
      onError?.(
        new Error(
          nextUid
            ? 'Signed-in account changed in another tab. Refresh to update your room role.'
            : 'Signed out in another tab. Sign in again to manage this private room.'
        )
      );
      return;
    }
    lastAuthUid = nextUid;
  });

  return () => {
    unsubSnap();
    unsubAuth();
  };
}

export async function cancelPrivateRoom(roomCode: string): Promise<void> {
  const cleanCode = normalizeRoomCode(roomCode);
  if (cleanCode.length !== 6) return;
  await Promise.all([
    clearFirestoreRoomInviteDoc(cleanCode, { status: 'cancelled' }),
    update(ref(rtdb, `rooms/${cleanCode}`), {
      status: 'cancelled',
      updatedAt: rtdbServerTimestamp(),
    }).catch(() => {
      // Ignore if already started or cancelled
    }),
  ]);
}

export async function leavePrivateRoomGuest(roomCode: string): Promise<void> {
  const cleanCode = normalizeRoomCode(roomCode);
  if (cleanCode.length !== 6) return;
  try {
    await update(ref(rtdb, `rooms/${cleanCode}`), {
      guestUid: null,
      guestDisplayName: null,
      guestAvatarUrl: null,
      status: 'open',
      updatedAt: rtdbServerTimestamp(),
    });
  } catch {
    // Ignore if room already closed/started
  }
}

export async function joinPrivateRoom(params: {
  roomCode: string;
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
}): Promise<{
  roomCode: string;
  inviteUrl: string;
  status: 'ready' | 'started';
  matchId: string | null;
  room: PrivateRoomDoc;
}> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.uid);
  const cleanCode = normalizeRoomCode(params.roomCode);
  if (cleanCode.length !== 6) {
    throw new Error('Room code must be 6 letters/numbers.');
  }
  const cleanAvatar = sanitizeAvatarDataUrl(params.avatarUrl);

  const roomRef = ref(rtdb, `rooms/${cleanCode}`);
  const url = new URL(window.location.href);
  url.searchParams.set('room', cleanCode);
  const inviteUrl = url.toString();

  const preSnap = await get(roomRef);
  if (!preSnap.exists()) {
    throw new Error(`Room ${cleanCode} was not found.`);
  }

  let abortErr: Error | null = null;
  const txResult = await runTransaction(roomRef, (current: unknown) => {
    if (current === null) return current;
    const room = normalizePrivateRoomDocFromRtdb(current, cleanCode);
    if (!room) {
      abortErr = new Error(`Room ${cleanCode} was not found.`);
      return;
    }

    if (room.status === 'started' && room.matchId) {
      if (room.hostUid === liveUid || room.guestUid === liveUid) {
        abortErr = null;
        return current;
      }
      abortErr = new Error('This private room is already full.');
      return;
    }

    if (room.status === 'ready') {
      if (room.hostUid === liveUid || room.guestUid === liveUid) {
        abortErr = null;
        return current;
      }
      abortErr = new Error('This private room already has 2 players.');
      return;
    }

    if (room.status !== 'open') {
      abortErr = new Error('This private room has been cancelled.');
      return;
    }

    abortErr = null;
    if (room.hostUid === liveUid) {
      return current;
    }

    return {
      ...(current as Record<string, unknown>),
      guestUid: liveUid,
      guestDisplayName: params.displayName,
      guestAvatarUrl: cleanAvatar,
      invitedUid: null,
      invitedDisplayName: null,
      invitedNormalizedName: null,
      status: 'ready',
      updatedAt: rtdbServerTimestamp(),
    };
  });

  if (abortErr) {
    throw abortErr;
  }

  const finalRoom = normalizePrivateRoomDocFromRtdb(
    txResult.snapshot.val(),
    cleanCode
  );
  if (!finalRoom) {
    throw new Error(`Room ${cleanCode} was not found.`);
  }

  void clearFirestoreRoomInviteDoc(cleanCode, {
    status: finalRoom.status === 'started' ? 'started' : 'ready',
    guestUid: finalRoom.guestUid,
    matchId: finalRoom.matchId,
  });

  return {
    roomCode: cleanCode,
    inviteUrl,
    status: finalRoom.status === 'started' && finalRoom.matchId ? 'started' : 'ready',
    matchId: finalRoom.status === 'started' ? finalRoom.matchId : null,
    room: finalRoom,
  };
}

export async function updatePrivateRoomAvatar(
  roomCode: string,
  role: 'host' | 'guest',
  avatarUrl: string | null
): Promise<void> {
  const cleanCode = normalizeRoomCode(roomCode);
  if (cleanCode.length !== 6) return;
  const cleanAvatar = sanitizeAvatarDataUrl(avatarUrl);
  try {
    await update(ref(rtdb, `rooms/${cleanCode}`), {
      [role === 'host' ? 'hostAvatarUrl' : 'guestAvatarUrl']: cleanAvatar,
      updatedAt: rtdbServerTimestamp(),
    });
  } catch {
    // Ignore if room already closed/started
  }
}

export async function updatePrivateRoomBoard(params: {
  roomCode: string;
  pieces: PrivateRoomPieceSpec[];
  turn: Color;
}): Promise<void> {
  const cleanCode = normalizeRoomCode(params.roomCode);
  if (cleanCode.length !== 6) return;
  const sanitizedPieces: PrivateRoomPieceSpec[] = params.pieces.slice(0, 64).map((p) => {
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

  await update(ref(rtdb, `rooms/${cleanCode}`), {
    customPieces: sanitizedPieces,
    customTurn: params.turn,
    updatedAt: rtdbServerTimestamp(),
  });
}

export async function startPrivateRoomMatch(params: {
  roomCode: string;
  hostUid: string;
  hostColorChoice?: Color | 'random';
  customPieces?: PrivateRoomPieceSpec[];
  customTurn?: Color;
}): Promise<string> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.hostUid);
  const cleanCode = normalizeRoomCode(params.roomCode);
  if (cleanCode.length !== 6) {
    throw new Error('Invalid room code.');
  }

  const roomRef = ref(rtdb, `rooms/${cleanCode}`);
  const roomSnap = await get(roomRef);
  if (!roomSnap.exists()) {
    throw new Error(`Room ${cleanCode} no longer exists.`);
  }
  const room = normalizePrivateRoomDocFromRtdb(roomSnap.val(), cleanCode);
  if (!room) {
    throw new Error(`Room ${cleanCode} no longer exists.`);
  }
  if (room.hostUid !== liveUid) {
    throw new Error('Only the room owner can start the match.');
  }
  if (room.status === 'started' && room.matchId) {
    return room.matchId;
  }
  if (room.status !== 'ready' || !room.guestUid || !room.guestDisplayName) {
    throw new Error('Wait for your friend to join before starting the match.');
  }

  const rawPieces = params.customPieces ?? room.customPieces ?? [];
  const pieces: PrivateRoomPieceSpec[] = rawPieces.slice(0, 64).map((p) => {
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
  const turn: Color = params.customTurn ?? room.customTurn ?? 'w';

  const hasWKing = pieces.some((p) => p.color === 'w' && p.type === 'k');
  const hasBKing = pieces.some((p) => p.color === 'b' && p.type === 'k');
  if (!hasWKing || !hasBKing) {
    throw new Error('Place both a White King and a Black King before starting the match.');
  }

  const customState = buildCustomOnlineState(pieces, turn);
  if (customState.status !== 'playing') {
    throw new Error(
      `Cannot start match: starting board is already ${customState.status.replace('_', ' ')}. Adjust pieces so the side to move has a legal move.`
    );
  }

  const choice = params.hostColorChoice ?? 'random';
  const hostIsWhite =
    choice === 'w' ? true : choice === 'b' ? false : Math.random() < 0.5;

  const hostPlayer = {
    uid: room.hostUid,
    displayName: room.hostDisplayName,
    avatarUrl: sanitizeAvatarDataUrl(room.hostAvatarUrl),
  };
  const guestPlayer = {
    uid: room.guestUid,
    displayName: room.guestDisplayName,
    avatarUrl: sanitizeAvatarDataUrl(room.guestAvatarUrl),
  };

  const white = hostIsWhite ? hostPlayer : guestPlayer;
  const black = hostIsWhite ? guestPlayer : hostPlayer;

  const matchId = makeMatchId();
  const matchRef = ref(rtdb, `matches/${matchId}`);
  const matchDoc = buildNewMatchPayload({
    matchId,
    mode: room.mode,
    timeControlSeconds: normalizeOnlineTimeControl(room.mode, room.timeControl),
    white,
    black,
    initialStateOverride: customState,
    isCustomMatch: true,
  });

  await set(matchRef, matchDoc);

  await update(roomRef, {
    status: 'started',
    matchId,
    customPieces: pieces,
    customTurn: turn,
    updatedAt: rtdbServerTimestamp(),
  });

  void clearFirestoreRoomInviteDoc(cleanCode, {
    status: 'started',
    matchId,
  });

  return matchId;
}

/**
 * Live Match Subscriptions & Compact Delta-Move Sync in Firebase Realtime Database (`/matches/{matchId}`)
 */
export function subscribeOnlineMatch(
  matchId: string,
  onMatch: (match: OnlineMatchDoc | null) => void,
  onError?: (err: Error) => void,
  onAuthChange?: (info: { uid: string | null; color: Color | null }) => void
): () => void {
  let latestMatch: OnlineMatchDoc | null = null;
  let lastAuthUid: string | null = auth.currentUser?.uid ?? null;
  let stoppedForAuthMismatch = false;

  const matchRef = ref(rtdb, `matches/${matchId}`);
  const unsubSnap = onValue(
    matchRef,
    (snap) => {
      if (stoppedForAuthMismatch) return;
      if (!snap.exists()) {
        window.setTimeout(() => {
          if (stoppedForAuthMismatch || latestMatch !== null) return;
          get(matchRef)
            .then((freshSnap) => {
              if (stoppedForAuthMismatch || latestMatch !== null) return;
              if (freshSnap.exists()) {
                const parsed = normalizeMatchDocFromRtdb(freshSnap.val(), matchId);
                if (parsed) {
                  latestMatch = parsed;
                  recordLocalTurnActivation(parsed);
                  if (lastAuthUid === null && auth.currentUser?.uid) {
                    lastAuthUid = auth.currentUser.uid;
                  }
                  onMatch(parsed);
                  return;
                }
              }
              latestMatch = null;
              localTurnClockByMatchId.delete(matchId);
              onMatch(null);
            })
            .catch(() => {
              // Keep listener alive on transient get error
            });
        }, 450);
        return;
      }

      const parsed = normalizeMatchDocFromRtdb(snap.val(), matchId);
      if (!parsed) return;
      latestMatch = parsed;
      recordLocalTurnActivation(parsed);
      if (lastAuthUid === null && auth.currentUser?.uid) {
        lastAuthUid = auth.currentUser.uid;
      }
      onMatch(parsed);
    },
    (err) => {
      if (stoppedForAuthMismatch) return;
      console.warn('Online RTDB match listener error:', err);
      onError?.(err);
    }
  );

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    const nextUid = user?.uid ?? null;
    const nextColor = deriveOnlineMatchColor(latestMatch, nextUid);
    onAuthChange?.({ uid: nextUid, color: nextColor });

    if (lastAuthUid !== null && nextUid !== lastAuthUid) {
      lastAuthUid = nextUid;
      if (!nextUid || (latestMatch && !nextColor)) {
        stoppedForAuthMismatch = true;
        unsubSnap();
      }
      if (latestMatch) {
        onMatch({ ...latestMatch });
      }
      if (!nextUid) {
        onError?.(
          new Error('You were signed out in another tab. Sign back in to resume this online match.')
        );
      } else if (latestMatch && !nextColor) {
        onError?.(
          new Error('Signed-in account changed in another tab and is not a participant in this match.')
        );
      } else {
        onError?.(
          new Error('Signed-in account changed in another tab. Reload to sync your active side.')
        );
      }
      return;
    }

    lastAuthUid = nextUid;
  });

  return () => {
    localTurnClockByMatchId.delete(matchId);
    unsubSnap();
    unsubAuth();
  };
}

/**
 * Commits a compact move delta to `/matches/{matchId}/moves/{seq}` containing
 * `{ seq, actorUid, type, payload, cutsceneMs, san, clocks, timestamp }` without
 * re-uploading the 64-piece board array every turn.
 */
export async function commitOnlineActionTransaction(params: {
  matchId: string;
  actorUid: string;
  actorColor: Color;
  expectedVersion: number;
  actionType: OnlineActionType;
  payload: Record<string, unknown> | null;
  nextState: GameState;
  san?: string;
  cutsceneMs: number;
  localTurnElapsedMs?: number;
}): Promise<number> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.actorUid);
  const matchRef = ref(rtdb, `matches/${params.matchId}`);

  const preSnap = await get(matchRef);
  if (!preSnap.exists()) {
    throw new Error('Match no longer exists.');
  }
  const data = normalizeMatchDocFromRtdb(preSnap.val(), params.matchId);
  if (!data) {
    throw new Error('Match no longer exists.');
  }
  if (data.status !== 'playing') {
    throw new Error('Match has already ended.');
  }
  const liveColor = deriveOnlineMatchColor(data, liveUid);
  if (!liveColor) {
    throw new Error('Your active signed-in account is not a participant in this match.');
  }
  if (liveColor !== params.actorColor) {
    throw new Error(
      'Your signed-in account changed in another tab. Refresh to switch to the active side.'
    );
  }
  if (data.activeTurn !== liveColor) {
    throw new Error('It is no longer your turn.');
  }
  if (data.stateVersion !== params.expectedVersion) {
    throw new Error('Board state updated by server. Resyncing…');
  }

  const nowMs = Date.now();
  const newVersion = data.stateVersion + 1;

  const tracker = localTurnClockByMatchId.get(params.matchId);
  const localTurnElapsedMs =
    typeof params.localTurnElapsedMs === 'number'
      ? params.localTurnElapsedMs
      : tracker &&
        tracker.stateVersion === data.stateVersion &&
        tracker.activeTurn === liveColor
      ? computeLocalTurnElapsedMs({
          turnActivatedAtLocalMs: tracker.turnActivatedAtLocalMs,
          cutscenePauseDurationMs: tracker.cutscenePauseDurationMs,
          nowLocalMs: nowMs,
        })
      : 0;

  const nextClocks = computeSyncedClocks(
    data.clocks,
    liveColor,
    nowMs,
    params.cutsceneMs,
    data.timeControlSeconds,
    localTurnElapsedMs
  );

  const nextStatus: 'playing' | 'finished' =
    params.nextState.status === 'playing' ? 'playing' : 'finished';

  const safeCutsceneMs = Math.max(0, Math.min(20000, Math.round(params.cutsceneMs)));
  const cleanPayload = params.payload ? stripUndefined(params.payload) : null;

  const moveDelta: OnlineMoveDelta = stripUndefined({
    seq: newVersion,
    actorUid: liveUid,
    type: params.actionType,
    payload: cleanPayload,
    cutsceneMs: safeCutsceneMs,
    ...(params.san ? { san: params.san.slice(0, 64) } : {}),
    clocks: nextClocks,
    timestamp: nowMs,
  });

  const moveDeltaRef = ref(rtdb, `matches/${params.matchId}/moves/${newVersion}`);
  const txResult = await runTransaction(moveDeltaRef, (current: unknown) => {
    if (current !== null && current !== undefined) {
      return; // Sequence slot already claimed
    }
    return moveDelta;
  });

  if (!txResult.committed || !txResult.snapshot.exists()) {
    throw new Error('Board state updated by server. Resyncing…');
  }

  const lastActionPayload: Record<string, unknown> = {
    seq: newVersion,
    actorUid: liveUid,
    type: params.actionType,
    payload: cleanPayload,
    cutsceneMs: safeCutsceneMs,
    serverTimestamp: nowMs,
  };
  if (params.san) {
    lastActionPayload.san = params.san.slice(0, 64);
  }

  await update(
    matchRef,
    stripUndefined({
      activeTurn: params.nextState.turn,
      stateVersion: newVersion,
      lastAction: lastActionPayload,
      clocks: nextClocks,
      status: nextStatus,
      outcome: params.nextState.status,
      winner: params.nextState.winner ?? null,
      drawOfferBy: null,
      updatedAt: rtdbServerTimestamp(),
    })
  );

  return newVersion;
}

export async function updateMatchPlayerAvatar(
  matchId: string,
  _myColor: Color,
  avatarUrl: string | null
): Promise<void> {
  const liveUid = auth.currentUser?.uid ?? null;
  if (!liveUid) return;
  const matchRef = ref(rtdb, `matches/${matchId}`);
  const cleanAvatar = sanitizeAvatarDataUrl(avatarUrl);
  try {
    const snap = await get(matchRef);
    if (!snap.exists()) return;
    const data = normalizeMatchDocFromRtdb(snap.val(), matchId);
    if (!data) return;
    const liveColor = deriveOnlineMatchColor(data, liveUid);
    if (!liveColor) return;
    await update(ref(rtdb, `matches/${matchId}/players/${liveColor}`), {
      avatarUrl: cleanAvatar,
    });
  } catch {
    // Ignore transient avatar sync error
  }
}

export async function offerOrClearDrawOnline(
  matchId: string,
  drawOfferBy: Color | null
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid);
  const matchRef = ref(rtdb, `matches/${matchId}`);
  const snap = await get(matchRef);
  if (!snap.exists()) return;
  const data = normalizeMatchDocFromRtdb(snap.val(), matchId);
  if (!data || data.status !== 'playing') return;
  const liveColor = deriveOnlineMatchColor(data, liveUid);
  if (!liveColor) {
    throw new Error('Your active signed-in account is not a participant in this match.');
  }
  if (drawOfferBy !== null && drawOfferBy !== liveColor) {
    throw new Error(
      'Your signed-in account changed in another tab. Refresh before offering a draw.'
    );
  }
  await update(matchRef, {
    drawOfferBy: drawOfferBy === null ? null : liveColor,
    updatedAt: rtdbServerTimestamp(),
  });
}

export async function acceptDrawOfferOnline(
  matchId: string,
  actorUid?: string
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = ref(rtdb, `matches/${matchId}`);
  const snap = await get(matchRef);
  if (!snap.exists()) return;
  const data = normalizeMatchDocFromRtdb(snap.val(), matchId);
  if (!data || data.status !== 'playing') return;
  const myColor = deriveOnlineMatchColor(data, liveUid);
  if (!myColor) {
    throw new Error('Your active signed-in account is not a participant in this match.');
  }
  const oppColor: Color = myColor === 'w' ? 'b' : 'w';
  if (data.drawOfferBy !== oppColor) return;

  const seq = Math.max(1, data.stateVersion + 1);
  const nowMs = Date.now();
  const moveDelta: OnlineMoveDelta = {
    seq,
    actorUid: liveUid,
    type: 'draw',
    payload: null,
    cutsceneMs: 0,
    san: '½–½',
    clocks: data.clocks,
    timestamp: nowMs,
  };

  await set(ref(rtdb, `matches/${matchId}/moves/${seq}`), moveDelta);
  await update(matchRef, {
    status: 'finished',
    outcome: 'draw_agreement',
    winner: 'draw',
    stateVersion: seq,
    drawOfferBy: null,
    clocks: data.clocks,
    lastAction: {
      seq,
      actorUid: liveUid,
      type: 'draw',
      payload: null,
      cutsceneMs: 0,
      san: '½–½',
      serverTimestamp: nowMs,
    },
    updatedAt: rtdbServerTimestamp(),
  });
}

export async function resignOnlineMatch(
  matchId: string,
  actorUid?: string
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = ref(rtdb, `matches/${matchId}`);
  const snap = await get(matchRef);
  if (!snap.exists()) return;
  const data = normalizeMatchDocFromRtdb(snap.val(), matchId);
  if (!data || data.status !== 'playing') return;
  const myColor = deriveOnlineMatchColor(data, liveUid);
  if (!myColor) {
    throw new Error('Your active signed-in account is not a participant in this match.');
  }
  const winner: Color = myColor === 'w' ? 'b' : 'w';
  const seq = Math.max(1, data.stateVersion + 1);
  const nowMs = Date.now();
  const san = winner === 'w' ? '1-0' : '0-1';

  const moveDelta: OnlineMoveDelta = {
    seq,
    actorUid: liveUid,
    type: 'resign',
    payload: null,
    cutsceneMs: 0,
    san,
    clocks: data.clocks,
    timestamp: nowMs,
  };

  await set(ref(rtdb, `matches/${matchId}/moves/${seq}`), moveDelta);
  await update(matchRef, {
    status: 'finished',
    outcome: 'resigned',
    winner,
    stateVersion: seq,
    drawOfferBy: null,
    clocks: data.clocks,
    lastAction: {
      seq,
      actorUid: liveUid,
      type: 'resign',
      payload: null,
      cutsceneMs: 0,
      san,
      serverTimestamp: nowMs,
    },
    updatedAt: rtdbServerTimestamp(),
  });
}

export async function claimOnlineTimeout(
  matchId: string,
  actorUid: string,
  flaggedColor: Color
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = ref(rtdb, `matches/${matchId}`);
  const snap = await get(matchRef);
  if (!snap.exists()) return;
  const data = normalizeMatchDocFromRtdb(snap.val(), matchId);
  if (!data || data.status !== 'playing' || data.timeControlSeconds === 0) return;
  const myColor = deriveOnlineMatchColor(data, liveUid);
  if (!myColor) {
    throw new Error('Your active signed-in account is not a participant in this match.');
  }

  const nowMs = Date.now();
  const winner: Color = flaggedColor === 'w' ? 'b' : 'w';
  const nextClocks: OnlineMatchClocks = {
    ...data.clocks,
    whiteMs: flaggedColor === 'w' ? 0 : data.clocks.whiteMs,
    blackMs: flaggedColor === 'b' ? 0 : data.clocks.blackMs,
    lastTickAt: Math.max(data.clocks.lastTickAt, nowMs),
  };
  const seq = Math.max(1, data.stateVersion + 1);
  const san = winner === 'w' ? '1-0' : '0-1';

  const moveDelta: OnlineMoveDelta = {
    seq,
    actorUid: liveUid,
    type: 'timeout',
    payload: { flaggedColor },
    cutsceneMs: 0,
    san,
    clocks: nextClocks,
    timestamp: nowMs,
  };

  await set(ref(rtdb, `matches/${matchId}/moves/${seq}`), moveDelta);
  await update(matchRef, {
    status: 'finished',
    outcome: 'timeout',
    winner,
    stateVersion: seq,
    drawOfferBy: null,
    clocks: nextClocks,
    lastAction: {
      seq,
      actorUid: liveUid,
      type: 'timeout',
      payload: { flaggedColor },
      cutsceneMs: 0,
      san,
      serverTimestamp: nowMs,
    },
    updatedAt: rtdbServerTimestamp(),
  });
}

export async function requestOrAcceptRematchOnline(
  matchId: string,
  actorUid?: string
): Promise<string | null> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = ref(rtdb, `matches/${matchId}`);
  const candidateRematchId = makeMatchId();

  const preSnap = await get(matchRef);
  if (!preSnap.exists()) return null;
  const preData = normalizeMatchDocFromRtdb(preSnap.val(), matchId);
  if (!preData || preData.status !== 'finished') return null;
  if (preData.rematchMatchId) return preData.rematchMatchId;

  const preColor = deriveOnlineMatchColor(preData, liveUid);
  if (!preColor) {
    throw new Error('Your active signed-in account is not a participant in this match.');
  }
  const oppColor: Color = preColor === 'w' ? 'b' : 'w';
  if (preData.rematchOffers[oppColor]) {
    const preRematchDoc = buildNewMatchPayload({
      matchId: candidateRematchId,
      mode: preData.mode,
      timeControlSeconds: preData.timeControlSeconds,
      white: preData.players.b,
      black: preData.players.w,
      isCustomMatch: Boolean(preData.isCustomMatch),
    });
    await set(ref(rtdb, `matches/${candidateRematchId}`), preRematchDoc);
    await update(matchRef, {
      rematchOffers: { w: true, b: true },
      rematchMatchId: candidateRematchId,
      updatedAt: rtdbServerTimestamp(),
    });
    return candidateRematchId;
  }

  await update(ref(rtdb, `matches/${matchId}/rematchOffers`), {
    [preColor]: true,
  });
  return null;
}
