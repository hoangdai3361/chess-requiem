import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export const PRESENCE_HEARTBEAT_MS = 45_000;
export const PRESENCE_TTL_MS = 120_000;

export interface PresenceRecord {
  uid: string;
  lastSeenMs: number | null;
}

/**
 * Pure helper: counts active sessions whose `lastSeenMs` is within `ttlMs` of `nowMs`
 * (or pending server timestamp `null` for freshly written local docs).
 */
export function countActivePresence(
  records: PresenceRecord[],
  nowMs: number,
  ttlMs = PRESENCE_TTL_MS
): number {
  const uniqueActive = new Set<string>();
  for (const rec of records) {
    if (!rec.uid) continue;
    if (rec.lastSeenMs === null) {
      // Freshly written local doc whose serverTimestamp hasn't resolved yet
      uniqueActive.add(rec.uid);
      continue;
    }
    if (nowMs - rec.lastSeenMs <= ttlMs) {
      uniqueActive.add(rec.uid);
    }
  }
  return uniqueActive.size;
}

function extractLastSeenMs(raw: unknown): number | null {
  if (!raw) return null;
  if (raw instanceof Timestamp) return raw.toMillis();
  if (typeof raw === 'object' && raw !== null && 'toMillis' in raw && typeof (raw as { toMillis?: unknown }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  return null;
}

/**
 * Broadcasts this signed-in user's online heartbeat to `/presence/{uid}`.
 * Cleans up cleanly on tab unload or stop.
 */
export function startPresenceHeartbeat(uid: string, displayName?: string): () => void {
  const ref = doc(db, 'presence', uid);
  let stopped = false;

  const beat = () => {
    if (stopped) return;
    if (auth.currentUser?.uid !== uid) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    const payload: Record<string, unknown> = {
      uid,
      status: 'online',
      lastSeen: serverTimestamp(),
    };
    if (displayName && /^[a-zA-Z0-9_]{3,18}$/.test(displayName)) {
      payload.displayName = displayName;
    }
    setDoc(ref, payload).catch(() => {
      // Ignore transient network errors on heartbeat
    });
  };

  beat();
  const intervalId = window.setInterval(beat, PRESENCE_HEARTBEAT_MS);

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      beat();
    }
  };

  const handleUnload = () => {
    if (auth.currentUser?.uid === uid) {
      deleteDoc(ref).catch(() => {});
    }
  };

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    if (user?.uid === uid) {
      beat();
    } else {
      stopped = true;
    }
  });

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', handleUnload);
  window.addEventListener('beforeunload', handleUnload);

  return () => {
    stopped = true;
    unsubAuth();
    window.clearInterval(intervalId);
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('pagehide', handleUnload);
    window.removeEventListener('beforeunload', handleUnload);
    if (auth.currentUser?.uid === uid) {
      deleteDoc(ref).catch(() => {});
    }
  };
}

/**
 * Subscribes to live online players across the entire game via `/presence`.
 * Emits both the active count and the live Set of online UIDs, pruning stale heartbeats.
 */
export function subscribeGlobalOnlinePresence(
  currentUid: string,
  onUpdate: (info: { count: number; onlineUids: Set<string> }) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'presence'),
    where('status', '==', 'online'),
    limit(200)
  );

  let latestRecords: PresenceRecord[] = [];

  const emit = () => {
    const now = Date.now();
    const onlineUids = new Set<string>([currentUid]);
    for (const rec of latestRecords) {
      if (!rec.uid) continue;
      if (rec.lastSeenMs === null || now - rec.lastSeenMs <= PRESENCE_TTL_MS) {
        onlineUids.add(rec.uid);
      }
    }
    const active = Math.max(1, countActivePresence(latestRecords, now, PRESENCE_TTL_MS));
    onUpdate({ count: Math.max(active, onlineUids.size), onlineUids });
  };

  const unsub = onSnapshot(
    q,
    (snap) => {
      const next: PresenceRecord[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        next.push({
          uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
          lastSeenMs: extractLastSeenMs(data.lastSeen),
        });
      });
      if (!next.some((r) => r.uid === currentUid)) {
        next.push({ uid: currentUid, lastSeenMs: null });
      }
      latestRecords = next;
      emit();
    },
    (err) => {
      console.warn('Global presence listener error:', err);
      onError?.(err);
    }
  );

  const pruneInterval = window.setInterval(emit, 20_000);

  return () => {
    unsub();
    window.clearInterval(pruneInterval);
  };
}

/**
 * Backwards-compatible count-only wrapper around subscribeGlobalOnlinePresence.
 */
export function subscribeGlobalOnlineCount(
  currentUid: string,
  onCount: (count: number) => void,
  onError?: (err: Error) => void
): () => void {
  return subscribeGlobalOnlinePresence(
    currentUid,
    ({ count }) => onCount(count),
    onError
  );
}
