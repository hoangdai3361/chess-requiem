import React from 'react';

interface BoardPoint {
  x: number; // 0..800 board SVG space
  y: number;
}

/**
 * Handcrafted SVG Golden Stand Fist ("The World") oriented pointing RIGHT (+X axis).
 * Bold black-ink manga outlines, golden plating, and DIO's signature emerald heart cuff/knuckle accent.
 */
const TheWorldFistSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="tw-gold-main" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="48%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#a16207" />
      </linearGradient>
      <linearGradient id="tw-gold-bright" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#fef08a" stopOpacity="0.2" />
      </linearGradient>
    </defs>
    {/* Heavy golden bracer with dark ink outline */}
    <path
      d="M 6 28 L 42 22 L 42 74 L 6 68 Z"
      fill="#18181b"
      stroke="#09090b"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <path
      d="M 32 21 L 66 18 L 66 78 L 32 75 Z"
      fill="url(#tw-gold-main)"
      stroke="#09090b"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    {/* Signature emerald-green heart plate on wrist */}
    <path
      d="M 49 38 C 45 32, 37 36, 39 45 C 41 52, 49 58, 49 58 C 49 58, 57 52, 59 45 C 61 36, 53 32, 49 38 Z"
      fill="#10b981"
      stroke="#09090b"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    {/* Clenched golden Stand fist */}
    <path
      d="M 62 14 L 114 13 Q 132 14 134 32 L 134 64 Q 132 82 112 82 L 62 79 Z"
      fill="url(#tw-gold-main)"
      stroke="#09090b"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    {/* Angular knuckle armor ridges */}
    <path
      d="M 106 16 L 106 79 M 106 34 L 133 34 M 106 50 L 134 50 M 106 66 L 132 66"
      stroke="#713f12"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Emerald knuckle studs */}
    <circle cx="118" cy="25" r="3.2" fill="#34d399" stroke="#09090b" strokeWidth="1.5" />
    <circle cx="120" cy="42" r="3.2" fill="#34d399" stroke="#09090b" strokeWidth="1.5" />
    <circle cx="120" cy="58" r="3.2" fill="#34d399" stroke="#09090b" strokeWidth="1.5" />
    {/* Folded thumb */}
    <path
      d="M 74 58 Q 92 52 108 58 Q 112 72 96 78 L 72 76 Z"
      fill="#facc15"
      stroke="#09090b"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    {/* Crisp metallic highlight */}
    <path d="M 68 22 L 100 21 L 94 30 L 66 30 Z" fill="url(#tw-gold-bright)" />
    {/* Blazing white-gold leading edge */}
    <path
      d="M 134 24 Q 140 48 134 72"
      fill="none"
      stroke="#ffffff"
      strokeWidth="4"
      strokeLinecap="round"
      opacity="0.95"
    />
  </svg>
);

/**
 * Gojo Satoru Regular Move — Volumetric Limitless Spatial Compression Warp (460ms)
 * 3D-tilted Infinity origin implosion, layered spatial rift ribbon, & grounded Six Eyes arrival seal.
 */
export const GojoMoveVfx: React.FC<{
  origin: BoardPoint;
  target: BoardPoint;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return null;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const lenPct = (dist / 800) * 100;
  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;
  const txPct = (target.x / 800) * 100;
  const tyPct = (target.y / 800) * 100;

  return (
    <div
      data-testid="gojo-move-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Origin 3D collapsing Infinity seal + abyssal spatial pinpoint */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: '20%',
          height: '20%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-gojo-warp-origin-plane absolute inset-[10%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(9,9,11,0.88) 0%, rgba(56,189,248,0.42) 48%, rgba(139,92,246,0.28) 72%, rgba(0,0,0,0) 100%)',
            border: '2.5px solid rgba(125,211,252,0.88)',
            boxShadow: '0 8px 20px rgba(0,0,0,0.8), 0 0 22px rgba(56,189,248,0.75)',
          }}
        />
        <svg
          viewBox="0 0 140 140"
          className="animate-gojo-warp-origin absolute inset-0 h-full w-full overflow-visible"
        >
          <circle
            cx="70"
            cy="70"
            r="50"
            fill="none"
            stroke="#09090b"
            strokeWidth="7"
          />
          <circle
            cx="70"
            cy="70"
            r="50"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeDasharray="16 8"
          />
          <circle
            cx="70"
            cy="70"
            r="32"
            fill="none"
            stroke="#c084fc"
            strokeWidth="2.5"
            strokeDasharray="8 6"
          />
        </svg>
      </div>

      {/* Layer 2: Multi-layered Limitless spatial distortion corridor */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: `${lenPct}%`,
          height: '12%',
          transform: `translate(0%, -50%) rotate(${angleDeg}deg)`,
          transformOrigin: '0% 50%',
        }}
      >
        {/* Dark indigo depth shadow wake */}
        <div
          className="animate-gojo-warp-streak absolute inset-y-[12%] left-0 right-0 rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,23,42,0) 0%, rgba(76,29,149,0.55) 45%, rgba(56,189,248,0.65) 100%)',
            boxShadow: '0 6px 16px rgba(0,0,0,0.75)',
          }}
        />
        {/* Luminous cyan-white warp core */}
        <div
          className="animate-gojo-warp-streak absolute inset-y-[32%] left-0 right-0 rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(99,102,241,0) 0%, rgba(56,189,248,0.88) 42%, #e0f2fe 82%, #ffffff 100%)',
            boxShadow: '0 0 22px rgba(56,189,248,0.95), 0 0 36px rgba(139,92,246,0.65)',
          }}
        />
        {/* Spatial shard streaks along vector */}
        <svg
          viewBox="0 0 240 60"
          preserveAspectRatio="none"
          className="animate-gojo-warp-streak h-full w-full overflow-visible"
        >
          <polygon points="55,14 82,19 64,25" fill="#7dd3fc" stroke="#09090b" strokeWidth="1.2" />
          <polygon points="135,38 168,34 150,46" fill="#c084fc" stroke="#09090b" strokeWidth="1.2" />
          <polygon points="182,16 212,22 192,26" fill="#ffffff" />
        </svg>
      </div>

      {/* Layer 3: Grounded 3D Six Eyes arrival portal & optical star flare */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '24%',
          height: '24%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-gojo-move-ground absolute inset-[10%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(224,242,254,0.45) 0%, rgba(56,189,248,0.34) 48%, rgba(15,23,42,0.78) 72%, rgba(0,0,0,0) 84%)',
            border: '2px solid rgba(125,211,252,0.85)',
            boxShadow: '0 10px 22px rgba(0,0,0,0.85), 0 0 24px rgba(56,189,248,0.65)',
          }}
        />
        <svg
          viewBox="0 0 140 140"
          className="animate-gojo-warp-arrival absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="gojo-move-star" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <filter id="gojo-move-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.88" />
            </filter>
          </defs>
          <g filter="url(#gojo-move-shadow)">
            <circle
              cx="70"
              cy="70"
              r="48"
              fill="none"
              stroke="#09090b"
              strokeWidth="7"
            />
            <circle
              cx="70"
              cy="70"
              r="48"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3.5"
              strokeDasharray="18 8 6 8"
            />
            <polygon
              points="70,8 79,56 132,70 79,84 70,132 61,84 8,70 61,56"
              fill="url(#gojo-move-star)"
              stroke="#09090b"
              strokeWidth="3"
              strokeLinejoin="miter"
            />
            <circle cx="70" cy="70" r="10" fill="#ffffff" />
          </g>
        </svg>
      </div>
    </div>
  );
};

/**
 * Gojo Satoru Capture Move — Volumetric Cursed Technique Lapse: Blue & Six Eyes Execution (640ms)
 * Grounded 3D gravitational crater, dual counter-tilted cyan/violet orbital rings, bevel-shaded
 * starburst, directional Six Eyes optical cross-flare, and spatial shards.
 */
export const GojoCaptureVfx: React.FC<{
  origin: BoardPoint;
  target: BoardPoint;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const txPct = (target.x / 800) * 100;
  const tyPct = (target.y / 800) * 100;

  return (
    <div
      data-testid="gojo-capture-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Ground-plane 3D gravitational distortion crater & shadow */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '32%',
          height: '32%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-gojo-cap-ground absolute inset-[4%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.44) 0%, rgba(124,58,237,0.36) 46%, rgba(9,9,11,0.86) 68%, rgba(0,0,0,0) 80%)',
            border: '2.5px solid rgba(186,230,253,0.88)',
            boxShadow: '0 12px 28px rgba(0,0,0,0.9), 0 0 34px rgba(56,189,248,0.68)',
          }}
        />
      </div>

      {/* Layer 2: Volumetric cyan-violet Lapse bloom core */}
      <div
        className="animate-gojo-cap-ring absolute rounded-full"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '26%',
          height: '26%',
          background:
            'radial-gradient(circle, #ffffff 0%, #bae6fd 26%, rgba(56,189,248,0.84) 54%, rgba(124,58,237,0.48) 76%, rgba(0,0,0,0) 100%)',
          boxShadow: '0 0 32px #38bdf8, 0 0 58px #7c3aed',
        }}
      />

      {/* Layer 3: 3D-tilted spiraling Lapse vortex rings */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '31%',
          height: '31%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-gojo-cap-vortex h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="gojo-cap-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <linearGradient id="gojo-cap-violet" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f5d0fe" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#4c1d95" />
            </linearGradient>
            <filter id="gojo-cap-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#000000" floodOpacity="0.9" />
            </filter>
          </defs>
          <g filter="url(#gojo-cap-shadow)">
            <path
              d="M 100 14 A 86 86 0 0 1 184 86"
              fill="none"
              stroke="#09090b"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M 100 14 A 86 86 0 0 1 184 86"
              fill="none"
              stroke="url(#gojo-cap-cyan)"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M 100 186 A 86 86 0 0 1 16 114"
              fill="none"
              stroke="#09090b"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M 100 186 A 86 86 0 0 1 16 114"
              fill="none"
              stroke="url(#gojo-cap-violet)"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle
              cx="100"
              cy="100"
              r="62"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="3"
              strokeDasharray="14 8"
            />
          </g>
        </svg>
      </div>

      {/* Layer 4: Depth-shaded black-ink Limitless starburst */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '29%',
          height: '29%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-gojo-cap-burst h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="gojo-burst-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="45%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#4338ca" />
            </linearGradient>
          </defs>
          <polygon
            points="100,6 113,68 162,24 132,78 194,72 138,104 190,144 128,126 150,186 106,138 94,194 84,134 38,176 68,120 8,128 62,96 14,54 74,74 48,16 90,66"
            fill="url(#gojo-burst-grad)"
            stroke="#09090b"
            strokeWidth="5.5"
            strokeLinejoin="miter"
          />
          <polygon
            points="100,34 110,78 146,54 124,94 166,100 124,114 148,148 108,124 96,166 86,122 50,144 74,108 36,96 76,86 54,50 92,76"
            fill="#e0f2fe"
          />
          <circle cx="100" cy="100" r="24" fill="#ffffff" stroke="#09090b" strokeWidth="3" />
        </svg>
      </div>

      {/* Layer 5: Directional Six Eyes optical star-flare slicing across the impact */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '30%',
          height: '18%',
          transform: `translate(-50%, -50%) rotate(${angleDeg}deg)`,
        }}
      >
        <svg viewBox="0 0 220 100" className="animate-gojo-cap-flare h-full w-full overflow-visible">
          <polygon
            points="0,50 92,38 110,4 128,38 220,50 128,62 110,96 92,62"
            fill="#ffffff"
            stroke="#09090b"
            strokeWidth="4.5"
          />
          <polygon
            points="22,50 95,43 110,14 125,43 198,50 125,57 110,86 95,57"
            fill="#bae6fd"
          />
        </svg>
      </div>

      {/* Layer 6: Parallax flying cyan & violet spatial shards */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '30%',
          height: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-dio-ts-shards-fg h-full w-full overflow-visible"
        >
          <polygon points="30,52 48,58 36,68 24,60" fill="#7dd3fc" stroke="#09090b" strokeWidth="2.2" />
          <polygon points="164,46 180,36 172,56 156,58" fill="#c084fc" stroke="#09090b" strokeWidth="2.2" />
          <polygon points="156,146 176,160 158,166 146,154" fill="#38bdf8" stroke="#09090b" strokeWidth="2.2" />
          <polygon points="36,146 48,156 32,164 24,152" fill="#ffffff" stroke="#09090b" strokeWidth="2.2" />
        </svg>
      </div>
    </div>
  );
};

/**
 * Ryomen Sukuna Regular Move — Volumetric King of Curses Shadow-Crimson Flash Step (450ms)
 * 3D-tilted dark cursed ground rift, layered obsidian-crimson blade streak, & twin arrival glint.
 */
export const SukunaMoveVfx: React.FC<{
  origin: BoardPoint;
  target: BoardPoint;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return null;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const lenPct = (dist / 800) * 100;
  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;
  const txPct = (target.x / 800) * 100;
  const tyPct = (target.y / 800) * 100;

  return (
    <div
      data-testid="sukuna-move-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Origin 3D cursed shadow crater & jagged ink seal */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: '20%',
          height: '20%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-sukuna-move-ground absolute inset-[12%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(9,9,11,0.92) 0%, rgba(153,27,27,0.48) 54%, rgba(220,38,38,0.22) 76%, rgba(0,0,0,0) 100%)',
            border: '2px solid rgba(239,68,68,0.8)',
            boxShadow: '0 8px 18px rgba(0,0,0,0.88), 0 0 18px rgba(220,38,38,0.6)',
          }}
        />
        <svg
          viewBox="0 0 120 120"
          className="animate-sukuna-step-origin absolute inset-0 h-full w-full overflow-visible"
        >
          <polygon
            points="60,8 70,38 100,20 82,50 112,62 80,72 96,102 64,84 56,112 46,80 16,96 34,66 8,54 38,44 24,16 54,36"
            fill="#09090b"
            stroke="#dc2626"
            strokeWidth="4"
          />
          <polygon
            points="60,24 66,46 86,34 74,54 96,60 72,66 84,88 62,74 56,94 50,72 28,84 42,64 22,56 44,50 34,30 56,44"
            fill="#ef4444"
            opacity="0.72"
          />
        </svg>
      </div>

      {/* Layer 2: Multi-layered obsidian & crimson speed-slash corridor */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: `${lenPct}%`,
          height: '13%',
          transform: `translate(0%, -50%) rotate(${angleDeg}deg)`,
          transformOrigin: '0% 50%',
        }}
      >
        <svg
          viewBox="0 0 240 60"
          preserveAspectRatio="none"
          className="animate-sukuna-step-streak h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="sukuna-step-blade" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#450a0a" />
              <stop offset="45%" stopColor="#dc2626" />
              <stop offset="85%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
            <filter id="sukuna-step-shadow" x="-10%" y="-30%" width="120%" height="160%">
              <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.9" />
            </filter>
          </defs>
          <g filter="url(#sukuna-step-shadow)">
            <polygon
              points="0,30 70,16 58,24 160,8 144,20 240,30 144,40 160,52 58,36 70,44"
              fill="url(#sukuna-step-blade)"
              stroke="#09090b"
              strokeWidth="4"
              strokeLinejoin="miter"
            />
            <polygon points="18,30 140,22 234,30 140,38" fill="#fef2f2" />
            {/* Jagged flanking ink micro-slashes */}
            <polygon points="48,8 92,13 62,16" fill="#09090b" stroke="#ef4444" strokeWidth="1" />
            <polygon points="118,46 168,48 134,55" fill="#09090b" stroke="#ef4444" strokeWidth="1" />
          </g>
        </svg>
      </div>

      {/* Layer 3: Grounded 3D arrival scorch + beveled twin slash glint */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '22%',
          height: '22%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-sukuna-move-ground absolute inset-[12%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(239,68,68,0.4) 0%, rgba(127,29,29,0.5) 52%, rgba(9,9,11,0.88) 76%, rgba(0,0,0,0) 100%)',
            border: '2px solid rgba(248,113,113,0.82)',
            boxShadow: '0 10px 20px rgba(0,0,0,0.9), 0 0 20px rgba(220,38,38,0.65)',
          }}
        />
        <svg
          viewBox="0 0 120 120"
          className="animate-sukuna-step-arrive absolute inset-0 h-full w-full overflow-visible"
        >
          <path
            d="M 14 106 Q 58 54 106 14 Q 64 64 14 106 Z"
            fill="#ffffff"
            stroke="#09090b"
            strokeWidth="5"
          />
          <path d="M 22 98 Q 60 60 98 22" fill="none" stroke="#ef4444" strokeWidth="4.5" strokeLinecap="round" />
          <path
            d="M 24 28 L 92 94"
            stroke="#09090b"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M 24 28 L 92 94"
            stroke="#ef4444"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};

/**
 * Ryomen Sukuna Capture Move — Volumetric DISMANTLE ("解") Cross-Slash Execution (640ms)
 * Grounded 3D obsidian-crimson scorch crater, bevel-shaded cursed burst, multi-layered X-slashes
 * with secondary cleave scars, flying crimson shards, and depth-extruded "解" kanji stamp.
 */
export const SukunaCaptureVfx: React.FC<{
  target: BoardPoint;
}> = ({ target }) => {
  const txPct = (target.x / 800) * 100;
  const tyPct = (target.y / 800) * 100;

  return (
    <div
      data-testid="sukuna-capture-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Ground-plane 3D Dismantle impact crater & blood-ink shadow */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '32%',
          height: '32%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-sukuna-cap-ground absolute inset-[4%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(239,68,68,0.44) 0%, rgba(153,27,27,0.48) 46%, rgba(9,9,11,0.9) 68%, rgba(0,0,0,0) 80%)',
            border: '2.5px solid rgba(248,113,113,0.85)',
            boxShadow: '0 12px 28px rgba(0,0,0,0.92), 0 0 34px rgba(220,38,38,0.68)',
          }}
        />
      </div>

      {/* Layer 2: Depth-shaded crimson & obsidian cursed execution burst */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '30%',
          height: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-sukuna-cap-burst h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="sukuna-cap-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="55%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#18181b" />
            </linearGradient>
            <filter id="sukuna-cap-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.92" />
            </filter>
          </defs>
          <g filter="url(#sukuna-cap-shadow)">
            <polygon
              points="100,4 114,64 166,18 134,76 196,68 140,104 192,144 130,126 154,186 106,138 92,196 82,134 34,176 66,120 4,128 60,96 12,54 74,74 44,16 90,66"
              fill="url(#sukuna-cap-grad)"
              stroke="#09090b"
              strokeWidth="6"
              strokeLinejoin="miter"
            />
            <circle
              cx="100"
              cy="100"
              r="58"
              fill="rgba(9,9,11,0.4)"
              stroke="#dc2626"
              strokeWidth="4"
              strokeDasharray="18 8"
            />
            <polygon
              points="100,34 112,78 148,54 126,96 164,104 122,116 144,152 106,126 94,164 84,122 50,144 74,106 38,94 78,84 56,50 92,74"
              fill="#f87171"
            />
          </g>
        </svg>
      </div>

      {/* Layer 3: Slash 1 — Primary diagonal Dismantle crescent blade */}
      <svg
        viewBox="0 0 220 220"
        className="animate-sukuna-slash-a absolute overflow-visible"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '34%',
          height: '34%',
        }}
      >
        <path
          d="M 10 24 Q 112 90 210 196 Q 104 130 10 24 Z"
          fill="#ffffff"
          stroke="#09090b"
          strokeWidth="6.5"
          strokeLinejoin="miter"
        />
        <path
          d="M 20 34 Q 110 100 200 186"
          fill="none"
          stroke="#ef4444"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M 48 16 L 166 132"
          fill="none"
          stroke="#09090b"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>

      {/* Layer 4: Slash 2 — Counter-diagonal Dismantle crescent blade */}
      <svg
        viewBox="0 0 220 220"
        className="animate-sukuna-slash-b absolute overflow-visible"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '34%',
          height: '34%',
        }}
      >
        <path
          d="M 210 22 Q 112 92 10 198 Q 106 128 210 22 Z"
          fill="#ffffff"
          stroke="#09090b"
          strokeWidth="6.5"
          strokeLinejoin="miter"
        />
        <path
          d="M 200 32 Q 110 102 20 188"
          fill="none"
          stroke="#dc2626"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M 174 16 L 54 136"
          fill="none"
          stroke="#09090b"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>

      {/* Layer 5: Parallax flying obsidian & crimson shards */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '30%',
          height: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-dio-ts-shards-fg h-full w-full overflow-visible"
        >
          <polygon points="28,46 48,54 34,66 20,56" fill="#ef4444" stroke="#09090b" strokeWidth="2.4" />
          <polygon points="164,42 182,32 174,54 156,56" fill="#09090b" stroke="#ef4444" strokeWidth="2" />
          <polygon points="156,146 178,162 158,168 146,154" fill="#dc2626" stroke="#09090b" strokeWidth="2.4" />
          <polygon points="34,146 48,158 30,168 22,154" fill="#ffffff" stroke="#09090b" strokeWidth="2.4" />
        </svg>
      </div>

      {/* Layer 6: Depth-extruded crimson-black manga kanji stamp ("解") */}
      <div
        className="animate-sukuna-kanji absolute flex items-center justify-center"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
        }}
      >
        <span
          className="text-3xl font-black text-red-500 sm:text-4xl"
          style={{
            WebkitTextStroke: '2.2px #09090b',
            textShadow:
              '0 3px 0 #09090b, 2px 6px 0 #450a0a, 0 0 20px rgba(239,68,68,0.9)',
          }}
        >
          解
        </span>
      </div>
    </div>
  );
};

/**
 * DIO Regular Move — Volumetric Time Skip Chronal Tear & 3D Clockwork Portal (560ms)
 * Multi-layered depth:
 * 1. Origin: 3D-tilted collapsing brass/emerald clockwork gyroscope + temporal void singularity
 * 2. Corridor: Razor spatial fracture rift + suspended golden time-glass shards snapping shut
 * 3. Target: Grounded perspective shadow & shockwave plane + beveled metallic Stand gear dial +
 *    advancing clock hands + volumetric emerald-gold bloom & parallax shards
 */
export const DioTimeSkipMoveVfx: React.FC<{
  origin: BoardPoint;
  target: BoardPoint;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const lenPct = (dist / 800) * 100;
  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;
  const txPct = (target.x / 800) * 100;
  const tyPct = (target.y / 800) * 100;

  return (
    <div
      data-testid="dio-timeskip-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* LAYER 1: Origin Collapsing Temporal Singularity & 3D Gyroscope */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: '21%',
          height: '21%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* Ground-plane ambient occlusion + emerald-gold vortex shadow */}
        <div
          className="animate-dio-ts-void-implode absolute inset-[14%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(9,9,11,0.92) 0%, rgba(16,185,129,0.34) 44%, rgba(250,204,21,0.22) 68%, rgba(0,0,0,0) 100%)',
            boxShadow: '0 0 22px rgba(250,204,21,0.45), inset 0 0 18px rgba(0,0,0,0.9)',
          }}
        />
        {/* Tilted 3D clockwork ring collapsing inward */}
        <div
          className="animate-dio-ts-gyro-out absolute inset-0"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id="dio-ts-brass-orig" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="45%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#713f12" />
              </linearGradient>
              <filter id="dio-ts-shadow-orig" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.85" />
              </filter>
            </defs>
            <g filter="url(#dio-ts-shadow-orig)">
              <circle
                cx="80"
                cy="80"
                r="58"
                fill="none"
                stroke="#18181b"
                strokeWidth="9"
              />
              <circle
                cx="80"
                cy="80"
                r="58"
                fill="none"
                stroke="url(#dio-ts-brass-orig)"
                strokeWidth="4.5"
                strokeDasharray="18 7 6 7"
              />
              <circle
                cx="80"
                cy="80"
                r="41"
                fill="none"
                stroke="#34d399"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                opacity="0.9"
              />
              {/* 12 clock ticks */}
              {Array.from({ length: 12 }, (_, idx) => {
                const a = (idx / 12) * Math.PI * 2;
                const r1 = idx % 3 === 0 ? 45 : 49;
                const r2 = 55;
                return (
                  <line
                    key={idx}
                    x1={80 + Math.cos(a) * r1}
                    y1={80 + Math.sin(a) * r1}
                    x2={80 + Math.cos(a) * r2}
                    y2={80 + Math.sin(a) * r2}
                    stroke="#fef08a"
                    strokeWidth={idx % 3 === 0 ? 3.2 : 1.8}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* LAYER 2: Spatial Time-Fracture Rift Connecting Origin -> Target */}
      {dist > 4 && (
        <div
          className="absolute"
          style={{
            left: `${oxPct}%`,
            top: `${oyPct}%`,
            width: `${lenPct}%`,
            height: '8%',
            transform: `translate(0%, -50%) rotate(${angleDeg}deg)`,
            transformOrigin: '0% 50%',
          }}
        >
          <div
            className="animate-dio-ts-rift absolute inset-x-0 top-[44%] h-[12%] rounded-full"
            style={{
              background:
                'linear-gradient(90deg, rgba(16,185,129,0) 0%, rgba(52,211,153,0.85) 28%, #fef08a 68%, #ffffff 100%)',
              boxShadow:
                '0 0 12px rgba(250,204,21,0.9), 0 0 22px rgba(16,185,129,0.75), 0 3px 6px rgba(0,0,0,0.75)',
            }}
          />
          {/* Floating fractured time-glass diamonds along the skip trajectory */}
          <svg
            viewBox="0 0 240 60"
            preserveAspectRatio="none"
            className="animate-dio-ts-rift-shards h-full w-full overflow-visible"
          >
            <polygon
              points="46,18 58,24 44,30 34,23"
              fill="#fef08a"
              stroke="#09090b"
              strokeWidth="1.6"
            />
            <polygon
              points="116,38 132,33 122,45 108,42"
              fill="#34d399"
              stroke="#09090b"
              strokeWidth="1.6"
            />
            <polygon
              points="178,15 194,22 180,27 169,20"
              fill="#ffffff"
              stroke="#713f12"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      )}

      {/* LAYER 3: Destination Volumetric Chronosphere & 3D Stand Gear Portal */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '28%',
          height: '28%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* 3a. Ground-plane perspective shadow & tilted shockwave ellipse (depth anchor) */}
        <div
          className="animate-dio-ts-ground-plane absolute inset-[8%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(250,204,21,0.34) 0%, rgba(16,185,129,0.28) 46%, rgba(9,9,11,0.75) 66%, rgba(0,0,0,0) 76%)',
            border: '2px solid rgba(254,240,138,0.72)',
            boxShadow: '0 10px 24px rgba(0,0,0,0.8), 0 0 26px rgba(16,185,129,0.55)',
          }}
        />

        {/* 3b. Volumetric inner light core & Stand aura bloom */}
        <div
          className="animate-dio-ts-core-bloom absolute inset-[22%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, #ffffff 0%, #fef08a 26%, rgba(234,179,8,0.82) 50%, rgba(16,185,129,0.45) 72%, rgba(0,0,0,0) 100%)',
            boxShadow: '0 0 32px rgba(250,204,21,0.85), 0 0 54px rgba(16,185,129,0.55)',
          }}
        />

        {/* 3c. Outer beveled metallic Stand gear & Roman clock dial */}
        <svg
          viewBox="0 0 200 200"
          className="animate-dio-ts-gear-outer absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="dio-ts-gold-bevel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor="#fef08a" />
              <stop offset="65%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#713f12" />
            </linearGradient>
            <linearGradient id="dio-ts-emerald-rim" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#064e3b" />
            </linearGradient>
            <filter id="dio-ts-depth" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#000000" floodOpacity="0.88" />
            </filter>
          </defs>

          <g filter="url(#dio-ts-depth)">
            {/* Recessed dark gear rim */}
            <circle cx="100" cy="100" r="78" fill="none" stroke="#09090b" strokeWidth="14" />
            {/* 12 sculpted metallic gear teeth */}
            {Array.from({ length: 12 }, (_, i) => {
              const deg = i * 30;
              return (
                <rect
                  key={i}
                  x="94"
                  y="11"
                  width="12"
                  height="15"
                  rx="2"
                  fill="url(#dio-ts-gold-bevel)"
                  stroke="#09090b"
                  strokeWidth="2.4"
                  transform={`rotate(${deg} 100 100)`}
                />
              );
            })}
            {/* Metallic beveled bezel ring */}
            <circle
              cx="100"
              cy="100"
              r="76"
              fill="none"
              stroke="url(#dio-ts-gold-bevel)"
              strokeWidth="6.5"
            />
            {/* Inner recessed emerald Stand dial ring */}
            <circle
              cx="100"
              cy="100"
              r="61"
              fill="none"
              stroke="url(#dio-ts-emerald-rim)"
              strokeWidth="4"
              strokeDasharray="24 8 6 8"
            />
            {/* Cardinal brass clock markers */}
            {[0, 90, 180, 270].map((deg) => (
              <polygon
                key={deg}
                points="100,28 105,40 100,45 95,40"
                fill="#fef9c3"
                stroke="#09090b"
                strokeWidth="1.8"
                transform={`rotate(${deg} 100 100)`}
              />
            ))}
          </g>
        </svg>

        {/* 3d. Counter-rotating inner orbital ring + snapping time-skip clock hands */}
        <svg
          viewBox="0 0 200 200"
          className="animate-dio-ts-clock-inner absolute inset-0 h-full w-full overflow-visible"
        >
          <circle
            cx="100"
            cy="100"
            r="46"
            fill="rgba(9,9,11,0.28)"
            stroke="#fef08a"
            strokeWidth="2.2"
            strokeDasharray="6 6"
          />
          {/* Ornate minute & hour hands */}
          <path
            d="M 100 100 L 100 54"
            stroke="#09090b"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M 100 100 L 100 54"
            stroke="#fef08a"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 100 100 L 134 80"
            stroke="#09090b"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M 100 100 L 134 80"
            stroke="#34d399"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="100" cy="100" r="7" fill="#fef08a" stroke="#09090b" strokeWidth="2.5" />
        </svg>

        {/* 3e. Parallax foreground dimensional shards (depth pop!) */}
        <svg
          viewBox="0 0 200 200"
          className="animate-dio-ts-shards-fg absolute inset-0 h-full w-full overflow-visible"
        >
          <polygon
            points="34,54 52,60 40,70 28,62"
            fill="#fef08a"
            stroke="#09090b"
            strokeWidth="2.2"
          />
          <polygon
            points="162,48 176,38 170,56 156,58"
            fill="#34d399"
            stroke="#09090b"
            strokeWidth="2.2"
          />
          <polygon
            points="154,148 174,160 158,166 146,154"
            fill="#eab308"
            stroke="#09090b"
            strokeWidth="2.2"
          />
          <polygon
            points="36,144 48,154 32,162 24,150"
            fill="#ffffff"
            stroke="#09090b"
            strokeWidth="2.2"
          />
        </svg>
      </div>
    </div>
  );
};

/**
 * DIO Capture Move — Volumetric THE WORLD ("MUDA!") Golden Stand Execution (680ms)
 * Same signature concept (The World golden fist + MUDA! + emerald-gold burst), elevated with 3D depth:
 * - Grounded perspective shadow & emerald-gold shockwave plane anchored onto the board
 * - Tilted 3D beveled metallic Stand clockwork halo behind the impact
 * - Directional Mach strike cone + speed streaks driving The World's golden gauntlet fist
 * - Volumetric core bloom + parallax gold/emerald impact shards + depth-extruded "MUDA!" stamp
 */
export const DioCaptureVfx: React.FC<{
  origin: BoardPoint;
  target: BoardPoint;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const txPct = (target.x / 800) * 100;
  const tyPct = (target.y / 800) * 100;

  return (
    <div
      data-testid="dio-capture-vfx"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Ground-plane 3D perspective shockwave & dark contact shadow */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '32%',
          height: '32%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-dio-cap-ground absolute inset-[4%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(250,204,21,0.42) 0%, rgba(16,185,129,0.34) 44%, rgba(9,9,11,0.82) 66%, rgba(0,0,0,0) 78%)',
            border: '2.5px solid rgba(254,240,138,0.85)',
            boxShadow: '0 12px 28px rgba(0,0,0,0.88), 0 0 32px rgba(250,204,21,0.6)',
          }}
        />
      </div>

      {/* Layer 2: Volumetric emerald-gold Stand aura bloom */}
      <div
        className="animate-dio-cap-ring absolute rounded-full"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '26%',
          height: '26%',
          background:
            'radial-gradient(circle, #ffffff 0%, #fef08a 24%, rgba(234,179,8,0.85) 52%, rgba(16,185,129,0.5) 74%, rgba(0,0,0,0) 100%)',
          boxShadow: '0 0 34px #facc15, 0 0 58px #10b981',
        }}
      />

      {/* Layer 3: Tilted 3D beveled metallic Stand gear halo + cel-shaded depth burst */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '30%',
          height: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 220 220"
          className="animate-dio-cap-halo h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="dio-cap-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="30%" stopColor="#fef08a" />
              <stop offset="68%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#713f12" />
            </linearGradient>
            <linearGradient id="dio-cap-emerald-grad" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="55%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#064e3b" />
            </linearGradient>
            <filter id="dio-cap-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.9" />
            </filter>
          </defs>

          <g filter="url(#dio-cap-shadow)">
            {/* Dark outer ink starburst */}
            <polygon
              points="110,6 126,70 180,24 146,84 214,74 152,110 210,152 142,134 168,198 118,146 106,214 94,146 42,194 74,132 8,142 68,106 14,62 80,82 48,18 98,70"
              fill="url(#dio-cap-gold-grad)"
              stroke="#09090b"
              strokeWidth="5.5"
              strokeLinejoin="miter"
            />
            {/* Recessed inner Stand gear bezel */}
            <circle
              cx="110"
              cy="110"
              r="58"
              fill="rgba(9,9,11,0.34)"
              stroke="#09090b"
              strokeWidth="9"
            />
            <circle
              cx="110"
              cy="110"
              r="58"
              fill="none"
              stroke="url(#dio-cap-emerald-grad)"
              strokeWidth="4.5"
              strokeDasharray="22 8 6 8"
            />
            {/* Inner emerald-white impact flare */}
            <polygon
              points="110,48 122,90 156,66 134,104 174,114 132,126 154,162 116,136 104,174 94,132 60,154 84,116 48,104 88,94 66,60 102,84"
              fill="url(#dio-cap-emerald-grad)"
            />
            <circle cx="110" cy="110" r="24" fill="#ffffff" stroke="#09090b" strokeWidth="3" />
          </g>
        </svg>
      </div>

      {/* Layer 4: Directional Mach Shock Cone + The World Golden Stand Fist */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '22%',
          height: '15%',
          transform: `translate(-50%, -50%) rotate(${angleDeg}deg)`,
        }}
      >
        {/* Mach air-pressure crescent cone wrapping the Stand punch */}
        <svg
          viewBox="0 0 180 120"
          className="animate-dio-cap-cone absolute inset-0 h-full w-full overflow-visible"
        >
          <path
            d="M 10 20 L 72 42 M 4 60 L 66 60 M 10 100 L 72 78"
            stroke="#fef08a"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.88"
          />
          <path
            d="M 102 10 Q 158 60 102 110"
            fill="none"
            stroke="#09090b"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 102 10 Q 158 60 102 110"
            fill="none"
            stroke="#34d399"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M 112 22 Q 152 60 112 98"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>

        {/* Golden Stand Fist with heavy depth drop-shadow */}
        <div className="animate-snp-fist absolute left-[18%] top-[16%] h-[68%] w-[68%]">
          <TheWorldFistSvg className="h-full w-full drop-shadow-[0_6px_6px_rgba(0,0,0,0.92)]" />
        </div>
      </div>

      {/* Layer 5: Parallax flying emerald & gold Stand debris shards */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '30%',
          height: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-dio-ts-shards-fg h-full w-full overflow-visible"
        >
          <polygon
            points="28,48 48,56 34,68 20,58"
            fill="#fef08a"
            stroke="#09090b"
            strokeWidth="2.4"
          />
          <polygon
            points="166,42 184,32 176,54 158,56"
            fill="#34d399"
            stroke="#09090b"
            strokeWidth="2.4"
          />
          <polygon
            points="158,148 180,164 160,170 148,156"
            fill="#eab308"
            stroke="#09090b"
            strokeWidth="2.4"
          />
          <polygon
            points="34,146 48,158 30,168 22,154"
            fill="#ffffff"
            stroke="#09090b"
            strokeWidth="2.4"
          />
        </svg>
      </div>

      {/* Layer 6: Depth-extruded graphic "MUDA!" manga impact pop */}
      <div
        className="animate-dio-muda-stamp absolute"
        style={{
          left: `${txPct}%`,
          top: `${Math.max(8, tyPct - 10)}%`,
        }}
      >
        <span
          className="text-xl font-black italic tracking-wider text-amber-300 sm:text-2xl"
          style={{
            WebkitTextStroke: '2px #09090b',
            textShadow:
              '0 3px 0 #09090b, 2px 5px 0 #713f12, 0 0 18px rgba(250,204,21,0.9)',
          }}
        >
          MUDA!
        </span>
      </div>
    </div>
  );
};

/**
 * Full-Screen DIO Time Skip Overlay (~380ms total):
 * 1. Crisp bright flash (0ms - 85ms)
 * 2. Brief screen blacken (55ms - 145ms)
 * 3. High-contrast greyscale screen filter (~130ms - 335ms, i.e. ~0.2 sec!)
 */
export const DioTimeSkipScreenOverlay: React.FC<{ activeKey: number }> = ({ activeKey }) => (
  <div
    key={activeKey}
    data-testid="dio-timeskip-screen"
    className="pointer-events-none fixed inset-0 z-[95] overflow-hidden"
    aria-hidden="true"
  >
    {/* Phase 1: Blinding Time-Skip Flash */}
    <div
      data-testid="dio-timeskip-flash"
      className="animate-dio-ts-flash absolute inset-0"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, #ffffff 0%, #fef9c3 55%, #facc15 100%)',
      }}
    />

    {/* Phase 2: Brief Stark Screen Blacken */}
    <div
      data-testid="dio-timeskip-blacken"
      className="animate-dio-ts-blacken absolute inset-0 bg-black"
    />

    {/* Phase 3: ~0.2s Full-Screen Greyscale Filter */}
    <div
      data-testid="dio-timeskip-greyscale"
      className="animate-dio-ts-greyscale absolute inset-0"
      style={{
        backdropFilter: 'grayscale(1) contrast(1.18) brightness(0.92)',
        WebkitBackdropFilter: 'grayscale(1) contrast(1.18) brightness(0.92)',
        boxShadow: 'inset 0 0 90px rgba(0, 0, 0, 0.55)',
      }}
    />
  </div>
);
