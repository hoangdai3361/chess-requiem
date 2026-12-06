import React from 'react';
import { ActiveZone, VfxOverlay } from '../engine/types';

interface OriginPoint {
  x: number; // 0..800 board SVG space
  y: number; // 0..800 board SVG space
}

// Dynamic curved crescent slash storm across Malevolent Shrine 5x5 zone during initial activation
// Synced to unleash right on "Fukuma Mizushi!" (2.45s) through the 3.90s temple bell strike
const SHRINE_CURVED_SLASHES: Array<{
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  outerWidth: number;
  coreWidth: number;
  delayMs: number;
}> = [
  { x1: 24, y1: 68, cx: 210, cy: 36, x2: 432, y2: 124, outerWidth: 15, coreWidth: 5.8, delayMs: 2520 },
  { x1: 462, y1: 58, cx: 404, cy: 224, x2: 266, y2: 378, outerWidth: 18, coreWidth: 7.2, delayMs: 2640 },
  { x1: 32, y1: 458, cx: 146, cy: 342, x2: 268, y2: 204, outerWidth: 17, coreWidth: 6.8, delayMs: 2760 },
  { x1: 472, y1: 382, cx: 294, cy: 276, x2: 64, y2: 148, outerWidth: 16, coreWidth: 6.0, delayMs: 2880 },
  { x1: 92, y1: 24, cx: 144, cy: 242, x2: 242, y2: 476, outerWidth: 15, coreWidth: 5.6, delayMs: 3000 },
  { x1: 422, y1: 148, cx: 454, cy: 294, x2: 342, y2: 468, outerWidth: 15, coreWidth: 5.5, delayMs: 3120 },
  { x1: 48, y1: 228, cx: 248, cy: 262, x2: 468, y2: 218, outerWidth: 14, coreWidth: 5.0, delayMs: 3260 },
  { x1: 386, y1: 34, cx: 212, cy: 234, x2: 48, y2: 392, outerWidth: 17, coreWidth: 6.6, delayMs: 3420 },
  { x1: 86, y1: 344, cx: 268, cy: 396, x2: 456, y2: 464, outerWidth: 15, coreWidth: 5.8, delayMs: 3600 },
  { x1: 458, y1: 112, cx: 274, cy: 246, x2: 52, y2: 454, outerWidth: 20, coreWidth: 8.2, delayMs: 3900 },
  { x1: 72, y1: 78, cx: 264, cy: 132, x2: 446, y2: 312, outerWidth: 16, coreWidth: 6.4, delayMs: 4060 },
];

// Relentless 25-point all-area Cleave & Dismantle slash storm covering every square of the 5x5 domain
// Continuously cycles across all 5 rows x 5 columns while Malevolent Shrine is active
const CONSTANT_DOMAIN_SLASHES: Array<{
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  w: number;
  durMs: number;
  delayMs: number;
}> = [
  // Row 0 (top 5 squares: y ~ 15..95)
  { x1: 14, y1: 78, cx: 58, cy: 42, x2: 118, y2: 18, w: 4.8, durMs: 1120, delayMs: -120 },
  { x1: 194, y1: 16, cx: 154, cy: 52, x2: 108, y2: 96, w: 4.4, durMs: 1280, delayMs: -640 },
  { x1: 204, y1: 84, cx: 256, cy: 48, x2: 314, y2: 22, w: 4.6, durMs: 1060, delayMs: -360 },
  { x1: 386, y1: 20, cx: 348, cy: 58, x2: 302, y2: 92, w: 4.5, durMs: 1340, delayMs: -880 },
  { x1: 396, y1: 76, cx: 444, cy: 40, x2: 490, y2: 16, w: 5.0, durMs: 1180, delayMs: -490 },
  // Row 1 (upper-mid 5 squares: y ~ 105..195)
  { x1: 96, y1: 112, cx: 52, cy: 148, x2: 14, y2: 190, w: 4.6, durMs: 1240, delayMs: -760 },
  { x1: 108, y1: 184, cx: 158, cy: 142, x2: 212, y2: 112, w: 5.0, durMs: 1080, delayMs: -240 },
  { x1: 294, y1: 114, cx: 248, cy: 152, x2: 198, y2: 196, w: 4.2, durMs: 1320, delayMs: -980 },
  { x1: 306, y1: 186, cx: 356, cy: 146, x2: 408, y2: 108, w: 5.2, durMs: 1140, delayMs: -560 },
  { x1: 486, y1: 120, cx: 446, cy: 158, x2: 394, y2: 194, w: 4.8, durMs: 1220, delayMs: -80 },
  // Row 2 (center row 5 squares: y ~ 205..295)
  { x1: 16, y1: 274, cx: 64, cy: 238, x2: 116, y2: 210, w: 5.0, durMs: 1160, delayMs: -420 },
  { x1: 198, y1: 214, cx: 150, cy: 256, x2: 104, y2: 292, w: 4.8, durMs: 1260, delayMs: -860 },
  { x1: 208, y1: 292, cx: 254, cy: 246, x2: 304, y2: 210, w: 4.4, durMs: 1380, delayMs: -180 },
  { x1: 392, y1: 212, cx: 350, cy: 254, x2: 304, y2: 296, w: 5.0, durMs: 1100, delayMs: -700 },
  { x1: 398, y1: 282, cx: 448, cy: 244, x2: 492, y2: 212, w: 4.6, durMs: 1300, delayMs: -310 },
  // Row 3 (lower-mid 5 squares: y ~ 305..395)
  { x1: 102, y1: 314, cx: 56, cy: 352, x2: 14, y2: 392, w: 4.8, durMs: 1200, delayMs: -920 },
  { x1: 112, y1: 386, cx: 162, cy: 344, x2: 210, y2: 310, w: 5.2, durMs: 1040, delayMs: -520 },
  { x1: 298, y1: 312, cx: 252, cy: 354, x2: 204, y2: 392, w: 4.5, durMs: 1280, delayMs: -150 },
  { x1: 310, y1: 388, cx: 358, cy: 348, x2: 408, y2: 312, w: 4.8, durMs: 1160, delayMs: -620 },
  { x1: 486, y1: 316, cx: 444, cy: 356, x2: 396, y2: 394, w: 5.0, durMs: 1240, delayMs: -1020 },
  // Row 4 (bottom 5 squares: y ~ 405..488)
  { x1: 18, y1: 476, cx: 64, cy: 440, x2: 114, y2: 408, w: 4.8, durMs: 1140, delayMs: -280 },
  { x1: 196, y1: 412, cx: 152, cy: 450, x2: 106, y2: 486, w: 4.6, durMs: 1320, delayMs: -740 },
  { x1: 210, y1: 482, cx: 256, cy: 444, x2: 304, y2: 410, w: 4.4, durMs: 1180, delayMs: -440 },
  { x1: 394, y1: 412, cx: 350, cy: 452, x2: 306, y2: 486, w: 4.8, durMs: 1260, delayMs: -60 },
  { x1: 402, y1: 478, cx: 448, cy: 440, x2: 488, y2: 408, w: 5.0, durMs: 1100, delayMs: -820 },
  // Continuous cross-domain sweeping curved crescent slashes (visible across Turn 1, Turn 2 & Turn 3)
  { x1: 24, y1: 68, cx: 210, cy: 36, x2: 432, y2: 124, w: 10.5, durMs: 1280, delayMs: -140 },
  { x1: 462, y1: 58, cx: 404, cy: 224, x2: 266, y2: 378, w: 11.5, durMs: 1360, delayMs: -520 },
  { x1: 32, y1: 458, cx: 146, cy: 342, x2: 268, y2: 204, w: 11.0, durMs: 1220, delayMs: -890 },
  { x1: 472, y1: 382, cx: 294, cy: 276, x2: 64, y2: 148, w: 10.8, durMs: 1420, delayMs: -310 },
  { x1: 92, y1: 24, cx: 144, cy: 242, x2: 242, y2: 476, w: 10.2, durMs: 1300, delayMs: -710 },
  { x1: 458, y1: 112, cx: 274, cy: 246, x2: 52, y2: 454, w: 12.2, durMs: 1380, delayMs: -1040 },
];

// Rapid-fire sweeping curved crescent slash storm triggered on Turn 2 and Turn 3 moves
// inside/with Malevolent Shrine (immediate 0ms..420ms stagger instead of 2520ms activation chant delay)
const SHRINE_TURN_CURVED_SLASHES: Array<{
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  outerWidth: number;
  coreWidth: number;
  delayMs: number;
}> = [
  { x1: 24, y1: 68, cx: 210, cy: 36, x2: 432, y2: 124, outerWidth: 15, coreWidth: 5.8, delayMs: 0 },
  { x1: 462, y1: 58, cx: 404, cy: 224, x2: 266, y2: 378, outerWidth: 18, coreWidth: 7.2, delayMs: 42 },
  { x1: 32, y1: 458, cx: 146, cy: 342, x2: 268, y2: 204, outerWidth: 17, coreWidth: 6.8, delayMs: 84 },
  { x1: 472, y1: 382, cx: 294, cy: 276, x2: 64, y2: 148, outerWidth: 16, coreWidth: 6.0, delayMs: 126 },
  { x1: 92, y1: 24, cx: 144, cy: 242, x2: 242, y2: 476, outerWidth: 15, coreWidth: 5.6, delayMs: 168 },
  { x1: 422, y1: 148, cx: 454, cy: 294, x2: 342, y2: 468, outerWidth: 15, coreWidth: 5.5, delayMs: 210 },
  { x1: 48, y1: 228, cx: 248, cy: 262, x2: 468, y2: 218, outerWidth: 14, coreWidth: 5.0, delayMs: 252 },
  { x1: 386, y1: 34, cx: 212, cy: 234, x2: 48, y2: 392, outerWidth: 17, coreWidth: 6.6, delayMs: 294 },
  { x1: 86, y1: 344, cx: 268, cy: 396, x2: 456, y2: 464, outerWidth: 15, coreWidth: 5.8, delayMs: 336 },
  { x1: 458, y1: 112, cx: 274, cy: 246, x2: 52, y2: 454, outerWidth: 20, coreWidth: 8.2, delayMs: 378 },
  { x1: 72, y1: 78, cx: 264, cy: 132, x2: 446, y2: 312, outerWidth: 16, coreWidth: 6.4, delayMs: 420 },
];

const SHRINE_EMBERS: Array<{ left: string; bottom: string; delay: string; dur: string; size: number }> = [
  { left: '8%', bottom: '6%', delay: '0ms', dur: '2.1s', size: 4 },
  { left: '16%', bottom: '20%', delay: '420ms', dur: '2.5s', size: 3.5 },
  { left: '26%', bottom: '12%', delay: '180ms', dur: '1.9s', size: 4.5 },
  { left: '37%', bottom: '24%', delay: '740ms', dur: '2.3s', size: 3 },
  { left: '64%', bottom: '18%', delay: '310ms', dur: '2.0s', size: 4 },
  { left: '75%', bottom: '10%', delay: '560ms', dur: '2.4s', size: 3.5 },
  { left: '84%', bottom: '22%', delay: '150ms', dur: '2.2s', size: 4.5 },
  { left: '92%', bottom: '14%', delay: '880ms', dur: '2.1s', size: 3.5 },
];

/**
 * Helper: builds a sweeping curved anime crescent slash ribbon (pointed tips, thick curved belly).
 */
function buildCurvedCrescentPath(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  halfWidth: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * halfWidth;
  const ny = (dx / len) * halfWidth;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(cx + nx).toFixed(1)} ${(cy + ny).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} Q ${(cx - nx).toFixed(1)} ${(cy - ny).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
}

/**
 * 6 distinct hand-drawn cel animation frames for Sukuna's raging black-and-crimson cursed flame aura.
 * Each frame advances the rising flame crests, side tongues, and pinching embers sequentially (0 -> 5 -> 0).
 */
const SUKUNA_AURA_FRAMES: Array<{
  outer: string;
  inner: string;
  licks: string;
  sparks: Array<[number, number, number]>;
}> = [
  // Frame 0: Central spire surges up-right, left tongue building low
  {
    outer:
      'M 80 8 C 86 28, 72 42, 92 50 C 108 38, 114 56, 102 74 C 122 68, 130 92, 116 114 C 126 128, 118 156, 98 166 C 84 174, 66 174, 52 166 C 32 156, 24 128, 34 112 C 20 92, 28 68, 48 76 C 38 56, 46 38, 62 50 C 56 32, 66 18, 80 8 Z',
    inner:
      'M 78 22 C 82 38, 72 50, 88 58 C 100 48, 105 64, 96 80 C 112 76, 118 96, 107 115 C 114 128, 108 150, 92 158 C 80 165, 70 165, 58 158 C 42 150, 36 128, 43 114 C 32 96, 38 76, 54 82 C 46 64, 53 48, 66 58 C 62 42, 69 30, 78 22 Z',
    licks: 'M 42 114 C 34 94, 44 82, 52 94 M 106 112 C 114 94, 104 80, 96 92 M 76 34 C 81 48, 73 58, 78 70',
    sparks: [
      [88, 14, 2.8],
      [30, 62, 2.2],
      [124, 72, 2.5],
      [24, 128, 2.0],
    ],
  },
  // Frame 1: Spire whips higher & tilts left, right flank tongue flares outward
  {
    outer:
      'M 70 4 C 82 22, 84 36, 98 42 C 116 32, 122 54, 108 72 C 128 74, 134 98, 118 118 C 124 134, 116 158, 96 166 C 82 174, 68 174, 54 166 C 34 158, 24 132, 32 114 C 18 96, 24 70, 44 72 C 34 50, 42 30, 58 44 C 52 26, 60 14, 70 4 Z',
    inner:
      'M 71 18 C 80 34, 80 46, 93 52 C 106 44, 110 62, 100 78 C 116 80, 121 100, 108 118 C 112 132, 106 152, 90 158 C 79 164, 71 164, 60 158 C 44 152, 36 130, 42 115 C 30 98, 35 78, 52 80 C 44 60, 50 44, 63 54 C 58 38, 64 26, 71 18 Z',
    licks: 'M 40 106 C 32 88, 42 74, 52 86 M 110 106 C 120 88, 110 74, 98 86 M 72 28 C 78 44, 68 54, 73 66',
    sparks: [
      [82, 8, 2.4],
      [28, 50, 2.5],
      [126, 60, 2.2],
      [126, 122, 2.3],
    ],
  },
  // Frame 2: Twin crest split — left horn climbs while right spire whips up
  {
    outer:
      'M 64 12 C 74 26, 76 38, 86 30 C 94 14, 104 20, 100 44 C 118 42, 126 62, 112 80 C 130 82, 132 106, 116 122 C 122 138, 114 158, 96 167 C 82 174, 68 174, 54 167 C 34 158, 26 134, 34 116 C 18 98, 24 72, 42 66 C 32 46, 44 26, 64 12 Z',
    inner:
      'M 66 26 C 74 38, 76 48, 86 42 C 92 28, 98 34, 95 54 C 108 52, 114 68, 104 84 C 118 88, 120 108, 107 122 C 112 134, 105 152, 90 159 C 80 165, 70 165, 60 159 C 44 152, 38 132, 44 116 C 32 100, 36 80, 50 74 C 42 58, 52 40, 66 26 Z',
    licks: 'M 44 98 C 36 78, 46 66, 56 80 M 106 98 C 116 80, 108 68, 96 80 M 84 48 C 88 60, 80 70, 84 82',
    sparks: [
      [58, 8, 2.6],
      [106, 14, 2.3],
      [22, 68, 2.1],
      [130, 88, 2.5],
    ],
  },
  // Frame 3: Right spire peaks sharply, left shoulder tongue leaps upward
  {
    outer:
      'M 86 5 C 94 24, 86 40, 104 46 C 120 40, 126 62, 114 82 C 128 92, 130 114, 114 128 C 120 144, 112 160, 94 167 C 82 174, 68 174, 56 167 C 36 160, 26 138, 34 118 C 16 104, 20 76, 38 64 C 28 42, 42 22, 58 38 C 60 20, 74 14, 86 5 Z',
    inner:
      'M 84 20 C 90 36, 84 48, 98 54 C 110 50, 115 68, 105 86 C 116 94, 118 112, 105 126 C 110 138, 104 153, 89 159 C 79 165, 71 165, 61 159 C 46 153, 38 134, 44 118 C 30 104, 32 82, 47 72 C 39 54, 49 38, 62 49 C 64 34, 75 28, 84 20 Z',
    licks: 'M 38 110 C 28 92, 38 76, 49 88 M 108 114 C 118 96, 110 82, 99 94 M 80 34 C 86 48, 76 60, 80 72',
    sparks: [
      [94, 10, 2.7],
      [42, 18, 2.2],
      [126, 52, 2.4],
      [20, 106, 2.2],
    ],
  },
  // Frame 4: Center-left wave curls sharply like a dark scythe flame
  {
    outer:
      'M 66 4 C 78 18, 74 36, 92 38 C 110 26, 120 48, 108 68 C 128 66, 134 90, 120 112 C 126 128, 118 154, 98 166 C 84 174, 66 174, 52 166 C 32 154, 24 128, 32 110 C 16 90, 24 64, 44 68 C 36 46, 48 26, 66 4 Z',
    inner:
      'M 68 18 C 77 32, 74 46, 89 48 C 103 38, 110 56, 100 74 C 116 74, 122 94, 110 112 C 115 126, 108 148, 92 158 C 80 164, 70 164, 58 158 C 42 148, 36 126, 42 110 C 30 92, 36 74, 52 76 C 45 58, 54 40, 68 18 Z',
    licks: 'M 42 104 C 34 86, 44 72, 54 84 M 108 102 C 118 84, 108 70, 98 84 M 69 30 C 74 46, 66 56, 72 68',
    sparks: [
      [62, 10, 2.5],
      [114, 24, 2.4],
      [24, 78, 2.2],
      [130, 116, 2.1],
    ],
  },
  // Frame 5: Rising secondary wisps pinch upward to bridge smoothly back into Frame 0
  {
    outer:
      'M 76 7 C 88 22, 80 38, 96 46 C 112 34, 120 52, 106 72 C 126 70, 132 94, 118 114 C 126 130, 118 156, 98 166 C 84 174, 66 174, 52 166 C 32 156, 24 130, 32 114 C 18 94, 26 68, 46 74 C 36 52, 46 32, 62 46 C 60 28, 68 16, 76 7 Z',
    inner:
      'M 76 20 C 85 34, 78 48, 92 55 C 104 45, 110 62, 99 78 C 114 78, 120 98, 108 115 C 114 128, 108 150, 92 158 C 80 165, 70 165, 58 158 C 42 150, 36 128, 42 115 C 30 98, 36 76, 52 80 C 44 62, 52 44, 66 55 C 64 40, 70 28, 76 20 Z',
    licks: 'M 40 112 C 32 92, 42 78, 52 90 M 108 110 C 118 92, 108 78, 96 90 M 76 32 C 80 46, 72 56, 77 68',
    sparks: [
      [78, 3, 2.5],
      [34, 42, 2.3],
      [122, 44, 2.4],
      [124, 134, 2.0],
    ],
  },
];

/**
 * 6-Frame Cel-Animated Black-and-Crimson Cursed Flame Aura rendered directly behind Sukuna's chess piece.
 * Loops smoothly across 6 hand-drawn flame silhouettes at ~11fps (classic anime fire cadence).
 */
const SukunaCursedFlameAuraSvg: React.FC<{ className?: string; idPrefix: string }> = ({
  className,
  idPrefix,
}) => (
  <svg viewBox="0 0 150 180" className={className} aria-hidden="true">
    <defs>
      <radialGradient id={`${idPrefix}-halo`} cx="50%" cy="60%" r="54%">
        <stop offset="0%" stopColor="#ff2e2e" stopOpacity="0.92" />
        <stop offset="48%" stopColor="#dc2626" stopOpacity="0.62" />
        <stop offset="80%" stopColor="#7f1d1d" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${idPrefix}-rim`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ff3b3b" />
        <stop offset="44%" stopColor="#dc2626" />
        <stop offset="100%" stopColor="#881313" />
      </linearGradient>
      <filter id={`${idPrefix}-glow`} x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="0" dy="0" stdDeviation="6.5" floodColor="#ef4444" floodOpacity="0.95" />
      </filter>
    </defs>

    {/* Ambient crimson heat halo behind all 6 frames */}
    <ellipse cx="75" cy="108" rx="64" ry="66" fill={`url(#${idPrefix}-halo)`} />

    {/* 6 discrete hand-drawn flame frames stepping sequentially 0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 0 */}
    {SUKUNA_AURA_FRAMES.map((frame, idx) => {
      const delayMs = idx === 0 ? 0 : -(540 - idx * 90);
      return (
        <g
          key={idx}
          className="animate-ms-aura-frame"
          style={{ animationDelay: `${delayMs}ms` }}
          filter={`url(#${idPrefix}-glow)`}
        >
          {/* Vivid crimson outer flame silhouette */}
          <path
            d={frame.outer}
            fill={`url(#${idPrefix}-rim)`}
            stroke="#ff5c5c"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Deep pitch-black inner cursed flame core */}
          <path d={frame.inner} fill="#070305" />
          {/* Sharp inner crimson fire licks */}
          <path
            d={frame.licks}
            fill="none"
            stroke="#ef4444"
            strokeWidth="2.3"
            strokeLinecap="round"
            opacity="0.9"
          />
          {/* Rising detached sparks advancing each frame */}
          {frame.sparks.map(([sx, sy, sr], sIdx) => (
            <circle
              key={sIdx}
              cx={sx}
              cy={sy}
              r={sr}
              fill={sIdx % 2 === 0 ? '#ff5252' : '#fb923c'}
            />
          ))}
        </g>
      );
    })}
  </svg>
);

/**
 * Sleek High-Contrast Malevolent Shrine (伏魔御廚子) Silhouette Backdrop SVG (viewBox 0 0 500 500)
 * Matching the clean dark-anime design:
 * - Sweeping obsidian-black Japanese pagoda roof rimmed in glowing coral-red linework
 * - 4 clean black temple columns with capitals & bases resting on a wide dark stepped foundation
 * - Blazing glowing crimson sanctuary doorway with shadowy standing silhouette inside
 * - Clean central stone altar stairs & angled grey-rimmed handrails
 * - Billowing crimson-red mist clouds & glowing flame embers drifting along the bottom flanks
 */
const MalevolentShrineBackdropSvg: React.FC<{ className?: string; idPrefix: string }> = ({
  className,
  idPrefix,
}) => (
  <svg
    viewBox="0 0 500 500"
    preserveAspectRatio="none"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id={`${idPrefix}-mist-left`} cx="18%" cy="84%" r="36%">
        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.62" />
        <stop offset="48%" stopColor="#991b1b" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#090305" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${idPrefix}-mist-right`} cx="82%" cy="84%" r="36%">
        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.62" />
        <stop offset="48%" stopColor="#991b1b" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#090305" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${idPrefix}-portal-bloom`} cx="50%" cy="86%" r="24%">
        <stop offset="0%" stopColor="#ff5c5c" stopOpacity="0.88" />
        <stop offset="42%" stopColor="#dc2626" stopOpacity="0.54" />
        <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${idPrefix}-door`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ff6b6b" />
        <stop offset="35%" stopColor="#ef4444" />
        <stop offset="82%" stopColor="#b91c1c" />
        <stop offset="100%" stopColor="#7f1d1d" />
      </linearGradient>
      <filter id={`${idPrefix}-red-glow`} x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#ef4444" floodOpacity="0.82" />
      </filter>
    </defs>

    {/* Crimson mist atmosphere glowing behind the lower half of the temple */}
    <rect x="0" y="250" width="500" height="250" fill={`url(#${idPrefix}-mist-left)`} />
    <rect x="0" y="250" width="500" height="250" fill={`url(#${idPrefix}-mist-right)`} />

    {/* Soft billowing dark-smoke & crimson-mist clouds flanking the shrine base */}
    <g opacity="0.52">
      <ellipse cx="52" cy="442" rx="72" ry="38" fill="#dc2626" />
      <ellipse cx="96" cy="466" rx="68" ry="30" fill="#ef4444" />
      <ellipse cx="448" cy="442" rx="72" ry="38" fill="#dc2626" />
      <ellipse cx="404" cy="466" rx="68" ry="30" fill="#ef4444" />
      <ellipse cx="32" cy="402" rx="48" ry="26" fill="#090406" opacity="0.65" />
      <ellipse cx="468" cy="404" rx="48" ry="26" fill="#090406" opacity="0.65" />
    </g>

    {/* ===== SHRINE SANCTUARY WALLS, 4 SLEEK COLUMNS & STEPPED FOUNDATION ===== */}
    <g>
      {/* Solid dark inner temple body behind doorway */}
      <rect x="136" y="346" width="228" height="128" fill="#070406" />

      {/* Outer left & right pillars with capitals & bases */}
      <g fill="#070406" stroke="#c53030" strokeWidth="1.6" strokeLinejoin="round">
        {/* Left outer column */}
        <rect x="74" y="352" width="32" height="10" rx="1" />
        <rect x="80" y="362" width="20" height="100" />
        <rect x="72" y="460" width="36" height="12" rx="1" />
        {/* Right outer column */}
        <rect x="394" y="352" width="32" height="10" rx="1" />
        <rect x="400" y="362" width="20" height="100" />
        <rect x="392" y="460" width="36" height="12" rx="1" />
        {/* Left inner column */}
        <rect x="128" y="352" width="28" height="10" rx="1" />
        <rect x="133" y="362" width="18" height="100" />
        <rect x="126" y="460" width="32" height="12" rx="1" />
        {/* Right inner column */}
        <rect x="344" y="352" width="28" height="10" rx="1" />
        <rect x="349" y="362" width="18" height="100" />
        <rect x="342" y="460" width="32" height="12" rx="1" />
      </g>

      {/* Wide obsidian-black stepped temple foundation flush with bottom border */}
      <path
        d="M 60 470 L 440 470 L 440 500 L 60 500 Z"
        fill="#070406"
        stroke="#991b1b"
        strokeWidth="1.4"
      />
    </g>

    {/* ===== BLAZING GLOWING CRIMSON SANCTUARY DOORWAY & SHADOW SILHOUETTE ===== */}
    <g className="animate-ms-portal-pulse">
      {/* Radiant portal bloom spilling onto steps & mist */}
      <ellipse cx="250" cy="436" rx="112" ry="62" fill={`url(#${idPrefix}-portal-bloom)`} />
      {/* Glowing crimson rectangular sanctuary threshold */}
      <rect
        x="222"
        y="404"
        width="56"
        height="72"
        rx="2"
        fill={`url(#${idPrefix}-door)`}
        stroke="#ff8585"
        strokeWidth="1.6"
      />
      {/* Tall mysterious dark silhouette figure standing inside the crimson doorway */}
      <path
        d="M 250 412
           C 256 412, 258 422, 259 436
           L 262 476
           L 238 476
           L 241 436
           C 242 422, 244 412, 250 412 Z"
        fill="#090204"
        opacity="0.92"
      />
    </g>

    {/* Soft crimson smoke wisps curling across the bottom of the doorway */}
    <g opacity="0.46">
      <ellipse cx="212" cy="462" rx="34" ry="15" fill="#ef4444" />
      <ellipse cx="288" cy="462" rx="34" ry="15" fill="#ef4444" />
      <ellipse cx="250" cy="472" rx="52" ry="13" fill="#dc2626" />
    </g>

    {/* ===== SYMMETRICAL CENTRAL STONE ALTAR STAIRS & GREY-RIMMED HANDRAILS ===== */}
    <g>
      <path d="M 180 468 L 320 468 L 346 500 L 154 500 Z" fill="#0d0709" />
      {/* Clean horizontal stair treads */}
      {[474, 483, 492].map((sy, idx) => (
        <g key={idx}>
          <line
            x1={180 - idx * 7}
            y1={sy}
            x2={320 + idx * 7}
            y2={sy}
            stroke="#9ca3af"
            strokeWidth="2.4"
            opacity="0.72"
          />
          <line
            x1={180 - idx * 7}
            y1={sy + 2.6}
            x2={320 + idx * 7}
            y2={sy + 2.6}
            stroke="#050204"
            strokeWidth="2"
          />
        </g>
      ))}
      {/* Angled left & right stone stair balustrades */}
      <path
        d="M 176 462 L 188 462 L 166 500 L 146 500 Z"
        fill="#161114"
        stroke="#9ca3af"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.88"
      />
      <path
        d="M 312 462 L 324 462 L 354 500 L 334 500 Z"
        fill="#161114"
        stroke="#9ca3af"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.88"
      />
    </g>

    {/* ===== SLEEK OBSIDIAN PAGODA ROOF RIMMED IN GLOWING CRIMSON-CORAL ===== */}
    <g filter={`url(#${idPrefix}-red-glow)`}>
      {/* Upper curved Japanese roof canopy silhouette */}
      <path
        d="M 164 294
           Q 158 274 172 272
           Q 184 274 184 288
           Q 250 296 316 288
           Q 316 274 328 272
           Q 342 274 336 294
           Q 384 324 440 326
           Q 462 326 472 314
           Q 466 340 434 352
           L 66 352
           Q 34 340 28 314
           Q 38 326 60 326
           Q 116 324 164 294 Z"
        fill="#070406"
        stroke="#ff4b50"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Sleek horizontal secondary under-eave rimmed in luminous crimson */}
      <path
        d="M 56 350 L 444 350 L 424 366 L 76 366 Z"
        fill="#080406"
        stroke="#ff4b50"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Crisp curved inner roof-line highlight echoing the upturned eaves */}
      <path
        d="M 42 328 Q 108 332 174 300 Q 250 308 326 300 Q 392 332 458 328"
        fill="none"
        stroke="#ef4444"
        strokeWidth="1.35"
        opacity="0.62"
      />
    </g>

    {/* Floating glowing flame wisps in the bottom-left and bottom-right mist */}
    <g fill="#ff5c5c" opacity="0.9">
      <path d="M 38 416 Q 44 402 42 392 Q 50 404 45 416 Z" />
      <path d="M 118 424 Q 123 414 122 406 Q 128 414 124 424 Z" />
      <path d="M 432 418 Q 438 402 436 390 Q 445 404 440 418 Z" />
      <path d="M 464 434 Q 469 422 468 414 Q 474 424 470 434 Z" />
    </g>
  </svg>
);

/**
 * Constant relentless all-area Cleave & Dismantle slashing storm covering every square
 * of the 5x5 Malevolent Shrine domain for its entire active duration (Turn 1, Turn 2 & Turn 3).
 */
const MalevolentShrineConstantSlashesSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 500 500"
    className={className}
    style={{ filter: 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.92))' }}
    aria-hidden="true"
  >
    {CONSTANT_DOMAIN_SLASHES.map((s, idx) => (
      <g
        key={idx}
        className="animate-ms-domain-slash-loop"
        style={{
          animationDuration: `${s.durMs}ms`,
          animationDelay: `${s.delayMs}ms`,
          transformOrigin: `${s.cx}px ${s.cy}px`,
        }}
      >
        {/* Dark crimson backing blade */}
        <path
          d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.w * 1.15)}
          fill="#090306"
          opacity="0.78"
        />
        {/* Glowing crimson Cleave trail */}
        <path
          d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.w * 0.74)}
          fill="#ef4444"
          opacity="0.96"
        />
        {/* Razor-sharp white-hot cutting core */}
        <path
          d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.w * 0.32)}
          fill="#ffffff"
        />
      </g>
    ))}
  </svg>
);

export const UV_STAGE1_START_MS = 5800;
export const UV_UNIFIED_FADEOUT_MS = 650;

const UV_STAGE2_ASSET_URL = encodeURI(
  '/assets/aistudio/37ef17a8-5538-45f3-a0b5-dd22bafd4376 (1).png'
);
const UV_STAGE2_FALLBACK_URL = '/assets/aistudio/4439a82a-3e4f-4044-9c8f-72cd06bc22b7.jpg';
const UV_STAGE3_ASSET_URL = '/assets/aistudio/976b2dc1-bf80-4b70-9552-ba1c827c9bbd.jpg';

/**
 * Unified Unlimited Void Domain Layer rendered strictly ABOVE the board skin (`z-10`)
 * and strictly BELOW chess pieces (`PieceLayer` at `z-30`).
 *
 * Choreography (synced after Gojo's 5.8s voiceline in `gojo_domain_a25871c4.mp4`),
 * locked to Gojo's position at activation so the domain remains stationary as he moves:
 * - Voiceline (0.0s–5.8s): Subtle Six-Eyes aura pulsing beneath Gojo (no darkness or stun yet).
 * - Stage 1 (5.8s–6.0s, 0.2s): Pitch-black darkness expands smoothly outward from Gojo's spot
 *   to exact board-corner coverage. Stun ripples fire only after Stage 1 initiates (5.85s+).
 * - Stage 2 & Stage 3 (6.0s–6.2s, 0.2s pop-out -> very slow zoom-out, simultaneous):
 *   `37ef17a8... (1).png` transparent white ink splash layered ABOVE `976b2dc1...jpg`,
 *   both centered at Gojo's activation square.
 * - After 3 turns complete: the single root container fades out (`650ms ease-out`), so every effect
 *   fades out simultaneously at the exact same speed with zero delay between layers.
 */
export const UnlimitedVoidDomainLayer: React.FC<{
  origin: OriginPoint;
  stunnedSquares: Array<{ row: number; col: number }>;
  flipped: boolean;
  skipIntro?: boolean;
  fadingOut?: boolean;
}> = ({ origin, stunnedSquares, flipped, skipIntro = false, fadingOut = false }) => {
  const originLeftPct = (origin.x / 800) * 100;
  const originTopPct = (origin.y / 800) * 100;

  // Exact circle diameter from Gojo's activation spot to the farthest corner of the 100%x100% board
  // so scale(0 -> 1) visibly expands across the entire board over the full 200ms duration.
  const maxDxPct = Math.max(originLeftPct, 100 - originLeftPct);
  const maxDyPct = Math.max(originTopPct, 100 - originTopPct);
  const stage1CoverDiameterPct = Math.hypot(maxDxPct, maxDyPct) * 2 * 1.06;

  return (
    <div
      data-testid="unlimited-void-domain-layer"
      className={`pointer-events-none absolute inset-0 z-10 overflow-hidden isolate ${
        fadingOut ? 'animate-uv-unified-fadeout' : ''
      }`}
    >
      {/* Pre-Stage-1 Voiceline Aura (0.0s–5.8s): Subtle Six-Eyes pulse strictly beneath Gojo */}
      {!skipIntro && (
        <div
          data-testid="uv-chant-aura"
          className="animate-uv-chant-aura absolute z-[1] rounded-full"
          style={{
            left: `${originLeftPct}%`,
            top: `${originTopPct}%`,
            width: '32%',
            height: '32%',
            background:
              'radial-gradient(circle, rgba(224,242,254,0.85) 0%, rgba(56,189,248,0.62) 38%, rgba(99,102,241,0.28) 68%, rgba(2,6,23,0) 100%)',
            boxShadow: '0 0 28px rgba(56, 189, 248, 0.8)',
          }}
        />
      )}

      {/* STAGE 1 (z-[1]): Pitch-black darkness expanding smoothly outward from Gojo's activation spot in 0.2s */}
      <div
        data-testid="uv-stage1-darkness"
        className={`absolute z-[1] rounded-full ${
          skipIntro ? '' : 'animate-uv-stage1-darkness'
        }`}
        style={{
          left: `${originLeftPct}%`,
          top: `${originTopPct}%`,
          width: `${stage1CoverDiameterPct}%`,
          height: `${stage1CoverDiameterPct}%`,
          background:
            'radial-gradient(circle, #000000 0%, #000000 94%, rgba(0,0,0,0) 100%)',
          transform: skipIntro ? 'translate(-50%, -50%) scale(1)' : undefined,
          willChange: 'transform, opacity',
        }}
      />

      {/* STAGE 3 (z-[2] — STRICTLY UNDER Stage 2): 976b2dc1...jpg, simultaneous with Stage 2,
          0.2s pop-out from board center to full size, then very slow zoom-out */}
      <div
        data-testid="uv-stage3-anchor"
        className="absolute z-[2]"
        style={{
          left: '50%',
          top: '50%',
          height: '84%',
          aspectRatio: '2724 / 1536',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          data-testid="uv-stage3-pop"
          className={`h-full w-full ${skipIntro ? '' : 'animate-uv-stage3-pop'}`}
        >
          <div
            data-testid="uv-stage3-zoom"
            className={`h-full w-full ${skipIntro ? '' : 'animate-uv-stage3-zoom'}`}
          >
            <img
              src={UV_STAGE3_ASSET_URL}
              alt=""
              draggable={false}
              className="h-full w-full object-cover select-none"
              style={{
                opacity: 0.7,
                filter: 'brightness(0.86) contrast(1.3) saturate(1.3)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 74% 74% at 50% 50%, #000000 62%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse 74% 74% at 50% 50%, #000000 62%, transparent 100%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* STAGE 2 (z-[3] — LAYERED ABOVE Stage 3): 37ef17a8... (1).png transparent white ink splash,
          starts right after Stage 1, 0.2s pop-out from board center, then very slow zoom-out */}
      <div
        data-testid="uv-stage2-anchor"
        className="absolute z-[3]"
        style={{
          left: '50%',
          top: '50%',
          height: '73%',
          aspectRatio: '2032 / 1134',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          data-testid="uv-stage2-pop"
          className={`h-full w-full ${skipIntro ? '' : 'animate-uv-stage2-pop'}`}
        >
          <div
            data-testid="uv-stage2-zoom"
            className={`h-full w-full ${skipIntro ? '' : 'animate-uv-stage2-zoom'}`}
          >
            <img
              src={UV_STAGE2_ASSET_URL}
              alt=""
              draggable={false}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = UV_STAGE2_FALLBACK_URL;
              }}
              className="h-full w-full object-contain select-none"
            />
          </div>
        </div>
      </div>

      {/* Post-Stage-1 Under-Piece Stun Ripples (z-[4], strictly below PieceLayer's z-30):
          Only fires AFTER Stage 1 has initiated (5850ms+), never during Gojo's voiceline */}
      {!skipIntro &&
        stunnedSquares.map((sq, i) => {
          const dR = flipped ? 7 - sq.row : sq.row;
          const dC = flipped ? 7 - sq.col : sq.col;
          return (
            <div
              key={`uv-stun-${sq.row}-${sq.col}-${i}`}
              data-testid="uv-stun-burst"
              className="animate-uv-stun-burst absolute z-[4] rounded-sm"
              style={{
                left: `${dC * 12.5}%`,
                top: `${dR * 12.5}%`,
                width: '12.5%',
                height: '12.5%',
                background:
                  'radial-gradient(circle, rgba(224,242,254,0.82) 0%, rgba(56,189,248,0.46) 55%, rgba(99,102,241,0) 100%)',
                animationDelay: `${UV_STAGE1_START_MS + 50 + (i % 6) * 55}ms`,
                opacity: 0,
              }}
            />
          );
        })}
    </div>
  );
};

export const MS_ERUPTION_START_MS = 2450;
export const MS_UNIFIED_FADEOUT_MS = 650;

/**
 * Persistent Malevolent Shrine 5x5 Domain Layer (z-10: ABOVE board skin, strictly BELOW pieces):
 * - Subtle dark vignette dimming the outer board so the 5x5 crimson frame commands focus.
 * - Alternating blood-crimson & pitch-black checkered tiles with razor-sharp glowing red border.
 * - Sleek crimson-outlined dark pagoda temple silhouette, glowing doorway, stairs, and crimson mist.
 * - 6-frame cel-animated black-and-crimson cursed flame aura wrapped directly behind Sukuna's square.
 * - Constant all-area Cleave & Dismantle slashing storm and rising embers.
 * - Smoothly fades out over 650ms when the 3-move domain duration ends.
 */
export const MalevolentShrineAmbient: React.FC<{
  zones: ActiveZone[];
  flipped: boolean;
  delayedReveal?: boolean;
  fadingOut?: boolean;
  sukunaSquares?: Array<{ owner: 'w' | 'b'; row: number; col: number }>;
}> = ({ zones, flipped, delayedReveal = false, fadingOut = false, sukunaSquares = [] }) => {
  if (zones.length === 0) return null;

  return (
    <div
      data-testid="malevolent-shrine-ambient"
      className={`pointer-events-none absolute inset-0 z-10 overflow-hidden ${
        fadingOut
          ? 'animate-ms-unified-fadeout'
          : delayedReveal
          ? 'animate-ms-ambient-reveal'
          : ''
      }`}
    >
      {/* Subtle dark atmospheric vignette across the outer board so the glowing red 5x5 frame pops */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(12, 6, 8, 0.24) 0%, rgba(10, 5, 7, 0.36) 72%, rgba(6, 3, 5, 0.52) 100%)',
        }}
      />

      {zones.map((zone) => {
        const minRow = Math.max(0, zone.centerRow - zone.radius);
        const maxRow = Math.min(7, zone.centerRow + zone.radius);
        const minCol = Math.max(0, zone.centerCol - zone.radius);
        const maxCol = Math.min(7, zone.centerCol + zone.radius);

        const dTop = flipped ? 7 - maxRow : minRow;
        const dBottom = flipped ? 7 - minRow : maxRow;
        const dLeft = flipped ? 7 - maxCol : minCol;
        const dRight = flipped ? 7 - minCol : maxCol;

        const rowCount = dBottom - dTop + 1;
        const colCount = dRight - dLeft + 1;
        const leftPct = dLeft * 12.5;
        const topPct = dTop * 12.5;
        const widthPct = colCount * 12.5;
        const heightPct = rowCount * 12.5;

        // Anchor the black-and-crimson cursed flame aura behind Sukuna if inside his shrine (else center)
        const liveSukuna = sukunaSquares.find(
          (s) =>
            s.owner === zone.owner &&
            s.row >= minRow &&
            s.row <= maxRow &&
            s.col >= minCol &&
            s.col <= maxCol
        );
        const flameRow = liveSukuna ? liveSukuna.row : zone.centerRow;
        const flameCol = liveSukuna ? liveSukuna.col : zone.centerCol;
        const flameDRow = flipped ? 7 - flameRow : flameRow;
        const flameDCol = flipped ? 7 - flameCol : flameCol;
        const flameLeftPct = ((flameDCol - dLeft + 0.5) / colCount) * 100;
        const flameTopPct = ((flameDRow - dTop + 0.46) / rowCount) * 100;

        return (
          <div
            key={zone.id}
            data-testid="malevolent-shrine-zone"
            className="absolute"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${widthPct}%`,
              height: `${heightPct}%`,
              boxShadow:
                '0 0 0 2.5px #dc2626, 0 0 18px rgba(239, 68, 68, 0.92), 0 0 34px rgba(185, 28, 28, 0.65)',
            }}
          >
            {/* Clipped interior of the 5x5 Malevolent Shrine domain */}
            <div className="relative h-full w-full overflow-hidden">
              {/* Alternating Blood-Crimson & Obsidian-Black 5x5 Checkered Domain Floor */}
              <div
                className="absolute inset-0 grid"
                style={{
                  gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${rowCount}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: rowCount * colCount }).map((_, idx) => {
                  const rOff = Math.floor(idx / colCount);
                  const cOff = idx % colCount;
                  const boardR = flipped ? 7 - (dTop + rOff) : dTop + rOff;
                  const boardC = flipped ? 7 - (dLeft + cOff) : dLeft + cOff;
                  const isLight = (boardR + boardC) % 2 === 0;
                  return (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: isLight
                          ? 'rgba(92, 13, 20, 0.94)'
                          : 'rgba(7, 3, 5, 0.95)',
                        boxShadow: 'inset 0 0 0 0.5px rgba(220, 38, 38, 0.24)',
                      }}
                    />
                  );
                })}
              </div>

              {/* Subtle deep crimson radial depth vignette inside the 5x5 domain */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 44%, rgba(185, 28, 28, 0.22) 0%, rgba(69, 10, 10, 0.14) 55%, rgba(10, 3, 5, 0.42) 100%)',
                }}
              />

              {/* Bottom-Half Detailed Malevolent Shrine Temple, Horned Skull w/ Red Eye & Bone Piles */}
              <div
                className={`absolute inset-0 ${
                  delayedReveal ? 'animate-ms-ambient-shrine-rise' : ''
                }`}
              >
                <MalevolentShrineBackdropSvg
                  idPrefix={`ms-amb-${zone.id}`}
                  className="h-full w-full"
                />
              </div>

              {/* 6-Frame Cel-Animated Black-and-Crimson Cursed Flame Aura behind Sukuna's chess piece */}
              <div
                className="absolute"
                style={{
                  left: `${flameLeftPct}%`,
                  top: `${flameTopPct}%`,
                  width: `${(100 / colCount) * 1.62}%`,
                  height: `${(100 / rowCount) * 1.92}%`,
                  transform: 'translate(-50%, -56%)',
                }}
              >
                <SukunaCursedFlameAuraSvg
                  idPrefix={`ms-aura-${zone.id}`}
                  className="h-full w-full overflow-visible"
                />
              </div>

              {/* Constant All-Area Cleave & Dismantle Slashing Storm across all 25 squares of the domain */}
              <MalevolentShrineConstantSlashesSvg className="absolute inset-0 h-full w-full" />

              {/* Rising orange-crimson glowing embers */}
              {SHRINE_EMBERS.map((ember, idx) => (
                <span
                  key={idx}
                  className="animate-ms-ember absolute rounded-full bg-orange-300"
                  style={{
                    left: ember.left,
                    bottom: ember.bottom,
                    width: `${ember.size}px`,
                    height: `${ember.size}px`,
                    boxShadow: '0 0 8px #ef4444, 0 0 3px #fed7aa',
                    animationDelay: ember.delay,
                    animationDuration: ember.dur,
                  }}
                />
              ))}

              {/* Crisp inner crimson frame highlight */}
              <div
                className="absolute inset-0"
                style={{
                  boxShadow:
                    'inset 0 0 0 1.5px rgba(248, 113, 113, 0.82), inset 0 0 22px rgba(220, 38, 38, 0.55)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * 5.4-second multi-stage Domain Expansion: Malevolent Shrine cinematic activation overlay
 * synced precisely to `malevolent_shrine_e79a4793.mp4`:
 * - Phase 1 (0.00s–1.75s — "Ryōiki Tenkai"): Sukuna's black-and-crimson cursed flame flares up,
 *   dark vignette gathers, and "領域展開 / DOMAIN EXPANSION" whispers.
 * - Phase 2 (1.75s–2.45s — Silent Breath): Cursed pressure ring compresses tightly onto Sukuna.
 * - Phase 3 (2.45s–3.85s — "Fukuma Mizushi!"): Blood-crimson shockwave erupts from Sukuna,
 *   the 5x5 Malevolent Shrine & gothic skull sanctuary erupt underneath pieces, curved anime
 *   crescent slashes + ink bursts tear across the 5x5 domain & victims, and "伏魔御廚子" slams in.
 * - Phase 4 (3.90s–5.40s — Temple Bell Toll): Resonant bell shockwave & final crescent executions
 *   fade cleanly into the persistent 5x5 Malevolent Shrine domain.
 */
export const MalevolentShrineActivation: React.FC<{
  vfx: VfxOverlay;
  origin: OriginPoint;
  flipped: boolean;
}> = ({ vfx, origin, flipped }) => {
  const originLeftPct = (origin.x / 800) * 100;
  const originTopPct = (origin.y / 800) * 100;

  // Compute exact 5x5 shrine bounds centered on Sukuna's origin
  const minRow = Math.max(0, vfx.originRow - 2);
  const maxRow = Math.min(7, vfx.originRow + 2);
  const minCol = Math.max(0, vfx.originCol - 2);
  const maxCol = Math.min(7, vfx.originCol + 2);

  const dTop = flipped ? 7 - maxRow : minRow;
  const dBottom = flipped ? 7 - minRow : maxRow;
  const dLeft = flipped ? 7 - maxCol : minCol;
  const dRight = flipped ? 7 - minCol : maxCol;

  const zoneLeftPct = dLeft * 12.5;
  const zoneTopPct = dTop * 12.5;
  const zoneWidthPct = (dRight - dLeft + 1) * 12.5;
  const zoneHeightPct = (dBottom - dTop + 1) * 12.5;

  const victimSquares = vfx.squares ?? [];

  return (
    <div
      data-testid="vfx-malevolent-shrine"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Phase 1–4: Blood-crimson sky darkening (subtle during chant, full eclipse at 2.45s) */}
      <div
        className="animate-ms-backdrop absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(153,27,27,0.34) 0%, rgba(69,10,10,0.68) 56%, rgba(8,3,5,0.9) 100%)',
        }}
      />

      {/* Phase 1–2 (0.00s–2.45s): Cursed pressure aura & inward-compressing invocation ring on Sukuna */}
      <div
        className="animate-ms-chant-aura absolute rounded-full"
        style={{
          left: `${originLeftPct}%`,
          top: `${originTopPct}%`,
          width: '32%',
          height: '32%',
          background:
            'radial-gradient(circle, rgba(12,3,5,0.85) 0%, rgba(220,38,38,0.68) 42%, rgba(127,29,29,0.28) 70%, rgba(0,0,0,0) 100%)',
          boxShadow: '0 0 30px rgba(220, 38, 38, 0.88)',
        }}
      />
      <div
        className="animate-ms-compress-ring absolute rounded-full"
        style={{
          left: `${originLeftPct}%`,
          top: `${originTopPct}%`,
          width: '66%',
          height: '66%',
          border: '3px solid rgba(248, 113, 113, 0.88)',
          boxShadow: '0 0 24px rgba(220, 38, 38, 0.85), inset 0 0 20px rgba(153, 27, 27, 0.65)',
        }}
      />

      {/* Phase 3 (2.45s "Fukuma Mizushi!"): Primary crimson shockwave erupting outward from Sukuna */}
      <div
        className="animate-ms-shockwave absolute rounded-full"
        style={{
          left: `${originLeftPct}%`,
          top: `${originTopPct}%`,
          width: '165%',
          height: '165%',
          border: '6px solid rgba(248, 113, 113, 0.95)',
          boxShadow: '0 0 46px rgba(220, 38, 38, 0.95), inset 0 0 42px rgba(220, 38, 38, 0.8)',
        }}
      />

      {/* Phase 3 (2.45s): Brief crimson-white eruption flash */}
      <div
        className="animate-ms-eruption-flash absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${originLeftPct}% ${originTopPct}%, rgba(254,226,226,0.9) 0%, rgba(220,38,38,0.52) 38%, rgba(69,10,10,0) 76%)`,
        }}
      />

      {/* Phase 4 (3.90s Temple Bell Toll): Resonant dark-gold & crimson bell pulse wave */}
      <div
        className="animate-ms-bell-wave absolute rounded-full"
        style={{
          left: `${originLeftPct}%`,
          top: `${originTopPct}%`,
          width: '152%',
          height: '152%',
          border: '4px solid rgba(254, 240, 138, 0.85)',
          boxShadow: '0 0 36px rgba(239, 68, 68, 0.9), inset 0 0 28px rgba(254, 240, 138, 0.45)',
        }}
      />

      {/* Phase 3–4 (2.56s–4.60s): Sweeping Curved Crimson/White Crescent Slash Storm inside 5x5 Shrine */}
      <div
        className="absolute overflow-hidden"
        style={{
          left: `${zoneLeftPct}%`,
          top: `${zoneTopPct}%`,
          width: `${zoneWidthPct}%`,
          height: `${zoneHeightPct}%`,
        }}
      >
        <svg viewBox="0 0 500 500" className="h-full w-full" aria-hidden="true">
          {SHRINE_CURVED_SLASHES.map((s, idx) => (
            <g
              key={idx}
              className="animate-ms-crescent-strike"
              style={{
                animationDelay: `${s.delayMs}ms`,
                filter: 'drop-shadow(0 0 7px #ef4444)',
              }}
            >
              {/* Dark sumi-ink backing crescent */}
              <path
                d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.outerWidth * 0.78)}
                fill="#090306"
                opacity="0.9"
              />
              {/* Glowing crimson slash aura */}
              <path
                d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.outerWidth * 0.5)}
                fill="#ef4444"
              />
              {/* Blinding white-hot razor blade core */}
              <path
                d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.coreWidth * 0.5)}
                fill="#ffffff"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Concentrated razor X-slash & black ink burst executions on every eliminated enemy victim square */}
      {victimSquares.map((sq, i) => {
        const dR = flipped ? 7 - sq.row : sq.row;
        const dC = flipped ? 7 - sq.col : sq.col;
        const baseDelay = 2860 + i * 95;
        return (
          <div
            key={`${vfx.id}-victim-${i}`}
            className="absolute"
            style={{
              left: `${dC * 12.5}%`,
              top: `${dR * 12.5}%`,
              width: '12.5%',
              height: '12.5%',
            }}
          >
            <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" aria-hidden="true">
              {/* Black sumi-ink & crimson impact splash */}
              <g
                className="animate-ms-ink-burst"
                style={{ animationDelay: `${baseDelay + 40}ms` }}
              >
                <circle cx="50" cy="50" r="14" fill="#070204" opacity="0.86" />
                <circle cx="28" cy="34" r="4.5" fill="#070204" />
                <circle cx="76" cy="28" r="5" fill="#070204" />
                <circle cx="72" cy="74" r="4.5" fill="#070204" />
                <circle cx="24" cy="70" r="4" fill="#dc2626" />
                <polygon points="36,22 42,16 44,25 38,27" fill="#ffffff" />
                <polygon points="68,60 76,54 75,64 68,65" fill="#ffffff" />
              </g>
              {/* Curved razor X-slash */}
              <g
                className="animate-ms-crescent-strike"
                style={{
                  animationDelay: `${baseDelay}ms`,
                  filter: 'drop-shadow(0 0 6px #ef4444)',
                }}
              >
                <path d={buildCurvedCrescentPath(-4, 14, 52, 42, 104, 88, 9)} fill="#090306" />
                <path d={buildCurvedCrescentPath(2, 16, 52, 43, 98, 86, 5.5)} fill="#ef4444" />
                <path d={buildCurvedCrescentPath(8, 20, 52, 44, 92, 82, 2.6)} fill="#ffffff" />
              </g>
              <g
                className="animate-ms-crescent-strike"
                style={{
                  animationDelay: `${baseDelay + 95}ms`,
                  filter: 'drop-shadow(0 0 8px #dc2626)',
                }}
              >
                <path d={buildCurvedCrescentPath(104, 12, 48, 44, -4, 90, 9)} fill="#090306" />
                <path d={buildCurvedCrescentPath(98, 16, 48, 45, 2, 86, 5.2)} fill="#ef4444" />
                <path d={buildCurvedCrescentPath(92, 20, 48, 46, 8, 82, 2.5)} fill="#ffffff" />
              </g>
            </svg>
          </div>
        );
      })}

      {/* Phase 1 Callout (0.15s–1.90s — "Ryōiki Tenkai"): Whispering Domain Expansion Invocation */}
      <div className="animate-ms-chant-callout absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="pointer-events-none absolute select-none text-5xl font-black tracking-[0.26em] text-red-500/30 sm:text-6xl"
          aria-hidden="true"
        >
          領域展開
        </span>
        <span className="text-[11px] font-extrabold tracking-[0.44em] text-red-200 uppercase drop-shadow-[0_2px_14px_rgba(220,38,38,0.95)] sm:text-xs">
          Domain Expansion
        </span>
      </div>

      {/* Phase 3–4 Callout (2.45s–4.45s — "Fukuma Mizushi!"): Malevolent Shrine Title Slam */}
      <div className="animate-ms-title-callout absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="pointer-events-none absolute select-none text-6xl font-black tracking-[0.2em] text-red-500/30 sm:text-7xl"
          aria-hidden="true"
        >
          伏魔御廚子
        </span>
        <span className="text-[10px] font-extrabold tracking-[0.38em] text-red-300 uppercase drop-shadow-[0_2px_10px_rgba(220,38,38,0.95)] sm:text-xs">
          Domain Expansion
        </span>
        <span className="mt-1 bg-gradient-to-b from-amber-100 via-red-400 to-red-700 bg-clip-text text-2xl font-black tracking-[0.14em] text-transparent uppercase drop-shadow-[0_0_24px_rgba(220,38,38,0.98)] sm:text-3xl">
          Malevolent Shrine
        </span>
      </div>
    </div>
  );
};

/**
 * Turn 2 & Turn 3 Malevolent Shrine Slicing Storm Overlay (`vfx.kind === 'malevolent_shrine_slash'`):
 * Plays the sweeping curved crimson/white crescent slash storm across the active 5x5 Malevolent Shrine
 * zone PLUS concentrated razor X-slashes & black sumi-ink burst executions on any eliminated enemy
 * squares on Turn 2 and Turn 3.
 */
export const MalevolentShrineTurnSlashVfx: React.FC<{
  vfx: VfxOverlay;
  flipped: boolean;
}> = ({ vfx, flipped }) => {
  const minRow = Math.max(0, vfx.originRow - 2);
  const maxRow = Math.min(7, vfx.originRow + 2);
  const minCol = Math.max(0, vfx.originCol - 2);
  const maxCol = Math.min(7, vfx.originCol + 2);

  const dTop = flipped ? 7 - maxRow : minRow;
  const dBottom = flipped ? 7 - minRow : maxRow;
  const dLeft = flipped ? 7 - maxCol : minCol;
  const dRight = flipped ? 7 - minCol : maxCol;

  const zoneLeftPct = dLeft * 12.5;
  const zoneTopPct = dTop * 12.5;
  const zoneWidthPct = (dRight - dLeft + 1) * 12.5;
  const zoneHeightPct = (dBottom - dTop + 1) * 12.5;

  const victimSquares = vfx.squares ?? [];

  return (
    <div
      data-testid="vfx-malevolent-shrine-turn-slash"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Sweeping Curved Crimson/White Crescent Slash Storm across the active 5x5 Shrine */}
      <div
        className="absolute overflow-hidden"
        style={{
          left: `${zoneLeftPct}%`,
          top: `${zoneTopPct}%`,
          width: `${zoneWidthPct}%`,
          height: `${zoneHeightPct}%`,
        }}
      >
        <svg viewBox="0 0 500 500" className="h-full w-full" aria-hidden="true">
          {SHRINE_TURN_CURVED_SLASHES.map((s, idx) => (
            <g
              key={idx}
              className="animate-ms-crescent-strike"
              style={{
                animationDelay: `${s.delayMs}ms`,
                transformOrigin: `${s.cx}px ${s.cy}px`,
                filter: 'drop-shadow(0 0 7px #ef4444)',
              }}
            >
              {/* Dark sumi-ink backing crescent */}
              <path
                d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.outerWidth * 0.78)}
                fill="#090306"
                opacity="0.9"
              />
              {/* Glowing crimson slash aura */}
              <path
                d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.outerWidth * 0.5)}
                fill="#ef4444"
              />
              {/* Blinding white-hot razor blade core */}
              <path
                d={buildCurvedCrescentPath(s.x1, s.y1, s.cx, s.cy, s.x2, s.y2, s.coreWidth * 0.5)}
                fill="#ffffff"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Concentrated razor X-slash & black ink burst executions on every eliminated enemy victim square */}
      {victimSquares.map((sq, i) => {
        const dR = flipped ? 7 - sq.row : sq.row;
        const dC = flipped ? 7 - sq.col : sq.col;
        const baseDelay = 45 + i * 75;
        return (
          <div
            key={`${vfx.id}-turn-victim-${i}`}
            className="absolute"
            style={{
              left: `${dC * 12.5}%`,
              top: `${dR * 12.5}%`,
              width: '12.5%',
              height: '12.5%',
            }}
          >
            <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" aria-hidden="true">
              {/* Black sumi-ink & crimson impact splash */}
              <g
                className="animate-ms-ink-burst"
                style={{
                  animationDelay: `${baseDelay + 35}ms`,
                  transformOrigin: '50px 50px',
                }}
              >
                <circle cx="50" cy="50" r="14" fill="#070204" opacity="0.86" />
                <circle cx="28" cy="34" r="4.5" fill="#070204" />
                <circle cx="76" cy="28" r="5" fill="#070204" />
                <circle cx="72" cy="74" r="4.5" fill="#070204" />
                <circle cx="24" cy="70" r="4" fill="#dc2626" />
                <polygon points="36,22 42,16 44,25 38,27" fill="#ffffff" />
                <polygon points="68,60 76,54 75,64 68,65" fill="#ffffff" />
              </g>
              {/* Curved razor X-slash */}
              <g
                className="animate-ms-crescent-strike"
                style={{
                  animationDelay: `${baseDelay}ms`,
                  transformOrigin: '50px 50px',
                  filter: 'drop-shadow(0 0 6px #ef4444)',
                }}
              >
                <path d={buildCurvedCrescentPath(-4, 14, 52, 42, 104, 88, 9)} fill="#090306" />
                <path d={buildCurvedCrescentPath(2, 16, 52, 43, 98, 86, 5.5)} fill="#ef4444" />
                <path d={buildCurvedCrescentPath(8, 20, 52, 44, 92, 82, 2.6)} fill="#ffffff" />
              </g>
              <g
                className="animate-ms-crescent-strike"
                style={{
                  animationDelay: `${baseDelay + 85}ms`,
                  transformOrigin: '50px 50px',
                  filter: 'drop-shadow(0 0 8px #dc2626)',
                }}
              >
                <path d={buildCurvedCrescentPath(104, 12, 48, 44, -4, 90, 9)} fill="#090306" />
                <path d={buildCurvedCrescentPath(98, 16, 48, 45, 2, 86, 5.2)} fill="#ef4444" />
                <path d={buildCurvedCrescentPath(92, 20, 48, 46, 8, 82, 2.5)} fill="#ffffff" />
              </g>
            </svg>
          </div>
        );
      })}
    </div>
  );
};

