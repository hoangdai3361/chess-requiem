import React from 'react';
import { VfxOverlay } from '../engine/types';

interface Point800 {
  x: number;
  y: number;
}

const VOID_STAR_SEEDS = [
  { x: 6, y: 11, r: 1.5, c: '#ffe4e6' },
  { x: 16, y: 28, r: 2.2, c: '#fb7185' },
  { x: 25, y: 8, r: 1.3, c: '#fda4af' },
  { x: 34, y: 41, r: 1.9, c: '#fff1f2' },
  { x: 43, y: 19, r: 2.5, c: '#f43f5e' },
  { x: 52, y: 33, r: 1.4, c: '#ffe4e6' },
  { x: 63, y: 12, r: 2.1, c: '#fb7185' },
  { x: 74, y: 26, r: 1.6, c: '#fda4af' },
  { x: 85, y: 15, r: 2.3, c: '#fff1f2' },
  { x: 94, y: 39, r: 1.5, c: '#f43f5e' },
  { x: 11, y: 57, r: 2.0, c: '#fda4af' },
  { x: 22, y: 74, r: 1.6, c: '#fff1f2' },
  { x: 31, y: 62, r: 2.4, c: '#e11d48' },
  { x: 44, y: 83, r: 1.5, c: '#ffe4e6' },
  { x: 56, y: 69, r: 2.2, c: '#fb7185' },
  { x: 67, y: 88, r: 1.4, c: '#fda4af' },
  { x: 78, y: 61, r: 2.1, c: '#fff1f2' },
  { x: 89, y: 77, r: 1.7, c: '#f43f5e' },
  { x: 14, y: 92, r: 1.8, c: '#fb7185' },
  { x: 49, y: 49, r: 1.6, c: '#ffe4e6' },
];

const SHARD_CLIP_PATHS = [
  'polygon(0% 0%, 96% 2%, 100% 94%, 4% 100%)',
  'polygon(3% 0%, 100% 4%, 95% 100%, 0% 96%)',
  'polygon(0% 4%, 98% 0%, 100% 96%, 2% 99%)',
  'polygon(2% 2%, 100% 0%, 97% 97%, 0% 100%)',
];

/**
 * Continuous Moving Crimson Void Backdrop (z-0) rendered BEHIND the translucent
 * dissolved 8x8 square grid for the ENTIRE duration of Diavolo's Time Erase.
 * Features counter-swirling cosmic crimson/obsidian nebulae, dual parallax
 * drifting starfields, temporal fracture ribbons, and an abyssal vortex.
 */
export const DiavoloMovingVoidBackdrop: React.FC = () => {
  return (
    <div
      data-testid="diavolo-moving-void"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, #1c0313 0%, #0d010a 56%, #040006 100%)',
      }}
    >
      {/* Swirling Volumetric Crimson-Magenta Nebula Layer A */}
      <div
        className="animate-kc-void-nebula-a absolute -inset-[38%]"
        style={{
          background:
            'radial-gradient(ellipse 46% 34% at 32% 38%, rgba(225, 29, 72, 0.42) 0%, rgba(136, 19, 55, 0.18) 48%, transparent 74%), radial-gradient(ellipse 42% 36% at 72% 66%, rgba(190, 24, 93, 0.36) 0%, rgba(88, 28, 135, 0.18) 52%, transparent 76%)',
        }}
      />

      {/* Counter-Swirling Deep Violet-Crimson Nebula Layer B */}
      <div
        className="animate-kc-void-nebula-b absolute -inset-[42%]"
        style={{
          background:
            'radial-gradient(ellipse 44% 30% at 68% 30%, rgba(244, 63, 94, 0.34) 0%, rgba(159, 18, 57, 0.16) 50%, transparent 74%), radial-gradient(ellipse 48% 38% at 28% 72%, rgba(126, 34, 206, 0.28) 0%, rgba(76, 5, 25, 0.2) 55%, transparent 78%)',
        }}
      />

      {/* Abyssal Rotating Temporal Vortex Ring */}
      <div
        className="animate-kc-void-vortex absolute top-1/2 left-1/2 h-[112%] w-[112%] rounded-full"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg, rgba(244, 63, 94, 0.24) 55deg, transparent 115deg, rgba(251, 113, 133, 0.18) 190deg, transparent 250deg, rgba(190, 18, 60, 0.28) 315deg, transparent 360deg)',
          WebkitMaskImage:
            'radial-gradient(circle, transparent 16%, rgba(0,0,0,0.85) 54%, transparent 76%)',
          maskImage:
            'radial-gradient(circle, transparent 16%, rgba(0,0,0,0.85) 54%, transparent 76%)',
        }}
      />

      {/* Parallax Drifting Starfield & Crimson Void Dust — Near Stream (2x2 Seamless Tile) */}
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="none"
        className="animate-kc-void-stream-a absolute top-0 left-0 h-[200%] w-[200%] opacity-85"
        aria-hidden="true"
      >
        {[0, 100].map((ox) =>
          [0, 100].map((oy) => (
            <g key={`near-${ox}-${oy}`} transform={`translate(${ox}, ${oy})`}>
              {VOID_STAR_SEEDS.map((s, idx) => (
                <circle
                  key={idx}
                  cx={s.x}
                  cy={s.y}
                  r={s.r * 0.42}
                  fill={s.c}
                  opacity={idx % 3 === 0 ? 0.92 : 0.62}
                />
              ))}
              {/* Subtle Drifting Erased-Time Fracture Threads */}
              <path
                d="M 4 24 L 29 19 L 54 31 L 81 22 L 98 28"
                fill="none"
                stroke="rgba(251, 113, 133, 0.26)"
                strokeWidth="0.38"
              />
              <path
                d="M 0 74 L 24 81 L 52 69 L 76 78 L 100 72"
                fill="none"
                stroke="rgba(244, 63, 94, 0.22)"
                strokeWidth="0.32"
              />
            </g>
          ))
        )}
      </svg>

      {/* Parallax Drifting Starfield — Far Counter-Stream (2x2 Seamless Tile) */}
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="none"
        className="animate-kc-void-stream-b absolute top-0 left-0 h-[200%] w-[200%] opacity-55"
        aria-hidden="true"
      >
        {[0, 100].map((ox) =>
          [0, 100].map((oy) => (
            <g key={`far-${ox}-${oy}`} transform={`translate(${ox}, ${oy})`}>
              {VOID_STAR_SEEDS.map((s, idx) => (
                <circle
                  key={idx}
                  cx={(s.x * 1.37) % 100}
                  cy={(s.y * 1.19 + 17) % 100}
                  r={s.r * 0.28}
                  fill={idx % 2 === 0 ? '#fda4af' : '#e9d5ff'}
                  opacity={0.7}
                />
              ))}
            </g>
          ))
        )}
      </svg>

      {/* Floating Erased-Time Spatial Ribbon Streaks */}
      <div
        className="animate-kc-void-ribbon absolute top-[22%] -left-[20%] h-[9%] w-[140%]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(225,29,72,0.18) 28%, rgba(253,164,175,0.28) 50%, rgba(190,18,60,0.16) 74%, transparent 100%)',
        }}
      />
      <div
        className="animate-kc-void-ribbon absolute top-[68%] -left-[20%] h-[7%] w-[140%]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(159,18,57,0.18) 25%, rgba(244,63,94,0.24) 52%, rgba(126,34,206,0.16) 76%, transparent 100%)',
          animationDelay: '-4.2s',
        }}
      />
    </div>
  );
};

/**
 * Whole-Board 64-Tile Shatter & Dissolve Layer (z-[12], strictly ABOVE the moving
 * void backdrop & dissolved squares, strictly BELOW the chess pieces at z-30).
 * Starts intact in the active board skin's light/dark colors, cracks along glowing
 * crimson seams radiating from Diavolo's square, shatters outward into 64 tumbling
 * crystalline shards, and dissolves completely to reveal the moving void underneath!
 */
export const DiavoloBoardShatterLayer: React.FC<{
  originRow: number;
  originCol: number;
  flipped: boolean;
  lightColor: string;
  darkColor: string;
}> = ({ originRow, originCol, flipped, lightColor, darkColor }) => {
  const originDRow = flipped ? 7 - originRow : originRow;
  const originDCol = flipped ? 7 - originCol : originCol;

  return (
    <div
      data-testid="diavolo-board-shatter"
      className="pointer-events-none absolute inset-0 z-[12] grid grid-cols-8 grid-rows-8 overflow-hidden"
      aria-hidden="true"
    >
      {Array.from({ length: 64 }).map((_, idx) => {
        const dRow = Math.floor(idx / 8);
        const dCol = idx % 8;
        const row = flipped ? 7 - dRow : dRow;
        const col = flipped ? 7 - dCol : dCol;
        const isLight = (row + col) % 2 === 0;

        // Radial blast vector radiating outward from Diavolo's square
        const vecY = dRow - originDRow;
        const vecX = dCol - originDCol;
        const dist = Math.hypot(vecX, vecY);
        const normX = dist > 0.01 ? vecX / dist : ((idx % 2 === 0 ? 1 : -1) * 0.7);
        const normY = dist > 0.01 ? vecY / dist : -0.7;

        // Subtle deterministic swirl + radial velocity so the board breaks naturally
        const jitterSign = (idx * 7 + row * 3 + col * 5) % 2 === 0 ? 1 : -1;
        const blastMag = 145 + ((idx * 29) % 110);
        const txPct = Math.round(normX * blastMag - normY * 32 * jitterSign);
        const tyPct = Math.round(normY * blastMag + normX * 32 * jitterSign);
        const rotDeg = Math.round(jitterSign * (24 + ((idx * 19) % 52)));
        const jxPx = Math.round(normX * 4);
        const jyPx = Math.round(normY * 4);
        const delayMs = Math.round(dist * 64 + ((idx * 13) % 4) * 18);

        const tileStyle = {
          backgroundColor: isLight ? lightColor : darkColor,
          clipPath: SHARD_CLIP_PATHS[idx % SHARD_CLIP_PATHS.length],
          animationDelay: `${delayMs}ms`,
          boxShadow:
            'inset 0 0 0 1px rgba(251, 113, 133, 0.65), 0 0 14px rgba(225, 29, 72, 0.55)',
          '--kc-tx': `${txPct}%`,
          '--kc-ty': `${tyPct}%`,
          '--kc-rot': `${rotDeg}deg`,
          '--kc-jx': `${jxPx}px`,
          '--kc-jy': `${jyPx}px`,
          '--kc-jrot': `${jitterSign * 2.5}deg`,
        } as React.CSSProperties;

        return (
          <div
            key={idx}
            className="animate-kc-tile-shatter relative h-full w-full"
            style={tileStyle}
          >
            {/* Molten Crimson Fracture Vein Flashing Across Each Tile Before Break */}
            <svg
              viewBox="0 0 100 100"
              className="animate-kc-tile-crack absolute inset-0 h-full w-full"
              style={{ animationDelay: `${Math.max(0, delayMs - 40)}ms` }}
            >
              <path
                d={
                  idx % 2 === 0
                    ? 'M 0 18 L 44 46 L 62 38 L 100 84 M 44 46 L 26 100'
                    : 'M 100 16 L 56 48 L 36 42 L 0 88 M 56 48 L 76 100'
                }
                fill="none"
                stroke="#ffe4e6"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d={
                  idx % 2 === 0
                    ? 'M 0 18 L 44 46 L 62 38 L 100 84'
                    : 'M 100 16 L 56 48 L 36 42 L 0 88'
                }
                fill="none"
                stroke="#e11d48"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.55"
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Diavolo Active Skill 1 Foreground Cutscene: TIME ERASE (2300ms, z-50)
 * Plays above the pieces while DiavoloBoardShatterLayer breaks apart all 64 tiles
 * underneath: crimson shockwave, reality fracture web, horizontal glitch slices,
 * Epitaph foresight eye crest, and kinetic DIAVOLO · TIME ERASE banner.
 */
export const KingCrimsonTimeEraseVfx: React.FC<{
  origin: Point800;
}> = ({ origin }) => {
  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;

  return (
    <div
      data-testid="king-crimson-time-erase-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Initial Crimson Flash Accent (subtle so shattering board & moving void stay vivid) */}
      <div
        className="animate-kc-erase-backdrop absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${oxPct}% ${oyPct}%, rgba(244, 63, 94, 0.34) 0%, rgba(136, 19, 55, 0.24) 44%, rgba(17, 4, 12, 0.42) 100%)`,
        }}
      />

      {/* Horizontal Time-Skip Glitch Tear Bands */}
      {[12, 29, 48, 66, 82].map((topPct, idx) => (
        <div
          key={topPct}
          className={idx % 2 === 0 ? 'animate-kc-glitch-band-l' : 'animate-kc-glitch-band-r'}
          style={{
            position: 'absolute',
            left: '-6%',
            right: '-6%',
            top: `${topPct}%`,
            height: idx === 2 ? '8.5%' : '4.2%',
            background:
              idx % 2 === 0
                ? 'linear-gradient(90deg, transparent 0%, rgba(244,63,94,0.72) 22%, rgba(255,228,230,0.88) 50%, rgba(225,29,72,0.7) 78%, transparent 100%)'
                : 'linear-gradient(90deg, transparent 0%, rgba(190,18,60,0.68) 18%, rgba(251,113,133,0.8) 52%, rgba(159,18,57,0.65) 84%, transparent 100%)',
            mixBlendMode: 'screen',
            animationDelay: `${idx * 45}ms`,
          }}
        />
      ))}

      {/* Reality Fracture Web & Expanding Crimson Rings centered on Diavolo */}
      <svg
        viewBox="0 0 800 800"
        className="animate-kc-fracture-web absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="kc-erase-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff1f2" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#fb7185" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#be123c" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Expanding Double Shockwave */}
        <circle
          cx={origin.x}
          cy={origin.y}
          r="95"
          fill="url(#kc-erase-core)"
          className="animate-kc-erase-pulse"
          style={{ transformOrigin: `${origin.x}px ${origin.y}px` }}
        />
        <circle
          cx={origin.x}
          cy={origin.y}
          r="130"
          fill="none"
          stroke="#fda4af"
          strokeWidth="5"
          strokeDasharray="24 10 8 10"
          className="animate-kc-erase-ring"
          style={{ transformOrigin: `${origin.x}px ${origin.y}px` }}
        />

        {/* Shattered Time Crack Lines */}
        {[0, 42, 88, 134, 185, 228, 275, 318].map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const midLen = 190 + (idx % 3) * 55;
          const endLen = 520;
          const mx = origin.x + Math.cos(rad) * midLen + Math.sin(rad) * (idx % 2 === 0 ? 22 : -22);
          const my = origin.y + Math.sin(rad) * midLen - Math.cos(rad) * (idx % 2 === 0 ? 22 : -22);
          const ex = origin.x + Math.cos(rad) * endLen;
          const ey = origin.y + Math.sin(rad) * endLen;
          return (
            <path
              key={deg}
              d={`M ${origin.x} ${origin.y} L ${mx} ${my} L ${ex} ${ey}`}
              fill="none"
              stroke={idx % 2 === 0 ? '#ffe4e6' : '#fb7185'}
              strokeWidth={idx % 2 === 0 ? 3.2 : 2.1}
              strokeLinecap="round"
              opacity="0.9"
            />
          );
        })}

        {/* Epitaph Foresight Eye Crest above Diavolo */}
        <g transform={`translate(${origin.x}, ${Math.max(76, origin.y - 68)})`}>
          <path
            d="M -38 0 Q 0 -24 38 0 Q 0 24 -38 0 Z"
            fill="#4c0519"
            stroke="#fda4af"
            strokeWidth="2.8"
          />
          <circle cx="0" cy="0" r="10.5" fill="#e11d48" stroke="#fff1f2" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="4.5" fill="#4ade80" />
        </g>
      </svg>

      {/* Kinetic Title Banner */}
      <div className="animate-kc-banner absolute inset-x-0 top-[14%] flex flex-col items-center justify-center text-center">
        <div
          className="border-y border-rose-300/75 bg-gradient-to-r from-transparent via-[#4c0519]/92 to-transparent px-10 py-2 shadow-[0_0_32px_rgba(225,29,72,0.75)]"
        >
          <div className="text-[11px] font-black tracking-[0.34em] text-rose-200 uppercase">
            DIAVOLO · KING CRIMSON
          </div>
          <div className="text-xl font-black tracking-[0.18em] text-white drop-shadow-[0_0_12px_rgba(244,63,94,0.95)] sm:text-2xl">
            TIME ERASE
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Persistent Crimson Erased-Time Frame & HUD Overlay (z-[35]) rendered while
 * Diavolo's Time Erase extra turns are active (`timeStopSource === 'time_erase'`).
 * Leaves the center crystal-clear so the living DiavoloMovingVoidBackdrop underneath
 * shines cleanly through the dissolved chessboard grid!
 */
export const KingCrimsonTimeEraseField: React.FC<{
  remainingTurns: number;
}> = ({ remainingTurns }) => {
  return (
    <div
      data-testid="time-erase-field"
      className="pointer-events-none absolute inset-0 z-[35] overflow-hidden border-[3px] border-rose-500/80"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 54%, rgba(76,5,25,0.42) 100%)',
        boxShadow: 'inset 0 0 42px rgba(225, 29, 72, 0.52)',
      }}
    >
      {/* Top Indicator */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 rounded-[5px] border border-rose-300/65 bg-[#3a0715]/92 px-3 py-1 text-[11px] font-extrabold tracking-[0.14em] text-rose-100 uppercase shadow-[0_0_18px_rgba(225,29,72,0.7)]">
        Time Erased · {remainingTurns} {remainingTurns === 1 ? 'Move' : 'Moves'} Left
      </div>
    </div>
  );
};

/**
 * King Crimson Active Skill 2: CRIMSON CHOP (1350ms)
 * Leaves 3 staggered crimson time-skip afterimage phantoms from origin to target,
 * flashes a reality-tear vector line, and delivers a razor-sharp diagonal crimson
 * karate chop arc that shatters the victim's square.
 */
export const KingCrimsonChopVfx: React.FC<{
  vfx: VfxOverlay;
  origin: Point800;
  target: Point800;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const dist = Math.hypot(dx, dy);

  const echoes = [0.05, 0.36, 0.68].map((t, idx) => ({
    x: origin.x + dx * t,
    y: origin.y + dy * t,
    opacity: 0.35 + idx * 0.2,
    delayMs: idx * 65,
  }));

  return (
    <div
      data-testid="king-crimson-chop-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Brief Crimson Vignette Flash */}
      <div
        className="animate-kc-chop-flash absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(225,29,72,0.08) 35%, rgba(76,5,25,0.48) 100%)',
        }}
      />

      <svg
        viewBox="0 0 800 800"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="kc-chop-beam" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#e11d48" stopOpacity="0" />
            <stop offset="50%" stopColor="#fb7185" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#fff1f2" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="kc-chop-arc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff1f2" />
            <stop offset="45%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>
        </defs>

        {/* Staggered Crimson Time-Skip Phantom Silhouettes */}
        {echoes.map((e, idx) => (
          <g
            key={idx}
            className="animate-kc-phantom-echo"
            style={{
              transformOrigin: `${e.x}px ${e.y}px`,
              animationDelay: `${e.delayMs}ms`,
            }}
          >
            <polygon
              points={`${e.x},${e.y - 34} ${e.x + 26},${e.y} ${e.x},${e.y + 34} ${e.x - 26},${e.y}`}
              fill="rgba(225, 29, 72, 0.36)"
              stroke="#fda4af"
              strokeWidth="2.4"
              opacity={e.opacity}
            />
          </g>
        ))}

        {/* High-Speed Time-Skip Vector Beam */}
        {dist > 4 && (
          <g transform={`translate(${origin.x}, ${origin.y}) rotate(${angleDeg})`}>
            <rect
              x="0"
              y="-10"
              width={dist}
              height="20"
              rx="10"
              fill="url(#kc-chop-beam)"
              className="animate-kc-skip-streak"
            />
          </g>
        )}

        {/* Lethal Diagonal Crimson Chop Slash Arc on Target */}
        <g transform={`translate(${target.x}, ${target.y})`}>
          <g className="animate-kc-chop-slash" style={{ transformOrigin: '0px 0px' }}>
            {/* Sweeping Crescent Blade */}
            <path
              d="M -78 -56 Q 8 -14 78 62 Q 2 18 -78 -56 Z"
              fill="url(#kc-chop-arc)"
            />
            <line
              x1="-84"
              y1="-60"
              x2="84"
              y2="66"
              stroke="#fff1f2"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            {/* Impact Shockwave Ring */}
            <circle
              cx="0"
              cy="0"
              r="56"
              fill="none"
              stroke="#fb7185"
              strokeWidth="4.5"
              strokeDasharray="18 8"
            />
            {/* Crimson Shatter Shards */}
            {[
              [-54, -22],
              [56, -34],
              [-42, 46],
              [52, 44],
              [12, -60],
              [-14, 58],
            ].map(([sx, sy], i) => (
              <polygon
                key={i}
                points={`${sx},${sy - 8} ${sx + 7},${sy} ${sx},${sy + 8} ${sx - 7},${sy}`}
                fill={i % 2 === 0 ? '#ffe4e6' : '#e11d48'}
              />
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
};

/**
 * Regular Move VFX: Instant Crimson Time-Skip trail (560ms)
 */
export const KingCrimsonMoveVfx: React.FC<{
  origin: Point800;
  target: Point800;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const midX = origin.x + dx * 0.5;
  const midY = origin.y + dy * 0.5;

  return (
    <div
      data-testid="king-crimson-move-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 800 800"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        {/* Origin Crimson Glitch Diamond */}
        <polygon
          points={`${origin.x},${origin.y - 32} ${origin.x + 24},${origin.y} ${origin.x},${origin.y + 32} ${origin.x - 24},${origin.y}`}
          fill="rgba(225, 29, 72, 0.35)"
          stroke="#fda4af"
          strokeWidth="2.5"
          className="animate-kc-phantom-echo"
          style={{ transformOrigin: `${origin.x}px ${origin.y}px` }}
        />
        {/* Midpoint Echo */}
        <polygon
          points={`${midX},${midY - 26} ${midX + 20},${midY} ${midX},${midY + 26} ${midX - 20},${midY}`}
          fill="rgba(244, 63, 94, 0.28)"
          stroke="#fb7185"
          strokeWidth="2"
          className="animate-kc-phantom-echo"
          style={{ transformOrigin: `${midX}px ${midY}px`, animationDelay: '55ms' }}
        />
        {/* Horizontal Glitch Tear at Arrival */}
        <rect
          x={target.x - 52}
          y={target.y - 4}
          width="104"
          height="8"
          rx="4"
          fill="#ffe4e6"
          className="animate-kc-skip-streak"
          style={{ transformOrigin: `${target.x}px ${target.y}px` }}
        />
        <circle
          cx={target.x}
          cy={target.y}
          r="34"
          fill="none"
          stroke="#f43f5e"
          strokeWidth="3.5"
          className="animate-kc-phantom-echo"
          style={{ transformOrigin: `${target.x}px ${target.y}px` }}
        />
      </svg>
    </div>
  );
};

/**
 * Regular Capture VFX: Brutal Crimson Ambush Burst (680ms)
 */
export const KingCrimsonCaptureVfx: React.FC<{
  origin: Point800;
  target: Point800;
}> = ({ origin, target }) => {
  return (
    <div
      data-testid="king-crimson-capture-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 800 800"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        {/* Origin Fade Ghost */}
        <polygon
          points={`${origin.x},${origin.y - 30} ${origin.x + 22},${origin.y} ${origin.x},${origin.y + 30} ${origin.x - 22},${origin.y}`}
          fill="rgba(225,29,72,0.34)"
          stroke="#fda4af"
          strokeWidth="2"
          className="animate-kc-phantom-echo"
          style={{ transformOrigin: `${origin.x}px ${origin.y}px` }}
        />
        {/* Crimson Chop Cross-Slash at Target (separate translate group from CSS transform animation) */}
        <g transform={`translate(${target.x}, ${target.y})`}>
          <g className="animate-kc-chop-slash" style={{ transformOrigin: '0px 0px' }}>
            <circle cx="0" cy="0" r="46" fill="rgba(225, 29, 72, 0.28)" stroke="#fda4af" strokeWidth="4" />
            <line x1="-62" y1="-48" x2="62" y2="48" stroke="#fff1f2" strokeWidth="6" strokeLinecap="round" />
            <line x1="-54" y1="-42" x2="54" y2="42" stroke="#e11d48" strokeWidth="11" strokeLinecap="round" opacity="0.55" />
          </g>
        </g>
      </svg>
    </div>
  );
};
