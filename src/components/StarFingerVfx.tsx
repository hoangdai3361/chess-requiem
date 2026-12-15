import React from 'react';
import { VfxOverlay } from '../engine/types';

interface Point800 {
  x: number;
  y: number;
}

/**
 * Jotaro Kujo Active Skill 2: STAR FINGER! (1350ms)
 * Star Platinum erupts with violet-gold Stand energy at Jotaro's square and fires
 * a razor-sharp extending twin-finger lance across up to 3 squares in the chosen
 * direction, skewering enemy pieces with shock rings and starburst impacts.
 */
export const StarFingerVfx: React.FC<{
  vfx: VfxOverlay;
  origin: Point800;
  sqCenter: (row: number, col: number) => Point800;
}> = ({ vfx, origin, sqCenter }) => {
  const squares = vfx.squares && vfx.squares.length > 0 ? vfx.squares : [];
  const tipSq = squares[squares.length - 1] ?? {
    row: vfx.targetRow ?? vfx.originRow,
    col: vfx.targetCol ?? vfx.originCol,
  };
  const tip = sqCenter(tipSq.row, tipSq.col);
  const dx = tip.x - origin.x;
  const dy = tip.y - origin.y;
  const dist = Math.max(80, Math.hypot(dx, dy));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;

  return (
    <div
      data-testid="star-finger-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Brief Violet-Gold Stand Aura Vignette */}
      <div
        className="animate-sf-aura-flash absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${oxPct}% ${oyPct}%, rgba(168,85,247,0.34) 0%, rgba(56,189,248,0.14) 36%, rgba(15,8,32,0.44) 100%)`,
        }}
      />

      <svg
        viewBox="0 0 800 800"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sf-lance-outer" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7e22ce" stopOpacity="0.15" />
            <stop offset="30%" stopColor="#a855f7" stopOpacity="0.95" />
            <stop offset="82%" stopColor="#facc15" stopOpacity="1" />
            <stop offset="100%" stopColor="#fef9c3" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="sf-lance-core" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#fef08a" stopOpacity="1" />
          </linearGradient>
          <radialGradient id="sf-origin-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#a855f7" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Origin Star Platinum Charge Flare */}
        <g transform={`translate(${origin.x}, ${origin.y})`}>
          <circle
            cx="0"
            cy="0"
            r="68"
            fill="url(#sf-origin-glow)"
            className="animate-sf-shock-ring"
            style={{ transformOrigin: '0px 0px' }}
          />
          <circle
            cx="0"
            cy="0"
            r="52"
            fill="none"
            stroke="#c084fc"
            strokeWidth="4"
            strokeDasharray="16 8"
            className="animate-sf-shock-ring"
            style={{ transformOrigin: '0px 0px' }}
          />
        </g>

        {/* Extending Star Platinum Twin-Finger Kinetic Lance */}
        <g transform={`translate(${origin.x}, ${origin.y}) rotate(${angleDeg})`}>
          <g className="animate-sf-lance-extend" style={{ transformOrigin: '0px 0px' }}>
            {/* Outer Violet-Gold Energy Sheath */}
            <path
              d={`M 0 -17 L ${dist + 18} -9 L ${dist + 44} 0 L ${dist + 18} 9 L 0 17 Z`}
              fill="url(#sf-lance-outer)"
              opacity="0.92"
            />
            {/* Twin Extended Finger Beams (Index + Middle Finger Lance) */}
            <rect
              x="6"
              y="-9.5"
              width={dist + 22}
              height="6.2"
              rx="3.1"
              fill="url(#sf-lance-core)"
            />
            <rect
              x="6"
              y="3.3"
              width={dist + 22}
              height="6.2"
              rx="3.1"
              fill="url(#sf-lance-core)"
            />
            {/* Razor-Sharp Twin Tip Prongs */}
            <polygon
              points={`${dist + 16},-10 ${dist + 46},-5 ${dist + 24},-2`}
              fill="#fef9c3"
            />
            <polygon
              points={`${dist + 16},10 ${dist + 46},5 ${dist + 24},2`}
              fill="#fef9c3"
            />
            {/* High-Velocity Mach Rings Along Shaft */}
            {[0.25, 0.56, 0.85].map((ratio, idx) => (
              <ellipse
                key={ratio}
                cx={dist * ratio}
                cy="0"
                rx="7"
                ry={22 + idx * 5}
                fill="none"
                stroke={idx === 2 ? '#fde047' : '#d8b4fe'}
                strokeWidth="3"
                opacity="0.88"
              />
            ))}
            {/* Electric Stand Spark Filaments */}
            <path
              d={`M ${dist * 0.12} -14 L ${dist * 0.34} -26 L ${dist * 0.55} -12 L ${dist * 0.78} -24 L ${dist} -10`}
              fill="none"
              stroke="#67e8f9"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d={`M ${dist * 0.16} 14 L ${dist * 0.42} 25 L ${dist * 0.64} 11 L ${dist * 0.84} 23 L ${dist} 9`}
              fill="none"
              stroke="#facc15"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
        </g>

        {/* Piercing Starburst Impact on Each Targeted Square */}
        {squares.map((sq, idx) => {
          const pt = sqCenter(sq.row, sq.col);
          return (
            <g key={`${sq.row}-${sq.col}`} transform={`translate(${pt.x}, ${pt.y})`}>
              <g
                className="animate-sf-impact-star"
                style={{
                  transformOrigin: '0px 0px',
                  animationDelay: `${110 + idx * 75}ms`,
                }}
              >
                <circle
                  cx="0"
                  cy="0"
                  r="42"
                  fill="rgba(168, 85, 247, 0.24)"
                  stroke="#fde047"
                  strokeWidth="3.5"
                />
                {/* 4-Point Joestar / Star Platinum Impact Star */}
                <path
                  d="M 0 -46 L 8 -8 L 46 0 L 8 8 L 0 46 L -8 8 L -46 0 L -8 -8 Z"
                  fill="#fef9c3"
                  stroke="#a855f7"
                  strokeWidth="2"
                  opacity="0.92"
                />
              </g>
            </g>
          );
        })}
      </svg>

      {/* Kinetic Callout Banner */}
      <div className="animate-sf-banner absolute inset-x-0 top-[12%] flex flex-col items-center justify-center text-center">
        <div className="border-y border-amber-300/75 bg-gradient-to-r from-transparent via-[#2e1065]/92 to-transparent px-9 py-1.5 shadow-[0_0_28px_rgba(168,85,247,0.8)]">
          <div className="text-[10px] font-black tracking-[0.34em] text-amber-200 uppercase">
            STAR PLATINUM
          </div>
          <div className="text-lg font-black tracking-[0.18em] text-white drop-shadow-[0_0_12px_rgba(168,85,247,0.95)] sm:text-xl">
            STAR FINGER!
          </div>
        </div>
      </div>
    </div>
  );
};
