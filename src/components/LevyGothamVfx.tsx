import React from 'react';
import { ChessPieceSvg } from '../data/skins';
import { PieceSkinId, VfxOverlay } from '../engine/types';

interface Point {
  x: number;
  y: number;
}

/**
 * Levy Gotham Phase 1 -> Phase 2 Awakening Cutscene & Counter-Laser VFX:
 * - Dark screen flash + crimson shockwave around Levy's square
 * - Attacking piece freezes/recoils mid-lunge on its own square
 * - High-intensity twin red laser beams blast from Levy's eyes straight into the attacker,
 *   disintegrating it into glowing embers & dark ash
 */
export const LevyAwakeningVfx: React.FC<{
  vfx: VfxOverlay;
  origin: Point; // Levy's square center (percentage 0..100)
  target: Point; // Attacker's square center (percentage 0..100)
  pieceSkin: PieceSkinId;
}> = ({ vfx, origin, target, pieceSkin }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  // Twin eye beam offsets aligned with Levy's eyes in the tall pawn sprite
  const eyeOff = 1.25;
  const eye1 = { x: origin.x + nx * eyeOff, y: origin.y - 2.3 + ny * eyeOff };
  const eye2 = { x: origin.x - nx * eyeOff, y: origin.y - 2.3 - ny * eyeOff };

  const embers = [
    { dx: -4.2, dy: -3.5, delay: '0.52s', r: 1.1 },
    { dx: 3.8, dy: -4.1, delay: '0.56s', r: 0.9 },
    { dx: -3.4, dy: 3.6, delay: '0.60s', r: 1.0 },
    { dx: 4.5, dy: 2.9, delay: '0.54s', r: 1.2 },
    { dx: 0.4, dy: -5.2, delay: '0.58s', r: 0.85 },
    { dx: -5.0, dy: 0.6, delay: '0.62s', r: 0.95 },
    { dx: 5.1, dy: -0.9, delay: '0.57s', r: 0.8 },
    { dx: -1.1, dy: 4.8, delay: '0.64s', r: 1.05 },
  ];

  return (
    <div
      data-testid="levy-awakening-vfx"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      {/* Dark screen flash & sinister crimson tint */}
      <div className="animate-levy-dark-flash absolute inset-0 bg-black" />
      <div
        className="animate-levy-crimson-pulse absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(153,27,27,0.12) 25%, rgba(15,2,4,0.82) 100%)',
        }}
      />

      {/* Frozen / recoiling attacker piece disintegrating on its own square */}
      {vfx.targetPiece && (
        <div
          className="animate-levy-attacker-disintegrate absolute"
          style={{
            left: `${target.x - 6.25}%`,
            top: `${target.y - 6.25}%`,
            width: '12.5%',
            height: '12.5%',
          }}
        >
          <ChessPieceSvg piece={vfx.targetPiece} skin={pieceSkin} />
        </div>
      )}

      {/* High-intensity SVG counter-laser & disintegration burst */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {/* Levy awakening crimson ring */}
        <circle
          cx={origin.x}
          cy={origin.y}
          r="7"
          fill="none"
          stroke="#ef4444"
          strokeWidth="1.2"
          className="animate-levy-ring-expand"
          style={{ transformOrigin: `${origin.x}px ${origin.y}px` }}
        />

        {/* Twin red eye flare dots */}
        <circle cx={eye1.x} cy={eye1.y} r="2.5" fill="#dc2626" opacity="0.5" className="animate-levy-beam-fire" />
        <circle cx={eye2.x} cy={eye2.y} r="2.5" fill="#dc2626" opacity="0.5" className="animate-levy-beam-fire" />
        <circle cx={eye1.x} cy={eye1.y} r="1.4" fill="#fecaca" className="animate-levy-beam-fire" />
        <circle cx={eye2.x} cy={eye2.y} r="1.4" fill="#fecaca" className="animate-levy-beam-fire" />

        {/* Twin high-intensity counter-laser beams (soft outer crimson bloom + core beam + white-hot center) */}
        <g className="animate-levy-beam-fire">
          <line x1={eye1.x} y1={eye1.y} x2={target.x} y2={target.y} stroke="#dc2626" strokeWidth="6.0" strokeLinecap="round" opacity="0.32" />
          <line x1={eye2.x} y1={eye2.y} x2={target.x} y2={target.y} stroke="#dc2626" strokeWidth="6.0" strokeLinecap="round" opacity="0.32" />
          <line x1={eye1.x} y1={eye1.y} x2={target.x} y2={target.y} stroke="#ef4444" strokeWidth="3.0" strokeLinecap="round" opacity="0.92" />
          <line x1={eye2.x} y1={eye2.y} x2={target.x} y2={target.y} stroke="#ef4444" strokeWidth="3.0" strokeLinecap="round" opacity="0.92" />
          <line x1={eye1.x} y1={eye1.y} x2={target.x} y2={target.y} stroke="#fff1f2" strokeWidth="1.15" strokeLinecap="round" />
          <line x1={eye2.x} y1={eye2.y} x2={target.x} y2={target.y} stroke="#fff1f2" strokeWidth="1.15" strokeLinecap="round" />
        </g>

        {/* Scorch mark & disintegration impact crater on attacker square */}
        <g className="animate-levy-scorch-burst" style={{ transformOrigin: `${target.x}px ${target.y}px` }}>
          <circle cx={target.x} cy={target.y} r="6.8" fill="rgba(12, 5, 5, 0.78)" />
          <circle cx={target.x} cy={target.y} r="5.2" fill="none" stroke="#ef4444" strokeWidth="1.1" />
          <circle cx={target.x} cy={target.y} r="3.6" fill="#dc2626" opacity="0.45" />
          <circle cx={target.x} cy={target.y} r="2.4" fill="#fef2f2" />
          {embers.map((e, i) => (
            <circle
              key={i}
              cx={target.x + e.dx}
              cy={target.y + e.dy}
              r={e.r}
              fill={i % 2 === 0 ? '#ef4444' : '#fca5a5'}
              opacity="0.9"
            />
          ))}
        </g>
      </svg>

      {/* Awakening callout banner */}
      <div className="animate-levy-banner absolute inset-x-0 top-[10%] flex flex-col items-center">
        <span className="rounded border border-red-500/60 bg-black/85 px-3 py-1 text-[11px] font-black tracking-[0.22em] text-red-400 uppercase shadow-[0_0_24px_rgba(220,38,38,0.8)]">
          BLUNDER REJECTED · LEVY AWAKENED
        </span>
      </div>
    </div>
  );
};

/**
 * Levy Gotham Phase 2 Skill 1 — Laser Eye (0 CD, non-turn-consuming):
 * Fires twin crimson laser beams from Levy's eyes to any square on the board
 * with a scorch/ash impact particle burst.
 */
export const LevyLaserEyeVfx: React.FC<{
  origin: Point;
  target: Point;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const eyeOff = 1.2;
  const eye1 = { x: origin.x + nx * eyeOff, y: origin.y - 2.3 + ny * eyeOff };
  const eye2 = { x: origin.x - nx * eyeOff, y: origin.y - 2.3 - ny * eyeOff };

  const ashParticles = [
    { x: -3.5, y: -2.8, r: 0.9 },
    { x: 3.1, y: -3.4, r: 0.8 },
    { x: -2.9, y: 3.2, r: 1.0 },
    { x: 3.7, y: 2.5, r: 0.85 },
    { x: 0.2, y: -4.2, r: 0.75 },
    { x: -4.1, y: 0.4, r: 0.8 },
    { x: 4.3, y: -0.5, r: 0.7 },
    { x: -0.7, y: 4.1, r: 0.9 },
  ];

  return (
    <div
      data-testid="laser-eye-vfx"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {/* Twin eye flares */}
        <circle cx={eye1.x} cy={eye1.y} r="2.3" fill="#dc2626" opacity="0.5" className="animate-levy-eye-beam" />
        <circle cx={eye2.x} cy={eye2.y} r="2.3" fill="#dc2626" opacity="0.5" className="animate-levy-eye-beam" />
        <circle cx={eye1.x} cy={eye1.y} r="1.3" fill="#fff1f2" className="animate-levy-eye-beam" />
        <circle cx={eye2.x} cy={eye2.y} r="1.3" fill="#fff1f2" className="animate-levy-eye-beam" />

        {/* Twin crimson beams */}
        <g className="animate-levy-eye-beam">
          <line x1={eye1.x} y1={eye1.y} x2={target.x} y2={target.y} stroke="#dc2626" strokeWidth="5.4" strokeLinecap="round" opacity="0.34" />
          <line x1={eye2.x} y1={eye2.y} x2={target.x} y2={target.y} stroke="#dc2626" strokeWidth="5.4" strokeLinecap="round" opacity="0.34" />
          <line x1={eye1.x} y1={eye1.y} x2={target.x} y2={target.y} stroke="#ef4444" strokeWidth="2.6" strokeLinecap="round" />
          <line x1={eye2.x} y1={eye2.y} x2={target.x} y2={target.y} stroke="#ef4444" strokeWidth="2.6" strokeLinecap="round" />
          <line x1={eye1.x} y1={eye1.y} x2={target.x} y2={target.y} stroke="#fff5f5" strokeWidth="1.0" strokeLinecap="round" />
          <line x1={eye2.x} y1={eye2.y} x2={target.x} y2={target.y} stroke="#fff5f5" strokeWidth="1.0" strokeLinecap="round" />
        </g>

        {/* Scorch mark + ash burst on target square */}
        <g className="animate-levy-ash-fade" style={{ transformOrigin: `${target.x}px ${target.y}px` }}>
          <circle cx={target.x} cy={target.y} r="5.6" fill="rgba(18, 8, 8, 0.72)" />
          <circle cx={target.x} cy={target.y} r="4.2" fill="none" stroke="#ef4444" strokeWidth="1.0" />
          <circle cx={target.x} cy={target.y} r="3.2" fill="#dc2626" opacity="0.45" />
          <circle cx={target.x} cy={target.y} r="2.0" fill="#fee2e2" />
          {ashParticles.map((p, idx) => (
            <circle
              key={idx}
              cx={target.x + p.x}
              cy={target.y + p.y}
              r={p.r}
              fill={idx % 2 === 0 ? '#57534e' : '#f87171'}
              opacity="0.9"
            />
          ))}
        </g>
      </svg>
    </div>
  );
};

/**
 * Levy Gotham Phase 2 Skill 2 — Annihilation:
 * Rapid blinking/flickering black screen strobes with eerie static/glitch scanlines.
 */
export const LevyAnnihilationVfx: React.FC = () => {
  return (
    <div
      data-testid="levy-annihilation-vfx"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      {/* Rapid blinking / flickering black blackout strobe */}
      <div className="animate-levy-annihilation-blink absolute inset-0 bg-black" />

      {/* Eerie CRT static & crimson glitch scanline distortion */}
      <div
        className="animate-levy-annihilation-glitch absolute inset-0 mix-blend-screen"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(220,38,38,0.16) 0px, rgba(220,38,38,0.16) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 5px), repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(0,0,0,0) 3px)',
        }}
      />

      {/* Creepy crimson vignette pulse across the full viewport */}
      <div
        className="animate-levy-annihilation-vignette-pulse absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 28%, rgba(127, 29, 29, 0.72) 72%, rgba(0, 0, 0, 0.96) 100%)',
        }}
      />
    </div>
  );
};

/**
 * Persistent creepy dark vignette / crimson-shadow shader applied around the borders of the chessboard
 * during and after Annihilation (and subtly while Phase 2 Awakened Levy dominates the board).
 */
export const LevyAnnihilationVignette: React.FC<{ intense?: boolean }> = ({ intense = true }) => {
  return (
    <div
      data-testid="levy-annihilation-vignette"
      className="pointer-events-none absolute inset-0 z-30"
      style={{
        boxShadow: intense
          ? 'inset 0 0 64px 22px rgba(0, 0, 0, 0.92), inset 0 0 110px 30px rgba(153, 27, 27, 0.72)'
          : 'inset 0 0 36px 10px rgba(0, 0, 0, 0.55), inset 0 0 64px 12px rgba(153, 27, 27, 0.35)',
        background: intense
          ? 'radial-gradient(circle at center, transparent 42%, rgba(69, 10, 10, 0.45) 78%, rgba(0, 0, 0, 0.88) 100%)'
          : 'radial-gradient(circle at center, transparent 58%, rgba(69, 10, 10, 0.25) 86%, rgba(0, 0, 0, 0.55) 100%)',
      }}
    />
  );
};
