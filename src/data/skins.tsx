import React from 'react';
import { AnimeHeroId, BoardSkinId, Color, Piece, PieceSkinId, PieceType } from '../engine/types';

export interface BoardSkinConfig {
  id: BoardSkinId;
  name: string;
  light: string;
  dark: string;
  coordLight: string;
  coordDark: string;
  highlightFrom: string;
  highlightTo: string;
  borderAccent?: string;
}

export const BOARD_SKINS: BoardSkinConfig[] = [
  {
    id: 'green',
    name: 'Green',
    light: '#ebecd0',
    dark: '#739552',
    coordLight: '#739552',
    coordDark: '#ebecd0',
    highlightFrom: 'rgba(246, 246, 105, 0.56)',
    highlightTo: 'rgba(186, 202, 43, 0.65)',
  },
  {
    id: 'walnut',
    name: 'Walnut',
    light: '#f0d9b5',
    dark: '#b58863',
    coordLight: '#b58863',
    coordDark: '#f0d9b5',
    highlightFrom: 'rgba(245, 224, 102, 0.52)',
    highlightTo: 'rgba(205, 172, 42, 0.58)',
  },
  {
    id: 'icy_sea',
    name: 'Icy Sea',
    light: '#dee3e6',
    dark: '#8ca2ad',
    coordLight: '#6b8390',
    coordDark: '#dee3e6',
    highlightFrom: 'rgba(123, 198, 255, 0.45)',
    highlightTo: 'rgba(66, 165, 245, 0.52)',
  },
  {
    id: 'tournament',
    name: 'Tournament',
    light: '#eeeed2',
    dark: '#316548',
    coordLight: '#316548',
    coordDark: '#eeeed2',
    highlightFrom: 'rgba(246, 246, 105, 0.5)',
    highlightTo: 'rgba(176, 206, 62, 0.58)',
  },
  {
    id: 'newspaper',
    name: 'Newspaper',
    light: '#f5f5f5',
    dark: '#9e9e9e',
    coordLight: '#616161',
    coordDark: '#f5f5f5',
    highlightFrom: 'rgba(255, 213, 79, 0.5)',
    highlightTo: 'rgba(255, 193, 7, 0.55)',
  },
  {
    id: 'marble',
    name: 'Marble',
    light: '#e8e6e1',
    dark: '#6d7a72',
    coordLight: '#525f57',
    coordDark: '#e8e6e1',
    highlightFrom: 'rgba(230, 214, 120, 0.48)',
    highlightTo: 'rgba(195, 178, 80, 0.56)',
  },
  {
    id: 'midnight_neon',
    name: 'Midnight Neon',
    light: '#2a2d3e',
    dark: '#1b1d2b',
    coordLight: '#38bdf8',
    coordDark: '#7dd3fc',
    highlightFrom: 'rgba(56, 189, 248, 0.30)',
    highlightTo: 'rgba(34, 211, 238, 0.42)',
    borderAccent: 'rgba(56, 189, 248, 0.35)',
  },
  {
    id: 'purple_requiem',
    name: 'Purple Requiem',
    light: '#e6dff0',
    dark: '#7c5fa8',
    coordLight: '#65498f',
    coordDark: '#e6dff0',
    highlightFrom: 'rgba(216, 180, 254, 0.58)',
    highlightTo: 'rgba(168, 85, 247, 0.52)',
  },
];

export const BOARD_SKIN_MAP: Record<BoardSkinId, BoardSkinConfig> = Object.fromEntries(
  BOARD_SKINS.map((s) => [s.id, s])
) as Record<BoardSkinId, BoardSkinConfig>;

export interface PieceSkinConfig {
  id: PieceSkinId;
  name: string;
  tagline: string;
}

export const PIECE_SKINS: PieceSkinConfig[] = [
  { id: 'neo', name: 'Neo', tagline: 'Clean Chess.com vector style' },
  { id: 'classic', name: 'Classic', tagline: 'Traditional Staunton silhouettes' },
  { id: 'alpha', name: 'Alpha', tagline: 'Sharp modern tournament style' },
  { id: 'wood', name: 'Wood', tagline: 'Warm carved maple & walnut' },
  { id: 'glass', name: 'Glass', tagline: 'Translucent glossy crystal' },
  { id: 'pixel', name: '8-Bit', tagline: 'Crisp retro pixel art' },
];

export const ANIME_HERO_META: Record<
  AnimeHeroId,
  {
    name: string;
    title: string;
    ringColor: string;
    bgFrom: string;
    bgTo: string;
    movementSummary: string;
    passiveName: string;
    passiveDesc: string;
  }
> = {
  gojo: {
    name: 'Gojo Satoru',
    title: 'The Honored One',
    ringColor: '#38bdf8',
    bgFrom: '#1e1b4b',
    bgTo: '#312e81',
    movementSummary: 'Queen up to 3 tiles + Knight hops',
    passiveName: 'Limitless (Infinity)',
    passiveDesc: 'Cannot be captured from more than 1 square away unless Infinity is shattered.',
  },
  sukuna: {
    name: 'Ryomen Sukuna',
    title: 'King of Curses',
    ringColor: '#ef4444',
    bgFrom: '#450a0a',
    bgTo: '#7f1d1d',
    movementSummary: 'Rook + King + 2-tile diagonal strikes',
    passiveName: 'Dismantle',
    passiveDesc: 'On capture, slashes an adjacent enemy Pawn or shatters Gojo’s Infinity.',
  },
  saitama: {
    name: 'Saitama',
    title: 'One Punch Man',
    ringColor: '#facc15',
    bgFrom: '#713f12',
    bgTo: '#991b1b',
    movementSummary: 'Moves up to 2 tiles in any direction',
    passiveName: 'Unbothered',
    passiveDesc: 'Immune to stuns, knockbacks, Domains, and ranged skills. Only K/Q/Anime captures work.',
  },
  dio: {
    name: 'DIO',
    title: 'Ruler of Time',
    ringColor: '#eab308',
    bgFrom: '#422006',
    bgTo: '#78350f',
    movementSummary: 'Bishop + Knight',
    passiveName: 'Vampiric Ambition',
    passiveDesc: 'Capturing a piece reduces DIO’s active skill cooldowns by 1 turn.',
  },
  jotaro: {
    name: 'Jotaro Kujo',
    title: 'Star Platinum · The World',
    ringColor: '#a855f7',
    bgFrom: '#1e1038',
    bgTo: '#4c1d95',
    movementSummary: 'Bishop + Knight',
    passiveName: 'Star Platinum Precision',
    passiveDesc: 'Capturing a piece reduces Jotaro’s active skill cooldowns by 1 turn.',
  },
  king_crimson: {
    name: 'Diavolo',
    title: 'King Crimson · Boss of Passione (Prototype)',
    ringColor: '#e11d48',
    bgFrom: '#4c0519',
    bgTo: '#9f1239',
    movementSummary: '2-tile Queen + Knight ambush leaps (phases through blockers during Time Erase)',
    passiveName: 'Epitaph (Foresight)',
    passiveDesc: 'While Time Erase is off cooldown, enemy non-King/non-Anime attacks from 2+ squares away fail to capture Diavolo.',
  },
  levy_gotham: {
    name: 'Levy Gotham',
    title: 'GothamChess · The Blunder Trap',
    ringColor: '#dc2626',
    bgFrom: '#451212',
    bgTo: '#991b1b',
    movementSummary: 'Phase 1: Standard Pawn · Phase 2 (Awakened): Any empty square on the board',
    passiveName: 'Blunder Counter-Laser',
    passiveDesc: 'If an enemy tries to capture an undefended Phase 1 Levy, he rejects the capture, disintegrates the attacker with a counter-laser, and awakens into Phase 2.',
  },
};

function getSkinPalette(skin: PieceSkinId, color: Color) {
  const isW = color === 'w';
  switch (skin) {
    case 'wood':
      return {
        fill: isW ? '#f3d5a5' : '#744428',
        shade: isW ? '#d6a96e' : '#512d18',
        highlight: isW ? '#fff0d4' : '#945d3b',
        stroke: isW ? '#543214' : '#241108',
        detail: isW ? '#8f5e2e' : '#c99b6a',
      };
    case 'glass':
      return {
        fill: isW ? 'rgba(236, 248, 255, 0.90)' : 'rgba(38, 54, 82, 0.88)',
        shade: isW ? 'rgba(186, 230, 253, 0.72)' : 'rgba(20, 30, 48, 0.85)',
        highlight: isW ? '#ffffff' : '#7dd3fc',
        stroke: isW ? '#0284c7' : '#38bdf8',
        detail: isW ? '#ffffff' : '#bae6fd',
      };
    case 'alpha':
      return {
        fill: isW ? '#ffffff' : '#27272a',
        shade: isW ? '#dcdce0' : '#18181b',
        highlight: isW ? '#ffffff' : '#3f3f46',
        stroke: isW ? '#18181b' : '#09090b',
        detail: isW ? '#27272a' : '#e4e4e7',
      };
    case 'classic':
      return {
        fill: isW ? '#faf5ea' : '#3b3633',
        shade: isW ? '#e0d6c2' : '#262220',
        highlight: isW ? '#ffffff' : '#524c48',
        stroke: isW ? '#221f1c' : '#141210',
        detail: isW ? '#44403c' : '#d6d3d1',
      };
    case 'pixel':
      return {
        fill: isW ? '#f8fafc' : '#1e293b',
        shade: isW ? '#cbd5e1' : '#0f172a',
        highlight: isW ? '#ffffff' : '#334155',
        stroke: isW ? '#0f172a' : '#020617',
        detail: isW ? '#64748b' : '#94a3b8',
      };
    case 'neo':
    default:
      return {
        fill: isW ? '#f8f8f8' : '#565352',
        shade: isW ? '#d3d1cd' : '#3d3a39',
        highlight: isW ? '#ffffff' : '#6c6967',
        stroke: isW ? '#2d2b28' : '#22201f',
        detail: isW ? '#524f4b' : '#c8c4be',
      };
  }
}

export const AnimeHeroSvg: React.FC<{
  heroId: AnimeHeroId;
  color: Color;
  awakened?: boolean;
  sizeClass?: string;
}> = ({ heroId, color, awakened = false, sizeClass = 'w-full h-full' }) => {
  const meta = ANIME_HERO_META[heroId];
  const isLevyAwakened = heroId === 'levy_gotham' && awakened;
  const sideBorder = isLevyAwakened ? '#ef4444' : color === 'w' ? '#f8fafc' : '#18181b';
  const sideBadgeBg = color === 'w' ? '#f8fafc' : '#18181b';
  const sideBadgeText = color === 'w' ? '#111827' : '#f8fafc';
  const bgFrom = isLevyAwakened ? '#090204' : meta.bgFrom;
  const bgTo = isLevyAwakened ? '#450a0a' : meta.bgTo;
  const ringStroke = isLevyAwakened ? '#ef4444' : heroId === 'levy_gotham' ? '#f59e0b' : meta.ringColor;
  const gradId = `anime-bg-${heroId}-${color}-${awakened ? 'p2' : 'p1'}`;

  return (
    <svg
      viewBox="1.5 1.5 61 61"
      className={sizeClass}
      data-levy-phase={heroId === 'levy_gotham' ? (awakened ? '2' : '1') : undefined}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={bgTo} />
          <stop offset="100%" stopColor={bgFrom} />
        </radialGradient>
      </defs>

      {/* Awakened Levy dark crimson shadow wisps */}
      {isLevyAwakened && (
        <g opacity="0.88">
          <circle cx="32" cy="32" r="30.2" fill="rgba(127, 29, 29, 0.38)" />
          <path
            d="M8 25 Q4 15 14 10 Q11 20 15 24 Z M56 25 Q60 15 50 10 Q53 20 49 24 Z M10 46 Q6 54 18 57 Q15 49 18 46 Z M54 46 Q58 54 46 57 Q49 49 46 46 Z"
            fill="#991b1b"
            opacity="0.72"
          />
        </g>
      )}

      {/* Outer stylized aura ring */}
      {isLevyAwakened && (
        <circle
          cx="32"
          cy="32"
          r="29.6"
          fill="none"
          stroke="#dc2626"
          strokeWidth="5.2"
          opacity="0.32"
        />
      )}
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="none"
        stroke={ringStroke}
        strokeWidth={isLevyAwakened ? '3' : '2.5'}
        strokeDasharray={
          heroId === 'dio' || heroId === 'jotaro'
            ? '6 3'
            : heroId === 'gojo'
            ? '14 3'
            : heroId === 'king_crimson'
            ? '10 3 3 3'
            : isLevyAwakened
            ? '8 2 2 2'
            : undefined
        }
        opacity="0.95"
      />
      {/* Main medallion */}
      <circle
        cx="32"
        cy="32"
        r="25"
        fill={`url(#${gradId})`}
        stroke={sideBorder}
        strokeWidth="2.8"
      />

      {heroId === 'gojo' && (
        <g>
          {/* Infinity aura orbit */}
          <ellipse cx="32" cy="34" rx="20" ry="7" fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.6" transform="rotate(-18 32 34)" />
          <ellipse cx="32" cy="34" rx="20" ry="7" fill="none" stroke="#a855f7" strokeWidth="1.2" opacity="0.6" transform="rotate(18 32 34)" />
          {/* Spiky white hair */}
          <path
            d="M16 28 L19 14 L25 21 L30 11 L35 20 L42 12 L45 22 L49 18 L47 30 Z"
            fill="#f1f5f9"
            stroke="#94a3b8"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Face */}
          <path d="M21 29 Q21 46 32 48 Q43 46 43 29 Z" fill="#fde6d2" />
          {/* Black blindfold */}
          <rect x="19" y="27" width="26" height="9" rx="2.5" fill="#0f172a" />
          {/* Glowing Six Eyes peeking */}
          <circle cx="27" cy="31.5" r="2.2" fill="#38bdf8" />
          <circle cx="37" cy="31.5" r="2.2" fill="#38bdf8" />
          <circle cx="27" cy="31.5" r="0.9" fill="#ffffff" />
          <circle cx="37" cy="31.5" r="0.9" fill="#ffffff" />
          {/* Smirk */}
          <path d="M28 41 Q32 43.5 36 40.5" fill="none" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
          {/* High collar */}
          <path d="M20 47 Q32 52 44 47 L46 53 Q32 57 18 53 Z" fill="#1e293b" />
        </g>
      )}

      {heroId === 'sukuna' && (
        <g>
          {/* Crimson slash lines */}
          <line x1="12" y1="20" x2="52" y2="44" stroke="#ef4444" strokeWidth="1.2" opacity="0.55" />
          <line x1="52" y1="18" x2="12" y2="46" stroke="#ef4444" strokeWidth="1.2" opacity="0.55" />
          {/* Spiky crimson-pink hair */}
          <path
            d="M17 29 L16 17 L24 22 L31 12 L37 21 L45 14 L48 25 L47 31 Z"
            fill="#f472b6"
            stroke="#831843"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Face */}
          <path d="M21 28 Q21 47 32 49 Q43 47 43 28 Z" fill="#f7d7c4" />
          {/* Forehead & nose curse markings */}
          <path d="M26 24 L32 27 L38 24" fill="none" stroke="#18181b" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="29" y1="33" x2="35" y2="33" stroke="#18181b" strokeWidth="1.8" />
          {/* Four crimson eyes */}
          <ellipse cx="26.5" cy="32" rx="2.6" ry="1.4" fill="#dc2626" />
          <ellipse cx="37.5" cy="32" rx="2.6" ry="1.4" fill="#dc2626" />
          <ellipse cx="26.5" cy="35.5" rx="2" ry="1" fill="#991b1b" />
          <ellipse cx="37.5" cy="35.5" rx="2" ry="1" fill="#991b1b" />
          {/* Menacing grin */}
          <path d="M26 41.5 Q32 46 38 41.5" fill="none" stroke="#18181b" strokeWidth="1.8" strokeLinecap="round" />
          {/* Kimono collar */}
          <path d="M20 48 L32 54 L44 48 L47 54 L17 54 Z" fill="#f8fafc" stroke="#18181b" strokeWidth="1.2" />
        </g>
      )}

      {heroId === 'saitama' && (
        <g>
          {/* Red cape shoulders */}
          <path d="M13 48 Q32 41 51 48 L50 56 Q32 60 14 56 Z" fill="#dc2626" />
          {/* Yellow hero suit collar */}
          <path d="M21 45 L32 52 L43 45 L44 54 L20 54 Z" fill="#facc15" stroke="#854d0e" strokeWidth="1" />
          {/* Iconic shiny bald egg head */}
          <ellipse cx="32" cy="30" rx="13.5" ry="16" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.1" />
          {/* Bald head shine glint */}
          <ellipse cx="26.5" cy="20" rx="3.8" ry="2.2" fill="#ffffff" opacity="0.88" transform="rotate(-24 26.5 20)" />
          {/* Deadpan eyes */}
          <ellipse cx="27" cy="31" rx="2.4" ry="1.6" fill="#ffffff" stroke="#18181b" strokeWidth="1.1" />
          <circle cx="27" cy="31" r="0.9" fill="#18181b" />
          <ellipse cx="37" cy="31" rx="2.4" ry="1.6" fill="#ffffff" stroke="#18181b" strokeWidth="1.1" />
          <circle cx="37" cy="31" r="0.9" fill="#18181b" />
          {/* Flat unbothered mouth */}
          <line x1="29" y1="39" x2="35" y2="39" stroke="#451a03" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {heroId === 'dio' && (
        <g>
          {/* Golden spiky hair */}
          <path
            d="M15 33 L14 19 L21 23 L26 11 L32 19 L39 11 L43 22 L50 18 L49 33 Z"
            fill="#facc15"
            stroke="#a16207"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Face */}
          <path d="M21 28 Q21 47 32 49 Q43 47 43 28 Z" fill="#fde6d2" />
          {/* Iconic Green Heart Headband */}
          <path d="M21 27 Q32 24 43 27" fill="none" stroke="#eab308" strokeWidth="3" />
          <path d="M32 23 C30 20 27 22 29 25 L32 28 L35 25 C37 22 34 20 32 23 Z" fill="#22c55e" stroke="#14532d" strokeWidth="0.9" />
          {/* Sharp brows & vampire eyes */}
          <line x1="23.5" y1="30.5" x2="29.5" y2="32.5" stroke="#713f12" strokeWidth="1.5" />
          <line x1="40.5" y1="30.5" x2="34.5" y2="32.5" stroke="#713f12" strokeWidth="1.5" />
          <circle cx="27" cy="34" r="1.7" fill="#dc2626" />
          <circle cx="37" cy="34" r="1.7" fill="#dc2626" />
          {/* Confident fang smirk */}
          <path d="M27 41.5 Q32 44.5 37 41" fill="none" stroke="#78350f" strokeWidth="1.6" strokeLinecap="round" />
          {/* Yellow jacket collar */}
          <path d="M19 47 L32 54 L45 47 L47 54 L17 54 Z" fill="#eab308" stroke="#18181b" strokeWidth="1.1" />
        </g>
      )}

      {heroId === 'jotaro' && (
        <g>
          {/* Star Platinum Violet Aura Sparks */}
          <path d="M12 29 L15 24 L17 29 L15 32 Z" fill="#c084fc" opacity="0.85" />
          <path d="M47 26 L50 21 L52 26 L50 29 Z" fill="#fde047" opacity="0.85" />
          {/* Dark Gakuran High Collar & Gold Chain */}
          <path d="M15 55 L19 44 L32 51 L45 44 L49 55 Z" fill="#18181b" stroke="#6b21a8" strokeWidth="1.2" />
          <path d="M23 47 Q27 52 32 51.5 Q37 52 41 47" fill="none" stroke="#facc15" strokeWidth="2.1" strokeDasharray="3 1.4" strokeLinecap="round" />
          {/* Sharp Jaw & Face */}
          <path d="M22 28 L42 28 L40.5 41 Q32 48.5 23.5 41 Z" fill="#fde6d2" stroke="#18181b" strokeWidth="1.1" />
          {/* Iconic Stardust Crusader Cap Blending into Dark Hair */}
          <path d="M17 26 Q18 13 33 13 Q46 13 47 24 L49 27 L15 27 Z" fill="#111827" stroke="#312e81" strokeWidth="1.2" />
          {/* Torn Cap Hair Spikes at Back/Right */}
          <path d="M42 15 L48 18 L44 21 L49 24 L43 26 Z" fill="#09090b" />
          {/* Cap Visor Brim */}
          <path d="M13 26.5 Q28 22.5 47 26.5 L44 29.5 Q28 26.8 16 29.5 Z" fill="#09090b" stroke="#a855f7" strokeWidth="0.9" />
          {/* Gold Palm Emblem & Hat Pin */}
          <circle cx="29.5" cy="20.2" r="2.6" fill="#facc15" stroke="#854d0e" strokeWidth="0.8" />
          <rect x="34.5" y="18.6" width="5.2" height="3.2" rx="0.8" fill="#fde047" stroke="#854d0e" strokeWidth="0.7" />
          {/* Intense Shadowed Eyes (Star Platinum Teal-Cyan Glint) */}
          <path d="M23.5 31.8 L30 33.2 L24.5 34.4 Z" fill="#0f172a" />
          <path d="M40.5 31.8 L34 33.2 L39.5 34.4 Z" fill="#0f172a" />
          <circle cx="27" cy="33.2" r="1.45" fill="#38bdf8" />
          <circle cx="37" cy="33.2" r="1.45" fill="#38bdf8" />
          {/* Stoic Brow & Determined Expression */}
          <line x1="28.2" y1="40.5" x2="35.8" y2="40.2" stroke="#573928" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {heroId === 'king_crimson' && (
        <g>
          {/* Crimson Stand Shoulders */}
          <path
            d="M14 55 Q19 44 32 45 Q45 44 50 55 Z"
            fill="#be123c"
            stroke="#4c0519"
            strokeWidth="1.2"
          />
          {/* White Diamond Lattice Stripes on Shoulders */}
          <path d="M21 54 L27 46 M37 46 L43 54" stroke="#f8fafc" strokeWidth="1.8" opacity="0.9" />
          {/* Iconic Angular Crimson Head */}
          <path
            d="M20 21 Q20 12 32 11 Q44 12 44 21 L43 39 Q41 48 32 50 Q23 48 21 39 Z"
            fill="#e11d48"
            stroke="#4c0519"
            strokeWidth="1.3"
          />
          {/* White Diamond Grid Pattern */}
          <path
            d="M21 24 L32 16 L43 24 M21 34 L32 25 L43 34 M24 44 L32 37 L40 44"
            fill="none"
            stroke="#f8fafc"
            strokeWidth="1.7"
            strokeLinejoin="round"
            opacity="0.92"
          />
          <path
            d="M27 14 L23 26 L27 38 M37 14 L41 26 L37 38"
            fill="none"
            stroke="#f8fafc"
            strokeWidth="1.2"
            opacity="0.72"
          />
          {/* Epitaph (Forehead Second Face) */}
          <ellipse cx="32" cy="19.2" rx="5.2" ry="3.8" fill="#fb7185" stroke="#881337" strokeWidth="1" />
          <circle cx="30" cy="18.6" r="1.05" fill="#bef264" />
          <circle cx="34" cy="18.6" r="1.05" fill="#bef264" />
          <path d="M29.5 21.3 Q32 20.1 34.5 21.3" fill="none" stroke="#4c0519" strokeWidth="1" strokeLinecap="round" />
          {/* Fierce Main Stand Eyes (Glowing Lime-Emerald) */}
          <path d="M22.5 28.5 L29.5 31.2 L24.2 32.8 Z" fill="#09090b" />
          <path d="M41.5 28.5 L34.5 31.2 L39.8 32.8 Z" fill="#09090b" />
          <circle cx="26.4" cy="31" r="1.45" fill="#4ade80" />
          <circle cx="37.6" cy="31" r="1.45" fill="#4ade80" />
          {/* Clenched Teeth Grimace */}
          <rect x="26.2" y="39.2" width="11.6" height="4.4" rx="1.2" fill="#ffffff" stroke="#4c0519" strokeWidth="1" />
          <line x1="29.1" y1="39.2" x2="29.1" y2="43.6" stroke="#4c0519" strokeWidth="0.8" />
          <line x1="32" y1="39.2" x2="32" y2="43.6" stroke="#4c0519" strokeWidth="0.8" />
          <line x1="34.9" y1="39.2" x2="34.9" y2="43.6" stroke="#4c0519" strokeWidth="0.8" />
          <line x1="26.2" y1="41.4" x2="37.8" y2="41.4" stroke="#4c0519" strokeWidth="0.7" />
        </g>
      )}

      {heroId === 'levy_gotham' && !awakened && (
        <g>
          {/* Warm soft halo light behind Levy (Phase 1: Normal / Smiling) */}
          <circle cx="32" cy="30" r="19" fill="#f59e0b" opacity="0.14" />
          {/* Dark Red Hoodie Shoulders & Hood Collar */}
          <path
            d="M12 55 Q16 44 25 43 L32 48 L39 43 Q48 44 52 55 Z"
            fill="#881313"
            stroke="#450a0a"
            strokeWidth="1.2"
          />
          <path
            d="M21 44 Q24 49 32 50 Q40 49 43 44 Q41 41 38 42 L32 46 L26 42 Q23 41 21 44 Z"
            fill="#991b1b"
            stroke="#450a0a"
            strokeWidth="0.9"
          />
          {/* Hoodie drawstrings */}
          <line x1="28.5" y1="48.5" x2="27.8" y2="55" stroke="#f8fafc" strokeWidth="1.15" strokeLinecap="round" opacity="0.9" />
          <line x1="35.5" y1="48.5" x2="36.2" y2="55" stroke="#f8fafc" strokeWidth="1.15" strokeLinecap="round" opacity="0.9" />
          {/* Neck */}
          <rect x="28.6" y="42.2" width="6.8" height="5.5" rx="2" fill="#e6b797" />
          {/* Ears */}
          <ellipse cx="20.4" cy="32.5" rx="2.1" ry="3.2" fill="#f1c5a4" stroke="#9a6b4c" strokeWidth="0.7" />
          <ellipse cx="43.6" cy="32.5" rx="2.1" ry="3.2" fill="#f1c5a4" stroke="#9a6b4c" strokeWidth="0.7" />
          {/* Friendly Oval Face */}
          <path
            d="M21 26 Q21 44 32 46.2 Q43 44 43 26 Q43 17.5 32 17.5 Q21 17.5 21 26 Z"
            fill="#f7d5b8"
            stroke="#9a6b4c"
            strokeWidth="0.9"
          />
          {/* Subtle warm cheek glow */}
          <ellipse cx="25.2" cy="35.6" rx="2.3" ry="1.2" fill="#f43f5e" opacity="0.18" />
          <ellipse cx="38.8" cy="35.6" rx="2.3" ry="1.2" fill="#f43f5e" opacity="0.18" />
          {/* Stylish Black Tousled Hair */}
          <path
            d="M19.8 29 Q19 18 27 14.2 Q33 12 40 15.2 Q45 18 44.2 29 Q42.5 23 39.5 22 Q34.5 24 29 21.6 Q23.5 22.8 19.8 29 Z"
            fill="#18181b"
            stroke="#09090b"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Hair top highlight */}
          <path d="M26.5 16.5 Q32 15 37.5 17.2" fill="none" stroke="#3f3f46" strokeWidth="1.2" strokeLinecap="round" />
          {/* Relaxed Eyebrows */}
          <path d="M24 26.8 Q27 25.7 29.8 26.7" fill="none" stroke="#18181b" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M34.2 26.7 Q37 25.7 40 26.8" fill="none" stroke="#18181b" strokeWidth="1.35" strokeLinecap="round" />
          {/* Friendly Eyes */}
          <ellipse cx="27" cy="30.6" rx="2.1" ry="1.8" fill="#ffffff" />
          <circle cx="27.2" cy="30.6" r="1.2" fill="#27272a" />
          <circle cx="26.7" cy="30.1" r="0.45" fill="#ffffff" />
          <ellipse cx="37" cy="30.6" rx="2.1" ry="1.8" fill="#ffffff" />
          <circle cx="36.8" cy="30.6" r="1.2" fill="#27272a" />
          <circle cx="36.3" cy="30.1" r="0.45" fill="#ffffff" />
          {/* Thin White/Silver-Rimmed Rectangular Glasses */}
          <rect x="22.7" y="28.1" width="8.1" height="5.2" rx="1.3" fill="rgba(255,255,255,0.14)" stroke="#e2e8f0" strokeWidth="1.15" />
          <rect x="33.2" y="28.1" width="8.1" height="5.2" rx="1.3" fill="rgba(255,255,255,0.14)" stroke="#e2e8f0" strokeWidth="1.15" />
          <line x1="30.8" y1="30.3" x2="33.2" y2="30.3" stroke="#e2e8f0" strokeWidth="1.1" />
          <line x1="20.8" y1="30.1" x2="22.7" y2="30.2" stroke="#cbd5e1" strokeWidth="1" />
          <line x1="41.3" y1="30.2" x2="43.2" y2="30.1" stroke="#cbd5e1" strokeWidth="1" />
          {/* Nose */}
          <path d="M32 31.8 L31.2 35.1 Q32 35.8 33 35.1" fill="none" stroke="#b07d5b" strokeWidth="1.05" strokeLinecap="round" />
          {/* Neat Mustache & Goatee framing a Bright Toothy Smile */}
          <path d="M27.3 37.3 Q32 35.5 36.7 37.3 Q35.3 38.4 32 37.7 Q28.7 38.4 27.3 37.3 Z" fill="#18181b" />
          {/* Bright Toothy Smile */}
          <path d="M28 38.4 Q32 42.3 36 38.4 Z" fill="#ffffff" stroke="#7c2d12" strokeWidth="0.7" />
          {/* Chin Goatee */}
          <path d="M28.6 42.8 Q32 46.8 35.4 42.8 Q32 44.3 28.6 42.8 Z" fill="#18181b" />
        </g>
      )}

      {heroId === 'levy_gotham' && awakened && (
        <g>
          {/* Phase 2: Awakened / Creepy — Dark Crimson Shadow Glow */}
          <circle cx="32" cy="31" r="22" fill="#dc2626" opacity="0.22" />
          {/* Darkened Blood-Red Hoodie */}
          <path
            d="M12 55 Q16 44 25 43 L32 48 L39 43 Q48 44 52 55 Z"
            fill="#450a0a"
            stroke="#09090b"
            strokeWidth="1.3"
          />
          <path
            d="M21 44 Q24 49 32 50 Q40 49 43 44 Q41 41 38 42 L32 46 L26 42 Q23 41 21 44 Z"
            fill="#660d0d"
            stroke="#18181b"
            strokeWidth="0.9"
          />
          <line x1="28.5" y1="48.5" x2="27.8" y2="55" stroke="#fca5a5" strokeWidth="1" opacity="0.55" />
          <line x1="35.5" y1="48.5" x2="36.2" y2="55" stroke="#fca5a5" strokeWidth="1" opacity="0.55" />
          {/* Neck in shadow */}
          <rect x="28.6" y="42.2" width="6.8" height="5.5" rx="2" fill="#a89894" />
          {/* Pale / Gaunt Face */}
          <path
            d="M21 26 Q21.6 44.2 32 46.5 Q42.4 44.2 43 26 Q43 17.5 32 17.5 Q21 17.5 21 26 Z"
            fill="#dad0cc"
            stroke="#3f2b2b"
            strokeWidth="1"
          />
          {/* Gaunt Hollow Cheek Shadows */}
          <path d="M22.2 35 Q25.2 38.2 24.4 42.4 Q22 39.2 22.2 35 Z" fill="#8b7778" opacity="0.55" />
          <path d="M41.8 35 Q38.8 38.2 39.6 42.4 Q42 39.2 41.8 35 Z" fill="#8b7778" opacity="0.55" />
          {/* Heavy Shadow Across Forehead */}
          <path d="M21 24 Q32 27.5 43 24 L43 18 Q32 16 21 18 Z" fill="#18181b" opacity="0.34" />
          {/* Tousled Black Hair */}
          <path
            d="M19.5 29 Q18.8 17.5 27 14 Q33 11.6 40.2 15 Q45.2 17.8 44.5 29 Q42.2 22.6 39.3 21.8 Q34.5 24.5 28.8 21.4 Q23.2 23 19.5 29 Z"
            fill="#09090b"
            stroke="#000000"
            strokeWidth="1"
          />
          {/* Prominent Dark Under-Eye Bags / Circles */}
          <path d="M23.5 33.4 Q27 36.2 30.4 33.4 Q27 34.8 23.5 33.4 Z" fill="#3b1d2e" opacity="0.88" />
          <path d="M33.6 33.4 Q37 36.2 40.5 33.4 Q37 34.8 33.6 33.4 Z" fill="#3b1d2e" opacity="0.88" />
          <path d="M24.2 34.4 Q27 36.1 29.8 34.4" fill="none" stroke="#1e0b16" strokeWidth="0.85" opacity="0.85" />
          <path d="M34.2 34.4 Q37 36.1 39.8 34.4" fill="none" stroke="#1e0b16" strokeWidth="0.85" opacity="0.85" />
          {/* Raised Intense Uncanny Eyebrows */}
          <path d="M23.6 26.2 Q27 24.4 30.2 26.5" fill="none" stroke="#09090b" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M33.8 26.5 Q37 24.4 40.4 26.2" fill="none" stroke="#09090b" strokeWidth="1.4" strokeLinecap="round" />
          {/* Wide Staring Uncanny Eyes + Pinpoint Crimson-Ringed Pupils */}
          <ellipse cx="27" cy="30.6" rx="2.9" ry="2.55" fill="#fef2f2" stroke="#18181b" strokeWidth="0.9" />
          <circle cx="27" cy="30.6" r="1.25" fill="#dc2626" />
          <circle cx="27" cy="30.6" r="0.62" fill="#09090b" />
          <ellipse cx="37" cy="30.6" rx="2.9" ry="2.55" fill="#fef2f2" stroke="#18181b" strokeWidth="0.9" />
          <circle cx="37" cy="30.6" r="1.25" fill="#dc2626" />
          <circle cx="37" cy="30.6" r="0.62" fill="#09090b" />
          {/* Thin-Rimmed Glasses with Eerie Red Glint */}
          <rect x="22.6" y="27.8" width="8.3" height="5.5" rx="1.2" fill="rgba(220,38,38,0.12)" stroke="#e2e8f0" strokeWidth="1.1" />
          <rect x="33.1" y="27.8" width="8.3" height="5.5" rx="1.2" fill="rgba(220,38,38,0.12)" stroke="#e2e8f0" strokeWidth="1.1" />
          <line x1="30.9" y1="30.2" x2="33.1" y2="30.2" stroke="#e2e8f0" strokeWidth="1.05" />
          {/* Sharp Nose Shadow */}
          <path d="M32 31.6 L31.2 35.3 L33 35.3" fill="none" stroke="#574343" strokeWidth="1.05" strokeLinecap="round" />
          {/* Mustache & Goatee + Tight Closed-Mouth Creepy Smirk */}
          <path d="M27 37.6 Q32 35.9 37 37.6 Q35.3 38.6 32 37.9 Q28.7 38.6 27 37.6 Z" fill="#09090b" />
          <path d="M27.4 39.8 Q31.8 41.3 36.8 39.1" fill="none" stroke="#18181b" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M28.6 42.9 Q32 46.9 35.4 42.9 Q32 44.5 28.6 42.9 Z" fill="#09090b" />
        </g>
      )}

      {/* Side ownership pip (W/B) at top-left so White vs Black anime mirror matches stay crystal clear */}
      <circle cx="13" cy="13" r="6.5" fill={sideBadgeBg} stroke={meta.ringColor} strokeWidth="1.5" />
      <text
        x="13"
        y="16"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="800"
        fill={sideBadgeText}
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {color === 'w' ? 'W' : 'B'}
      </text>
    </svg>
  );
};

const PixelPieceSvg: React.FC<{ type: PieceType; color: Color }> = ({ type, color }) => {
  const pal = getSkinPalette('pixel', color);
  // Crisp 16x16 pixel grid art per piece
  const blocks: Record<PieceType, Array<[number, number, number, number]>> = {
    p: [
      [6, 3, 4, 3],
      [5, 6, 6, 2],
      [6, 8, 4, 3],
      [4, 11, 8, 2],
      [3, 13, 10, 2],
    ],
    r: [
      [3, 2, 2, 3],
      [7, 2, 2, 3],
      [11, 2, 2, 3],
      [3, 4, 10, 2],
      [5, 6, 6, 5],
      [4, 11, 8, 2],
      [3, 13, 10, 2],
    ],
    n: [
      [6, 2, 4, 2],
      [4, 4, 7, 3],
      [3, 6, 5, 2],
      [6, 7, 6, 4],
      [4, 11, 8, 2],
      [3, 13, 10, 2],
    ],
    b: [
      [7, 1, 2, 2],
      [5, 3, 6, 4],
      [6, 7, 4, 4],
      [4, 11, 8, 2],
      [3, 13, 10, 2],
    ],
    q: [
      [2, 3, 2, 2],
      [7, 2, 2, 2],
      [12, 3, 2, 2],
      [3, 5, 10, 5],
      [5, 10, 6, 2],
      [3, 12, 10, 3],
    ],
    k: [
      [7, 1, 2, 4],
      [5, 2, 6, 2],
      [4, 5, 8, 5],
      [5, 10, 6, 2],
      [3, 12, 10, 3],
    ],
  };

  return (
    <svg viewBox="1.5 0.5 13 15.5" shapeRendering="crispEdges" className="w-full h-full" aria-hidden="true">
      {blocks[type].map(([x, y, w, h], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={w}
          height={h}
          fill={pal.fill}
          stroke={pal.stroke}
          strokeWidth="0.6"
        />
      ))}
      <rect x="4" y="13" width="8" height="1" fill={pal.detail} opacity="0.6" />
    </svg>
  );
};

const PlinthBase: React.FC<{
  left: number;
  right: number;
  clipId: string;
  fill: string;
  shade: string;
  highlight: string;
  stroke: string;
  detail: string;
  strokeW: number;
  skin: PieceSkinId;
  isWhite: boolean;
}> = ({ left, right, clipId, fill, shade, highlight, stroke, detail, strokeW, skin, isWhite }) => {
  const rShoulder = 11.5;
  const path = `M ${left + 1.5} 89 C ${left + 0.3} 89 ${left} 88.2 ${left} 86.8 C ${left} 80 ${left + 4.8} 74.5 ${left + rShoulder} 74.5 L ${right - rShoulder} 74.5 C ${right - 4.8} 74.5 ${right} 80 ${right} 86.8 C ${right} 88.2 ${right - 0.3} 89 ${right - 1.5} 89 Z`;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={path} />
        </clipPath>
      </defs>
      <path d={path} fill={fill} stroke="none" />
      <g clipPath={`url(#${clipId})`}>
        {/* Bottom rim and right shoulder 2.5D bevel shading */}
        <path
          d={`M ${right - 18} 73.5 L ${right + 2} 73.5 L ${right + 2} 91 L ${left - 2} 91 L ${left - 2} 84.5 L ${right - 13} 84.5 C ${right - 9} 84.5 ${right - 8.5} 79.5 ${right - 13.5} 76.2 Z`}
          fill={shade}
        />
        {/* Subtle top-left rim sheen */}
        <path
          d={`M ${left + 5} 78.5 Q ${left + 11} 76.5 48 76.5`}
          fill="none"
          stroke={highlight}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity={skin === 'glass' ? 0.7 : isWhite ? 0.65 : 0.25}
        />
        {skin === 'classic' && (
          <line
            x1={left + 3}
            y1="82.5"
            x2={right - 3}
            y2="82.5"
            stroke={detail}
            strokeWidth="1.5"
            opacity="0.55"
          />
        )}
      </g>
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeW}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  );
};

export const ANIME_HERO_SPRITE_URLS: Partial<Record<AnimeHeroId, string>> = {
  gojo: '/assets/aistudio/gojo.png',
  sukuna: '/assets/aistudio/sukuna.png',
  saitama: '/assets/aistudio/saitama.png',
  dio: '/assets/aistudio/dio.png',
  levy_gotham: '/assets/aistudio/levy_gotham_p1.png',
  // jotaro: '/assets/aistudio/jotaro.png', // Uses built-in Star Platinum/Jotaro SVG until custom skin is added
  // king_crimson: '/assets/aistudio/diavolo.png', // Prototype uses built-in SVG until custom skin is added
};

const LEVY_GOTHAM_AWAKENED_SPRITE_URL = '/assets/aistudio/levy_gotham_p2.png';

const AnimeHeroSprite: React.FC<{
  heroId: AnimeHeroId;
  color: Color;
  awakened?: boolean;
  className?: string;
}> = ({ heroId, color, awakened = false, className = 'w-full h-full' }) => {
  const [failed, setFailed] = React.useState(false);

  const spriteUrl =
    heroId === 'levy_gotham' && awakened
      ? LEVY_GOTHAM_AWAKENED_SPRITE_URL
      : ANIME_HERO_SPRITE_URLS[heroId];

  React.useEffect(() => {
    setFailed(false);
  }, [heroId, spriteUrl]);

  if (!spriteUrl || failed) {
    return (
      <div
        className={`relative ${className}`}
        data-levy-phase={heroId === 'levy_gotham' ? (awakened ? '2' : '1') : undefined}
      >
        {heroId === 'levy_gotham' && awakened && (
          <div
            aria-hidden="true"
            className="animate-levy-creepy-aura pointer-events-none absolute -inset-[10%] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(220,38,38,0.58) 0%, rgba(127,29,29,0.34) 55%, rgba(10,2,4,0) 78%)',
            }}
          />
        )}
        <AnimeHeroSvg heroId={heroId} color={color} awakened={awakened} />
      </div>
    );
  }

  const meta = ANIME_HERO_META[heroId];
  const isWhite = color === 'w';
  const isLevyAwakened = heroId === 'levy_gotham' && awakened;
  const ringBorderColor = isLevyAwakened ? '#ef4444' : meta.ringColor;

  return (
    <div
      data-levy-phase={heroId === 'levy_gotham' ? (awakened ? '2' : '1') : undefined}
      className={`pointer-events-none relative flex items-end justify-center pt-[2%] pb-[2%] select-none ${className}`}
    >
      {isLevyAwakened && (
        <div
          aria-hidden="true"
          className="animate-levy-creepy-aura pointer-events-none absolute -inset-[10%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(220,38,38,0.62) 0%, rgba(127,29,29,0.38) 54%, rgba(10,2,4,0) 78%)',
          }}
        />
      )}
      <img
        src={spriteUrl}
        alt={isLevyAwakened ? 'Levy Gotham (Awakened)' : meta.name}
        draggable={false}
        onError={() => setFailed(true)}
        className="pointer-events-none relative z-10 h-[96%] w-[96%] object-contain object-bottom drop-shadow-[0_2px_3px_rgba(0,0,0,0.48)] select-none"
      />
      <span
        className="pointer-events-none absolute top-[3%] left-[3%] z-20 flex h-[22%] w-[22%] min-h-[14px] min-w-[14px] items-center justify-center rounded-full text-[9px] leading-none font-extrabold shadow-sm"
        style={{
          backgroundColor: isWhite ? '#f8fafc' : '#18181b',
          color: isWhite ? '#111827' : '#f8fafc',
          border: `1.5px solid ${ringBorderColor}`,
        }}
        aria-hidden="true"
      >
        {isWhite ? 'W' : 'B'}
      </span>
    </div>
  );
};

export const ChessPieceSvg: React.FC<{
  piece: Pick<Piece, 'type' | 'color' | 'tier' | 'heroId' | 'awakened'>;
  skin: PieceSkinId;
  className?: string;
}> = ({ piece, skin, className = 'w-full h-full' }) => {
  const rawId = React.useId().replace(/:/g, '');

  if (piece.tier === 'anime' && piece.heroId) {
    return (
      <AnimeHeroSprite
        heroId={piece.heroId}
        color={piece.color}
        awakened={piece.awakened}
        className={className}
      />
    );
  }

  const pal = getSkinPalette(skin, piece.color);
  const isW = piece.color === 'w';
  const strokeW = skin === 'alpha' ? 4.0 : skin === 'classic' ? 3.7 : 3.5;
  const outerStrokeW = strokeW * 2;
  const bodyClipId = `piece-body-${rawId}`;
  const plinthClipId = `piece-plinth-${rawId}`;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Tier Aura Halo */}
      {piece.tier === 'buffed' && (
        <div
          className="pointer-events-none absolute inset-[2%] rounded-full"
          style={{
            boxShadow: 'inset 0 0 0 2px rgba(56, 189, 248, 0.72), 0 0 10px rgba(56, 189, 248, 0.4)',
          }}
        />
      )}
      {piece.tier === 'requiem' && (
        <div
          className="pointer-events-none absolute inset-[1%] rounded-full"
          style={{
            boxShadow:
              'inset 0 0 0 2.5px rgba(245, 158, 11, 0.85), 0 0 14px rgba(168, 85, 247, 0.65)',
          }}
        />
      )}

      {skin === 'pixel' ? (
        <div className="w-[95%] h-[95%]">
          <PixelPieceSvg type={piece.type} color={piece.color} />
        </div>
      ) : (
        <svg
          viewBox="5 5 90 90"
          className="w-[96%] h-[96%] drop-shadow-[0_2px_1.5px_rgba(0,0,0,0.3)]"
          aria-hidden="true"
        >
          {piece.type === 'p' && (() => {
            const bellPath =
              'M 42 41.5 C 35 43.2 34.5 49 39.2 51.5 C 37.5 61.5 30 70 24 79 C 22 82 21.6 85.5 21.8 87.5 C 22 88.5 22.8 89 24 89 L 76 89 C 77.2 89 78 88.5 78.2 87.5 C 78.4 85.5 78 82 76 79 C 70 70 62.5 61.5 60.8 51.5 C 65.5 49 65 43.2 58 41.5 Z';
            return (
              <g>
                <defs>
                  <clipPath id={bodyClipId}>
                    <circle cx="50" cy="31" r="13.2" />
                    <path d={bellPath} />
                  </clipPath>
                </defs>
                {/* Pass 1: Seamless unified outer contour */}
                <g
                  fill={pal.stroke}
                  stroke={pal.stroke}
                  strokeWidth={outerStrokeW}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <circle cx="50" cy="31" r="13.2" />
                  <path d={bellPath} />
                </g>
                {/* Pass 2: Clean solid fill */}
                <g fill={pal.fill} stroke="none">
                  <circle cx="50" cy="31" r="13.2" />
                  <path d={bellPath} />
                </g>
                {/* Pass 3: Clipped Chess.com Neo directional bevel shading */}
                <g clipPath={`url(#${bodyClipId})`}>
                  <path
                    d="M 52.5 16 C 60 21 61 33 55 42.5 C 60 44.5 62 48.5 57.5 52 C 59.5 62.5 65.5 73 70 84.5 L 20 84.5 L 20 91 L 82 91 L 82 16 Z"
                    fill={pal.shade}
                  />
                  {/* Soft top-left highlight */}
                  <path
                    d="M 42.5 24.5 C 44.5 21.5 48 20.5 51 21"
                    fill="none"
                    stroke={pal.highlight}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    opacity={skin === 'glass' ? 0.85 : isW ? 0.8 : 0.28}
                  />
                  {skin === 'classic' && (
                    <line x1="25" y1="81.5" x2="75" y2="81.5" stroke={pal.detail} strokeWidth="1.8" opacity="0.55" />
                  )}
                </g>
              </g>
            );
          })()}

          {piece.type === 'r' && (() => {
            const rookBody =
              'M 25.5 75.5 L 29 39.5 L 22 33.5 L 22 17.5 Q 22 15 24.5 15 L 32 15 Q 34.5 15 34.5 17.5 L 34.5 24 L 43 24 L 43 17.5 Q 43 15 45.5 15 L 54.5 15 Q 57 15 57 17.5 L 57 24 L 65.5 24 L 65.5 17.5 Q 65.5 15 68 15 L 75.5 15 Q 78 15 78 17.5 L 78 33.5 L 71 39.5 L 74.5 75.5 Z';
            return (
              <g>
                <defs>
                  <clipPath id={bodyClipId}>
                    <path d={rookBody} />
                  </clipPath>
                </defs>
                <path
                  d={rookBody}
                  fill={pal.fill}
                  stroke={pal.stroke}
                  strokeWidth={outerStrokeW}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <path d={rookBody} fill={pal.fill} stroke="none" />
                <g clipPath={`url(#${bodyClipId})`}>
                  {/* Right-flank shade & under-battlement shadow band */}
                  <path
                    d="M 65.5 14 L 80 14 L 80 77 L 63 77 L 61.5 40.5 L 67 34 L 67 14 Z"
                    fill={pal.shade}
                  />
                  <path d="M 27 38.5 L 73 38.5 L 72.5 43 L 27.5 43 Z" fill={pal.shade} opacity="0.85" />
                  <path d="M 21 31.5 L 79 31.5 L 79 34.5 L 21 34.5 Z" fill={pal.shade} opacity="0.55" />
                  {/* Subtle left tower highlight */}
                  <line
                    x1="33"
                    y1="44"
                    x2="30.5"
                    y2="71"
                    stroke={pal.highlight}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    opacity={skin === 'glass' ? 0.75 : isW ? 0.7 : 0.22}
                  />
                </g>
                <PlinthBase
                  left={18}
                  right={82}
                  clipId={plinthClipId}
                  fill={pal.fill}
                  shade={pal.shade}
                  highlight={pal.highlight}
                  stroke={pal.stroke}
                  detail={pal.detail}
                  strokeW={strokeW}
                  skin={skin}
                  isWhite={isW}
                />
              </g>
            );
          })()}

          {piece.type === 'n' && (() => {
            const knightBody =
              'M 32.5 75.5 C 34.5 65.5 42.5 57.5 50.5 50.2 C 52 48.8 51.8 46.2 49.5 44.8 C 44.2 49.8 38.5 52.2 33.8 52.2 C 32.2 55.8 30.2 58.2 27 58.2 C 21.8 58.2 17.2 55.2 17.2 50.2 C 17.2 47.2 18.8 44.5 21.2 41 C 25.5 34.8 29 28.2 31.8 24.5 C 33.2 22.5 35.2 21.2 36.8 20.2 C 37.8 15.8 39.4 11.8 41.2 11.2 C 43.2 10.8 45.8 15.2 49 19.2 C 64.5 21.2 76.2 31.8 78 48.2 C 79 58.5 76.8 67.5 73.2 75.5 Z';
            return (
              <g>
                <defs>
                  <clipPath id={bodyClipId}>
                    <path d={knightBody} />
                  </clipPath>
                </defs>
                {/* Clean solid fill */}
                <path d={knightBody} fill={pal.fill} stroke="none" />
                {/* Clipped Chess.com Neo shading matching reference b1 & b8 */}
                <g clipPath={`url(#${bodyClipId})`}>
                  {/* Sweeping right-side mane bevel */}
                  <path
                    d="M 51 18.5 C 62 23.5 68.5 35.5 69.2 50.2 C 69.8 60 67.2 68.5 63.2 76.5 L 82 76.5 L 82 17 Z"
                    fill={pal.shade}
                  />
                  {/* Subtle sculpted cheek & under-jaw bevel */}
                  <path
                    d="M 27 57.5 C 31 54.5 33 51 35 49.5 C 40 49.5 45.5 46.5 50 41.5 C 52 39 54 36 55.5 35 C 54.8 40 53.5 45.5 52.5 50 L 34 64 L 24 62 Z"
                    fill={pal.shade}
                    opacity="0.72"
                  />
                  {/* Soft left nose-bridge rim highlight */}
                  <path
                    d="M 22.5 44 C 25.8 38.2 29.8 31.2 33.5 26"
                    fill="none"
                    stroke={pal.highlight}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    opacity={skin === 'glass' ? 0.8 : isW ? 0.72 : 0.24}
                  />
                  {skin === 'classic' && (
                    <path
                      d="M 53 24 C 61 30 65.5 42 65 58"
                      fill="none"
                      stroke={pal.detail}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      opacity="0.55"
                    />
                  )}
                </g>
                {/* Crisp outer outline */}
                <path
                  d={knightBody}
                  fill="none"
                  stroke={pal.stroke}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Iconic Neo half-moon almond eye */}
                <path
                  d="M 36.2 31.8 C 37.4 27.6 41.6 26.8 44.4 29.2 C 44.0 31.4 41.2 32.4 36.2 31.8 Z"
                  fill={pal.stroke}
                />
                <PlinthBase
                  left={20}
                  right={80}
                  clipId={plinthClipId}
                  fill={pal.fill}
                  shade={pal.shade}
                  highlight={pal.highlight}
                  stroke={pal.stroke}
                  detail={pal.detail}
                  strokeW={strokeW}
                  skin={skin}
                  isWhite={isW}
                />
              </g>
            );
          })()}

          {piece.type === 'b' && (() => {
            const bishopBody =
              'M 36 75.5 C 28 65.5 26.2 52 28.6 40.5 C 31.2 30.2 37.8 23.8 44.2 20.6 C 41.8 17.8 42.4 11.2 48.5 9.4 C 54.6 7.8 58.4 14 55.2 19.6 C 50.6 26.8 46.8 38.2 46.2 52.5 L 54.8 52.5 C 54.8 41.5 56.4 32.5 60.4 25.8 C 69.5 33.2 74 44.2 72.5 56.8 C 71.4 64.8 68.5 70.5 64.5 75.5 Z';
            return (
              <g>
                <defs>
                  <clipPath id={bodyClipId}>
                    <path d={bishopBody} />
                  </clipPath>
                </defs>
                {/* Clean solid fill */}
                <path d={bishopBody} fill={pal.fill} stroke="none" />
                {/* Clipped Chess.com Neo shading matching reference c1 & c8 */}
                <g clipPath={`url(#${bodyClipId})`}>
                  {/* Right side of top finial ball */}
                  <path
                    d="M 51 8 L 60 8 L 60 22 L 50.5 22 C 53.5 18 54 12 51 8 Z"
                    fill={pal.shade}
                  />
                  {/* Right outer wing bevel */}
                  <path
                    d="M 62 25 C 67.5 36 68.5 49 65.5 60 C 63.8 66.5 61 72 58.5 76.5 L 77 76.5 L 77 24 Z"
                    fill={pal.shade}
                  />
                  {/* Subtle left mitre highlight */}
                  <path
                    d="M 33.5 58 C 31.2 48.5 33.5 37.5 39.5 29.5"
                    fill="none"
                    stroke={pal.highlight}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity={skin === 'glass' ? 0.8 : isW ? 0.72 : 0.24}
                  />
                </g>
                {/* Crisp outer + vertical slit contour */}
                <path
                  d={bishopBody}
                  fill="none"
                  stroke={pal.stroke}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <PlinthBase
                  left={21}
                  right={79}
                  clipId={plinthClipId}
                  fill={pal.fill}
                  shade={pal.shade}
                  highlight={pal.highlight}
                  stroke={pal.stroke}
                  detail={pal.detail}
                  strokeW={strokeW}
                  skin={skin}
                  isWhite={isW}
                />
              </g>
            );
          })()}

          {piece.type === 'q' && (() => {
            const crownPath =
              'M 29 75.5 C 24.5 61 18.8 47 13.5 35.5 L 18.8 33 L 30.5 50.5 Q 32.5 53 34 49.5 L 33.8 22.5 L 38.8 22.5 L 47.6 49 Q 50 53 52.4 49 L 61.2 22.5 L 66.2 22.5 L 66 49.5 Q 67.5 53 69.5 50.5 L 81.2 33 L 86.5 35.5 C 81.2 47 75.5 61 71 75.5 Z';
            const balls = (
              <>
                <circle cx="15.5" cy="33.5" r="6" />
                <circle cx="36" cy="20.5" r="6.3" />
                <circle cx="64" cy="20.5" r="6.3" />
                <circle cx="84.5" cy="33.5" r="6" />
              </>
            );
            return (
              <g>
                <defs>
                  <clipPath id={bodyClipId}>
                    <path d={crownPath} />
                    {balls}
                  </clipPath>
                </defs>
                {/* Pass 1: Seamless unified outer stroke around 4-ball Neo crown */}
                <g
                  fill={pal.stroke}
                  stroke={pal.stroke}
                  strokeWidth={outerStrokeW}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d={crownPath} />
                  {balls}
                </g>
                {/* Pass 2: Clean solid fill */}
                <g fill={pal.fill} stroke="none">
                  <path d={crownPath} />
                  {balls}
                </g>
                {/* Pass 3: Right-flank bevel shading */}
                <g clipPath={`url(#${bodyClipId})`}>
                  <path
                    d="M 65 13 C 67 27 67 46 64 59 C 68.5 59 75.5 44 83 27 L 93 27 L 93 77 L 58 77 C 61 63 63 45 63 13 Z"
                    fill={pal.shade}
                  />
                  {/* Soft left flare highlight */}
                  <path
                    d="M 21 46 L 28.5 67"
                    fill="none"
                    stroke={pal.highlight}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    opacity={skin === 'glass' ? 0.78 : isW ? 0.7 : 0.24}
                  />
                </g>
                <PlinthBase
                  left={20}
                  right={80}
                  clipId={plinthClipId}
                  fill={pal.fill}
                  shade={pal.shade}
                  highlight={pal.highlight}
                  stroke={pal.stroke}
                  detail={pal.detail}
                  strokeW={strokeW}
                  skin={skin}
                  isWhite={isW}
                />
              </g>
            );
          })()}

          {piece.type === 'k' && (() => {
            const lobesPath =
              'M 29 75.5 C 20 63.5 13.5 52 15 40.5 C 16.8 29.5 27.5 25.5 37.5 29.5 C 42.5 31.5 46.5 34.5 50 38.5 C 53.5 34.5 57.5 31.5 62.5 29.5 C 72.5 25.5 83.2 29.5 85 40.5 C 86.5 52 80 63.5 71 75.5 Z';
            const crossV = <rect x="45.8" y="10.5" width="8.4" height="27.5" rx="1.8" />;
            const crossH = <rect x="39" y="16.8" width="22" height="7.6" rx="1.8" />;
            return (
              <g>
                <defs>
                  <clipPath id={bodyClipId}>
                    {crossV}
                    {crossH}
                    <path d={lobesPath} />
                  </clipPath>
                </defs>
                {/* Pass 1: Seamless unified outer contour */}
                <g
                  fill={pal.stroke}
                  stroke={pal.stroke}
                  strokeWidth={outerStrokeW}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  {crossV}
                  {crossH}
                  <path d={lobesPath} />
                </g>
                {/* Pass 2: Clean solid fill */}
                <g fill={pal.fill} stroke="none">
                  {crossV}
                  {crossH}
                  <path d={lobesPath} />
                </g>
                {/* Pass 3: Right-side bevel shading on cross & right lobe */}
                <g clipPath={`url(#${bodyClipId})`}>
                  <path
                    d="M 51.2 9.5 L 63 9.5 L 63 26 L 54.5 26 L 54.5 36 L 51.2 36 Z"
                    fill={pal.shade}
                  />
                  <path
                    d="M 66.5 28 C 76 33 78 45 73.5 58 C 70.8 66 66 72 62 77 L 89 77 L 89 26 Z"
                    fill={pal.shade}
                  />
                  {/* Soft left lobe highlight */}
                  <path
                    d="M 21.8 47 C 20.8 38 25.8 33 33 32.8"
                    fill="none"
                    stroke={pal.highlight}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    opacity={skin === 'glass' ? 0.8 : isW ? 0.72 : 0.25}
                  />
                </g>
                {/* Clean center crown cleft */}
                <path
                  d="M 50 38.5 L 50 61.5"
                  fill="none"
                  stroke={pal.stroke}
                  strokeWidth={Math.max(2.8, strokeW * 0.88)}
                  strokeLinecap="round"
                />
                <PlinthBase
                  left={20}
                  right={80}
                  clipId={plinthClipId}
                  fill={pal.fill}
                  shade={pal.shade}
                  highlight={pal.highlight}
                  stroke={pal.stroke}
                  detail={pal.detail}
                  strokeW={strokeW}
                  skin={skin}
                  isWhite={isW}
                />
              </g>
            );
          })()}
        </svg>
      )}

      {/* Tier Corner Emblem Badge */}
      {piece.tier === 'buffed' && (
        <span
          className="pointer-events-none absolute right-[4%] bottom-[4%] flex h-[30%] w-[30%] items-center justify-center rounded-full bg-sky-500 text-[9px] font-extrabold text-slate-950 shadow-[0_0_6px_rgba(56,189,248,0.9)]"
          title="Buffed Tier"
        >
          ▲
        </span>
      )}
      {piece.tier === 'requiem' && (
        <span
          className="pointer-events-none absolute right-[3%] bottom-[3%] flex h-[32%] w-[32%] items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-purple-600 text-[9px] font-extrabold text-white shadow-[0_0_8px_rgba(245,158,11,0.9)]"
          title="Requiem Tier"
        >
          ✦
        </span>
      )}
    </div>
  );
};
