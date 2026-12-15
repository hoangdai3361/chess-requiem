import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sanitizeAvatarDataUrl } from '../utils/storage';
import { resolveLiveActorUid, validateUsername } from './modes';
import { OnlineUserProfile } from './types';

export const PUBLIC_PLAYERS_QUERY_LIMIT = 100;
export const DIRECTORY_CACHE_TTL_MS = 120_000;

export interface PublicPlayerEntry {
  uid: string;
  displayName: string;
  normalizedName: string;
  avatarUrl?: string | null;
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface FriendEntry {
  friendUid: string;
  displayName: string;
  normalizedName: string;
  addedAtMs: number;
}

export interface FriendRequestEntry {
  id: string;
  fromUid: string;
  fromDisplayName: string;
  fromNormalizedName: string;
  toUid: string;
  toDisplayName: string;
  toNormalizedName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FriendRequestsSnapshot {
  incoming: FriendRequestEntry[];
  outgoing: FriendRequestEntry[];
  acceptedOutgoing: FriendRequestEntry[];
}

export type SendFriendRequestResult = {
  outcome: 'sent' | 'accepted_incoming' | 'already_pending' | 'already_friends';
  targetDisplayName: string;
  targetUid: string;
};

let publicPlayersCache: {
  data: PublicPlayerEntry[];
  fetchedAtMs: number;
} | null = null;
let publicPlayersInFlight: Promise<PublicPlayerEntry[]> | null = null;
const publicPlayersSubscribers = new Set<(players: PublicPlayerEntry[]) => void>();

const friendsCacheByUid = new Map<
  string,
  { data: FriendEntry[]; fetchedAtMs: number }
>();
const friendsInFlightByUid = new Map<string, Promise<FriendEntry[]>>();
const friendsSubscribersByUid = new Map<
  string,
  Set<(friends: FriendEntry[]) => void>
>();

let lastSyncedPublicProfileKey: string | null = null;

export function makeFriendRequestId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

function parseFriendRequestDoc(
  docId: string,
  d: Record<string, unknown>
): FriendRequestEntry | null {
  if (
    typeof d.fromUid !== 'string' ||
    typeof d.fromDisplayName !== 'string' ||
    typeof d.toUid !== 'string' ||
    typeof d.toDisplayName !== 'string' ||
    (d.status !== 'pending' && d.status !== 'accepted' && d.status !== 'declined')
  ) {
    return null;
  }
  const fromNormalizedName =
    typeof d.fromNormalizedName === 'string'
      ? d.fromNormalizedName
      : d.fromDisplayName.toLowerCase();
  const toNormalizedName =
    typeof d.toNormalizedName === 'string'
      ? d.toNormalizedName
      : d.toDisplayName.toLowerCase();
  const createdAtMs =
    d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
  const updatedAtMs =
    d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : createdAtMs;

  return {
    id: typeof d.id === 'string' ? d.id : docId,
    fromUid: d.fromUid,
    fromDisplayName: d.fromDisplayName,
    fromNormalizedName,
    toUid: d.toUid,
    toDisplayName: d.toDisplayName,
    toNormalizedName,
    status: d.status,
    createdAtMs,
    updatedAtMs,
  };
}

/**
 * Publishes or updates the signed-in user's public-safe player directory entry
 * (`/public_players/{uid}`) with username and aggregate W/L/D stats (zero PII).
 * Deduplicates identical payloads in memory to avoid redundant Firestore writes.
 */
export async function syncPublicPlayerProfile(
  profile: OnlineUserProfile,
  stats: { gamesPlayed: number; wins: number; losses: number; draws: number }
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, profile.uid);
  const path = `public_players/${liveUid}`;
  const ref = doc(db, 'public_players', liveUid);
  const gamesPlayed = Math.max(0, Math.min(100000, Math.floor(stats.gamesPlayed)));
  const wins = Math.max(0, Math.min(100000, Math.floor(stats.wins)));
  const losses = Math.max(0, Math.min(100000, Math.floor(stats.losses)));
  const draws = Math.max(0, Math.min(100000, Math.floor(stats.draws)));
  const cleanAvatar = sanitizeAvatarDataUrl(profile.avatarUrl);

  const signature = JSON.stringify({
    uid: liveUid,
    displayName: profile.displayName,
    normalizedName: profile.normalizedName,
    avatarUrl: cleanAvatar,
    gamesPlayed,
    wins,
    losses,
    draws,
  });
  if (lastSyncedPublicProfileKey === signature) {
    return;
  }

  try {
    await setDoc(
      ref,
      {
        uid: liveUid,
        displayName: profile.displayName,
        normalizedName: profile.normalizedName,
        avatarUrl: cleanAvatar,
        gamesPlayed,
        wins,
        losses,
        draws,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    lastSyncedPublicProfileKey = signature;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Fetches `public_players` via a one-time `getDocs` query capped at `limit(30)`
 * and caches the result in memory with a 60-second TTL.
 */
export async function fetchPublicPlayersCached(
  forceRefresh = false
): Promise<PublicPlayerEntry[]> {
  const now = Date.now();
  if (
    !forceRefresh &&
    publicPlayersCache &&
    now - publicPlayersCache.fetchedAtMs < DIRECTORY_CACHE_TTL_MS
  ) {
    return publicPlayersCache.data;
  }
  if (publicPlayersInFlight) {
    return publicPlayersInFlight;
  }

  const q = query(
    collection(db, 'public_players'),
    orderBy('updatedAt', 'desc'),
    limit(PUBLIC_PLAYERS_QUERY_LIMIT)
  );

  publicPlayersInFlight = getDocs(q)
    .then((snap) => {
      const list: PublicPlayerEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.displayName !== 'string' || typeof d.normalizedName !== 'string') {
          return;
        }
        list.push({
          uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
          displayName: d.displayName,
          normalizedName: d.normalizedName,
          avatarUrl: sanitizeAvatarDataUrl(d.avatarUrl),
          gamesPlayed: typeof d.gamesPlayed === 'number' ? d.gamesPlayed : 0,
          wins: typeof d.wins === 'number' ? d.wins : 0,
          losses: typeof d.losses === 'number' ? d.losses : 0,
          draws: typeof d.draws === 'number' ? d.draws : 0,
        });
      });
      publicPlayersCache = {
        data: list,
        fetchedAtMs: Date.now(),
      };
      publicPlayersSubscribers.forEach((cb) => cb(list));
      return list;
    })
    .finally(() => {
      publicPlayersInFlight = null;
    });

  return publicPlayersInFlight;
}

/**
 * Fetches `/users/{myUid}/friends` via a one-time `getDocs` query and caches
 * the result in memory with a 60-second TTL.
 */
export async function fetchFriendsCached(
  myUid: string,
  forceRefresh = false
): Promise<FriendEntry[]> {
  const now = Date.now();
  const cached = friendsCacheByUid.get(myUid);
  if (!forceRefresh && cached && now - cached.fetchedAtMs < DIRECTORY_CACHE_TTL_MS) {
    return cached.data;
  }
  const inFlight = friendsInFlightByUid.get(myUid);
  if (inFlight) {
    return inFlight;
  }

  const q = query(
    collection(db, 'users', myUid, 'friends'),
    orderBy('addedAt', 'desc'),
    limit(100)
  );

  const req = getDocs(q)
    .then((snap) => {
      const list: FriendEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.displayName !== 'string' || typeof d.normalizedName !== 'string') {
          return;
        }
        let addedAtMs = Date.now();
        if (d.addedAt instanceof Timestamp) {
          addedAtMs = d.addedAt.toMillis();
        }
        list.push({
          friendUid: typeof d.friendUid === 'string' ? d.friendUid : docSnap.id,
          displayName: d.displayName,
          normalizedName: d.normalizedName,
          addedAtMs,
        });
      });
      friendsCacheByUid.set(myUid, {
        data: list,
        fetchedAtMs: Date.now(),
      });
      const subs = friendsSubscribersByUid.get(myUid);
      subs?.forEach((cb) => cb(list));
      return list;
    })
    .finally(() => {
      friendsInFlightByUid.delete(myUid);
    });

  friendsInFlightByUid.set(myUid, req);
  return req;
}

/**
 * Refreshes both `public_players` and `friends` caches and notifies all active subscribers.
 * Pass `force = true` when the user clicks the Refresh button or adds/removes a friend;
 * pass `force = false` on tab switches so the 60-second TTL cache is respected.
 */
export async function refreshPlayersDirectory(
  myUid?: string | null,
  force = true
): Promise<void> {
  const tasks: Promise<unknown>[] = [fetchPublicPlayersCached(force)];
  if (myUid) {
    tasks.push(fetchFriendsCached(myUid, force));
  }
  await Promise.all(tasks);
}

/**
 * Registers a subscriber for the Chess Players public directory using the 60-second cached
 * one-time `getDocs` query capped at `limit(30)` instead of a real-time `onSnapshot` listener.
 */
export function subscribePublicPlayers(
  onUpdate: (players: PublicPlayerEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  publicPlayersSubscribers.add(onUpdate);
  if (
    publicPlayersCache &&
    Date.now() - publicPlayersCache.fetchedAtMs < DIRECTORY_CACHE_TTL_MS
  ) {
    onUpdate(publicPlayersCache.data);
  } else {
    fetchPublicPlayersCached(false).catch((err) => {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    });
  }
  return () => {
    publicPlayersSubscribers.delete(onUpdate);
  };
}

/**
 * Registers a subscriber for the signed-in user's Friends list using the 60-second cached
 * one-time `getDocs` query instead of a continuous `onSnapshot` listener.
 */
export function subscribeFriends(
  myUid: string,
  onUpdate: (friends: FriendEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  let subs = friendsSubscribersByUid.get(myUid);
  if (!subs) {
    subs = new Set();
    friendsSubscribersByUid.set(myUid, subs);
  }
  subs.add(onUpdate);

  const cached = friendsCacheByUid.get(myUid);
  if (cached && Date.now() - cached.fetchedAtMs < DIRECTORY_CACHE_TTL_MS) {
    onUpdate(cached.data);
  } else {
    fetchFriendsCached(myUid, false).catch((err) => {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    });
  }

  return () => {
    const setForUid = friendsSubscribersByUid.get(myUid);
    if (setForUid) {
      setForUid.delete(onUpdate);
      if (setForUid.size === 0) {
        friendsSubscribersByUid.delete(myUid);
      }
    }
  };
}

/**
 * Subscribes to incoming and outgoing friend requests for `myUid` without needing composite indexes.
 */
export function subscribeFriendRequests(
  myUid: string,
  onUpdate: (snapshot: FriendRequestsSnapshot) => void,
  onError?: (err: Error) => void
): () => void {
  let incomingDocs: FriendRequestEntry[] = [];
  let outgoingDocs: FriendRequestEntry[] = [];

  const emit = () => {
    const incoming = incomingDocs
      .filter((r) => r.status === 'pending')
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    const outgoing = outgoingDocs
      .filter((r) => r.status === 'pending')
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    const acceptedOutgoing = outgoingDocs
      .filter((r) => r.status === 'accepted')
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    onUpdate({ incoming, outgoing, acceptedOutgoing });
  };

  const incomingQuery = query(
    collection(db, 'friend_requests'),
    where('toUid', '==', myUid),
    limit(50)
  );
  const outgoingQuery = query(
    collection(db, 'friend_requests'),
    where('fromUid', '==', myUid),
    limit(50)
  );

  const unsubIncoming = onSnapshot(
    incomingQuery,
    (snap) => {
      const parsed: FriendRequestEntry[] = [];
      snap.forEach((docSnap) => {
        const entry = parseFriendRequestDoc(docSnap.id, docSnap.data());
        if (entry) parsed.push(entry);
      });
      incomingDocs = parsed;
      emit();
    },
    (err) => {
      onError?.(err);
    }
  );

  const unsubOutgoing = onSnapshot(
    outgoingQuery,
    (snap) => {
      const parsed: FriendRequestEntry[] = [];
      snap.forEach((docSnap) => {
        const entry = parseFriendRequestDoc(docSnap.id, docSnap.data());
        if (entry) parsed.push(entry);
      });
      outgoingDocs = parsed;
      emit();
    },
    (err) => {
      onError?.(err);
    }
  );

  return () => {
    unsubIncoming();
    unsubOutgoing();
  };
}

/**
 * Adds a known player to the signed-in user's Friends list (skips overwrite if already exists
 * because `/friends/{friendUid}` disallows updates).
 */
export async function addFriendByProfile(
  myUid: string,
  target: { uid: string; displayName: string; normalizedName: string }
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, myUid);
  if (target.uid === liveUid) {
    throw new Error('You cannot add yourself as a friend.');
  }
  const path = `users/${liveUid}/friends/${target.uid}`;
  const ref = doc(db, 'users', liveUid, 'friends', target.uid);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return;
    }
    await setDoc(ref, {
      friendUid: target.uid,
      displayName: target.displayName,
      normalizedName: target.normalizedName.toLowerCase(),
      addedAt: serverTimestamp(),
    });
    await fetchFriendsCached(liveUid, true).catch(() => {});
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Sends a mutual friend request to a known player profile, or auto-accepts if they already
 * sent us a pending request.
 */
export async function sendFriendRequestByProfile(
  myProfile: OnlineUserProfile,
  target: { uid: string; displayName: string; normalizedName?: string }
): Promise<SendFriendRequestResult> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, myProfile.uid);
  if (target.uid === liveUid) {
    throw new Error('You cannot add yourself as a friend.');
  }

  const targetNormalized = (target.normalizedName ?? target.displayName).toLowerCase();
  const friendRef = doc(db, 'users', liveUid, 'friends', target.uid);
  const existingFriendSnap = await getDoc(friendRef);
  if (existingFriendSnap.exists()) {
    return {
      outcome: 'already_friends',
      targetDisplayName: target.displayName,
      targetUid: target.uid,
    };
  }

  const reqId = makeFriendRequestId(liveUid, target.uid);
  const reqPath = `friend_requests/${reqId}`;
  const reqRef = doc(db, 'friend_requests', reqId);

  try {
    const existingReqSnap = await getDoc(reqRef);
    if (existingReqSnap.exists()) {
      const parsed = parseFriendRequestDoc(existingReqSnap.id, existingReqSnap.data());
      if (parsed) {
        if (parsed.status === 'pending') {
          if (parsed.toUid === liveUid) {
            await acceptFriendRequest(liveUid, parsed);
            return {
              outcome: 'accepted_incoming',
              targetDisplayName: parsed.fromDisplayName,
              targetUid: parsed.fromUid,
            };
          }
          return {
            outcome: 'already_pending',
            targetDisplayName: target.displayName,
            targetUid: target.uid,
          };
        }
        // Clean up any stale accepted/declined record before issuing a fresh pending request
        await deleteDoc(reqRef);
      }
    }

    await setDoc(reqRef, {
      id: reqId,
      fromUid: liveUid,
      fromDisplayName: myProfile.displayName,
      fromNormalizedName: myProfile.normalizedName,
      toUid: target.uid,
      toDisplayName: target.displayName,
      toNormalizedName: targetNormalized,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      outcome: 'sent',
      targetDisplayName: target.displayName,
      targetUid: target.uid,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, reqPath);
  }
}

/**
 * Looks up a player by exact username via `/usernames/{normalizedName}` and sends a friend request.
 */
export async function sendFriendRequestByUsername(
  myProfile: OnlineUserProfile,
  rawUsername: string
): Promise<SendFriendRequestResult> {
  const check = validateUsername(rawUsername);
  if (!check.valid) {
    throw new Error(check.error || 'Enter a valid username (3–18 letters, numbers, or _).');
  }

  let targetUid = '';
  let targetDisplayName = check.trimmed;

  const snap = await getDoc(doc(db, 'usernames', check.normalized));
  if (snap.exists()) {
    const data = snap.data();
    targetUid = typeof data.uid === 'string' ? data.uid : '';
    targetDisplayName = typeof data.displayName === 'string' ? data.displayName : check.trimmed;
  } else {
    const pubSnap = await getDocs(
      query(
        collection(db, 'public_players'),
        where('normalizedName', '==', check.normalized),
        limit(1)
      )
    );
    if (!pubSnap.empty) {
      const d = pubSnap.docs[0].data();
      targetUid = typeof d.uid === 'string' ? d.uid : pubSnap.docs[0].id;
      targetDisplayName = typeof d.displayName === 'string' ? d.displayName : check.trimmed;
    }
  }

  if (!targetUid) {
    throw new Error(`No player named "${check.trimmed}" was found.`);
  }
  if (targetUid === myProfile.uid) {
    throw new Error('You cannot add yourself as a friend.');
  }

  return sendFriendRequestByProfile(myProfile, {
    uid: targetUid,
    displayName: targetDisplayName,
    normalizedName: check.normalized,
  });
}

/**
 * Accepts an incoming friend request, adding the sender to our `/users/{myUid}/friends`
 * and marking the request `'accepted'` so the sender's client auto-syncs mutual friendship.
 */
export async function acceptFriendRequest(
  myUid: string,
  req: FriendRequestEntry
): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, myUid);
  if (req.toUid !== liveUid) {
    throw new Error('Only the recipient can accept this friend request.');
  }

  const reqPath = `friend_requests/${req.id}`;
  try {
    await addFriendByProfile(liveUid, {
      uid: req.fromUid,
      displayName: req.fromDisplayName,
      normalizedName: req.fromNormalizedName,
    });
    await updateDoc(doc(db, 'friend_requests', req.id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, reqPath);
  }
}

/**
 * Declines an incoming friend request or cancels an outgoing pending request by deleting it.
 */
export async function declineOrCancelFriendRequest(reqId: string): Promise<void> {
  resolveLiveActorUid(auth.currentUser?.uid);
  const path = `friend_requests/${reqId}`;
  try {
    await deleteDoc(doc(db, 'friend_requests', reqId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Removes a player from the signed-in user's Friends list and cleans up any shared request doc.
 */
export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, myUid);
  const path = `users/${liveUid}/friends/${friendUid}`;
  try {
    await deleteDoc(doc(db, 'users', liveUid, 'friends', friendUid));
    await fetchFriendsCached(liveUid, true).catch(() => {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
  try {
    await deleteDoc(doc(db, 'friend_requests', makeFriendRequestId(liveUid, friendUid)));
  } catch {
    // Request doc may already be removed or absent
  }
}
