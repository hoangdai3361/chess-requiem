import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  stripUndefined,
} from '../lib/firebase';
import { Color, GameState } from '../engine/types';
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
} from './modes';
import {
  OnlineActionType,
  OnlineMatchClocks,
  OnlineMatchDoc,
  OnlineModeId,
  OnlineTimeControl,
  PrivateRoomDoc,
  PrivateRoomPieceSpec,
  QueueCounts,
  QueueEntryDoc,
} from './types';

function makeMatchId(): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `m_${Date.now().toString(36)}_${rand}`;
}

function isFirebaseSdkError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code?: unknown }).code === 'string'
  );
}

function extractTimestampMs(raw: unknown): number | null {
  if (!raw) return null;
  if (raw instanceof Timestamp) return raw.toMillis();
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'toMillis' in raw &&
    typeof (raw as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (raw as { toMillis: () => number }).toMillis();
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  return null;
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

function sanitizeStateSnapshotForFirestore(state: GameState): Record<string, unknown> {
  return stripUndefined({
    pieces: state.pieces,
    turn: state.turn,
    castling: state.castling,
    enPassantTarget: state.enPassantTarget ?? null,
    halfmoveClock: state.halfmoveClock,
    fullmoveNumber: state.fullmoveNumber,
    activeZones: state.activeZones,
    extraTurnsRemaining: state.extraTurnsRemaining,
    timeStopOwner: state.timeStopOwner ?? null,
    timeStopSource: state.timeStopSource ?? null,
    positionCounts: state.positionCounts,
    status: state.status,
    winner: state.winner ?? null,
    inCheck: state.inCheck ?? null,
  });
}

export function getLiveMatchColor(
  match: Pick<OnlineMatchDoc, 'whiteUid' | 'blackUid'> | null | undefined
): Color | null {
  return deriveOnlineMatchColor(match, auth.currentUser?.uid ?? null);
}

function buildNewMatchPayload(params: {
  matchId: string;
  mode: OnlineModeId;
  timeControlSeconds: OnlineTimeControl;
  white: { uid: string; displayName: string; avatarUrl?: string | null };
  black: { uid: string; displayName: string; avatarUrl?: string | null };
  initialStateOverride?: GameState;
}): Record<string, unknown> {
  const matchSeed = generateMatchSeed();
  const initialState =
    params.initialStateOverride ?? createOnlineModeState(params.mode, matchSeed);
  const nowMs = Date.now();
  const nowTs = serverTimestamp();

  return stripUndefined({
    id: params.matchId,
    mode: params.mode,
    matchSeed,
    timeControlSeconds: params.timeControlSeconds,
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
    stateSnapshot: sanitizeStateSnapshotForFirestore(initialState),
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
 * Live listener for waiting players across all 4 online modes (excluding stale abandoned tickets).
 */
export function subscribeQueueCounts(
  onCounts: (counts: QueueCounts) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'matchmaking_queue'),
    where('status', '==', 'waiting'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const nowMs = Date.now();
      const counts: QueueCounts = {
        normal: 0,
        buffed: 0,
        requiem: 0,
        anime_chaos: 0,
      };
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Partial<QueueEntryDoc>;
        const joinedAtMs = extractTimestampMs(data.joinedAt);
        if (joinedAtMs !== null && nowMs - joinedAtMs > QUEUE_TICKET_MAX_AGE_MS) {
          return;
        }
        if (
          data.mode === 'normal' ||
          data.mode === 'buffed' ||
          data.mode === 'requiem' ||
          data.mode === 'anime_chaos'
        ) {
          counts[data.mode] += 1;
        }
      });
      onCounts(counts);
    },
    (err) => {
      console.warn('Queue count listener error:', err);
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

  const oppQueueRef = doc(db, 'matchmaking_queue', opponentUid);
  const matchId = makeMatchId();
  const matchRef = doc(db, 'matches', matchId);

  try {
    const pairedMatchId = await runTransaction(db, async (tx) => {
      const oppSnap = await tx.get(oppQueueRef);
      if (!oppSnap.exists()) return null;
      const oppData = oppSnap.data() as QueueEntryDoc;
      if (oppData.status !== 'waiting' || oppData.mode !== mode) {
        return null;
      }
      const oppJoinedMs = extractTimestampMs(oppData.joinedAt);
      if (oppJoinedMs !== null && Date.now() - oppJoinedMs > QUEUE_TICKET_MAX_AGE_MS) {
        return null;
      }

      const iAmWhite = Math.random() < 0.5;
      const oppAvatar = sanitizeAvatarDataUrl(oppData.avatarUrl);
      const white = iAmWhite
        ? { uid: liveUid, displayName, avatarUrl: cleanAvatar }
        : { uid: oppData.uid, displayName: oppData.displayName, avatarUrl: oppAvatar };
      const black = iAmWhite
        ? { uid: oppData.uid, displayName: oppData.displayName, avatarUrl: oppAvatar }
        : { uid: liveUid, displayName, avatarUrl: cleanAvatar };

      const matchDoc = buildNewMatchPayload({
        matchId,
        mode,
        timeControlSeconds: oppData.timeControl,
        white,
        black,
      });

      tx.set(matchRef, matchDoc);
      tx.update(oppQueueRef, {
        status: 'matched',
        matchId,
      });

      return matchId;
    });

    if (pairedMatchId) {
      await deleteDoc(doc(db, 'matchmaking_queue', liveUid)).catch(() => {});
      return pairedMatchId;
    }
  } catch (err) {
    console.warn('Quick Match candidate pairing attempt failed:', err);
  }

  return null;
}

/**
 * Atomically pairs with an existing waiting player in the same mode (preferring identical time control,
 * falling back to any active time control in that mode), or creates a waiting queue ticket at matchmaking_queue/{uid}.
 */
export async function joinQuickMatchQueue(params: {
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
}): Promise<{ matched: boolean; matchId: string | null }> {
  const { displayName, mode, timeControl } = params;
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.uid);
  const cleanAvatar = sanitizeAvatarDataUrl(params.avatarUrl);

  // Query waiting entries (single-field filter avoids composite index requirement)
  const waitingQuery = query(
    collection(db, 'matchmaking_queue'),
    where('status', '==', 'waiting'),
    limit(50)
  );

  const rawRecords: CandidateQueueRecord[] = [];
  try {
    const snap = await getDocs(waitingQuery);
    snap.forEach((d) => {
      const data = d.data() as QueueEntryDoc;
      rawRecords.push({
        uid: data.uid ?? d.id,
        displayName: data.displayName,
        avatarUrl: data.avatarUrl ?? null,
        mode: data.mode,
        timeControl: data.timeControl,
        status: data.status,
        matchId: data.matchId ?? null,
        joinedAtMs: extractTimestampMs(data.joinedAt),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'matchmaking_queue');
  }

  const candidates = filterAndOrderQueueCandidates(rawRecords, {
    myUid: liveUid,
    mode,
    timeControl,
    nowMs: Date.now(),
  });

  // Try to atomically pair with the best still-available candidate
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

  // No waiting opponent found -> place ourselves in matchmaking_queue/{liveUid}
  const myQueueRef = doc(db, 'matchmaking_queue', liveUid);
  try {
    await setDoc(myQueueRef, {
      uid: liveUid,
      displayName,
      avatarUrl: cleanAvatar,
      mode,
      timeControl,
      status: 'waiting',
      matchId: null,
      joinedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `matchmaking_queue/${liveUid}`);
  }

  return { matched: false, matchId: null };
}

export function subscribeMyQueueTicket(
  uid: string,
  onMatched: (matchId: string) => void,
  onError?: (err: Error) => void
): () => void {
  const ref = doc(db, 'matchmaking_queue', uid);
  let resolvedMatch = false;
  let pairingInFlight = false;
  let myWaitingTicket: QueueEntryDoc | null = null;
  let deferredPairTimer: number | null = null;

  const completeMatch = (matchId: string) => {
    if (resolvedMatch) return;
    resolvedMatch = true;
    if (deferredPairTimer !== null) {
      window.clearTimeout(deferredPairTimer);
      deferredPairTimer = null;
    }
    onMatched(matchId);
    if (auth.currentUser?.uid === uid) {
      deleteDoc(ref).catch(() => {});
    }
  };

  const unsubSnap = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists() || resolvedMatch) {
        myWaitingTicket = null;
        return;
      }
      const data = snap.data() as QueueEntryDoc;
      if (data.status === 'matched' && data.matchId) {
        completeMatch(data.matchId);
        return;
      }
      if (data.status === 'waiting') {
        myWaitingTicket = data;
      }
    },
    (err) => {
      console.warn('Queue ticket listener error:', err);
      onError?.(err);
    }
  );

  // Reactive waiting-pool listener so two players who queued simultaneously pair immediately
  const waitingPoolQuery = query(
    collection(db, 'matchmaking_queue'),
    where('status', '==', 'waiting'),
    limit(50)
  );
  const unsubPool = onSnapshot(
    waitingPoolQuery,
    (poolSnap) => {
      if (resolvedMatch || pairingInFlight || !myWaitingTicket) return;
      if (auth.currentUser?.uid !== uid) return;

      const records: CandidateQueueRecord[] = [];
      poolSnap.forEach((d) => {
        const data = d.data() as QueueEntryDoc;
        records.push({
          uid: data.uid ?? d.id,
          displayName: data.displayName,
          avatarUrl: data.avatarUrl ?? null,
          mode: data.mode,
          timeControl: data.timeControl,
          status: data.status,
          matchId: data.matchId ?? null,
          joinedAtMs: extractTimestampMs(data.joinedAt),
        });
      });

      const candidates = filterAndOrderQueueCandidates(records, {
        myUid: uid,
        mode: myWaitingTicket.mode,
        timeControl: myWaitingTicket.timeControl,
        nowMs: Date.now(),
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
          }
        } finally {
          pairingInFlight = false;
        }
      };

      // Deterministic tie-breaker: lower lexicographical UID initiates immediately; higher UID waits 900ms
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

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    const nextUid = user?.uid ?? null;
    if (nextUid !== uid) {
      unsubSnap();
      unsubPool();
      if (deferredPairTimer !== null) {
        window.clearTimeout(deferredPairTimer);
        deferredPairTimer = null;
      }
      onError?.(
        new Error(
          'Signed-in account changed in another tab while queued. Cancel and re-join with your active account.'
        )
      );
    }
  });

  return () => {
    resolvedMatch = true;
    if (deferredPairTimer !== null) {
      window.clearTimeout(deferredPairTimer);
      deferredPairTimer = null;
    }
    unsubSnap();
    unsubPool();
    unsubAuth();
  };
}

export async function leaveQuickMatchQueue(uid: string): Promise<void> {
  const targetUid = auth.currentUser?.uid ?? uid;
  try {
    await deleteDoc(doc(db, 'matchmaking_queue', targetUid));
  } catch {
    // Ignore if already deleted or permissions changed across tabs
  }
}

/**
 * Private Rooms (Play a Friend)
 */
export async function createPrivateRoom(params: {
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
}): Promise<{ roomCode: string; inviteUrl: string }> {
  const { displayName, mode, timeControl } = params;
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.uid);
  const cleanAvatar = sanitizeAvatarDataUrl(params.avatarUrl);

  for (let attempt = 0; attempt < 5; attempt++) {
    const roomCode = generateRoomCode();
    const roomRef = doc(db, 'rooms', roomCode);
    try {
      const existing = await getDoc(roomRef);
      if (existing.exists()) continue;

      const initialState = createOnlineModeState(mode, generateMatchSeed());
      const customPieces = serializePiecesToSpecs(initialState.pieces);
      const nowTs = serverTimestamp();
      await setDoc(roomRef, {
        roomCode,
        hostUid: liveUid,
        hostDisplayName: displayName,
        hostAvatarUrl: cleanAvatar,
        guestUid: null,
        guestDisplayName: null,
        guestAvatarUrl: null,
        mode,
        timeControl,
        status: 'open',
        matchId: null,
        customPieces,
        customTurn: initialState.turn,
        createdAt: nowTs,
        updatedAt: nowTs,
      });

      const url = new URL(window.location.href);
      url.searchParams.set('room', roomCode);
      return { roomCode, inviteUrl: url.toString() };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${roomCode}`);
    }
  }

  throw new Error('Could not allocate a unique room code. Please try again.');
}

export function subscribePrivateRoom(
  roomCode: string,
  onRoom: (room: PrivateRoomDoc | null) => void,
  onError?: (err: Error) => void
): () => void {
  const cleanCode = normalizeRoomCode(roomCode);
  let lastAuthUid: string | null = auth.currentUser?.uid ?? null;
  let latestRoom: PrivateRoomDoc | null = null;

  const unsubSnap = onSnapshot(
    doc(db, 'rooms', cleanCode),
    (snap) => {
      if (!snap.exists()) {
        latestRoom = null;
        onRoom(null);
        return;
      }
      latestRoom = snap.data() as PrivateRoomDoc;
      onRoom(latestRoom);
    },
    (err) => {
      console.warn('Private room listener error:', err);
      onError?.(err);
    }
  );

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    const nextUid = user?.uid ?? null;
    if (lastAuthUid !== null && nextUid !== lastAuthUid) {
      lastAuthUid = nextUid;
      if (!nextUid || (latestRoom && latestRoom.hostUid !== nextUid && latestRoom.guestUid !== nextUid)) {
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
  try {
    await updateDoc(doc(db, 'rooms', cleanCode), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore if already started or cancelled
  }
}

export async function leavePrivateRoomGuest(roomCode: string): Promise<void> {
  const cleanCode = normalizeRoomCode(roomCode);
  if (cleanCode.length !== 6) return;
  try {
    await updateDoc(doc(db, 'rooms', cleanCode), {
      guestUid: null,
      guestDisplayName: null,
      guestAvatarUrl: null,
      status: 'open',
      updatedAt: serverTimestamp(),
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

  const roomRef = doc(db, 'rooms', cleanCode);
  const url = new URL(window.location.href);
  url.searchParams.set('room', cleanCode);
  const inviteUrl = url.toString();

  try {
    const joined = await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error(`Room ${cleanCode} was not found.`);
      }
      const room = roomSnap.data() as PrivateRoomDoc;

      if (room.status === 'started' && room.matchId) {
        if (room.hostUid === liveUid || room.guestUid === liveUid) {
          return {
            roomCode: cleanCode,
            inviteUrl,
            status: 'started' as const,
            matchId: room.matchId,
            room,
          };
        }
        throw new Error('This private room is already full.');
      }

      if (room.status === 'ready') {
        if (room.hostUid === liveUid || room.guestUid === liveUid) {
          return {
            roomCode: cleanCode,
            inviteUrl,
            status: 'ready' as const,
            matchId: null,
            room,
          };
        }
        throw new Error('This private room already has 2 players.');
      }

      if (room.status !== 'open') {
        throw new Error('This private room has been cancelled.');
      }

      if (room.hostUid === liveUid) {
        throw new Error('You created this room — share the invite link with a friend to start!');
      }

      tx.update(roomRef, {
        guestUid: liveUid,
        guestDisplayName: params.displayName,
        guestAvatarUrl: cleanAvatar,
        status: 'ready',
        updatedAt: serverTimestamp(),
      });

      const updatedRoom: PrivateRoomDoc = {
        ...room,
        guestUid: liveUid,
        guestDisplayName: params.displayName,
        guestAvatarUrl: cleanAvatar,
        status: 'ready',
      };

      return {
        roomCode: cleanCode,
        inviteUrl,
        status: 'ready' as const,
        matchId: null,
        room: updatedRoom,
      };
    });

    return joined;
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${cleanCode}`);
    }
    throw err;
  }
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
    await updateDoc(doc(db, 'rooms', cleanCode), {
      [role === 'host' ? 'hostAvatarUrl' : 'guestAvatarUrl']: cleanAvatar,
      updatedAt: serverTimestamp(),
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

  try {
    await updateDoc(doc(db, 'rooms', cleanCode), {
      customPieces: sanitizedPieces,
      customTurn: params.turn,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `rooms/${cleanCode}`);
  }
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

  const roomRef = doc(db, 'rooms', cleanCode);
  const matchId = makeMatchId();
  const matchRef = doc(db, 'matches', matchId);

  try {
    return await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error(`Room ${cleanCode} no longer exists.`);
      }
      const room = roomSnap.data() as PrivateRoomDoc;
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

      const matchDoc = buildNewMatchPayload({
        matchId,
        mode: room.mode,
        timeControlSeconds: room.timeControl,
        white,
        black,
        initialStateOverride: customState,
      });

      tx.set(matchRef, matchDoc);
      tx.update(roomRef, {
        status: 'started',
        matchId,
        customPieces: pieces,
        customTurn: turn,
        updatedAt: serverTimestamp(),
      });

      return matchId;
    });
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${cleanCode}`);
    }
    throw err;
  }
}

/**
 * Live Match Subscriptions & Transactions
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

  const unsubSnap = onSnapshot(
    doc(db, 'matches', matchId),
    (snap) => {
      if (stoppedForAuthMismatch) return;
      if (!snap.exists()) {
        latestMatch = null;
        localTurnClockByMatchId.delete(matchId);
        onMatch(null);
        return;
      }
      latestMatch = snap.data() as OnlineMatchDoc;
      recordLocalTurnActivation(latestMatch);
      if (lastAuthUid === null && auth.currentUser?.uid) {
        lastAuthUid = auth.currentUser.uid;
      }
      onMatch(latestMatch);
    },
    (err) => {
      if (stoppedForAuthMismatch) return;
      console.warn('Online match listener error:', err);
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
  const matchRef = doc(db, 'matches', params.matchId);
  try {
    const nextVersion = await runTransaction(db, async (tx) => {
      const snap = await tx.get(matchRef);
      if (!snap.exists()) {
        throw new Error('Match no longer exists.');
      }
      const data = snap.data() as OnlineMatchDoc;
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

      const lastActionPayload: Record<string, unknown> = {
        seq: newVersion,
        actorUid: liveUid,
        type: params.actionType,
        payload: params.payload ? stripUndefined(params.payload) : null,
        cutsceneMs: Math.max(0, Math.min(20000, Math.round(params.cutsceneMs))),
        serverTimestamp: nowMs,
      };
      if (params.san) {
        lastActionPayload.san = params.san.slice(0, 64);
      }

      tx.update(
        matchRef,
        stripUndefined({
          activeTurn: params.nextState.turn,
          stateVersion: newVersion,
          stateSnapshot: sanitizeStateSnapshotForFirestore(params.nextState),
          lastAction: lastActionPayload,
          clocks: nextClocks,
          status: nextStatus,
          outcome: params.nextState.status,
          winner: params.nextState.winner ?? null,
          drawOfferBy: null,
          updatedAt: serverTimestamp(),
        })
      );

      return newVersion;
    });

    return nextVersion;
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${params.matchId}`);
    }
    throw err;
  }
}

export async function updateMatchPlayerAvatar(
  matchId: string,
  _myColor: Color,
  avatarUrl: string | null
): Promise<void> {
  const liveUid = auth.currentUser?.uid ?? null;
  if (!liveUid) return;
  const matchRef = doc(db, 'matches', matchId);
  const cleanAvatar = sanitizeAvatarDataUrl(avatarUrl);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(matchRef);
      if (!snap.exists()) return;
      const data = snap.data() as OnlineMatchDoc;
      const liveColor = deriveOnlineMatchColor(data, liveUid);
      if (!liveColor) return;
      const nextPlayers = {
        w:
          liveColor === 'w'
            ? { ...data.players.w, avatarUrl: cleanAvatar }
            : { ...data.players.w },
        b:
          liveColor === 'b'
            ? { ...data.players.b, avatarUrl: cleanAvatar }
            : { ...data.players.b },
      };
      tx.update(matchRef, {
        players: stripUndefined(nextPlayers),
        updatedAt: serverTimestamp(),
      });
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
  const matchRef = doc(db, 'matches', matchId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(matchRef);
      if (!snap.exists()) return;
      const data = snap.data() as OnlineMatchDoc;
      if (data.status !== 'playing') return;
      const liveColor = deriveOnlineMatchColor(data, liveUid);
      if (!liveColor) {
        throw new Error('Your active signed-in account is not a participant in this match.');
      }
      if (drawOfferBy !== null && drawOfferBy !== liveColor) {
        throw new Error('Your signed-in account changed in another tab. Refresh before offering a draw.');
      }
      tx.update(matchRef, {
        drawOfferBy: drawOfferBy === null ? null : liveColor,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${matchId}`);
    }
    throw err;
  }
}

export async function acceptDrawOfferOnline(
  matchId: string,
  actorUid?: string
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = doc(db, 'matches', matchId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(matchRef);
      if (!snap.exists()) return;
      const data = snap.data() as OnlineMatchDoc;
      if (data.status !== 'playing') return;
      const myColor = deriveOnlineMatchColor(data, liveUid);
      if (!myColor) {
        throw new Error('Your active signed-in account is not a participant in this match.');
      }
      const oppColor: Color = myColor === 'w' ? 'b' : 'w';
      if (data.drawOfferBy !== oppColor) return;

      tx.update(matchRef, {
        status: 'finished',
        outcome: 'draw_agreement',
        winner: 'draw',
        drawOfferBy: null,
        clocks: data.clocks,
        lastAction: {
          seq: Math.max(1, data.stateVersion + 1),
          actorUid: liveUid,
          type: 'draw',
          payload: null,
          cutsceneMs: 0,
          san: '½–½',
          serverTimestamp: Date.now(),
        },
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${matchId}`);
    }
    throw err;
  }
}

export async function resignOnlineMatch(
  matchId: string,
  actorUid?: string
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = doc(db, 'matches', matchId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(matchRef);
      if (!snap.exists()) return;
      const data = snap.data() as OnlineMatchDoc;
      if (data.status !== 'playing') return;
      const myColor = deriveOnlineMatchColor(data, liveUid);
      if (!myColor) {
        throw new Error('Your active signed-in account is not a participant in this match.');
      }
      const winner: Color = myColor === 'w' ? 'b' : 'w';

      tx.update(matchRef, {
        status: 'finished',
        outcome: 'resigned',
        winner,
        drawOfferBy: null,
        clocks: data.clocks,
        lastAction: {
          seq: Math.max(1, data.stateVersion + 1),
          actorUid: liveUid,
          type: 'resign',
          payload: null,
          cutsceneMs: 0,
          san: winner === 'w' ? '1-0' : '0-1',
          serverTimestamp: Date.now(),
        },
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${matchId}`);
    }
    throw err;
  }
}

export async function claimOnlineTimeout(
  matchId: string,
  actorUid: string,
  flaggedColor: Color
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = doc(db, 'matches', matchId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(matchRef);
      if (!snap.exists()) return;
      const data = snap.data() as OnlineMatchDoc;
      if (data.status !== 'playing' || data.timeControlSeconds === 0) return;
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

      tx.update(matchRef, {
        status: 'finished',
        outcome: 'timeout',
        winner,
        drawOfferBy: null,
        clocks: nextClocks,
        lastAction: {
          seq: Math.max(1, data.stateVersion + 1),
          actorUid: liveUid,
          type: 'timeout',
          payload: null,
          cutsceneMs: 0,
          san: winner === 'w' ? '1-0' : '0-1',
          serverTimestamp: Date.now(),
        },
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${matchId}`);
    }
    throw err;
  }
}

export async function requestOrAcceptRematchOnline(
  matchId: string,
  actorUid?: string
): Promise<string | null> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, actorUid);
  const matchRef = doc(db, 'matches', matchId);
  const newMatchId = makeMatchId();
  const newMatchRef = doc(db, 'matches', newMatchId);

  try {
    const createdRematchId = await runTransaction(db, async (tx) => {
      const snap = await tx.get(matchRef);
      if (!snap.exists()) return null;
      const data = snap.data() as OnlineMatchDoc;
      if (data.status !== 'finished') return null;
      if (data.rematchMatchId) return data.rematchMatchId;

      const myColor = deriveOnlineMatchColor(data, liveUid);
      if (!myColor) {
        throw new Error('Your active signed-in account is not a participant in this match.');
      }
      const nextOffers = {
        w: myColor === 'w' ? true : data.rematchOffers.w,
        b: myColor === 'b' ? true : data.rematchOffers.b,
      };

      if (nextOffers.w && nextOffers.b) {
        // Swap White & Black for the rematch
        const rematchDoc = buildNewMatchPayload({
          matchId: newMatchId,
          mode: data.mode,
          timeControlSeconds: data.timeControlSeconds,
          white: data.players.b,
          black: data.players.w,
        });
        tx.set(newMatchRef, rematchDoc);
        tx.update(matchRef, {
          rematchOffers: nextOffers,
          rematchMatchId: newMatchId,
          updatedAt: serverTimestamp(),
        });
        return newMatchId;
      }

      tx.update(matchRef, {
        rematchOffers: nextOffers,
        updatedAt: serverTimestamp(),
      });
      return null;
    });

    return createdRematchId;
  } catch (err) {
    if (isFirebaseSdkError(err)) {
      handleFirestoreError(err, OperationType.WRITE, `matches/${matchId}`);
    }
    throw err;
  }
}
