import React from 'react';
import { VfxOverlay } from '../engine/types';

interface BoardPoint {
  x: number; // 0..800 board SVG space
  y: number;
}

/**
 * Gojo Satoru Ultimate — HOLLOW PURPLE ("虚式「茈」") (3.0s JJK Sakuga Sequence)
 * Preserves exact 3.0s timing & test hooks (`hollow-purple-beam`, `hollow-purple-blue`,
 * `hollow-purple-red`, `hollow-purple-orb`) while rendering rich 3D depth & detail:
 * - Stage 0: Deep Limitless abyssal vignette + tilted 3D Infinity seal beneath Gojo
 * - Stage 1 (0–40%): Volumetric Lapse Blue & Reversal Red spheres with tilted 3D accretion rings
 * - Stage 2 (38–63%): Collision impact shockwave + dark-horizon Hollow Purple singularity with
 *   3D spinning plasma disc & crackling spatial lightning
 * - Stage 3 (62–100%): Reality-carving Void Erasure beam corridor, Mach crescent shock-rings,
 *   crackling spatial lightning, & staggered vaporized square craters
 */
export const HollowPurpleVfx: React.FC<{
  vfx: VfxOverlay;
  origin: BoardPoint;
  flipped: boolean;
  sqCenter: (row: number, col: number) => BoardPoint;
}> = ({ vfx, origin, flipped, sqCenter }) => {
  const dir = vfx.direction ?? {
    dr: Math.sign((vfx.targetRow ?? vfx.originRow) - vfx.originRow),
    dc: Math.sign((vfx.targetCol ?? vfx.originCol) - vfx.originCol),
  };
  const sDr = (flipped ? -1 : 1) * dir.dr;
  const sDc = (flipped ? -1 : 1) * dir.dc;
  const angle = (Math.atan2(sDr, sDc) * 180) / Math.PI;
  const raySquares = vfx.squares ?? [];

  let beamLenPct = 120;
  if (raySquares.length > 0) {
    const lastSq = raySquares[raySquares.length - 1];
    const endPt = sqCenter(lastSq.row, lastSq.col);
    beamLenPct = (Math.hypot(endPt.x - origin.x, endPt.y - origin.y) / 800) * 100 + 10;
  }

  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;

  return (
    <React.Fragment>
      {/* Ambient Limitless abyssal depth darkening around the board */}
      <div
        className="animate-hp-atmosphere absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(59,7,100,0.08) 20%, rgba(15,5,32,0.58) 78%, rgba(4,2,14,0.82) 100%)',
        }}
      />

      {/* Tilted 3D Infinity spatial seal anchored beneath Gojo's origin square */}
      <div
        className="animate-hp-origin-seal absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: '28%',
          height: '28%',
        }}
      >
        <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible">
          <defs>
            <radialGradient id="hp-seal-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f5d0fe" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#9333ea" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="88" fill="url(#hp-seal-glow)" />
          <circle
            cx="100"
            cy="100"
            r="84"
            fill="none"
            stroke="#c084fc"
            strokeWidth="3"
            strokeDasharray="16 8 4 8"
          />
          <circle
            cx="100"
            cy="100"
            r="64"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.2"
            strokeDasharray="10 10"
            opacity="0.8"
          />
        </svg>
      </div>

      {/* Staggered spatial-rift vaporization craters along each erased square */}
      {raySquares.map((sq, i) => {
        const dR = flipped ? 7 - sq.row : sq.row;
        const dC = flipped ? 7 - sq.col : sq.col;
        return (
          <div
            key={`${vfx.id}-sq-${i}`}
            className="animate-hp-tile absolute"
            style={{
              left: `${dC * 12.5}%`,
              top: `${dR * 12.5}%`,
              width: '12.5%',
              height: '12.5%',
              animationDelay: `${i * 44}ms`,
            }}
          >
            {/* Glowing abyssal void scorch crater */}
            <div
              className="absolute inset-[6%] rounded-md"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.88) 0%, rgba(216,180,254,0.72) 28%, rgba(126,34,206,0.62) 62%, rgba(9,9,11,0.82) 100%)',
                boxShadow:
                  '0 0 18px rgba(168,85,247,0.75), inset 0 0 14px rgba(15,5,30,0.9)',
              }}
            />
            {/* Spatial fracture cracks & rising void shards */}
            <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
              <path
                d="M 14 20 L 44 48 L 32 62 L 64 84 M 84 18 L 54 46 L 76 66 M 20 78 L 48 52"
                fill="none"
                stroke="#09090b"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 14 20 L 44 48 L 32 62 L 64 84 M 84 18 L 54 46 L 76 66"
                fill="none"
                stroke="#e9d5ff"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
        );
      })}

      {/* Outer rotated firing corridor (never animated itself so angle stays exact) */}
      <div
        data-testid="hollow-purple-beam"
        data-angle={Math.round(angle)}
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct - 6.5}%`,
          width: `${beamLenPct}%`,
          height: '13%',
          transform: `rotate(${angle}deg)`,
          transformOrigin: '0% 50%',
        }}
      >
        {/* Stage 3A: Outer dark abyssal void shadow carving depth behind the beam */}
        <div
          className="animate-hp-trail absolute inset-y-[6%] left-0 right-0 origin-left rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,5,32,0) 0%, rgba(30,10,60,0.82) 18%, rgba(88,28,135,0.72) 55%, rgba(168,85,247,0.88) 100%)',
            boxShadow:
              '0 0 38px rgba(147,51,234,0.85), 0 8px 24px rgba(0,0,0,0.85)',
          }}
        />

        {/* Stage 3B: High-luminance plasma corridor + razor white inner filament */}
        <div
          className="animate-hp-trail absolute inset-y-[26%] left-0 right-0 origin-left rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(168,85,247,0.18) 0%, rgba(216,180,254,0.88) 38%, #f5d0fe 78%, #ffffff 100%)',
            boxShadow: '0 0 26px #e879f9, 0 0 54px #9333ea',
          }}
        />

        {/* Stage 3C: Crackling Limitless lightning & erasure shear waves down the beam */}
        <svg
          viewBox="0 0 400 100"
          preserveAspectRatio="none"
          className="animate-hp-beam-arcs absolute inset-0 h-full w-full origin-left overflow-visible"
        >
          <path
            d="M 10 50 L 68 24 L 112 68 L 168 20 L 222 76 L 284 26 L 340 62 L 392 48"
            fill="none"
            stroke="#f5d0fe"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M 24 54 L 84 74 L 142 28 L 196 70 L 256 22 L 316 74 L 386 50"
            fill="none"
            stroke="#c084fc"
            strokeWidth="2.4"
            strokeLinejoin="round"
            opacity="0.88"
          />
          {/* Traveling Mach erasure shock-crescents along corridor */}
          <path
            d="M 120 12 Q 146 50 120 88"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.82"
          />
          <path
            d="M 240 8 Q 272 50 240 92"
            fill="none"
            stroke="#f0abfc"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M 335 12 Q 368 50 335 88"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.9"
          />
        </svg>

        {/* Stage 1A: Cursed Technique Amplification — BLUE (3D gravitational vortex orb) */}
        <div
          data-testid="hollow-purple-blue"
          className="animate-hp-blue absolute flex items-center justify-center"
          style={{
            left: '0%',
            top: '50%',
            width: 'clamp(48px, 8.2vw, 72px)',
            height: 'clamp(48px, 8.2vw, 72px)',
          }}
        >
          {/* Tilted 3D cyan accretion ring */}
          <div
            className="animate-hp-ring-spin-a absolute inset-[-18%] rounded-full border-[3px] border-sky-300/90"
            style={{
              boxShadow: '0 0 18px #38bdf8, inset 0 0 12px #0284c7',
            }}
          />
          {/* Volumetric Blue core */}
          <div
            className="absolute inset-[10%] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 38% 36%, #ffffff 0%, #bae6fd 24%, #0ea5e9 56%, #1e3a8a 86%, rgba(15,23,42,0) 100%)',
              boxShadow:
                '0 0 26px #38bdf8, 0 0 54px #0284c7, inset 0 0 14px #ffffff',
            }}
          />
        </div>

        {/* Stage 1B: Cursed Technique Reversal — RED (3D repulsion plasma orb) */}
        <div
          data-testid="hollow-purple-red"
          className="animate-hp-red absolute flex items-center justify-center"
          style={{
            left: '0%',
            top: '50%',
            width: 'clamp(48px, 8.2vw, 72px)',
            height: 'clamp(48px, 8.2vw, 72px)',
          }}
        >
          {/* Counter-tilted 3D scarlet accretion ring */}
          <div
            className="animate-hp-ring-spin-b absolute inset-[-18%] rounded-full border-[3px] border-rose-300/90"
            style={{
              boxShadow: '0 0 18px #f43f5e, inset 0 0 12px #be123c',
            }}
          />
          {/* Volumetric Red core */}
          <div
            className="absolute inset-[10%] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 38% 36%, #ffffff 0%, #fecdd3 24%, #ef4444 56%, #7f1d1d 86%, rgba(69,10,10,0) 100%)',
              boxShadow:
                '0 0 26px #f43f5e, 0 0 54px #dc2626, inset 0 0 14px #ffffff',
            }}
          />
        </div>

        {/* Stage 2A: Fusion Collision Starburst + Dual-Ring Shockwave */}
        <div
          className="animate-hp-flash absolute flex items-center justify-center"
          style={{
            left: '0%',
            top: '50%',
            width: 'clamp(74px, 12vw, 108px)',
            height: 'clamp(74px, 12vw, 108px)',
          }}
        >
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle, #ffffff 0%, #f5d0fe 32%, rgba(168,85,247,0.75) 62%, rgba(88,28,135,0) 100%)',
              boxShadow: '0 0 42px #f0abfc, 0 0 78px #9333ea',
            }}
          />
          <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible">
            <polygon
              points="80,2 92,62 152,42 104,78 158,92 100,98 136,144 86,108 78,158 68,104 20,136 58,92 4,76 60,68 32,20 72,62"
              fill="#ffffff"
              stroke="#581c87"
              strokeWidth="3"
              opacity="0.92"
            />
          </svg>
        </div>

        {/* Stage 2B & 3: Fused Hollow Purple Imaginary Mass Singularity */}
        <div
          data-testid="hollow-purple-orb"
          className="animate-hp-orb absolute flex items-center justify-center"
          style={{
            top: '50%',
            width: 'clamp(62px, 10.6vw, 94px)',
            height: 'clamp(62px, 10.6vw, 94px)',
          }}
        >
          {/* Outer dark event-horizon shadow halo */}
          <div
            className="absolute inset-[-12%] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(168,85,247,0.5) 45%, rgba(15,5,32,0.88) 72%, rgba(0,0,0,0) 100%)',
              boxShadow: '0 10px 28px rgba(0,0,0,0.85), 0 0 56px #7e22ce',
            }}
          />

          {/* Tilted 3D orbital plasma accretion ring 1 */}
          <div
            className="animate-hp-ring-spin-a absolute inset-[-22%] rounded-full border-[3.5px] border-fuchsia-300"
            style={{
              boxShadow: '0 0 22px #e879f9, inset 0 0 14px #9333ea',
            }}
          />

          {/* Counter-tilted 3D plasma ring 2 */}
          <div
            className="animate-hp-ring-spin-b absolute inset-[-16%] rounded-full border-[2.5px] border-dashed border-violet-200"
            style={{
              boxShadow: '0 0 16px #c084fc',
            }}
          />

          {/* Incandescent volumetric Hollow Purple sphere */}
          <div
            className="absolute inset-[10%] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 36% 34%, #ffffff 0%, #fae8ff 20%, #d946ef 48%, #7e22ce 74%, #1e0536 94%, rgba(15,5,32,0) 100%)',
              boxShadow:
                '0 0 32px #f5d0fe, 0 0 68px #a855f7, 0 0 105px #6b21a8, inset 0 0 18px #ffffff',
            }}
          />

          {/* Crackling Limitless lightning corona around the fused orb */}
          <svg
            viewBox="0 0 140 140"
            className="animate-hp-orb-lightning absolute inset-[-14%] h-[128%] w-[128%] overflow-visible"
          >
            <path
              d="M 70 8 L 78 28 L 96 18 L 86 42 M 130 68 L 108 62 L 122 88 L 98 84 M 66 132 L 58 108 L 38 122 L 52 98 M 10 72 L 32 76 L 18 52 L 42 58"
              fill="none"
              stroke="#fae8ff"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </React.Fragment>
  );
};
