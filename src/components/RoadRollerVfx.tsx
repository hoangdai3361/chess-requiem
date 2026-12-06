import React from 'react';
import { ChessPieceSvg } from '../data/skins';
import { Color, PieceSkinId, VfxOverlay } from '../engine/types';

interface BoardPoint {
  x: number;
  y: number;
}

const ROAD_ROLLER_FOCUS_RAYS = Array.from({ length: 32 }, (_, i) => {
  const a0 = (i / 32) * Math.PI * 2 + (i % 2 === 0 ? 0.02 : -0.015);
  const spread = i % 3 === 0 ? 0.022 : 0.011;
  const inner = 290 + ((i * 47) % 72);
  const outer = 1600;
  const x1 = 400 + Math.cos(a0 - spread) * outer;
  const y1 = 400 + Math.sin(a0 - spread) * outer;
  const x2 = 400 + Math.cos(a0) * inner;
  const y2 = 400 + Math.sin(a0) * inner;
  const x3 = 400 + Math.cos(a0 + spread) * outer;
  const y3 = 400 + Math.sin(a0 + spread) * outer;
  return {
    id: i,
    points: `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}`,
    fill: i % 5 === 0 ? '#facc15' : i % 7 === 0 ? '#f97316' : '#09090b',
  };
});

const ROAD_ROLLER_DEBRIS = [
  { id: 0, dx: -135, dy: -92, rot: -210, pts: '4,14 16,2 30,10 24,26 6,24' },
  { id: 1, dx: 130, dy: -98, rot: 225, pts: '2,12 18,4 28,16 14,26' },
  { id: 2, dx: -148, dy: 42, rot: -165, pts: '6,8 22,2 30,18 16,26 4,20' },
  { id: 3, dx: 148, dy: 48, rot: 195, pts: '4,16 14,2 28,8 24,24 8,24' },
  { id: 4, dx: -72, dy: -138, rot: -260, pts: '4,10 18,4 24,18 8,22' },
  { id: 5, dx: 76, dy: -134, rot: 245, pts: '2,14 14,2 26,12 18,24' },
  { id: 6, dx: -68, dy: 118, rot: -140, pts: '6,6 22,4 26,18 12,24' },
  { id: 7, dx: 74, dy: 122, rot: 155, pts: '4,12 16,4 28,14 16,24' },
];

/**
 * Handcrafted JoJo-style Yellow-and-Black Construction Road Roller SVG
 * complete with heavy ribbed steel drum, caution hazard stripes, cab roof,
 * exhaust stack, headlights, and DIO silhouette riding atop the hood.
 */
const RoadRollerMachineSvg: React.FC<{
  dioColor: Color;
  pieceSkin: PieceSkinId;
}> = ({ dioColor, pieceSkin }) => (
  <div className="flex h-full w-full items-center justify-center select-none">
    <div className="relative aspect-[260/190] w-full">
      {/* DIO flipped upside down and pressed flush onto the Road Roller cab roof as he slams it down */}
      <div
        data-testid="dio-road-roller-rider"
        className="pointer-events-none absolute left-[60%] bottom-[75.5%] z-20 h-[50%] w-[36.5%] drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]"
        style={{ transform: 'translateX(-50%) rotate(180deg)' }}
      >
        <ChessPieceSvg
          piece={{ type: 'n', color: dioColor, tier: 'anime', heroId: 'dio' }}
          skin={pieceSkin}
          className="h-full w-full"
        />
      </div>

      <svg viewBox="0 0 260 190" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="rr-body-yellow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="32%" stopColor="#facc15" />
          <stop offset="78%" stopColor="#ca8a04" />
          <stop offset="100%" stopColor="#713f12" />
        </linearGradient>
        <linearGradient id="rr-drum-steel" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="30%" stopColor="#64748b" />
          <stop offset="72%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="rr-cab-glass" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.92" />
        </linearGradient>
        <pattern id="rr-hazard-stripes" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="8" height="16" fill="#facc15" />
          <rect x="8" width="8" height="16" fill="#09090b" />
        </pattern>
        <filter id="rr-aura-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.88" />
        </filter>
      </defs>

      <g filter="url(#rr-aura-shadow)">
        {/* Rear exhaust stack & dark soot plume */}
        <path
          d="M 190 48 L 194 20 L 208 16 L 204 48 Z"
          fill="#27272a"
          stroke="#09090b"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="206" cy="8" r="8" fill="#18181b" opacity="0.72" />
        <circle cx="218" cy="-2" r="11" fill="#27272a" opacity="0.52" />

        {/* Driver canopy / cab frame */}
        <path
          d="M 122 34 L 202 34 L 210 50 L 116 50 Z"
          fill="url(#rr-body-yellow)"
          stroke="#09090b"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect
          x="128"
          y="50"
          width="66"
          height="40"
          rx="3"
          fill="url(#rr-cab-glass)"
          stroke="#09090b"
          strokeWidth="4"
        />
        <line x1="162" y1="50" x2="162" y2="90" stroke="#09090b" strokeWidth="3.5" />

        {/* Massive engine hood & upper yellow chassis */}
        <path
          d="M 52 72 L 128 66 L 128 88 L 222 86 L 236 122 L 42 126 Z"
          fill="url(#rr-body-yellow)"
          stroke="#09090b"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        {/* Engine vent louvers */}
        <path
          d="M 66 84 L 112 81 M 64 93 L 112 90 M 62 102 L 112 99"
          stroke="#713f12"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Caution hazard bumper stripe */}
        <rect
          x="44"
          y="112"
          width="186"
          height="14"
          rx="2"
          fill="url(#rr-hazard-stripes)"
          stroke="#09090b"
          strokeWidth="3.5"
        />

        {/* Heavy articulated front fork & hydraulic arms clamping the giant drum */}
        <path
          d="M 38 106 L 86 106 L 96 142 L 28 142 Z"
          fill="#eab308"
          stroke="#09090b"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Glowing amber headlights */}
        <circle cx="48" cy="88" r="7" fill="#fef08a" stroke="#09090b" strokeWidth="2.8" />
        <circle cx="48" cy="88" r="3.5" fill="#ffffff" />

        {/* Rear heavy lugged tractor wheel */}
        <circle cx="194" cy="138" r="34" fill="#18181b" stroke="#09090b" strokeWidth="4" />
        <circle cx="194" cy="138" r="24" fill="#27272a" stroke="#52525b" strokeWidth="3" strokeDasharray="8 6" />
        <circle cx="194" cy="138" r="13" fill="#facc15" stroke="#09090b" strokeWidth="3" />
        <circle cx="194" cy="138" r="5" fill="#09090b" />

        {/* Colossal Front Steel Crushing Roller Drum */}
        <rect
          x="16"
          y="120"
          width="112"
          height="56"
          rx="22"
          fill="url(#rr-drum-steel)"
          stroke="#09090b"
          strokeWidth="5"
        />
        {/* Specular metallic reflection band & steel ribs */}
        <rect x="24" y="128" width="96" height="10" rx="5" fill="#f8fafc" opacity="0.45" />
        <line x1="42" y1="122" x2="42" y2="174" stroke="#0f172a" strokeWidth="3" opacity="0.65" />
        <line x1="72" y1="122" x2="72" y2="174" stroke="#0f172a" strokeWidth="3" opacity="0.65" />
        <line x1="102" y1="122" x2="102" y2="174" stroke="#0f172a" strokeWidth="3" opacity="0.65" />
        {/* Side hub cap */}
        <circle cx="28" cy="148" r="10" fill="#eab308" stroke="#09090b" strokeWidth="3" />
      </g>
      </svg>
    </div>
  </div>
);

/**
 * DIO Killer Move: ROAD ROLLER DA! (5.04s Sakuga Cinematic synced to road_roller_29e19772.mp4)
 * - 0.00s - 0.65s (0% - 13%): DIO flares golden Stand energy & flies skyward out of the board.
 * - 0.65s - 2.42s (13% - 48%): Aerial suspension ("ROADA ROLLA DA!") + shrinking hazard target lock on the 2x2 area.
 * - 2.42s - 2.74s (48% - 54.4%): Sudden sky drop as DIO brings down the Road Roller onto the aimed 2x2 target.
 * - 2.74s - 4.15s (54.4% - 82%): Massive slam synced to the 2.74s audio impact, asphalt crater, debris, & crushing rumble.
 * - 4.15s - 5.04s (82% - 100%): DIO leaps cleanly back down onto his original square.
 */
export const RoadRollerVfx: React.FC<{
  vfx: VfxOverlay;
  origin: BoardPoint;
  flipped: boolean;
  pieceSkin: PieceSkinId;
}> = ({ vfx, origin, flipped, pieceSkin }) => {
  const squares = vfx.squares && vfx.squares.length > 0
    ? vfx.squares
    : [{ row: vfx.targetRow ?? vfx.originRow, col: vfx.targetCol ?? vfx.originCol }];

  const dRows = squares.map((s) => (flipped ? 7 - s.row : s.row));
  const dCols = squares.map((s) => (flipped ? 7 - s.col : s.col));
  const minR = Math.min(...dRows);
  const maxR = Math.max(...dRows);
  const minC = Math.min(...dCols);
  const maxC = Math.max(...dCols);

  const areaLeftPct = minC * 12.5;
  const areaTopPct = minR * 12.5;
  const areaWidthPct = (maxC - minC + 1) * 12.5;
  const areaHeightPct = (maxR - minR + 1) * 12.5;
  const targetCenterXPct = areaLeftPct + areaWidthPct / 2;
  const targetCenterYPct = areaTopPct + areaHeightPct / 2;

  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;
  const dioColor: Color = vfx.pieceColor ?? 'b';
  const bannerPosClass = targetCenterYPct > 50 ? 'top-[4%]' : 'bottom-[4%]';

  return (
    <div
      data-testid="dio-road-roller-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Dramatic Stand atmosphere vignette keeping center crystal-clear */}
      <div
        className="animate-rr-vignette absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(250,204,21,0) 30%, rgba(9,9,11,0.5) 72%, rgba(9,9,11,0.84) 100%)',
        }}
      />

      {/* High-contrast impact flash centered on the 2x2 slam point right at 2.74s (54.4%) */}
      <div
        className="animate-rr-flash absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${targetCenterXPct}% ${targetCenterYPct}%, rgba(255,255,255,0.98) 0%, rgba(254,240,138,0.84) 28%, rgba(245,158,11,0.22) 56%, rgba(245,158,11,0) 76%)`,
        }}
      />

      {/* Outer-rim manga speedlines */}
      <svg
        viewBox="0 0 800 800"
        className="animate-rr-speedlines absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        {ROAD_ROLLER_FOCUS_RAYS.map((ray) => (
          <polygon key={ray.id} points={ray.points} fill={ray.fill} opacity="1" />
        ))}
      </svg>

      {/* Origin Square: DIO takeoff golden flare + fly-out + return landing */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: '12.5%',
          height: '12.5%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* Takeoff golden ring */}
        <div
          className="animate-rr-takeoff-ring absolute inset-[-20%] rounded-full border-2 border-amber-300"
          style={{
            background: 'radial-gradient(circle, rgba(254,240,138,0.55) 0%, rgba(234,179,8,0) 75%)',
            boxShadow: '0 0 22px rgba(250,204,21,0.85)',
          }}
        />
        {/* Return landing golden ring */}
        <div
          className="animate-rr-return-ring absolute inset-[-22%] rounded-full border-2 border-yellow-200"
          style={{
            background: 'radial-gradient(circle, rgba(250,204,21,0.6) 0%, rgba(234,179,8,0) 74%)',
            boxShadow: '0 0 24px rgba(250,204,21,0.9)',
          }}
        />
        {/* Animated DIO piece flying off the board (0-13%) and dropping back (82-98%) */}
        <div
          data-testid="dio-road-roller-actor"
          className="animate-rr-dio-flight relative z-30 h-full w-full"
        >
          <ChessPieceSvg
            piece={{ type: 'n', color: dioColor, tier: 'anime', heroId: 'dio' }}
            skin={pieceSkin}
            className="h-full w-full drop-shadow-[0_6px_14px_rgba(250,204,21,0.85)]"
          />
        </div>
      </div>

      {/* Aimed 2x2 Target Area: growing shadow, hazard reticle, crushed asphalt crater & debris */}
      <div
        className="absolute"
        style={{
          left: `${targetCenterXPct}%`,
          top: `${targetCenterYPct}%`,
          width: `${areaWidthPct}%`,
          height: `${areaHeightPct}%`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* Pre-impact hazard reticle & ominous descending shadow */}
        <div
          className="animate-rr-shadow absolute inset-[4%] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(9,9,11,0.84) 0%, rgba(9,9,11,0.45) 60%, rgba(9,9,11,0) 78%)',
          }}
        />
        <div className="animate-rr-reticle absolute inset-0 rounded-md border-[3px] border-dashed border-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.85),inset_0_0_16px_rgba(245,158,11,0.22)]" />

        {/* Post-impact cracked asphalt crater & radial shockwave */}
        <svg
          viewBox="0 0 200 200"
          className="animate-rr-crater absolute inset-[-18%] h-[136%] w-[136%] overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="rr-crater-fill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="28%" stopColor="#facc15" stopOpacity="0.92" />
              <stop offset="62%" stopColor="#ea580c" stopOpacity="0.78" />
              <stop offset="86%" stopColor="#18181b" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="88" fill="url(#rr-crater-fill)" />
          <circle cx="100" cy="100" r="80" fill="none" stroke="#fef08a" strokeWidth="2.8" />
          <g fill="none" stroke="#09090b" strokeWidth="3.2" strokeLinecap="round">
            <path d="M 100 100 L 58 46 L 26 24" />
            <path d="M 100 100 L 146 52 L 178 26" />
            <path d="M 100 100 L 52 146 L 22 174" />
            <path d="M 100 100 L 148 148 L 176 176" />
            <path d="M 100 100 L 102 32 M 100 100 L 96 172" />
            <path d="M 100 100 L 30 98 M 100 100 L 172 104" />
          </g>
        </svg>

        {/* Flying asphalt / concrete shards blasting outward at 2.74s */}
        <div className="pointer-events-none absolute inset-0">
          {ROAD_ROLLER_DEBRIS.map((shard) => (
            <svg
              key={shard.id}
              viewBox="0 0 32 28"
              className="animate-rr-debris absolute top-1/2 left-1/2 h-[20%] w-[20%] overflow-visible"
              style={
                {
                  '--rr-dx': `${shard.dx}%`,
                  '--rr-dy': `${shard.dy}%`,
                  '--rr-rot': `${shard.rot}deg`,
                } as React.CSSProperties
              }
            >
              <polygon
                points={shard.pts}
                fill={shard.id % 2 === 0 ? '#57534e' : '#facc15'}
                stroke="#09090b"
                strokeWidth="2.4"
              />
            </svg>
          ))}
        </div>

        {/* The Road Roller itself plunging down from off-board and slamming at 2.74s! */}
        <div
          data-testid="dio-road-roller-machine"
          className="animate-rr-machine absolute inset-[-20%] z-20"
          style={{ filter: 'drop-shadow(0 0 18px rgba(250,204,21,0.48))' }}
        >
          <RoadRollerMachineSvg dioColor={dioColor} pieceSkin={pieceSkin} />
        </div>
      </div>

      {/* Cut-in banner placed opposite the 2x2 target so the Road Roller stays clear */}
      <div
        className={`animate-rr-banner absolute inset-x-0 ${bannerPosClass} flex flex-col items-center justify-center text-center`}
      >
        <div className="inline-flex flex-col items-center border-y-[2.5px] border-[#09090b] bg-[#09090b]/92 px-5 py-1 shadow-[0_5px_0_rgba(234,179,8,0.95),0_10px_24px_rgba(0,0,0,0.85)]">
          <span className="text-[9px] font-black tracking-[0.32em] text-amber-300 uppercase">
            DIO · ロードローラーだッ!!
          </span>
          <span
            className="text-lg font-black italic tracking-[0.12em] text-white uppercase sm:text-xl"
            style={{ textShadow: '0 2px 0 #ca8a04' }}
          >
            ROADA ROLLA DA!
          </span>
        </div>
      </div>
    </div>
  );
};
