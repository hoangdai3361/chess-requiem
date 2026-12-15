import { Color, GameModeId, GameState } from '../engine/types';
import { OnlineModeId } from '../multiplayer/types';

export type MatchCategory = 'classic' | 'buffed' | 'requiem' | 'anime' | 'online' | 'custom';
export type MatchResult = 'win' | 'loss' | 'draw';

export interface MatchRecord {
  id: string;
  playedAt: number;
  modeLabel: string;
  category: MatchCategory;
  opponentName: string;
  opponentElo?: number;
  playerColor: Color;
  result: MatchResult;
  outcome: GameState['status'];
  movesCount: number;
  isOnline: boolean;
  timeControlSeconds: number;
}

export interface CategoryStats {
  category: MatchCategory;
  label: string;
  played: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface PlayerStatsSummary {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  currentWinStreak: number;
  bestWinStreak: number;
  averageMoves: number;
  onlineGames: number;
  botGames: number;
  recentForm: MatchResult[];
  byCategory: CategoryStats[];
}

const MATCH_HISTORY_KEY = 'chess_requiem_match_history_v1';
const MAX_STORED_MATCHES = 100;

const CATEGORY_LABELS: Record<MatchCategory, string> = {
  classic: 'Classic Chess',
  buffed: 'Buffed Tier',
  requiem: 'Requiem Tier',
  anime: 'Anime Crossover',
  online: 'Online Multiplayer',
  custom: 'Custom / 9 Extra',
};

export function classifyMatchCategory(
  mode: GameModeId | OnlineModeId,
  isOnline: boolean
): MatchCategory {
  if (isOnline) return 'online';
  switch (mode) {
    case 'classic':
    case 'normal':
      return 'classic';
    case 'buffed_opponent':
    case 'buffed':
      return 'buffed';
    case 'requiem_vs_standard':
    case 'requiem_opponent':
    case 'requiem_chaos':
    case 'requiem':
      return 'requiem';
    case 'gojo_vs_sukuna':
    case 'anime_squad':
    case 'king_crimson_lab':
    case 'jotaro_vs_dio':
    case 'levy_gotham_lab':
    case 'anime_chaos':
      return 'anime';
    default:
      return 'custom';
  }
}

export function computePlayerStats(records: MatchRecord[]): PlayerStatsSummary {
  const sortedDesc = [...records].sort((a, b) => b.playedAt - a.playedAt);
  const totalGames = sortedDesc.length;

  let wins = 0;
  let losses = 0;
  let draws = 0;
  let totalMoves = 0;
  let onlineGames = 0;
  let botGames = 0;

  const bucketMap = new Map<MatchCategory, { wins: number; losses: number; draws: number }>();

  for (const r of sortedDesc) {
    if (r.result === 'win') wins += 1;
    else if (r.result === 'loss') losses += 1;
    else draws += 1;

    totalMoves += Math.max(0, r.movesCount);
    if (r.isOnline) onlineGames += 1;
    else botGames += 1;

    const prev = bucketMap.get(r.category) ?? { wins: 0, losses: 0, draws: 0 };
    if (r.result === 'win') prev.wins += 1;
    else if (r.result === 'loss') prev.losses += 1;
    else prev.draws += 1;
    bucketMap.set(r.category, prev);
  }

  // Current win streak from most recent match backward
  let currentWinStreak = 0;
  for (const r of sortedDesc) {
    if (r.result === 'win') currentWinStreak += 1;
    else break;
  }

  // Best win streak chronologically
  let bestWinStreak = 0;
  let running = 0;
  for (let i = sortedDesc.length - 1; i >= 0; i--) {
    if (sortedDesc[i].result === 'win') {
      running += 1;
      if (running > bestWinStreak) bestWinStreak = running;
    } else {
      running = 0;
    }
  }

  const orderedCategories: MatchCategory[] = [
    'classic',
    'online',
    'anime',
    'requiem',
    'buffed',
    'custom',
  ];

  const byCategory: CategoryStats[] = orderedCategories
    .map((cat) => {
      const b = bucketMap.get(cat) ?? { wins: 0, losses: 0, draws: 0 };
      const played = b.wins + b.losses + b.draws;
      return {
        category: cat,
        label: CATEGORY_LABELS[cat],
        played,
        wins: b.wins,
        losses: b.losses,
        draws: b.draws,
        winRate: played > 0 ? Math.round((b.wins / played) * 100) : 0,
      };
    })
    .filter((c) => c.played > 0);

  return {
    totalGames,
    wins,
    losses,
    draws,
    winRate: totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0,
    currentWinStreak,
    bestWinStreak,
    averageMoves: totalGames > 0 ? Math.round(totalMoves / totalGames) : 0,
    onlineGames,
    botGames,
    recentForm: sortedDesc.slice(0, 10).map((r) => r.result),
    byCategory,
  };
}

export function loadMatchHistory(): MatchRecord[] {
  try {
    const raw = localStorage.getItem(MATCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MatchRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.playedAt === 'number' &&
        typeof item.modeLabel === 'string' &&
        typeof item.opponentName === 'string' &&
        (item.result === 'win' || item.result === 'loss' || item.result === 'draw')
    );
  } catch {
    return [];
  }
}

export function saveMatchHistory(records: MatchRecord[]): void {
  try {
    localStorage.setItem(
      MATCH_HISTORY_KEY,
      JSON.stringify(records.slice(0, MAX_STORED_MATCHES))
    );
  } catch {
    // ignore storage quota errors
  }
}

export function appendMatchRecord(
  existing: MatchRecord[],
  record: MatchRecord
): MatchRecord[] {
  if (existing.some((r) => r.id === record.id)) {
    return existing;
  }
  const next = [record, ...existing].slice(0, MAX_STORED_MATCHES);
  saveMatchHistory(next);
  return next;
}
