import { ANIME_HERO_META } from './skins';
import { SKILL_DEFINITIONS } from '../engine/rules';
import { AnimeHeroId, Piece, PieceTier, PieceType, SkillId } from '../engine/types';

export interface PieceCodexEntry {
  name: string;
  subtitle: string;
  tierLabel: string;
  accentColor: string;
  movementSummary: string;
  passiveName?: string;
  passiveDesc?: string;
  specialMoveCooldownKey?: 'knight_hop' | 'king_dash';
  specialMoveCooldownBase?: number;
  skillIds: SkillId[];
}

export const ANIME_HERO_SKILL_IDS: Record<AnimeHeroId, SkillId[]> = {
  gojo: ['hollow_purple', 'unlimited_void'],
  sukuna: ['cleave', 'malevolent_shrine'],
  saitama: ['serious_punch', 'serious_table_flip'],
  dio: ['za_warudo', 'road_roller'],
  jotaro: ['za_warudo', 'star_finger'],
  king_crimson: ['time_erase', 'crimson_chop'],
  levy_gotham: ['laser_eye', 'annihilation'],
};

export const REQUIEM_CODEX: Record<PieceType, PieceCodexEntry> = {
  p: {
    name: 'Requiem Pawn',
    subtitle: 'Ascended Vanguard',
    tierLabel: '✦ Requiem Tier',
    accentColor: '#c084fc',
    movementSummary: 'Moves 1–2 forward or 1 diagonally forward without capturing.',
    passiveName: 'Requiem Ascension',
    passiveDesc: 'Promotes directly into a Requiem piece upon reaching the final rank.',
    skillIds: [],
  },
  n: {
    name: 'Requiem Knight',
    subtitle: 'Spatial Breaker',
    tierLabel: '✦ Requiem Tier',
    accentColor: '#c084fc',
    movementSummary: 'Standard L-shaped Knight jump.',
    passiveName: 'Dimensional Shockwave',
    passiveDesc: 'On capture, pushes adjacent enemies outward and destroys adjacent pawns.',
    skillIds: [],
  },
  b: {
    name: 'Requiem Bishop',
    subtitle: 'Phantom Diagonal',
    tierLabel: '✦ Requiem Tier',
    accentColor: '#c084fc',
    movementSummary: 'Slides diagonally through up to 1 blocking piece.',
    passiveName: 'Phase-Through',
    passiveDesc: 'Can pass cleanly through 1 friendly or enemy blocker along any diagonal.',
    skillIds: [],
  },
  r: {
    name: 'Requiem Rook',
    subtitle: 'Bastion Breaker',
    tierLabel: '✦ Requiem Tier',
    accentColor: '#c084fc',
    movementSummary: 'Orthogonal slides plus 1-square diagonal steps.',
    passiveName: 'Siege Line',
    passiveDesc: 'Captures through 1 blocking pawn along files or ranks and can step 1 tile diagonally.',
    skillIds: [],
  },
  q: {
    name: 'Requiem Queen',
    subtitle: 'Sovereign of Fate',
    tierLabel: '✦ Requiem Tier',
    accentColor: '#c084fc',
    movementSummary: 'Queen + Knight movement permanently.',
    passiveName: 'Omni-Regency',
    passiveDesc: 'Combines full Queen sliding with Knight leaps on every turn.',
    skillIds: ['warp_strike'],
  },
  k: {
    name: 'Requiem King',
    subtitle: 'Temporal Monarch',
    tierLabel: '✦ Requiem Tier',
    accentColor: '#c084fc',
    movementSummary: 'Standard 1-square King movement and castling.',
    skillIds: ['return_to_zero'],
  },
};

export const BUFFED_CODEX: Record<PieceType, PieceCodexEntry> = {
  p: {
    name: 'Buffed Pawn',
    subtitle: 'Swift Footman',
    tierLabel: '▲ Buffed Tier',
    accentColor: '#38bdf8',
    movementSummary: 'Can double-step forward from any rank.',
    passiveName: 'Early Promotion',
    passiveDesc: 'Promotes 1 rank earlier (rank 7 for White, rank 2 for Black).',
    skillIds: [],
  },
  n: {
    name: 'Buffed Knight',
    subtitle: 'Nimble Charger',
    tierLabel: '▲ Buffed Tier',
    accentColor: '#38bdf8',
    movementSummary: 'Standard Knight L-jump plus 1-square orthogonal step.',
    passiveName: 'Agile Footwork',
    passiveDesc: 'Can also step 1 square orthogonally onto an empty square (non-capturing).',
    skillIds: [],
  },
  b: {
    name: 'Buffed Bishop',
    subtitle: 'Vaulting Cleric',
    tierLabel: '▲ Buffed Tier',
    accentColor: '#38bdf8',
    movementSummary: 'Diagonal slides with friendly leap.',
    passiveName: 'Ally Vault',
    passiveDesc: 'Can leap over 1 friendly piece along a diagonal.',
    skillIds: [],
  },
  r: {
    name: 'Buffed Rook',
    subtitle: 'Bulwark Tower',
    tierLabel: '▲ Buffed Tier',
    accentColor: '#38bdf8',
    movementSummary: 'Standard orthogonal Rook sliding.',
    skillIds: ['shield_bash'],
  },
  q: {
    name: 'Buffed Queen',
    subtitle: 'Valkyrie Sovereign',
    tierLabel: '▲ Buffed Tier',
    accentColor: '#38bdf8',
    movementSummary: 'Standard Queen sliding + periodic Knight hop.',
    passiveName: 'Knight Hop',
    passiveDesc: 'Gains a Knight hop once every 3 turns.',
    specialMoveCooldownKey: 'knight_hop',
    specialMoveCooldownBase: 3,
    skillIds: [],
  },
  k: {
    name: 'Buffed King',
    subtitle: 'Vanguard Monarch',
    tierLabel: '▲ Buffed Tier',
    accentColor: '#38bdf8',
    movementSummary: 'Standard 1-square King movement + 2-tile dash.',
    passiveName: 'King Dash',
    passiveDesc: 'Orthogonal 2-square dash once every 4 turns.',
    specialMoveCooldownKey: 'king_dash',
    specialMoveCooldownBase: 4,
    skillIds: [],
  },
};

export function getPieceCodexEntry(piece: {
  tier: PieceTier;
  type: PieceType;
  heroId?: AnimeHeroId;
  awakened?: boolean;
}): PieceCodexEntry | null {
  if (piece.tier === 'anime' && piece.heroId) {
    const meta = ANIME_HERO_META[piece.heroId];
    if (piece.heroId === 'levy_gotham') {
      const isAwakened = Boolean(piece.awakened);
      return {
        name: isAwakened ? 'Levy Gotham (Awakened)' : meta.name,
        subtitle: isAwakened ? 'Phase 2 · Unhinged Blunder Punisher' : meta.title,
        tierLabel: isAwakened ? 'Awakened Phase 2' : 'Special Hero',
        accentColor: isAwakened ? '#dc2626' : meta.ringColor,
        movementSummary: isAwakened
          ? 'Unrestricted teleport to ANY empty square or capture ANY enemy piece on the board.'
          : 'Phase 1: Moves & captures identically to a standard Pawn.',
        passiveName: meta.passiveName,
        passiveDesc: meta.passiveDesc,
        skillIds: isAwakened ? ANIME_HERO_SKILL_IDS.levy_gotham : [],
      };
    }
    return {
      name: meta.name,
      subtitle: meta.title,
      tierLabel: 'Anime Hero',
      accentColor: meta.ringColor,
      movementSummary: meta.movementSummary,
      passiveName: meta.passiveName,
      passiveDesc: meta.passiveDesc,
      skillIds: ANIME_HERO_SKILL_IDS[piece.heroId],
    };
  }
  if (piece.tier === 'requiem') {
    return REQUIEM_CODEX[piece.type];
  }
  if (piece.tier === 'buffed') {
    return BUFFED_CODEX[piece.type];
  }
  return null;
}

export function isSpecialCodexPiece(piece: Pick<Piece, 'tier' | 'heroId'> | null | undefined): boolean {
  if (!piece) return false;
  if (piece.tier === 'anime') return Boolean(piece.heroId);
  return piece.tier === 'buffed' || piece.tier === 'requiem';
}

export { SKILL_DEFINITIONS };
