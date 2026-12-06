import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { resolveLiveActorUid } from './modes';
import { ChatMessageEntry } from './types';

function makeChatMessageId(): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `msg_${Date.now()}_${rand}`;
}

function toCreatedAtMs(raw: unknown): number {
  if (raw instanceof Timestamp) {
    return raw.toMillis();
  }
  if (
    raw &&
    typeof raw === 'object' &&
    'toMillis' in raw &&
    typeof (raw as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (raw as { toMillis: () => number }).toMillis();
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  return Date.now();
}

export function sanitizeChatText(raw: string): string {
  return raw.trim().slice(0, 240);
}

export function subscribeMatchChat(
  matchId: string,
  onUpdate: (messages: ChatMessageEntry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const colPath = `matches/${matchId}/messages`;
  const q = query(
    collection(db, 'matches', matchId, 'messages'),
    where('matchId', '==', matchId),
    limit(80)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: ChatMessageEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (
          typeof d.senderUid === 'string' &&
          typeof d.senderName === 'string' &&
          typeof d.text === 'string'
        ) {
          list.push({
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            senderUid: d.senderUid,
            senderName: d.senderName,
            text: d.text,
            createdAtMs: toCreatedAtMs(d.createdAt),
          });
        }
      });
      list.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
      onUpdate(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn(`Chat listener error on ${colPath}:`, err);
    }
  );
}

export async function sendMatchChatMessage(params: {
  matchId: string;
  senderUid: string;
  senderName: string;
  text: string;
}): Promise<void> {
  const cleanText = sanitizeChatText(params.text);
  if (!cleanText) return;
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.senderUid);
  const messageId = makeChatMessageId();
  const path = `matches/${params.matchId}/messages/${messageId}`;
  try {
    await setDoc(doc(db, 'matches', params.matchId, 'messages', messageId), {
      id: messageId,
      matchId: params.matchId,
      senderUid: liveUid,
      senderName: params.senderName,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeRoomChat(
  roomCode: string,
  onUpdate: (messages: ChatMessageEntry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const colPath = `rooms/${roomCode}/messages`;
  const q = query(
    collection(db, 'rooms', roomCode, 'messages'),
    where('roomCode', '==', roomCode),
    limit(80)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: ChatMessageEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (
          typeof d.senderUid === 'string' &&
          typeof d.senderName === 'string' &&
          typeof d.text === 'string'
        ) {
          list.push({
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            senderUid: d.senderUid,
            senderName: d.senderName,
            text: d.text,
            createdAtMs: toCreatedAtMs(d.createdAt),
          });
        }
      });
      list.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
      onUpdate(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn(`Room chat listener error on ${colPath}:`, err);
    }
  );
}

export async function sendRoomChatMessage(params: {
  roomCode: string;
  senderUid: string;
  senderName: string;
  text: string;
}): Promise<void> {
  const cleanText = sanitizeChatText(params.text);
  if (!cleanText) return;
  const liveUid = resolveLiveActorUid(auth.currentUser?.uid, params.senderUid);
  const messageId = makeChatMessageId();
  const path = `rooms/${params.roomCode}/messages/${messageId}`;
  try {
    await setDoc(doc(db, 'rooms', params.roomCode, 'messages', messageId), {
      id: messageId,
      roomCode: params.roomCode,
      senderUid: liveUid,
      senderName: params.senderName,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
