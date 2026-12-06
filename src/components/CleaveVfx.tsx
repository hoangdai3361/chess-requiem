import React from 'react';
import { ChessPieceSvg } from '../data/skins';
import { PieceSkinId, VfxOverlay } from '../engine/types';

interface Point {
  x: number; // 0..800 board SVG space
  y: number; // 0..800 board SVG space
}

interface CleaveVfxProps {
  vfx: VfxOverlay;
  origin: Point;
  target: Point;
  flipped: boolean;
  pieceSkin: PieceSkinId;
}

const BLOOD_SHARDS: Array<{
  dx: string;
  dy: string;
  rot: string;
  size: number;
  startX: string;
  startY: string;
  color: string;
}> = [
  { dx: '-56px', dy: '-38px', rot: '-42deg', size: 10, startX: '28%', startY: '38%', color: '#dc2626' },
  { dx: '64px', dy: '-32px', rot: '38deg', size: 12, startX: '72%', startY: '26%', color: '#ef4444' },
  { dx: '-48px', dy: '24px', rot: '-65deg', size: 8, startX: '24%', startY: '74%', color: '#991b1b' },
  { dx: '58px', dy: '36px', rot: '54deg', size: 11, startX: '76%', startY: '60%', color: '#dc2626' },
  { dx: '72px', dy: '-10px', rot: '22deg', size: 7, startX: '84%', startY: '22%', color: '#fecaca' },
  { dx: '-68px', dy: '8px', rot: '-28deg', size: 7, startX: '18%', startY: '42%', color: '#fca5a5' },
  { dx: '36px', dy: '-54px', rot: '72deg', size: 9, startX: '62%', startY: '30%', color: '#7f1d1d' },
  { dx: '-30px', dy: '52px', rot: '-50deg', size: 9, startX: '40%', startY: '72%', color: '#b91c1c' },
  { dx: '46px', dy: '18px', rot: '31deg', size: 6, startX: '66%', startY: '64%', color: '#f87171' },
  { dx: '-44px', dy: '-14px', rot: '-35deg', size: 6, startX: '34%', startY: '40%', color: '#1f0709' },
];

/**
 * Reworked Sukuna Cleave VFX (`2500ms` total, synced to `cleave_sfx_f0041e47.mp4`):
 * - 0.00s – 0.88s: Metallic tension lock-on; enemy piece sits intact while two razor-thin
 *   cursed hairlines gleam across the exact two diagonal cut seams.
 * - 0.90s (exact SFX impact): Blazing twin diagonal razor slashes tear across the enemy piece,
 *   slicing the actual piece graphic cleanly into 3 distinct pieces (top, middle, bottom) that
 *   shear apart in opposing directions amid crimson cursed-energy bursts & blood shards.
 * - 0.90s – 2.45s: The 3 separated slices drift apart, flare along their cut edges, and dissolve.
 */
export const CleaveVfx: React.FC<CleaveVfxProps> = ({
  vfx,
  origin,
  target,
  flipped,
  pieceSkin,
}) => {
  const targetRow = vfx.targetRow ?? vfx.squares?.[0]?.row ?? vfx.originRow;
  const targetCol = vfx.targetCol ?? vfx.squares?.[0]?.col ?? vfx.originCol;
  const dRow = flipped ? 7 - targetRow : targetRow;
  const dCol = flipped ? 7 - targetCol : targetCol;

  const targetLeftPct = dCol * 12.5;
  const targetTopPct = dRow * 12.5;
  const originLeftPct = (origin.x / 800) * 100;
  const originTopPct = (origin.y / 800) * 100;
  const targetCenterX = (target.x / 800) * 100;
  const targetCenterY = (target.y / 800) * 100;

  // Angle from Sukuna -> victim for cursed energy slash streak
  const rayDx = target.x - origin.x;
  const rayDy = target.y - origin.y;
  const rayAngleDeg = (Math.atan2(rayDy, rayDx) * 180) / Math.PI;
  const rayLenPct = (Math.hypot(rayDx, rayDy) / 800) * 100;

  return (
    <div
      data-testid="vfx-cleave"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle dark crimson cursed atmosphere around impact */}
      <div
        className="animate-cleave-backdrop absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${targetCenterX}% ${targetCenterY}%, rgba(127, 29, 29, 0.34) 0%, rgba(12, 4, 6, 0.42) 48%, rgba(0, 0, 0, 0.14) 100%)`,
        }}
      />

      {/* Sukuna's origin cursed energy flare */}
      <div
        className="animate-cleave-origin-aura absolute rounded-full"
        style={{
          left: `${originLeftPct}%`,
          top: `${originTopPct}%`,
          width: '20%',
          height: '20%',
          background:
            'radial-gradient(circle, rgba(248,113,113,0.75) 0%, rgba(185,28,28,0.45) 48%, rgba(0,0,0,0) 100%)',
          transform: 'translate(-50%, -50%)',
        }}
      />

      {/* High-speed cursed blade streak from Sukuna to target right before 0.90s impact */}
      {rayLenPct > 1 && (
        <div
          className="animate-cleave-ray absolute"
          style={{
            left: `${originLeftPct}%`,
            top: `${originTopPct}%`,
            width: `${rayLenPct + 6}%`,
            height: '2.2%',
            transformOrigin: '0% 50%',
            transform: `translateY(-50%) rotate(${rayAngleDeg}deg)`,
            background:
              'linear-gradient(90deg, rgba(220,38,38,0) 0%, rgba(239,68,68,0.85) 45%, rgba(255,255,255,0.98) 88%, rgba(255,255,255,0) 100%)',
            boxShadow: '0 0 14px rgba(239, 68, 68, 0.95)',
          }}
        />
      )}

      {/* Target Square Stage: 3-Way Sliced Enemy Piece + Exact Seam Hairlines + Razor Cuts */}
      <div
        data-testid="cleave-target-stage"
        className="absolute"
        style={{
          left: `${targetLeftPct}%`,
          top: `${targetTopPct}%`,
          width: '12.5%',
          height: '12.5%',
        }}
      >
        {/* Subtle crimson target floor seal & "捌" Cleave Kanji behind the piece */}
        <div className="animate-cleave-kanji absolute inset-[-18%] flex items-center justify-center">
          <span
            className="select-none text-4xl font-black text-red-500/55 sm:text-5xl"
            style={{ textShadow: '0 0 18px rgba(220,38,38,0.95)' }}
            aria-hidden="true"
          >
            捌
          </span>
        </div>

        {/* 3 Complementary Diagonal Polygon Slices of the Actual Enemy Piece
            Exact zero-gap partition:
              Cut 1: (0%, 46%) -> (100%, 18%)
              Cut 2: (0%, 82%) -> (100%, 54%)
            Holds intact 0.00s–0.89s, then shears into 3 separated chunks at 0.90s! */}
        {vfx.targetPiece && (
          <>
            <div
              data-testid="cleave-slice-1"
              className="animate-cleave-slice-top absolute inset-0 flex items-center justify-center"
              style={{
                clipPath: 'polygon(0% 0%, 100% 0%, 100% 18%, 0% 46%)',
                WebkitClipPath: 'polygon(0% 0%, 100% 0%, 100% 18%, 0% 46%)',
              }}
            >
              <ChessPieceSvg piece={vfx.targetPiece} skin={pieceSkin} />
            </div>

            <div
              data-testid="cleave-slice-2"
              className="animate-cleave-slice-mid absolute inset-0 flex items-center justify-center"
              style={{
                clipPath: 'polygon(0% 46%, 100% 18%, 100% 54%, 0% 82%)',
                WebkitClipPath: 'polygon(0% 46%, 100% 18%, 100% 54%, 0% 82%)',
              }}
            >
              <ChessPieceSvg piece={vfx.targetPiece} skin={pieceSkin} />
            </div>

            <div
              data-testid="cleave-slice-3"
              className="animate-cleave-slice-bot absolute inset-0 flex items-center justify-center"
              style={{
                clipPath: 'polygon(0% 82%, 100% 54%, 100% 100%, 0% 100%)',
                WebkitClipPath: 'polygon(0% 82%, 100% 54%, 100% 100%, 0% 100%)',
              }}
            >
              <ChessPieceSvg piece={vfx.targetPiece} skin={pieceSkin} />
            </div>
          </>
        )}

        {/* Phase 1 (0.05s–0.89s): Glistening metallic Cleave hairlines locking onto BOTH exact cut seams */}
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Lock-on hairline 1: matches Cut 1 (0,46)->(100,18), extended slightly beyond edges */}
          <line
            x1="-18"
            y1="51"
            x2="118"
            y2="13"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="animate-cleave-hairline-1"
            style={{ filter: 'drop-shadow(0 0 4px #ef4444)' }}
          />
          {/* Lock-on hairline 2: matches Cut 2 (0,82)->(100,54), extended slightly beyond edges */}
          <line
            x1="-18"
            y1="87"
            x2="118"
            y2="49"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="animate-cleave-hairline-2"
            style={{ filter: 'drop-shadow(0 0 4px #ef4444)' }}
          />

          {/* Phase 2 (0.90s impact): Blazing tapered anime blade slashes ripping across BOTH cut seams */}
          <g className="animate-cleave-slash-1" style={{ filter: 'drop-shadow(0 0 10px #dc2626)' }}>
            {/* Outer crimson slash wake */}
            <path
              d="M -68 65 Q 50 24 168 -1 Q 50 40 -68 65 Z"
              fill="#dc2626"
              opacity="0.95"
            />
            {/* Razor white-hot core */}
            <path
              d="M -62 63 Q 50 29 162 1 Q 50 35 -62 63 Z"
              fill="#ffffff"
            />
          </g>

          <g className="animate-cleave-slash-2" style={{ filter: 'drop-shadow(0 0 10px #dc2626)' }}>
            {/* Outer crimson slash wake */}
            <path
              d="M -68 101 Q 50 60 168 35 Q 50 76 -68 101 Z"
              fill="#dc2626"
              opacity="0.95"
            />
            {/* Razor white-hot core */}
            <path
              d="M -62 99 Q 50 65 162 37 Q 50 71 -62 99 Z"
              fill="#ffffff"
            />
          </g>
        </svg>

        {/* 0.90s White-Crimson Impact Flash & Expanding Shockwave Ring */}
        <div
          className="animate-cleave-impact-flash absolute inset-[-55%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(248,113,113,0.8) 32%, rgba(185,28,28,0.42) 62%, rgba(0,0,0,0) 100%)',
          }}
        />
        <div
          className="animate-cleave-ring absolute inset-[-45%] rounded-full border-[4px] border-red-400/95"
          style={{
            boxShadow: '0 0 24px rgba(220,38,38,0.95), inset 0 0 18px rgba(254,202,202,0.8)',
          }}
        />

        {/* Crimson blood / cursed energy splatter shards bursting out of both cut seams at 0.90s */}
        {BLOOD_SHARDS.map((shard, idx) => (
          <span
            key={idx}
            className="animate-cleave-shard absolute block rounded-full"
            style={
              {
                left: shard.startX,
                top: shard.startY,
                width: `${shard.size}px`,
                height: `${Math.max(3, Math.round(shard.size * 0.45))}px`,
                backgroundColor: shard.color,
                boxShadow: '0 0 8px rgba(220, 38, 38, 0.9)',
                '--cleave-dx': shard.dx,
                '--cleave-dy': shard.dy,
                '--cleave-rot': shard.rot,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
};
