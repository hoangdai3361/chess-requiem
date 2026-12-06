import {
  collection,
  deleteDoc,
  doc,
  getDoc,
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

  try {
    await setDoc(ref, {
      uid: liveUid,
      displayName: profile.displayName,
      normalizedName: profile.normalizedName,
      avatarUrl: sanitizeAvatarDataUrl(profile.avatarUrl),
      gamesPlayed,
      wins,
      losses,
      draws,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Subscribes to the Chess Players public directory (bounded to 50 most recently active players).
 */
export function subscribePublicPlayers(
  onUpdate: (players: PublicPlayerEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'public_players'),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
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
      onUpdate(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Subscribes to the signed-in user's private Friends list (`/users/{uid}/friends`).
 */
export function subscribeFriends(
  myUid: string,
  onUpdate: (friends: FriendEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'users', myUid, 'friends'),
    orderBy('addedAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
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
      onUpdate(list);
    },
    (err) => {
      onError?.(err);
    }
  );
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

  const snap = await getDoc(doc(db, 'usernames', check.normalized));
  if (!snap.exists()) {
    throw new Error(`No player named "${check.trimmed}" was found.`);
  }
  const data = snap.data();
  const targetUid = typeof data.uid === 'string' ? data.uid : '';
  const targetDisplayName = typeof data.displayName === 'string' ? data.displayName : check.trimmed;
  if (!targetUid) {
    throw new Error('Player profile is incomplete.');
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
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
  try {
    await deleteDoc(doc(db, 'friend_requests', makeFriendRequestId(liveUid, friendUid)));
  } catch {
    // Request doc may already be removed or absent
  }
}
