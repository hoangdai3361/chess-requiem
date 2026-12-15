import {
  limitToLast,
  onValue,
  query,
  ref,
  serverTimestamp,
  set,
} from 'firebase/database';
import { auth, rtdb } from '../lib/firebase';
import { normalizeRoomCode, resolveLiveActorUid } from './modes';
import { ChatMessageEntry } from './types';

function makeChatMessageId(): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `msg_${Date.now()}_${rand}`;
}

function toCreatedAtMs(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (
    raw &&
    typeof raw === 'object' &&
    'toMillis' in raw &&
    typeof (raw as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function sanitizeChatText(raw: string): string {
  return raw.trim().slice(0, 240);
}

function subscribeChannelMessages(
  channelId: string,
  onUpdate: (messages: ChatMessageEntry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const channelPath = `messages/${channelId}`;
  const messagesQuery = query(ref(rtdb, channelPath), limitToLast(80));

  return onValue(
    messagesQuery,
    (snap) => {
      const val = snap.val() as Record<string, Record<string, unknown>> | null;
      const list: ChatMessageEntry[] = [];
      if (val && typeof val === 'object') {
        for (const [key, d] of Object.entries(val)) {
          if (
            d &&
            typeof d === 'object' &&
            typeof d.senderUid === 'string' &&
            typeof d.senderName === 'string' &&
            typeof d.text === 'string'
          ) {
            list.push({
              id: typeof d.id === 'string' ? d.id : key,
              senderUid: d.senderUid,
              senderName: d.senderName,
              text: d.text,
              createdAtMs: toCreatedAtMs(d.createdAt),
            });
          }
        }
      }
      list.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
      onUpdate(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn(`RTDB chat listener error on ${channelPath}:`, err);
    }
  );
}

export function subscribeMatchChat(
  matchId: string,
  onUpdate: (messages: ChatMessageEntry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return subscribeChannelMessages(`match_${matchId}`, onUpdate, onError);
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
  const channelId = `match_${params.matchId}`;
  await set(ref(rtdb, `messages/${channelId}/${messageId}`), {
    id: messageId,
    channelId,
    matchId: params.matchId,
    senderUid: liveUid,
    senderName: params.senderName,
    text: cleanText,
    createdAt: serverTimestamp(),
  });
}

export function subscribeRoomChat(
  roomCode: string,
  onUpdate: (messages: ChatMessageEntry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const cleanCode = normalizeRoomCode(roomCode);
  return subscribeChannelMessages(`room_${cleanCode}`, onUpdate, onError);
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
  const cleanCode = normalizeRoomCode(params.roomCode);
  const messageId = makeChatMessageId();
  const channelId = `room_${cleanCode}`;
  await set(ref(rtdb, `messages/${channelId}/${messageId}`), {
    id: messageId,
    channelId,
    roomCode: cleanCode,
    senderUid: liveUid,
    senderName: params.senderName,
    text: cleanText,
    createdAt: serverTimestamp(),
  });
}
