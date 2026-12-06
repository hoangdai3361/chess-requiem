import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { sanitizeAvatarDataUrl } from '../utils/storage';
import { validateUsername } from './modes';
import { OnlineUserProfile } from './types';

export interface AuthSessionResult {
  user: User | null;
  error?: string;
}

export interface UsernameCheckResult {
  status: 'empty' | 'invalid' | 'available' | 'taken' | 'error';
  message?: string;
  normalized?: string;
}

export function getLiveAuthUid(): string | null {
  return auth.currentUser?.uid ?? null;
}

/**
 * Persistent `onAuthStateChanged` subscription helper so UI/match listeners update
 * immediately whenever another browser tab switches or signs out of Firebase Auth.
 */
export function subscribeAuthUser(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback(user);
  });
}

let initialAuthPromise: Promise<User | null> | null = null;

export function waitForInitialAuthUser(): Promise<User | null> {
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser);
  }
  if (!initialAuthPromise) {
    initialAuthPromise = new Promise<User | null>((resolve) => {
      const unsub = onAuthStateChanged(auth, (user) => {
        unsub();
        resolve(user);
      });
    });
  }
  return initialAuthPromise;
}

export async function signInWithGoogle(): Promise<AuthSessionResult> {
  try {
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, googleProvider);
    return { user: cred.user };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return {
        user: null,
        error: 'Google sign-in popup was closed before completing.',
      };
    }
    if (code === 'auth/popup-blocked') {
      return {
        user: null,
        error: 'Popup was blocked by your browser. Please allow popups for this site and try again.',
      };
    }
    return {
      user: null,
      error: err instanceof Error ? err.message : 'Google sign-in failed.',
    };
  }
}

export async function signOutOnlineAccount(): Promise<void> {
  await signOut(auth);
}

export async function fetchUserProfile(uid: string): Promise<OnlineUserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.displayName !== 'string' || typeof data.normalizedName !== 'string') {
      return null;
    }
    return {
      uid,
      displayName: data.displayName,
      normalizedName: data.normalizedName,
      isAnonymous: false,
      avatarUrl: sanitizeAvatarDataUrl(data.avatarUrl),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function updateUserAvatar(
  uid: string,
  avatarUrl: string | null
): Promise<void> {
  const liveUid = auth.currentUser?.uid ?? null;
  if (!liveUid || liveUid !== uid) {
    throw new Error('Your signed-in account changed in another tab. Refresh to update your profile picture.');
  }
  const path = `users/${liveUid}`;
  const cleanAvatar = sanitizeAvatarDataUrl(avatarUrl);
  try {
    await updateDoc(doc(db, 'users', liveUid), {
      avatarUrl: cleanAvatar,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function checkUsernameAvailability(
  rawUsername: string,
  currentUid: string | null
): Promise<UsernameCheckResult> {
  if (!rawUsername.trim()) {
    return { status: 'empty' };
  }
  const validation = validateUsername(rawUsername);
  if (!validation.valid) {
    return { status: 'invalid', message: validation.error };
  }

  // Must be signed in with Google before reading usernames/{normalized} per security rules
  if (!auth.currentUser) {
    return {
      status: 'available',
      normalized: validation.normalized,
      message: 'Format looks good. Sign in with Google to verify uniqueness.',
    };
  }

  const path = `usernames/${validation.normalized}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', validation.normalized));
    if (snap.exists()) {
      const ownerUid = snap.data().uid;
      if (currentUid && ownerUid === currentUid) {
        return {
          status: 'available',
          normalized: validation.normalized,
          message: 'This username is already claimed by you.',
        };
      }
      return {
        status: 'taken',
        normalized: validation.normalized,
        message: 'That username is already taken. Please choose a different name.',
      };
    }
    return {
      status: 'available',
      normalized: validation.normalized,
      message: 'Username is available!',
    };
  } catch (err) {
    console.warn(`Availability check error on ${path}:`, err);
    return {
      status: 'error',
      message: 'Could not verify username availability right now.',
    };
  }
}

export class UsernameTakenError extends Error {
  constructor() {
    super('That username is already taken. Please choose a different name.');
    this.name = 'UsernameTakenError';
  }
}

export async function claimUsernameTransaction(
  uid: string,
  rawUsername: string,
  avatarUrl?: string | null
): Promise<OnlineUserProfile> {
  const liveUid = auth.currentUser?.uid ?? null;
  if (!liveUid || liveUid !== uid) {
    throw new Error('Your signed-in account changed in another tab. Refresh before claiming a username.');
  }

  const validation = validateUsername(rawUsername);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid username.');
  }

  const { trimmed, normalized } = validation;
  const cleanAvatar = sanitizeAvatarDataUrl(avatarUrl);
  const usernameRef = doc(db, 'usernames', normalized);
  const userRef = doc(db, 'users', liveUid);

  try {
    const claimed = await runTransaction(db, async (tx) => {
      const [usernameSnap, userSnap] = await Promise.all([
        tx.get(usernameRef),
        tx.get(userRef),
      ]);

      // If this uid already claimed a username, return it cleanly
      if (userSnap.exists()) {
        const existingUser = userSnap.data();
        if (
          typeof existingUser.displayName === 'string' &&
          typeof existingUser.normalizedName === 'string'
        ) {
          return {
            uid,
            displayName: existingUser.displayName,
            normalizedName: existingUser.normalizedName,
            isAnonymous: false,
            avatarUrl: sanitizeAvatarDataUrl(existingUser.avatarUrl) ?? cleanAvatar,
          };
        }
      }

      // Block duplicate usernames owned by anyone else
      if (usernameSnap.exists()) {
        const existingOwner = usernameSnap.data().uid;
        if (existingOwner !== uid) {
          throw new UsernameTakenError();
        }
      }

      const nowTs = serverTimestamp();

      // Atomically write BOTH usernames/{normalized} and users/{uid}
      tx.set(usernameRef, {
        uid,
        displayName: trimmed,
        createdAt: nowTs,
      });

      tx.set(userRef, {
        displayName: trimmed,
        normalizedName: normalized,
        avatarUrl: cleanAvatar,
        createdAt: nowTs,
        updatedAt: nowTs,
      });

      return {
        uid,
        displayName: trimmed,
        normalizedName: normalized,
        isAnonymous: false,
        avatarUrl: cleanAvatar,
      };
    });

    return claimed;
  } catch (err) {
    if (err instanceof UsernameTakenError) {
      throw err;
    }
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied') {
      // Double-check if a concurrent claim grabbed the name right before our commit
      try {
        const check = await getDoc(usernameRef);
        if (check.exists() && check.data().uid !== uid) {
          throw new UsernameTakenError();
        }
      } catch (inner) {
        if (inner instanceof UsernameTakenError) throw inner;
      }
    }
    throw err instanceof Error
      ? err
      : new Error('Unable to claim username. Please try again.');
  }
}
