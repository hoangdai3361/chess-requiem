import React from 'react';
import { ChessPieceSvg } from '../data/skins';
import { PieceSkinId, VfxOverlay } from '../engine/types';

interface Point {
  x: number;
  y: number;
}

const LEVY_EXPLOSION_SPRITE_URL = '/assets/aistudio/levy_explosion.png';

/**
 * Shared simple, crisp twin red eye-laser beam SVG.
 */
const SimpleRedLaserSvg: React.FC<{
  origin: Point;
  target: Point;
  animClass: string;
}> = ({ origin, target, animClass }) => {
  // Exact pixel-mapped left & right pupil positions for Phase 2 Levy (`phase 2.png`, 952x1530)
  // rendered via `pt-[2%] pb-[2%]` + `h-[96%] object-contain object-bottom` inside a 12.5x12.5 square.
  const eye1 = { x: origin.x - 0.45, y: origin.y - 2.44 };
  const eye2 = { x: origin.x + 0.52, y: origin.y - 2.47 };

  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <g className={animClass}>
        {/* Soft crimson glow */}
        <line
          x1={eye1.x}
          y1={eye1.y}
          x2={target.x}
          y2={target.y}
          stroke="#dc2626"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity="0.36"
        />
        <line
          x1={eye2.x}
          y1={eye2.y}
          x2={target.x}
          y2={target.y}
          stroke="#dc2626"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity="0.36"
        />
        {/* Clean thin bright red beam */}
        <line
          x1={eye1.x}
          y1={eye1.y}
          x2={target.x}
          y2={target.y}
          stroke="#ef4444"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
        <line
          x1={eye2.x}
          y1={eye2.y}
          x2={target.x}
          y2={target.y}
          stroke="#ef4444"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
        {/* Crisp razor-thin hot center */}
        <line
          x1={eye1.x}
          y1={eye1.y}
          x2={target.x}
          y2={target.y}
          stroke="#fff1f2"
          strokeWidth="0.4"
          strokeLinecap="round"
        />
        <line
          x1={eye2.x}
          y1={eye2.y}
          x2={target.x}
          y2={target.y}
          stroke="#fff1f2"
          strokeWidth="0.4"
          strokeLinecap="round"
        />
        {/* Pinpoint glowing red pupil origins */}
        <circle cx={eye1.x} cy={eye1.y} r="0.58" fill="#ef4444" opacity="0.72" />
        <circle cx={eye2.x} cy={eye2.y} r="0.58" fill="#ef4444" opacity="0.72" />
        <circle cx={eye1.x} cy={eye1.y} r="0.24" fill="#fff1f2" />
        <circle cx={eye2.x} cy={eye2.y} r="0.24" fill="#fff1f2" />
      </g>
    </svg>
  );
};

/**
 * Realistic fireball explosion sprite centered over an obliterated square.
 */
const ExplosionSpriteBurst: React.FC<{
  target: Point;
  animClass: string;
}> = ({ target, animClass }) => (
  <div
    data-testid="levy-explosion-vfx"
    className={`pointer-events-none absolute ${animClass}`}
    style={{
      left: `${target.x - 14}%`,
      top: `${target.y - 14}%`,
      width: '28%',
      height: '28%',
    }}
  >
    <img
      src={LEVY_EXPLOSION_SPRITE_URL}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="h-full w-full object-contain drop-shadow-[0_0_12px_rgba(251,146,60,0.85)] select-none"
    />
  </div>
);

/**
 * Lasered victim piece wrapper: stays on its square while gradually heating up
 * to glowing crimson-red during the ~1s laser, then vanishes into the explosion.
 */
const LaseredVictimPiece: React.FC<{
  piece: NonNullable<VfxOverlay['targetPiece']>;
  target: Point;
  pieceSkin: PieceSkinId;
  pieceAnimClass: string;
  heatAnimClass: string;
}> = ({ piece, target, pieceSkin, pieceAnimClass, heatAnimClass }) => (
  <div
    data-testid="levy-laser-victim"
    className={`pointer-events-none absolute ${pieceAnimClass}`}
    style={{
      left: `${target.x - 6.25}%`,
      top: `${target.y - 6.25}%`,
      width: '12.5%',
      height: '12.5%',
    }}
  >
    {/* Subtle crimson radial heat bloom behind the victim */}
    <div
      className={`pointer-events-none absolute inset-[-18%] rounded-full ${heatAnimClass}`}
      style={{
        background:
          'radial-gradient(circle, rgba(239,68,68,0.92) 0%, rgba(220,38,38,0.55) 48%, rgba(185,28,28,0) 76%)',
      }}
    />
    <div className="relative h-full w-full">
      <ChessPieceSvg piece={piece} skin={pieceSkin} />
      {/* Gradual crimson tint wash so every piece skin turns unmistakably red */}
      <div
        className={`pointer-events-none absolute inset-[6%] rounded-full mix-blend-color ${heatAnimClass}`}
        style={{
          background: 'radial-gradient(circle, #ff1e1e 0%, #dc2626 70%, rgba(220,38,38,0.35) 100%)',
        }}
      />
      <div
        className={`pointer-events-none absolute inset-[10%] rounded-full mix-blend-screen ${heatAnimClass}`}
        style={{
          background:
            'radial-gradient(circle, rgba(255,60,40,0.68) 0%, rgba(220,38,38,0.38) 62%, transparent 100%)',
        }}
      />
    </div>
  </div>
);

/**
 * Levy Gotham Phase 1 -> Phase 2 Awakening Cutscene & Counter-Laser VFX:
 * - Dark screen flash (0 -> 380ms)
 * - 1.0s twin red eye-laser (380 -> 1380ms) while attacker gradually turns glowing red
 * - Realistic fireball explosion erupts at 1380ms when the attacker is obliterated
 */
export const LevyAwakeningVfx: React.FC<{
  vfx: VfxOverlay;
  origin: Point; // Levy's square center (percentage 0..100)
  target: Point; // Attacker's square center (percentage 0..100)
  pieceSkin: PieceSkinId;
}> = ({ vfx, origin, target, pieceSkin }) => {
  return (
    <div
      data-testid="levy-awakening-vfx"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      {/* Dark screen flash */}
      <div className="animate-levy-dark-flash absolute inset-0 bg-black" />

      {/* Attacking piece gradually turns red during the 1s laser, then vanishes into the explosion */}
      {vfx.targetPiece && (
        <LaseredVictimPiece
          piece={vfx.targetPiece}
          target={target}
          pieceSkin={pieceSkin}
          pieceAnimClass="animate-levy-attacker-disintegrate"
          heatAnimClass="animate-levy-awakening-heat"
        />
      )}

      {/* Clean, simple 1s red counter-laser beam */}
      <SimpleRedLaserSvg origin={origin} target={target} animClass="animate-levy-beam-fire" />

      {/* Realistic explosion sprite after the 1s laser finishes */}
      <ExplosionSpriteBurst target={target} animClass="animate-levy-awakening-explosion" />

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
 * Levy Gotham Phase 2 Skill 1 (Laser Eye) & Phase 2 Passive Counter-Laser:
 * - Twin red laser holds ~1 second while the targeted piece gradually turns red
 * - Once the laser finishes (~1s), the piece vanishes into a realistic fireball explosion
 */
export const LevyLaserEyeVfx: React.FC<{
  vfx?: VfxOverlay;
  origin: Point;
  target: Point;
  pieceSkin?: PieceSkinId;
}> = ({ vfx, origin, target, pieceSkin = 'neo' }) => {
  const obliteratedPiece = vfx?.targetPiece;

  return (
    <div
      data-testid="laser-eye-vfx"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      {/* Hit piece gradually turns glowing red across ~1s, then vanishes right as explosion hits */}
      {obliteratedPiece && (
        <LaseredVictimPiece
          piece={obliteratedPiece}
          target={target}
          pieceSkin={pieceSkin}
          pieceAnimClass="animate-levy-laser-victim"
          heatAnimClass="animate-levy-laser-heat"
        />
      )}

      {/* Clean 1s twin red eye-laser */}
      <SimpleRedLaserSvg
        origin={origin}
        target={target}
        animClass={obliteratedPiece ? 'animate-levy-eye-beam' : 'animate-levy-eye-beam-empty'}
      />

      {/* Realistic explosion sprite erupts right after the 1s laser finishes */}
      {obliteratedPiece && (
        <ExplosionSpriteBurst target={target} animClass="animate-levy-explosion-pop" />
      )}
    </div>
  );
};

/**
 * Levy Gotham Phase 2 Skill 2 — Annihilation (7.2s):
 * Creepy Slenderman-style analog-horror sequence synced to the 7.2s static audio:
 * 0.0s–2.25s: creeping darkness, trembling CRT static snow & faint ghostly glimpse of Levy's eyes
 * 2.25s–4.95s: escalating VHS static snow, horizontal tear bands & looming staring Levy apparition
 * 5.00s–5.25s: dead-silent pitch-black void drop (all other pieces silently vanish under cover)
 * 5.25s–7.20s: chopped glitch aftershocks & climax screech revealing only Levy left on the board
 */
export const LevyAnnihilationVfx: React.FC = () => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 160;
    const h = 90;
    canvas.width = w;
    canvas.height = h;
    const imgData = ctx.createImageData(w, h);
    const buf32 = new Uint32Array(imgData.data.buffer);
    let seed = 0x51e4d3a7;

    const drawStaticFrame = () => {
      // Fast xorshift32 PRNG for crisp authentic analog TV snow + horizontal glitch bands
      let x = seed;
      const band1Y = Math.abs((x = (x ^ (x << 13)) | 0) % h);
      const band2Y = Math.abs((x = (x ^ (x >>> 17)) | 0) % h);
      for (let row = 0; row < h; row++) {
        const isTearBand =
          (row >= band1Y && row <= band1Y + 2) || (row >= band2Y && row <= band2Y + 1);
        const isScanline = (row & 1) === 0;
        const rowOffset = row * w;
        for (let col = 0; col < w; col++) {
          x ^= x << 13;
          x ^= x >>> 17;
          x ^= x << 5;
          const r8 = x & 0xff;
          if (isTearBand) {
            // Harsh bright/crimson VHS horizontal tracking tear
            const bright = r8 > 90 ? 225 : 40;
            const redBoost = r8 > 175 ? 210 : bright;
            buf32[rowOffset + col] = (0xcc << 24) | (bright << 16) | (bright << 8) | redBoost;
          } else if (r8 > 224) {
            // Sharp white/grey analog snow speckle
            const v = isScanline ? 205 : 242;
            buf32[rowOffset + col] = (0xa8 << 24) | (v << 16) | (v << 8) | v;
          } else if (r8 > 214) {
            // Faint dark-crimson static corruption fleck
            buf32[rowOffset + col] = (0x8c << 24) | (0x18 << 16) | (0x14 << 8) | 0xb8;
          } else if (r8 < 42) {
            // Deep black static pit
            buf32[rowOffset + col] = 0x90000000;
          } else {
            // Subtle dark CRT grain
            const g = isScanline ? 18 : 38;
            buf32[rowOffset + col] = (0x38 << 24) | (g << 16) | (g << 8) | g;
          }
        }
      }
      seed = x;
      ctx.putImageData(imgData, 0, 0);
    };

    drawStaticFrame();
    const intervalId = window.setInterval(drawStaticFrame, 75);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div
      data-testid="levy-annihilation-vfx"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      {/* Suffocating dark analog vignette closing in around the screen */}
      <div
        className="animate-levy-annihilation-vignette-pulse absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.34) 14%, rgba(28, 4, 4, 0.82) 64%, rgba(0, 0, 0, 0.99) 100%)',
        }}
      />

      {/* Choreographed dead-void pitch-black strobes (including 5.00s–5.25s dead-silent drop) */}
      <div className="animate-levy-annihilation-blink absolute inset-0 bg-black" />

      {/* Subliminal staring apparition of Phase 2 Levy burning through the darkness & static */}
      <div className="animate-levy-annihilation-apparition absolute inset-0 flex items-center justify-center">
        <img
          src="/assets/aistudio/phase%202.png"
          alt=""
          aria-hidden="true"
          className="h-[80vmin] w-[80vmin] max-w-none select-none object-contain"
        />
      </div>

      {/* Authentic pixelated Slenderman analog TV static snow */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="animate-levy-annihilation-static absolute inset-0 h-full w-full"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Harsh horizontal VHS tracking tears & crimson/white chromatic interference */}
      <div
        className="animate-levy-annihilation-tears absolute -inset-x-8 inset-y-0"
        style={{
          backgroundImage:
            'linear-gradient(180deg, transparent 0%, transparent 14%, rgba(255,255,255,0.42) 14.3%, rgba(185,28,28,0.58) 14.9%, transparent 15.6%, transparent 41%, rgba(255,255,255,0.28) 41.3%, rgba(0,0,0,0.92) 42.4%, transparent 43.5%, transparent 67%, rgba(220,38,38,0.52) 67.5%, rgba(255,255,255,0.34) 68%, transparent 69%, transparent 84%, rgba(255,255,255,0.36) 84.3%, transparent 85.2%)',
        }}
      />
    </div>
  );
};

/**
 * Persistent creepy dark vignette / crimson-shadow shader applied around the borders of the chessboard
 * during and after Annihilation.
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

/**
 * Pure pitch-black board layer rendered strictly above the squares & direction dots (z-[24])
 * and strictly below the chess pieces (z-30) whenever Levy Gotham Phase 2 is active.
 */
export const LevyPhase2BlackoutLayer: React.FC = () => {
  return (
    <div
      data-testid="levy-phase2-blackout"
      aria-hidden="true"
      className="animate-levy-p2-blackout-in pointer-events-none absolute inset-0 z-[24] bg-black"
    />
  );
};

/**
 * Faint black border / shadow vignette layer rendered strictly ABOVE the pieces layer (z-[32])
 * so the eerie darkened border gently veils the perimeter of the pitch-black Phase 2 board.
 */
export const LevyPhase2BlackBorderOverlay: React.FC = () => {
  return (
    <div
      data-testid="levy-phase2-black-border"
      aria-hidden="true"
      className="animate-levy-p2-blackout-in pointer-events-none absolute inset-0 z-[32]"
      style={{
        boxShadow:
          'inset 0 0 36px 12px rgba(0, 0, 0, 0.9), inset 0 0 76px 20px rgba(0, 0, 0, 0.56)',
        background:
          'radial-gradient(ellipse at center, transparent 54%, rgba(0, 0, 0, 0.34) 76%, rgba(0, 0, 0, 0.84) 100%)',
      }}
    />
  );
};

/**
 * Realistic fireball explosion burst used as the taking/capture effect when Phase 2 Levy
 * captures any piece on the board.
 */
export const LevyCaptureExplosionVfx: React.FC<{
  target: Point;
}> = ({ target }) => {
  return (
    <div
      data-testid="levy-capture-explosion-vfx"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      <ExplosionSpriteBurst target={target} animClass="animate-levy-capture-explosion" />
    </div>
  );
};

const LEVY_COACH_AVATAR_URL = '/assets/aistudio/phase%20%201.png';

/**
 * Chess.com-style Coach Selection Speech Bubble shown the first time the player clicks Levy Gotham.
 */
export const LevyCoachChatbox: React.FC<{
  onDismiss?: () => void;
}> = ({ onDismiss }) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-50 flex justify-center px-3">
      <div
        data-testid="levy-coach-chatbox"
        role="status"
        aria-live="polite"
        onClick={onDismiss}
        className="animate-levy-coach-bubble pointer-events-auto flex w-full max-w-[400px] cursor-pointer items-center gap-3 rounded-[14px] border border-white/10 bg-[#211f1c]/95 px-3 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.72)] backdrop-blur-sm select-none"
      >
        {/* Levy Coach Avatar (left side, Chess.com coach selector framing) */}
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-[#2c2a27] ring-1 ring-white/10">
          <img
            src={LEVY_COACH_AVATAR_URL}
            alt="Coach Levy"
            draggable={false}
            className="h-full w-full scale-[1.18] object-cover object-top"
          />
        </div>

        {/* Authentic Chess.com White Speech Bubble with crisp left-pointing tail */}
        <div className="relative min-w-0 flex-1 rounded-[10px] border-b-2 border-[#d8d5d0] bg-white px-4 py-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.36)]">
          {/* Crisp left-pointing speech bubble triangle tail */}
          <svg
            width="11"
            height="18"
            viewBox="0 0 11 18"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -left-[9px] -translate-y-1/2"
          >
            <path d="M11 0 L0 9 L11 18 Z" fill="#ffffff" />
          </svg>
          <p
            className="m-0 text-[14.5px] leading-[1.32] font-bold tracking-[-0.012em] text-[#262421] sm:text-[15.5px]"
            style={{
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "Segoe UI", "Plus Jakarta Sans", Helvetica, Arial, sans-serif',
            }}
          >
            Choose me as your coach and I&apos;ll make you a better chess player!
          </p>
        </div>
      </div>
    </div>
  );
};
