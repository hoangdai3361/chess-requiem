import { AnimeHeroId, ChessMove, Color, GameState, PieceTier, PieceType } from '../engine/types';

export type OnlineModeId = 'normal' | 'buffed' | 'requiem' | 'anime_chaos';
export type OnlineTimeControl = 0 | 180 | 300 | 600;
export type PlayerActivityStatus =
  | 'online'
  | 'in_match'
  | 'in_custom_match'
  | 'in_bot_match'
  | 'offline';

export interface OnlineModeMeta {
  id: OnlineModeId;
  name: string;
  shortName: string;
  tag: string;
  desc: string;
  accentClass: string;
}

export const ONLINE_MODE_LIST: OnlineModeMeta[] = [
  {
    id: 'normal',
    name: 'Normal Chess',
    shortName: 'Normal',
    tag: 'Orthodox',
    desc: 'Standard chess starting position & rules. No Buffed/Requiem tiers or anime skills.',
    accentClass: 'text-[#81b64c]',
  },
  {
    id: 'buffed',
    name: 'Buffed',
    shortName: 'Buffed',
    tag: '▲ Mirror',
    desc: 'Symmetric Buffed-tier armies with Shield Bash, leap Bishops, and King Dash.',
    accentClass: 'text-sky-400',
  },
  {
    id: 'requiem',
    name: 'Requiem',
    shortName: 'Requiem',
    tag: '✦ Mirror',
    desc: 'Full Requiem vs Requiem warfare with Warp Strike, Siege Lines, and Return to Zero.',
    accentClass: 'text-purple-400',
  },
  {
    id: 'anime_chaos',
    name: 'Anime Chaos',
    shortName: 'Anime Chaos',
    tag: '5 Heroes',
    desc: 'Both sides get Gojo, Sukuna, Saitama, DIO & Levy Gotham on randomized, mirrored non-King slots.',
    accentClass: 'text-amber-400',
  },
];

export const ONLINE_MODE_BY_ID: Record<OnlineModeId, OnlineModeMeta> = {
  normal: ONLINE_MODE_LIST[0],
  buffed: ONLINE_MODE_LIST[1],
  requiem: ONLINE_MODE_LIST[2],
  anime_chaos: ONLINE_MODE_LIST[3],
};

export const ONLINE_TIME_CONTROLS: Array<{ label: string; shortLabel: string; seconds: OnlineTimeControl }> = [
  { label: '3 min (Blitz)', shortLabel: '3m', seconds: 180 },
  { label: '5 min (Blitz)', shortLabel: '5m', seconds: 300 },
  { label: '10 min (Rapid)', shortLabel: '10m', seconds: 600 },
  { label: 'Unlimited', shortLabel: '∞', seconds: 0 },
];

export function getAvailableOnlineTimeControls(
  mode: OnlineModeId
): Array<{ label: string; shortLabel: string; seconds: OnlineTimeControl }> {
  if (mode === 'anime_chaos') {
    return ONLINE_TIME_CONTROLS.filter((tc) => tc.seconds === 300);
  }
  return ONLINE_TIME_CONTROLS;
}

export function normalizeOnlineTimeControl(
  mode: OnlineModeId,
  timeControl: OnlineTimeControl
): OnlineTimeControl {
  if (mode === 'anime_chaos') {
    return 300;
  }
  return timeControl;
}

export interface OnlineUserProfile {
  uid: string;
  displayName: string;
  normalizedName: string;
  isAnonymous: boolean;
  avatarUrl?: string | null;
}

export interface QueueCounts {
  normal: number;
  buffed: number;
  requiem: number;
  anime_chaos: number;
}

export interface QueueEntryDoc {
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
  status: 'waiting' | 'matched';
  matchId: string | null;
  joinedAt: unknown;
}

export interface PrivateRoomPieceSpec {
  color: Color;
  type: PieceType;
  tier: PieceTier;
  heroId?: AnimeHeroId;
  row: number;
  col: number;
}

export interface PrivateRoomDoc {
  roomCode: string;
  hostUid: string;
  hostDisplayName: string;
  hostAvatarUrl?: string | null;
  guestUid: string | null;
  guestDisplayName: string | null;
  guestAvatarUrl?: string | null;
  invitedUid?: string | null;
  invitedDisplayName?: string | null;
  invitedNormalizedName?: string | null;
  mode: OnlineModeId;
  timeControl: OnlineTimeControl;
  status: 'open' | 'ready' | 'started' | 'cancelled';
  matchId: string | null;
  customPieces: PrivateRoomPieceSpec[];
  customTurn: Color;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface OnlinePlayerEntry {
  uid: string;
  displayName: string;
  avatarUrl?: string | null;
}

export interface OnlineMatchClocks {
  whiteMs: number;
  blackMs: number;
  lastTickAt: number;
  clockPausedUntil: number;
}

export type OnlineActionType =
  | 'move'
  | 'skill'
  | 'pass'
  | 'rewind'
  | 'resign'
  | 'draw'
  | 'timeout';

export interface OnlineLastAction {
  seq: number;
  actorUid: string;
  type: OnlineActionType;
  payload: Record<string, unknown> | null;
  cutsceneMs: number;
  san?: string;
  serverTimestamp: unknown;
}

export interface OnlineMoveDelta {
  seq: number;
  actorUid: string;
  type: OnlineActionType;
  payload: Record<string, unknown> | null;
  cutsceneMs: number;
  san?: string;
  clocks: OnlineMatchClocks;
  timestamp: number;
}

export interface OnlineMatchDoc {
  id: string;
  mode: OnlineModeId;
  matchSeed: number;
  timeControlSeconds: OnlineTimeControl;
  initialPieces?: PrivateRoomPieceSpec[];
  initialTurn?: Color;
  isCustomMatch?: boolean;
  moves?: Record<string, OnlineMoveDelta>;
  status: 'playing' | 'finished';
  outcome: GameState['status'];
  winner: Color | 'draw' | null;
  whiteUid: string;
  blackUid: string;
  players: {
    w: OnlinePlayerEntry;
    b: OnlinePlayerEntry;
  };
  activeTurn: Color;
  stateVersion: number;
  stateSnapshot: GameState;
  lastAction: OnlineLastAction | null;
  clocks: OnlineMatchClocks;
  drawOfferBy: Color | null;
  rematchOffers: {
    w: boolean;
    b: boolean;
  };
  rematchMatchId: string | null;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface SerializedMovePayload {
  move: ChessMove;
}

export const ADMIN_USERNAMES = new Set(['hdai3361']);

export function isAdminUsername(name?: string | null): boolean {
  if (!name || typeof name !== 'string') return false;
  return ADMIN_USERNAMES.has(name.trim().toLowerCase());
}

export interface ChatMessageEntry {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAtMs: number;
}
