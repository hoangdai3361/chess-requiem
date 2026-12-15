import { onAuthStateChanged } from 'firebase/auth';
import {
  limitToLast,
  onDisconnect,
  onValue,
  query,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import { auth, rtdb } from '../lib/firebase';
import { PlayerActivityStatus } from './types';

export const PRESENCE_TTL_MS = 120_000;
export const BOT_STATUS_TTL_MS = 5 * 60_000;
export const PRESENCE_QUERY_LIMIT = 100;

export interface PresenceRecord {
  uid: string;
  lastSeenMs: number | null;
}

export interface LivePresencePlayer {
  uid: string;
  displayName: string;
  normalizedName: string;
  status: PlayerActivityStatus;
}

export interface DirectoryPlayerLike {
  uid: string;
  displayName: string;
  normalizedName: string;
  avatarUrl?: string | null;
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
}

/**
 * Pure helper: merges Firestore `public_players` directory entries with live RTDB `/presence`
 * players so every player counted in the live online counter is guaranteed to appear in the
 * All Players list (even if they are not yet in the cached Firestore directory page).
 */
export function mergePublicAndPresencePlayers<T extends DirectoryPlayerLike>(
  publicPlayers: readonly T[],
  livePresencePlayers: readonly LivePresencePlayer[]
): DirectoryPlayerLike[] {
  const byUid = new Map<string, DirectoryPlayerLike>();
  for (const p of publicPlayers) {
    if (!p.uid) continue;
    byUid.set(p.uid, p);
  }
  for (const live of livePresencePlayers) {
    if (!live.uid || byUid.has(live.uid)) continue;
    const cleanName = live.displayName.trim() || live.uid.slice(0, 12);
    byUid.set(live.uid, {
      uid: live.uid,
      displayName: cleanName,
      normalizedName: (live.normalizedName || cleanName).toLowerCase(),
      avatarUrl: null,
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
    });
  }
  return Array.from(byUid.values());
}

export interface PlayerStatusDisplayMeta {
  status: PlayerActivityStatus;
  label: string;
  dotClass: string;
  textClass: string;
  isActive: boolean;
}

export function normalizePlayerActivityStatus(raw: unknown): PlayerActivityStatus {
  if (
    raw === 'online' ||
    raw === 'in_match' ||
    raw === 'in_custom_match' ||
    raw === 'in_bot_match' ||
    raw === 'offline'
  ) {
    return raw;
  }
  return 'online';
}

export function deriveLocalPlayerActivityStatus(params: {
  hasActiveOnlineMatch: boolean;
  isCustomOnlineMatch: boolean;
  hasActiveRoom: boolean;
  isInBotMatch: boolean;
  isRtdbOnlineSession: boolean;
}): PlayerActivityStatus {
  if (!params.isRtdbOnlineSession) {
    return 'offline';
  }
  if (params.hasActiveOnlineMatch) {
    return params.isCustomOnlineMatch ? 'in_custom_match' : 'in_match';
  }
  if (params.hasActiveRoom) {
    return 'in_custom_match';
  }
  if (params.isInBotMatch) {
    return 'in_bot_match';
  }
  return 'online';
}

export function resolvePlayerActivityStatus(params: {
  uid: string;
  rtdbStatusByUid: ReadonlyMap<string, PlayerActivityStatus>;
}): PlayerActivityStatus {
  const liveRtdbStatus = params.rtdbStatusByUid.get(params.uid);
  if (liveRtdbStatus && liveRtdbStatus !== 'offline') {
    return liveRtdbStatus;
  }
  return 'offline';
}

export function getPlayerStatusDisplay(status: PlayerActivityStatus): PlayerStatusDisplayMeta {
  switch (status) {
    case 'in_match':
      return {
        status,
        label: 'In Match',
        dotClass: 'bg-sky-400',
        textClass: 'text-sky-300',
        isActive: true,
      };
    case 'in_custom_match':
      return {
        status,
        label: 'In Custom Match',
        dotClass: 'bg-purple-400',
        textClass: 'text-purple-300',
        isActive: true,
      };
    case 'in_bot_match':
      return {
        status,
        label: 'In Bot Match',
        dotClass: 'bg-amber-400',
        textClass: 'text-amber-300',
        isActive: true,
      };
    case 'online':
      return {
        status,
        label: 'Online',
        dotClass: 'bg-emerald-400',
        textClass: 'text-emerald-400',
        isActive: true,
      };
    default:
      return {
        status: 'offline',
        label: 'Offline',
        dotClass: 'bg-[#6e6b67]',
        textClass: 'text-[#8b8884]',
        isActive: false,
      };
  }
}

/**
 * Kept for backwards compatibility with OnlineLobbyPanel mount lifecycle.
 */
export function setOnlineLobbyPresenceActive(_active: boolean): void {
  // RTDB presence uses WebSocket push and onDisconnect() without Firestore read charges.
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

let activePresenceStatus: PlayerActivityStatus = 'online';
let activePresenceDisplayName: string | undefined = undefined;
let activePresenceUid: string | null = null;
let activePresenceConnected = false;
let presenceSessionToken = 0;

function resolveCleanPresenceName(uid: string, displayName?: string): string {
  if (displayName && /^[a-zA-Z0-9_]{3,18}$/.test(displayName)) {
    return displayName;
  }
  if (auth.currentUser?.displayName) {
    return auth.currentUser.displayName;
  }
  return uid.slice(0, 12);
}

/**
 * Updates the signed-in user's live RTDB presence status (`online`, `in_match`, `in_custom_match`, `in_bot_match`)
 * and optional display name without detaching or re-registering `onDisconnect()` listeners.
 */
export function updateLivePresenceStatus(
  uid: string,
  status: PlayerActivityStatus,
  displayName?: string
): void {
  const nextStatus: PlayerActivityStatus =
    status === 'offline' ? 'online' : status;
  activePresenceStatus = nextStatus;
  if (displayName) {
    activePresenceDisplayName = displayName;
  }
  if (!activePresenceConnected || activePresenceUid !== uid) return;
  if (auth.currentUser?.uid !== uid) return;
  const cleanName = resolveCleanPresenceName(uid, activePresenceDisplayName);
  update(ref(rtdb, 'presence/' + uid), {
    uid,
    displayName: cleanName,
    normalizedName: cleanName.toLowerCase(),
    online: true,
    status: nextStatus,
    lastSeen: serverTimestamp(),
  }).catch(() => {
    // Ignore transient RTDB network/offline error
  });
}

/**
 * Registers instant, zero-polling online presence in Firebase Realtime Database at `/presence/{uid}`.
 * Listens to `.info/connected` so every time `snap.val() === true` (including after `goOnline(rtdb)`),
 * the client cleanly re-registers `onDisconnect(ref(rtdb, 'presence/' + uid)).remove()` and writes
 * `{ uid, displayName, normalizedName, status, online: true, lastSeen: serverTimestamp() }`.
 */
export function startPresenceHeartbeat(
  uid: string,
  displayName?: string,
  initialStatus: PlayerActivityStatus = 'online'
): () => void {
  const myToken = ++presenceSessionToken;
  const userPresenceRef = ref(rtdb, 'presence/' + uid);
  const connectedRef = ref(rtdb, '.info/connected');
  let stopped = false;
  let isRtdbConnected = false;
  activePresenceUid = uid;
  activePresenceDisplayName = displayName;
  activePresenceStatus = initialStatus === 'offline' ? 'online' : initialStatus;

  const publishPresence = () => {
    if (stopped || !isRtdbConnected || presenceSessionToken !== myToken) return;
    if (auth.currentUser?.uid !== uid) return;

    onDisconnect(userPresenceRef)
      .remove()
      .then(() => {
        if (stopped || !isRtdbConnected || presenceSessionToken !== myToken) return;
        const cleanName = resolveCleanPresenceName(uid, activePresenceDisplayName);
        return set(userPresenceRef, {
          uid,
          displayName: cleanName,
          normalizedName: cleanName.toLowerCase(),
          status: activePresenceStatus,
          online: true,
          lastSeen: serverTimestamp(),
        });
      })
      .catch(() => {
        // Ignore transient RTDB network/offline error
      });
  };

  const unsubConnected = onValue(
    connectedRef,
    (snap) => {
      if (stopped || presenceSessionToken !== myToken) return;
      const connected = snap.val() === true;
      isRtdbConnected = connected;
      activePresenceConnected = connected;
      if (connected) {
        publishPresence();
      }
    },
    () => {
      // Ignore connection state listener errors
    }
  );

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    if (stopped || presenceSessionToken !== myToken) return;
    if (user?.uid === uid) {
      if (isRtdbConnected) {
        publishPresence();
      }
    } else {
      stopped = true;
    }
  });

  return () => {
    stopped = true;
    unsubConnected();
    unsubAuth();
    // Only remove `/presence/{uid}` if no newer heartbeat session has superseded us.
    // This prevents a race where an effect re-run removes the newly-written presence node.
    if (presenceSessionToken === myToken) {
      if (activePresenceUid === uid) {
        activePresenceUid = null;
        activePresenceConnected = false;
      }
      if (auth.currentUser?.uid === uid && isRtdbConnected) {
        remove(userPresenceRef).catch(() => {});
      }
    }
  };
}

/**
 * Subscribes to live online players and their activity statuses in Realtime Database via `/presence`.
 * Because `onDisconnect().remove()` automatically removes disconnected tabs,
 * any active entry with `online: true` is live without polling loops.
 */
export function subscribeGlobalOnlinePresence(
  currentUid: string,
  onUpdate: (info: {
    count: number;
    onlineUids: Set<string>;
    statusByUid: Map<string, PlayerActivityStatus>;
    onlinePlayers: LivePresencePlayer[];
  }) => void,
  onError?: (err: Error) => void
): () => void {
  const presenceQuery = query(
    ref(rtdb, 'presence'),
    limitToLast(PRESENCE_QUERY_LIMIT)
  );

  const unsub = onValue(
    presenceQuery,
    (snap) => {
      const val = snap.val() as Record<string, Record<string, unknown>> | null;
      const onlineUids = new Set<string>([currentUid]);
      const statusByUid = new Map<string, PlayerActivityStatus>();
      const playersByUid = new Map<string, LivePresencePlayer>();
      const records: PresenceRecord[] = [];

      if (val && typeof val === 'object') {
        for (const [key, item] of Object.entries(val)) {
          if (!item || typeof item !== 'object') continue;
          if (item.online === false) continue;
          const recordUid = typeof item.uid === 'string' && item.uid ? item.uid : key;
          const lastSeenMs = extractLastSeenMs(item.lastSeen);
          const status = normalizePlayerActivityStatus(item.status);
          const displayName =
            typeof item.displayName === 'string' && item.displayName.trim()
              ? item.displayName.trim()
              : recordUid.slice(0, 12);
          const normalizedName =
            typeof item.normalizedName === 'string' && item.normalizedName.trim()
              ? item.normalizedName.trim().toLowerCase()
              : displayName.toLowerCase();
          records.push({ uid: recordUid, lastSeenMs });
          onlineUids.add(recordUid);
          statusByUid.set(recordUid, status);
          playersByUid.set(recordUid, {
            uid: recordUid,
            displayName,
            normalizedName,
            status,
          });
        }
      }

      if (!statusByUid.has(currentUid)) {
        statusByUid.set(currentUid, activePresenceStatus);
      }
      if (!playersByUid.has(currentUid)) {
        const myName = resolveCleanPresenceName(currentUid, activePresenceDisplayName);
        playersByUid.set(currentUid, {
          uid: currentUid,
          displayName: myName,
          normalizedName: myName.toLowerCase(),
          status: statusByUid.get(currentUid) ?? activePresenceStatus,
        });
      }

      onUpdate({
        count: Math.max(1, onlineUids.size),
        onlineUids,
        statusByUid,
        onlinePlayers: Array.from(playersByUid.values()),
      });
    },
    (err) => {
      console.warn('Global RTDB presence listener error:', err);
      onError?.(err);
    }
  );

  return () => {
    unsub();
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
