import React from 'react';
import { VfxOverlay } from '../engine/types';

interface BoardPoint {
  x: number; // 0..800 board SVG space
  y: number;
}

/**
 * Handcrafted SVG Red Hero Glove Fist oriented pointing RIGHT (+X axis).
 * Used in Normal Punch (which stays unchanged) and Serious Punch strike core.
 */
const SaitamaRedFistSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="opm-glove-red" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff5a5f" />
        <stop offset="45%" stopColor="#dc2626" />
        <stop offset="100%" stopColor="#7f1d1d" />
      </linearGradient>
      <linearGradient id="opm-glove-highlight" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#fecaca" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.15" />
      </linearGradient>
      <linearGradient id="opm-cuff-yellow" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="55%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#a16207" />
      </linearGradient>
      <filter id="opm-fist-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <g filter="url(#opm-fist-glow)">
      {/* Yellow hero sleeve cuff */}
      <path
        d="M 4 30 L 34 25 L 34 71 L 4 66 Z"
        fill="url(#opm-cuff-yellow)"
        stroke="#18181b"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Red gauntlet wrist & flare */}
      <path
        d="M 30 22 L 66 19 L 66 77 L 30 74 Z"
        fill="url(#opm-glove-red)"
        stroke="#18181b"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Clenched fist block & knuckles */}
      <path
        d="M 62 15 L 114 14 Q 132 14 134 32 L 134 62 Q 132 82 112 82 L 62 79 Z"
        fill="url(#opm-glove-red)"
        stroke="#18181b"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Knuckle ridge lines */}
      <path
        d="M 108 16 L 108 79 M 108 34 L 133 34 M 108 51 L 134 51 M 108 67 L 132 67"
        stroke="#450a0a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Folded thumb across bottom-front */}
      <path
        d="M 74 58 Q 92 52 108 58 Q 112 72 96 78 L 72 76 Z"
        fill="#ef4444"
        stroke="#18181b"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Glossy manga highlight slash */}
      <path
        d="M 68 23 L 102 22 L 96 31 L 66 31 Z"
        fill="url(#opm-glove-highlight)"
      />
      {/* Impact white-hot leading edge aura */}
      <path
        d="M 134 24 Q 140 48 134 72"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.92"
      />
    </g>
  </svg>
);

/**
 * High-detail compact Red Hero Gauntlet Fist for Serious Punch (pointing +X axis).
 * Sized proportionally to a chess piece with multi-tone crimson specular shading,
 * knuckle crease contours, wrist sleeve folds, and white-hot leading edge rim light.
 */
const SaitamaSeriousFistSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 140 90" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="sp-glove-body" x1="12%" y1="0%" x2="96%" y2="100%">
        <stop offset="0%" stopColor="#ff7b72" />
        <stop offset="28%" stopColor="#ef4444" />
        <stop offset="68%" stopColor="#b91c1c" />
        <stop offset="100%" stopColor="#450a0a" />
      </linearGradient>
      <linearGradient id="sp-glove-knuckle-rim" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#fca5a5" stopOpacity="0" />
        <stop offset="65%" stopColor="#fed7aa" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.98" />
      </linearGradient>
      <linearGradient id="sp-sleeve-yellow" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="52%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#713f12" />
      </linearGradient>
      <radialGradient id="sp-knuckle-heat" cx="88%" cy="48%" r="42%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#fb923c" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
      </radialGradient>
      <filter id="sp-fist-bloom" x="-35%" y="-35%" width="170%" height="170%">
        <feGaussianBlur stdDeviation="2.6" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <g filter="url(#sp-fist-bloom)">
      {/* Hero yellow forearm sleeve with shaded folds */}
      <path
        d="M 4 31 L 32 25 L 32 65 L 4 59 Z"
        fill="url(#sp-sleeve-yellow)"
        stroke="#09090b"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M 10 37 L 28 35 M 10 53 L 28 55" stroke="#854d0e" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />

      {/* Flared crimson gauntlet cuff with deep shadow undercut */}
      <path
        d="M 28 23 L 62 19 L 62 71 L 28 67 Z"
        fill="url(#sp-glove-body)"
        stroke="#09090b"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M 33 25 L 58 22 L 56 29 L 33 30 Z" fill="#fca5a5" opacity="0.45" />
      <path d="M 31 58 L 59 61 L 59 68 L 31 64 Z" fill="#450a0a" opacity="0.55" />

      {/* Sculpted clenched fist & four knuckle planes */}
      <path
        d="M 59 16 L 108 14 Q 127 14 130 29 L 131 59 Q 128 76 108 76 L 59 73 Z"
        fill="url(#sp-glove-body)"
        stroke="#09090b"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />

      {/* Specular top ridge + heat glow at leading knuckles */}
      <path d="M 65 20 L 106 18 L 102 26 L 64 27 Z" fill="#fecaca" opacity="0.55" />
      <ellipse cx="118" cy="45" rx="18" ry="28" fill="url(#sp-knuckle-heat)" />

      {/* Anatomically contoured knuckle valleys */}
      <path
        d="M 104 16 Q 108 45 104 74 M 106 32 L 129 31 M 107 46 L 130 46 M 106 60 L 128 61"
        stroke="#450a0a"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Highlight bevels along finger segments */}
      <path
        d="M 110 23 L 125 23 M 110 38 L 127 38 M 110 53 L 126 53"
        stroke="#fecaca"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.6"
      />

      {/* Tucked thumb wrapping lower fist */}
      <path
        d="M 70 53 Q 88 47 104 54 Q 107 68 92 73 L 68 71 Z"
        fill="#dc2626"
        stroke="#09090b"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M 73 57 Q 88 53 99 57" fill="none" stroke="#fca5a5" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />

      {/* Razor-sharp white-hot kinetic edge flash */}
      <path
        d="M 129 21 Q 137 45 129 69"
        fill="none"
        stroke="url(#sp-glove-knuckle-rim)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </g>
  </svg>
);

// 36 bold manga impact focus wedges at 100% opacity with outer radius 1600 so tails never clip during zoom
const PERIPHERAL_FOCUS_NEEDLES = Array.from({ length: 36 }, (_, i) => {
  const a0 = (i / 36) * Math.PI * 2 + (i % 2 === 0 ? 0.022 : -0.016);
  const spread = i % 3 === 0 ? 0.022 : 0.011;
  const inner = 235 + ((i * 53) % 85);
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
    fill: i % 5 === 0 ? '#dc2626' : i % 7 === 0 ? '#facc15' : '#09090b',
    opacity: 1,
  };
});

// Fine supersonic wind-shear needles & ember sparks tearing down the Serious Punch path
const WIND_SHEAR_NEEDLES = [
  { id: 0, y: 158, x0: 34, len: 280, h: 3.0, delay: 0, color: '#ffffff' },
  { id: 1, y: 136, x0: 48, len: 245, h: 2.2, delay: 28, color: '#fef08a' },
  { id: 2, y: 184, x0: 44, len: 250, h: 2.2, delay: 42, color: '#fef08a' },
  { id: 3, y: 108, x0: 78, len: 195, h: 1.9, delay: 70, color: '#fb923c' },
  { id: 4, y: 212, x0: 74, len: 205, h: 1.9, delay: 62, color: '#fb923c' },
  { id: 5, y: 80, x0: 118, len: 160, h: 1.6, delay: 105, color: '#ef4444' },
  { id: 6, y: 240, x0: 112, len: 165, h: 1.6, delay: 90, color: '#ef4444' },
  { id: 7, y: 149, x0: 66, len: 265, h: 1.7, delay: 18, color: '#ffffff' },
  { id: 8, y: 171, x0: 70, len: 260, h: 1.7, delay: 52, color: '#ffffff' },
  { id: 9, y: 122, x0: 100, len: 180, h: 1.5, delay: 120, color: '#fca5a5' },
  { id: 10, y: 198, x0: 96, len: 185, h: 1.5, delay: 130, color: '#fca5a5' },
  { id: 11, y: 60, x0: 156, len: 125, h: 1.6, delay: 140, color: '#ffffff' },
  { id: 12, y: 260, x0: 150, len: 130, h: 1.6, delay: 150, color: '#ffffff' },
];

// Fine radial kinetic spark needles radiating at the punch epicenter
const EPICENTER_NEEDLES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + (i % 2) * 0.08;
  const rInner = 18 + (i % 3) * 6;
  const rOuter = 62 + ((i * 23) % 42);
  const w = i % 3 === 0 ? 2.6 : 1.3;
  const px = -Math.sin(angle) * w;
  const py = Math.cos(angle) * w;
  const cx = 120 + Math.cos(angle) * rInner;
  const cy = 120 + Math.sin(angle) * rInner;
  const tx = 120 + Math.cos(angle) * rOuter;
  const ty = 120 + Math.sin(angle) * rOuter;
  return {
    id: i,
    points: `${(cx - px).toFixed(1)},${(cy - py).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} ${(cx + px).toFixed(1)},${(cy + py).toFixed(1)}`,
    fill: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? '#fde047' : '#fb923c',
  };
});

/**
 * Killer Move: Serious Series — SERIOUS PUNCH (5.00s Sakuga Cinematic synced to 5.39s audio)
 * - Phase 1 (0.00s - 2.66s): Voice line ("必殺マジシリーズ … マジ殴り!!") — Saitama HAS NOT punched yet!
 *   Deep atmospheric tension vignette, crisp outer-rim focus needles (zero center zoom),
 *   3D compressing pressure vortex around his compact cocked-back fist.
 * - Phase 2 (2.70s - 5.00s): Impact Sound & Strike — crisp impact flash, screen shake, visible compact
 *   detailed fist launch, glowing magma ground fractures, feathered atmospheric plasma shockwave with
 *   tapered parabolic Mach crescents, fine wind-shear needles, and shattered crater fissures.
 */
export const SeriousPunchVfx: React.FC<{
  vfx: VfxOverlay;
  origin: BoardPoint;
  flipped: boolean;
}> = ({ vfx, origin, flipped }) => {
  const dir = vfx.direction ?? {
    dr: Math.sign((vfx.targetRow ?? vfx.originRow) - vfx.originRow),
    dc: Math.sign((vfx.targetCol ?? vfx.originCol) - vfx.originCol),
  };
  const sDr = (flipped ? -1 : 1) * (dir.dr === 0 && dir.dc === 0 ? -1 : dir.dr);
  const sDc = (flipped ? -1 : 1) * dir.dc;
  const angleDeg = (Math.atan2(sDr, sDc) * 180) / Math.PI;
  const oxPct = (origin.x / 800) * 100;
  const oyPct = (origin.y / 800) * 100;
  const bannerPosClass = oyPct >= 50 ? 'top-[7%]' : 'bottom-[7%]';

  return (
    <div
      data-testid="saitama-serious-punch"
      data-angle={Math.round(angleDeg)}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Phase 1->2: Atmospheric tension vignette darkening into the breathless pause */}
      <div
        className="animate-sp-vignette absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(9,9,11,0.06) 26%, rgba(9,9,11,0.62) 72%, rgba(9,9,11,0.88) 100%)',
        }}
      />

      {/* Phase 3 (2.70s): Stark anime sakuga high-contrast impact frame */}
      <div
        className="animate-sp-impact-flash absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #ffffff 0%, #fef2f2 44%, #dc2626 100%)',
        }}
      />

      {/* Bold outer-edge manga focus wedges — overflow-visible ensures tails stay flush to board edge at all zoom scales */}
      <svg
        viewBox="0 0 800 800"
        className="animate-sp-speedlines absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        {PERIPHERAL_FOCUS_NEEDLES.map((ray) => (
          <polygon key={ray.id} points={ray.points} fill={ray.fill} opacity={ray.opacity} />
        ))}
      </svg>

      {/* Origin 3D-tilted stance pressure charge (0-2.7s) & fractured magma crater on impact (2.7s+) */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: '26%',
          height: '26%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-sp-charge-ring absolute inset-[10%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(254,240,138,0.4) 0%, rgba(220,38,38,0.24) 52%, rgba(9,9,11,0) 78%)',
            border: '1.5px solid rgba(250,204,21,0.75)',
            boxShadow: '0 0 20px rgba(250,204,21,0.5), inset 0 0 16px rgba(220,38,38,0.45)',
          }}
        />
        <svg
          viewBox="0 0 200 200"
          className="animate-sp-impact-crater absolute inset-[-14%] h-[128%] w-[128%] overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="sp-crater-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="30%" stopColor="#fde047" stopOpacity="1" />
              <stop offset="60%" stopColor="#dc2626" stopOpacity="0.98" />
              <stop offset="85%" stopColor="#09090b" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="88" fill="url(#sp-crater-glow)" />
          <circle cx="100" cy="100" r="72" fill="none" stroke="#fef08a" strokeWidth="1.8" opacity="1" />
          <circle cx="100" cy="100" r="92" fill="none" stroke="#ef4444" strokeWidth="1.4" opacity="1" />
          {/* Fine branching ground fracture fissures */}
          <g fill="none" stroke="#09090b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="miter">
            <path d="M 100 100 L 72 64 L 46 38 M 72 64 L 58 72" />
            <path d="M 100 100 L 136 68 L 166 42 M 136 68 L 148 82" />
            <path d="M 100 100 L 66 132 L 36 164 M 66 132 L 52 120" />
            <path d="M 100 100 L 138 134 L 168 162 M 138 134 L 122 152" />
            <path d="M 100 100 L 104 48 L 96 22 M 100 100 L 94 156 L 106 182" />
          </g>
          <g fill="none" stroke="#fef08a" strokeWidth="1.1" strokeLinecap="round" opacity="0.88">
            <path d="M 100 100 L 72 64 L 46 38" />
            <path d="M 100 100 L 136 68 L 166 42" />
            <path d="M 100 100 L 66 132 L 36 164" />
            <path d="M 100 100 L 138 134 L 168 162" />
          </g>
        </svg>
      </div>

      {/* Aimed punch axis wrapper (never animated — preserves exact firing angle) */}
      <div
        className="absolute"
        style={{
          left: `${oxPct}%`,
          top: `${oyPct}%`,
          width: '125%',
          height: '64%',
          transform: `translate(0%, -50%) rotate(${angleDeg}deg)`,
          transformOrigin: '0% 50%',
        }}
      >
        {/* Phase 1: Compressing crimson-gold singularity rings tightening around cocked gauntlet */}
        <svg
          viewBox="0 0 180 180"
          className="animate-sp-windup-halo absolute top-1/2 left-[3%] overflow-visible"
          style={{ width: '16%', height: '34%' }}
        >
          <circle
            cx="90"
            cy="90"
            r="68"
            fill="none"
            stroke="#facc15"
            strokeWidth="1.8"
            strokeDasharray="16 10"
            opacity="0.85"
          />
          <circle
            cx="90"
            cy="90"
            r="44"
            fill="none"
            stroke="#ef4444"
            strokeWidth="2.2"
            strokeDasharray="11 8"
          />
          <circle cx="90" cy="90" r="12" fill="#ffffff" opacity="0.92" />
        </svg>

        {/* Phase 2 (2.70s): Transparent Heated-Air Outer Aura + 100% Opaque Core Impact Shockwave */}
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="none"
          className="animate-sp-cone absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            {/* Feathered mask strictly for the wide outer heated-air distortion haze */}
            <linearGradient id="sp-cone-ymask-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#000000" />
              <stop offset="20%" stopColor="#888888" />
              <stop offset="50%" stopColor="#ffffff" />
              <stop offset="80%" stopColor="#888888" />
              <stop offset="100%" stopColor="#000000" />
            </linearGradient>
            <mask id="sp-cone-feather">
              <rect x="0" y="0" width="640" height="320" fill="url(#sp-cone-ymask-grad)" />
            </mask>

            {/* Transparent heated air billowing outside the solid impact blast */}
            <linearGradient id="sp-heated-air" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.55" />
              <stop offset="25%" stopColor="#fb923c" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#dc2626" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
            </linearGradient>

            {/* 100% opaque main fiery shockwave & core */}
            <linearGradient id="sp-atmo-plume" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="18%" stopColor="#fb923c" stopOpacity="1" />
              <stop offset="60%" stopColor="#dc2626" stopOpacity="1" />
              <stop offset="92%" stopColor="#b91c1c" stopOpacity="1" />
              <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="sp-vapor-cone" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="35%" stopColor="#fde047" stopOpacity="1" />
              <stop offset="76%" stopColor="#f97316" stopOpacity="1" />
              <stop offset="100%" stopColor="#ea580c" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="sp-laser-core" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="80%" stopColor="#fef9c3" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <filter id="sp-atmo-blur" x="-15%" y="-35%" width="140%" height="170%">
              <feGaussianBlur stdDeviation="10" result="soft" />
              <feMerge>
                <feMergeNode in="soft" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="sp-core-bloom" x="-10%" y="-40%" width="130%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="coreGlow" />
              <feMerge>
                <feMergeNode in="coreGlow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer transparent heated-air displacement wave around the impact */}
          <g mask="url(#sp-cone-feather)" filter="url(#sp-atmo-blur)">
            <path
              d="M 12 160 C 100 84, 240 28, 640 -14 L 620 160 L 640 334 C 240 292, 100 236, 12 160 Z"
              fill="url(#sp-heated-air)"
            />
          </g>

          {/* Solid 100%-opaque crimson & gold impact shockwave */}
          <g>
            <path
              d="M 16 160 C 125 118, 270 76, 640 36 L 615 160 L 640 284 C 270 244, 125 202, 16 160 Z"
              fill="url(#sp-atmo-plume)"
            />
            <path
              d="M 20 160 C 145 130, 310 98, 625 76 L 575 160 L 625 244 C 310 222, 145 190, 20 160 Z"
              fill="url(#sp-vapor-cone)"
            />
          </g>

          {/* Crisp supersonic air-parting shear filaments */}
          <g fill="none" strokeLinecap="round" opacity="1">
            <path d="M 30 151 Q 220 112 585 52" stroke="#fed7aa" strokeWidth="2.2" />
            <path d="M 30 169 Q 220 208 585 268" stroke="#fed7aa" strokeWidth="2.2" />
            <path d="M 48 145 Q 250 122 605 92" stroke="#ffffff" strokeWidth="1.6" />
            <path d="M 48 175 Q 250 198 605 228" stroke="#ffffff" strokeWidth="1.6" />
            <path d="M 88 136 Q 280 94 535 44" stroke="#fca5a5" strokeWidth="1.3" />
            <path d="M 88 184 Q 280 226 535 276" stroke="#fca5a5" strokeWidth="1.3" />
          </g>

          {/* Blinding white-hot central kinetic beam */}
          <g filter="url(#sp-core-bloom)">
            <path
              d="M 18 160 Q 240 144 625 138 L 635 160 L 625 182 Q 240 176 18 160 Z"
              fill="url(#sp-laser-core)"
              opacity="1"
            />
            <line
              x1="18"
              y1="160"
              x2="625"
              y2="160"
              stroke="#ffffff"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="1"
            />
          </g>
        </svg>

        {/* 4 Tapered Opaque Parabolic Mach Vapor Crescents blasting outward at 2.70s+ */}
        {[
          { delay: 2700, heightPct: 44, fill: '#ffffff', glow: 'rgba(255,255,255,0.95)', opacity: 1 },
          { delay: 2820, heightPct: 64, fill: '#fef08a', glow: 'rgba(254,240,138,0.85)', opacity: 1 },
          { delay: 2940, heightPct: 84, fill: '#fb923c', glow: 'rgba(251,146,60,0.75)', opacity: 1 },
          { delay: 3060, heightPct: 102, fill: '#fca5a5', glow: 'rgba(248,113,113,0.65)', opacity: 1 },
        ].map((wave, idx) => (
          <svg
            key={idx}
            viewBox="0 0 120 260"
            className="animate-sp-shock-arc absolute top-1/2 left-0 overflow-visible"
            style={{
              width: '14%',
              height: `${wave.heightPct}%`,
              animationDelay: `${wave.delay}ms`,
              filter: `drop-shadow(0 0 6px ${wave.glow})`,
            }}
          >
            {/* Tapered crescent shockwave: thick luminous apex narrowing seamlessly to razor tips */}
            <path
              d="M 18 12 Q 112 130 18 248 Q 92 130 18 12 Z"
              fill={wave.fill}
              opacity={wave.opacity}
            />
            {/* Secondary trailing Mach wake filament */}
            <path
              d="M 10 34 Q 78 130 10 226 Q 68 130 10 34 Z"
              fill={wave.fill}
              opacity={0.7}
            />
          </svg>
        ))}

        {/* Fine supersonic wind-shear needles & flying debris streaks */}
        <svg viewBox="0 0 640 320" className="absolute inset-0 h-full w-full overflow-visible">
          {WIND_SHEAR_NEEDLES.map((d) => (
            <polygon
              key={d.id}
              points={`${d.x0},${d.y} ${d.x0 + d.len * 0.72},${d.y - d.h / 2} ${d.x0 + d.len},${d.y} ${d.x0 + d.len * 0.72},${d.y + d.h / 2}`}
              fill={d.color}
              opacity="1"
              className="animate-sp-debris"
              style={{ animationDelay: `${2715 + d.delay}ms` }}
            />
          ))}
        </svg>

        {/* Detailed kinetic needle burst just ahead of fist contact (2.70s) */}
        <svg
          viewBox="0 0 240 240"
          className="animate-sp-origin-burst absolute top-1/2 left-[10%] z-10 overflow-visible"
          style={{ width: '21%', height: '42%' }}
        >
          <defs>
            <radialGradient id="sp-contact-bloom" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="34%" stopColor="#fef08a" stopOpacity="1" />
              <stop offset="70%" stopColor="#ef4444" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="120" cy="120" r="98" fill="url(#sp-contact-bloom)" />
          {EPICENTER_NEEDLES.map((n) => (
            <polygon key={n.id} points={n.points} fill={n.fill} opacity="1" />
          ))}
          <ellipse
            cx="120"
            cy="120"
            rx="20"
            ry="50"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.0"
            opacity="0.82"
          />
        </svg>

        {/* Compact, crisp Red Hero Fist layered cleanly above impact bloom so every detail reads */}
        <div
          data-testid="saitama-fist"
          className="animate-sp-fist absolute top-1/2 left-0 z-20"
          style={{
            width: 'clamp(32px, 8.8%, 62px)',
            height: 'clamp(22px, 5.8%, 42px)',
          }}
        >
          <SaitamaSeriousFistSvg className="h-full w-full drop-shadow-[0_3px_8px_rgba(0,0,0,0.92)]" />
        </div>
      </div>

      {/* Phase 1 (0.0s - 2.55s): "必殺マジシリーズ" Callout synchronized to opening voice line */}
      <div
        className={`animate-sp-series-callout absolute inset-x-0 ${bannerPosClass} flex flex-col items-center justify-center text-center`}
      >
        <div className="inline-flex flex-col items-center border-y-[2px] border-amber-300/80 bg-[#09090b]/85 px-4 py-1 shadow-[0_6px_20px_rgba(0,0,0,0.85)]">
          <span className="text-[10px] font-black tracking-[0.34em] text-amber-300 uppercase">
            KILLER MOVE · 必殺マジシリーズ
          </span>
          <span className="text-sm font-black italic tracking-[0.18em] text-white uppercase sm:text-base">
            SERIOUS SERIES…
          </span>
        </div>
      </div>

      {/* Phase 2 (2.70s - 5.00s): Sleek "SERIOUS PUNCH · マジ殴り" cut-in placed opposite origin so fist stays clear */}
      <div
        className={`animate-sp-banner absolute inset-x-0 ${bannerPosClass} flex flex-col items-center justify-center text-center`}
      >
        <div className="inline-flex flex-col items-center border-y-[2.5px] border-[#09090b] bg-[#09090b]/90 px-5 py-1 shadow-[0_5px_0_rgba(220,38,38,0.95),0_10px_24px_rgba(0,0,0,0.85)]">
          <span className="text-[9px] font-black tracking-[0.32em] text-amber-300 uppercase">
            SERIOUS SERIES · マジ殴り
          </span>
          <span
            className="text-lg font-black italic tracking-[0.1em] text-white uppercase sm:text-xl"
            style={{ textShadow: '0 2px 0 #dc2626' }}
          >
            SERIOUS PUNCH
          </span>
        </div>
      </div>
    </div>
  );
};

// Jagged irregular rock/rubble SVG shards erupting around the flipping 3x3 chessboard slab
const RUBBLE_SHARDS = [
  { id: 0, dx: -155, dy: -115, rot: -230, scale: 1.15, delay: 0, pts: '6,26 18,4 46,10 52,32 28,44 8,38' },
  { id: 1, dx: -95, dy: -185, rot: 175, scale: 1.25, delay: 30, pts: '4,18 24,2 50,14 42,40 16,42' },
  { id: 2, dx: 25, dy: -205, rot: -155, scale: 1.3, delay: 15, pts: '10,4 44,2 56,24 38,44 6,34' },
  { id: 3, dx: 120, dy: -165, rot: 210, scale: 1.2, delay: 45, pts: '4,24 22,6 48,8 54,30 30,42' },
  { id: 4, dx: 168, dy: -92, rot: -195, scale: 1.05, delay: 25, pts: '8,12 36,4 50,24 34,40 10,36' },
  { id: 5, dx: -138, dy: -38, rot: 250, scale: 0.9, delay: 65, pts: '6,20 26,6 44,18 32,38 10,34' },
  { id: 6, dx: 145, dy: -25, rot: -240, scale: 0.92, delay: 80, pts: '8,14 34,4 48,22 28,40 6,28' },
  { id: 7, dx: -42, dy: -135, rot: 290, scale: 0.85, delay: 95, pts: '10,8 38,6 46,26 24,38 6,26' },
  { id: 8, dx: 64, dy: -128, rot: -265, scale: 0.88, delay: 110, pts: '4,22 24,4 46,14 38,38 14,36' },
];

// Explosive manga smoke/dust cloud puffs bursting asymmetrically around the crater rim
const DUST_CLOUDS = [
  { id: 0, dx: -118, dy: 42, size: 96, rot: -14, flip: false, delay: 0 },
  { id: 1, dx: 112, dy: 34, size: 102, rot: 18, flip: true, delay: 25 },
  { id: 2, dx: -86, dy: -58, size: 78, rot: -26, flip: true, delay: 45 },
  { id: 3, dx: 92, dy: -46, size: 84, rot: 22, flip: false, delay: 35 },
  { id: 4, dx: -12, dy: 82, size: 108, rot: 6, flip: false, delay: 15 },
];

// Small debris chips popping up when Saitama slams his fist into the board crust (~0.15s)
const HAND_ENTRY_CHIPS = [
  { id: 0, dx: -20, dy: -11, rot: -120 },
  { id: 1, dx: 21, dy: -9, rot: 145 },
  { id: 2, dx: -15, dy: 14, rot: -90 },
  { id: 3, dx: 18, dy: 13, rot: 110 },
];

type Pt = [number, number];

function ptsToPath(pts: Pt[]): string {
  return pts
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
}

function offsetPts(pts: Pt[], dx: number, dy: number): Pt[] {
  return pts.map(([x, y]) => [x + dx, y + dy]);
}

/**
 * Builds a sharp, irregular fractured-stone polyline from (x1, y1) to (x2, y2).
 * Supports custom non-uniform `tSteps` so crack segments have natural rock-cleavage rhythm.
 */
function buildJaggedCrackLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  offsets: number[],
  curveBias = 0,
  tSteps?: number[]
): Pt[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const pts: Pt[] = [[x1, y1]];
  const count = offsets.length;

  for (let i = 0; i < count; i++) {
    const t = tSteps && tSteps[i] !== undefined ? tSteps[i] : (i + 1) / (count + 1);
    const arc = Math.sin(t * Math.PI) * curveBias;
    const off = offsets[i] + arc;
    pts.push([x1 + dx * t + px * off, y1 + dy * t + py * off]);
  }

  pts.push([x2, y2]);
  return pts;
}

/**
 * Builds a short acute-angle hairline splinter cracking off a bend in a main fissure.
 */
function buildSplinterSpur(
  start: Pt,
  dirX: number,
  dirY: number,
  angleRad: number,
  length: number,
  kink: number
): Pt[] {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const bx = dirX * cos - dirY * sin;
  const by = dirX * sin + dirY * cos;
  const px = -by;
  const py = bx;
  const mid1: Pt = [
    start[0] + bx * length * 0.44 + px * kink,
    start[1] + by * length * 0.44 + py * kink,
  ];
  const mid2: Pt = [
    start[0] + bx * length * 0.76 - px * kink * 0.55,
    start[1] + by * length * 0.76 - py * kink * 0.55,
  ];
  const tip: Pt = [start[0] + bx * length, start[1] + by * length];
  return [start, mid1, mid2, tip];
}

interface DetailedCrackSegment {
  d: string;
  bevelD: string;
  width: number;
  wallWidth: number;
  delay: number;
  dur: number;
}

interface CrackSpallChip {
  points: string;
  fill: string;
  delay: number;
}

/**
 * Splits a main jagged crack into 3 sequentially chained segments (root -> mid -> tip)
 * that taper naturally from a wide broken fissure near the fist down to a razor-sharp hairline tip.
 */
function buildTaperedCrackSegments(
  pts: Pt[],
  baseWidth: number,
  startDelay: number,
  totalDur: number
): DetailedCrackSegment[] {
  const n = pts.length;
  if (n < 4) {
    return [
      {
        d: ptsToPath(pts),
        bevelD: ptsToPath(offsetPts(pts, 1.1, 1.1)),
        width: baseWidth,
        wallWidth: baseWidth + 1.6,
        delay: startDelay,
        dur: totalDur,
      },
    ];
  }

  const cut1 = Math.max(2, Math.floor((n - 1) * 0.34));
  const cut2 = Math.max(cut1 + 1, Math.floor((n - 1) * 0.68));
  const seg1 = pts.slice(0, cut1 + 1);
  const seg2 = pts.slice(cut1, cut2 + 1);
  const seg3 = pts.slice(cut2);

  const d1 = Math.round(totalDur * 0.34);
  const d2 = Math.round(totalDur * 0.34);
  const d3 = Math.max(180, totalDur - d1 - d2);

  return [
    {
      d: ptsToPath(seg1),
      bevelD: ptsToPath(offsetPts(seg1, 1.35, 1.35)),
      width: baseWidth,
      wallWidth: baseWidth + 2.1,
      delay: startDelay,
      dur: d1,
    },
    {
      d: ptsToPath(seg2),
      bevelD: ptsToPath(offsetPts(seg2, 1.1, 1.1)),
      width: Math.max(1.8, baseWidth * 0.68),
      wallWidth: Math.max(3.0, baseWidth * 0.68 + 1.55),
      delay: startDelay + d1 - 18,
      dur: d2,
    },
    {
      d: ptsToPath(seg3),
      bevelD: ptsToPath(offsetPts(seg3, 0.85, 0.85)),
      width: Math.max(1.2, baseWidth * 0.42),
      wallWidth: Math.max(2.1, baseWidth * 0.42 + 1.1),
      delay: startDelay + d1 + d2 - 34,
      dur: d3,
    },
  ];
}

/**
 * Builds a small angular chipped-stone flake polygon tucked next to a crack bend.
 */
function buildSpallPolygon(pt: Pt, sideX: number, sideY: number, size: number): string {
  const px = -sideY;
  const py = sideX;
  const p1: Pt = [pt[0] + sideX * 1.8, pt[1] + sideY * 1.8];
  const p2: Pt = [pt[0] + sideX * (size * 0.95) + px * (size * 0.45), pt[1] + sideY * (size * 0.95) + py * (size * 0.45)];
  const p3: Pt = [pt[0] + sideX * (size * 1.15) - px * (size * 0.38), pt[1] + sideY * (size * 1.15) - py * (size * 0.38)];
  const p4: Pt = [pt[0] + sideX * (size * 0.35) - px * (size * 0.65), pt[1] + sideY * (size * 0.35) - py * (size * 0.65)];
  return [p1, p2, p3, p4].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

/**
 * Serious Table Flip — Ground Layer (z-25: strictly UNDER Saitama & all chess pieces!)
 * - Phase 1 (0.00s - 0.78s): Compact anime-shaded red-gloved fist & forearm plunging under
 *   Saitama's piece into the board crust (slam at 0.15s) with detailed shattered pit, dust ring & chips.
 * - Phase 2 (0.78s - 2.50s): 3 connected, multi-layered tapered jagged cracks with chipped stone
 *   bevels, fine acute splinter offshoots & bend spall flakes travelling from fist to aimed 3x3 target.
 */
export const SeriousTableFlipGroundVfx: React.FC<{
  vfx: VfxOverlay;
  origin: { x: number; y: number };
  flipped: boolean;
}> = ({ vfx, origin, flipped }) => {
  const squares = vfx.squares ?? [{ row: vfx.originRow, col: vfx.originCol }];
  const dRows = squares.map((s) => (flipped ? 7 - s.row : s.row));
  const dCols = squares.map((s) => (flipped ? 7 - s.col : s.col));
  const minR = Math.min(...dRows);
  const maxR = Math.max(...dRows);
  const minC = Math.min(...dCols);
  const maxC = Math.max(...dCols);

  const rowCount = maxR - minR + 1;
  const colCount = maxC - minC + 1;

  // origin is in 0..800 SVG space; anchor compact fist impact right beneath Saitama's piece
  const ox = origin.x;
  const oy = Math.min(782, origin.y + 22);
  const impactXPct = ox / 8;
  const impactYPct = oy / 8;

  const slabX = minC * 100;
  const slabY = minR * 100;
  const slabW = colCount * 100;
  const slabH = rowCount * 100;
  const cx = slabX + slabW / 2;
  const cy = slabY + slabH / 2;

  const dxToTarget = cx - ox;
  const dyToTarget = cy - oy;
  const distToTarget = Math.hypot(dxToTarget, dyToTarget);
  const hasTravelDistance = distToTarget >= 28;

  const ux = hasTravelDistance ? dxToTarget / distToTarget : 0.7;
  const uy = hasTravelDistance ? dyToTarget / distToTarget : -0.7;
  const px = -uy;
  const py = ux;

  // Build 3 organic, irregular fractured-stone cracks + connecting cross-cracks + fine hairline spurs
  let crackLine1: Pt[];
  let crackLine2: Pt[];
  let crackLine3: Pt[];
  let bridge12: Pt[];
  let bridge13: Pt[];
  let bridge23: Pt[];

  if (hasTravelDistance) {
    const amp = Math.max(15, Math.min(28, distToTarget * 0.085));
    const spread = Math.min(slabW, slabH) * 0.36;

    crackLine1 = buildJaggedCrackLine(
      ox,
      oy,
      cx + ux * 32,
      cy + uy * 32,
      [
        amp * 0.36,
        -amp * 0.72,
        amp * 0.42,
        amp * 0.86,
        -amp * 0.58,
        -amp * 0.24,
        amp * 0.78,
        -amp * 0.64,
        amp * 0.38,
        -amp * 0.32,
        amp * 0.2,
      ],
      0,
      [0.07, 0.15, 0.25, 0.33, 0.43, 0.52, 0.62, 0.71, 0.8, 0.89, 0.95]
    );

    const split2 = crackLine1[2];
    crackLine2 = buildJaggedCrackLine(
      split2[0],
      split2[1],
      cx + px * spread - ux * 10,
      cy + py * spread - uy * 10,
      [
        amp * 0.44,
        -amp * 0.38,
        amp * 0.76,
        -amp * 0.48,
        amp * 0.62,
        -amp * 0.55,
        amp * 0.42,
        -amp * 0.28,
        amp * 0.18,
      ],
      amp * 0.68,
      [0.09, 0.2, 0.31, 0.43, 0.54, 0.66, 0.77, 0.87, 0.94]
    );

    const split3 = crackLine1[3];
    crackLine3 = buildJaggedCrackLine(
      split3[0],
      split3[1],
      cx - px * spread + ux * 18,
      cy - py * spread + uy * 18,
      [
        -amp * 0.52,
        amp * 0.36,
        -amp * 0.78,
        amp * 0.44,
        -amp * 0.62,
        amp * 0.54,
        -amp * 0.4,
        amp * 0.26,
        -amp * 0.16,
      ],
      -amp * 0.68,
      [0.1, 0.21, 0.33, 0.45, 0.56, 0.68, 0.78, 0.88, 0.95]
    );

    const j1a = crackLine1[6];
    const j2a = crackLine2[4];
    bridge12 = buildJaggedCrackLine(
      j1a[0],
      j1a[1],
      j2a[0],
      j2a[1],
      [7, -11, 5, -6],
      0,
      [0.2, 0.46, 0.7, 0.86]
    );

    const j1b = crackLine1[7];
    const j3b = crackLine3[5];
    bridge13 = buildJaggedCrackLine(
      j1b[0],
      j1b[1],
      j3b[0],
      j3b[1],
      [-9, 8, -7, 4],
      0,
      [0.22, 0.48, 0.72, 0.88]
    );

    const j2c = crackLine2[7];
    const j1c = crackLine1[9];
    bridge23 = buildJaggedCrackLine(
      j2c[0],
      j2c[1],
      j1c[0],
      j1c[1],
      [-6, 9, -5],
      0,
      [0.26, 0.55, 0.82]
    );
  } else {
    crackLine1 = buildJaggedCrackLine(
      ox,
      oy,
      slabX + slabW - 18,
      slabY + 22,
      [14, -22, 18, -24, 15, -16, 10],
      0,
      [0.12, 0.25, 0.4, 0.54, 0.68, 0.82, 0.92]
    );
    crackLine2 = buildJaggedCrackLine(
      crackLine1[2][0],
      crackLine1[2][1],
      slabX + 20,
      slabY + 26,
      [-16, 20, -18, 14, -12, 8],
      0,
      [0.15, 0.32, 0.48, 0.66, 0.82, 0.92]
    );
    crackLine3 = buildJaggedCrackLine(
      ox,
      oy,
      slabX + slabW * 0.42,
      slabY + slabH - 18,
      [-18, 22, -16, 18, -14, 9],
      0,
      [0.14, 0.3, 0.47, 0.64, 0.8, 0.92]
    );
    bridge12 = buildJaggedCrackLine(
      crackLine1[4][0],
      crackLine1[4][1],
      crackLine2[3][0],
      crackLine2[3][1],
      [9, -7, 6]
    );
    bridge13 = buildJaggedCrackLine(
      crackLine1[4][0],
      crackLine1[4][1],
      crackLine3[3][0],
      crackLine3[3][1],
      [-8, 10, -5]
    );
    bridge23 = buildJaggedCrackLine(
      crackLine2[5][0],
      crackLine2[5][1],
      crackLine3[4][0],
      crackLine3[4][1],
      [7, -9, 4]
    );
  }

  // Tapered 3-tier main cracks + jagged connecting cross-cracks
  const mainSegments: DetailedCrackSegment[] = [
    ...buildTaperedCrackSegments(crackLine1, 4.6, 780, 1140),
    ...buildTaperedCrackSegments(crackLine2, 3.5, 930, 1100),
    ...buildTaperedCrackSegments(crackLine3, 3.3, 1060, 1080),
    {
      d: ptsToPath(bridge12),
      bevelD: ptsToPath(offsetPts(bridge12, 0.9, 0.9)),
      width: 2.0,
      wallWidth: 3.1,
      delay: 1460,
      dur: 420,
    },
    {
      d: ptsToPath(bridge13),
      bevelD: ptsToPath(offsetPts(bridge13, 0.9, 0.9)),
      width: 1.9,
      wallWidth: 3.0,
      delay: 1620,
      dur: 420,
    },
    {
      d: ptsToPath(bridge23),
      bevelD: ptsToPath(offsetPts(bridge23, 0.8, 0.8)),
      width: 1.5,
      wallWidth: 2.5,
      delay: 1790,
      dur: 380,
    },
  ];

  // Acute-angle hairline splinter offshoots snapping off sharp bends along the 3 cracks
  const splinterSpurs: DetailedCrackSegment[] = [
    { pt: crackLine1[2], ang: 0.72, len: 28, kink: 4.5, width: 1.55, delay: 980 },
    { pt: crackLine1[4], ang: -0.68, len: 34, kink: -5.0, width: 1.45, delay: 1180 },
    { pt: crackLine1[6], ang: 0.62, len: 26, kink: 3.8, width: 1.3, delay: 1380 },
    { pt: crackLine1[8], ang: -0.78, len: 30, kink: -4.2, width: 1.2, delay: 1590 },
    { pt: crackLine1[crackLine1.length - 2], ang: 0.56, len: 24, kink: 3.2, width: 1.05, delay: 1820 },
    { pt: crackLine2[2], ang: 0.74, len: 26, kink: 4.0, width: 1.35, delay: 1190 },
    { pt: crackLine2[4], ang: -0.64, len: 22, kink: -3.5, width: 1.2, delay: 1420 },
    { pt: crackLine2[crackLine2.length - 2], ang: 0.66, len: 26, kink: 3.6, width: 1.05, delay: 1860 },
    { pt: crackLine3[2], ang: -0.72, len: 28, kink: -4.2, width: 1.35, delay: 1310 },
    { pt: crackLine3[5], ang: 0.65, len: 24, kink: 3.4, width: 1.2, delay: 1620 },
    { pt: crackLine3[crackLine3.length - 2], ang: -0.6, len: 24, kink: -3.2, width: 1.05, delay: 1940 },
  ]
    .filter((s) => Boolean(s.pt))
    .map((s) => {
      const pts = buildSplinterSpur(s.pt, ux, uy, s.ang, s.len, s.kink);
      return {
        d: ptsToPath(pts),
        bevelD: ptsToPath(offsetPts(pts, 0.75, 0.75)),
        width: s.width,
        wallWidth: s.width + 0.9,
        delay: s.delay,
        dur: 280,
      };
    });

  // Small angular fractured tile spall flakes popping along major crack bends
  const spallChips: CrackSpallChip[] = [
    { pt: crackLine1[1], sign: 1, size: 7.5, fill: '#292524', delay: 910 },
    { pt: crackLine1[3], sign: -1, size: 8.5, fill: '#44403c', delay: 1120 },
    { pt: crackLine1[5], sign: 1, size: 6.5, fill: '#1c1917', delay: 1320 },
    { pt: crackLine1[7], sign: -1, size: 7.0, fill: '#57534e', delay: 1520 },
    { pt: crackLine2[3], sign: 1, size: 6.5, fill: '#292524', delay: 1310 },
    { pt: crackLine2[5], sign: -1, size: 5.8, fill: '#44403c', delay: 1590 },
    { pt: crackLine3[3], sign: -1, size: 6.8, fill: '#1c1917', delay: 1410 },
    { pt: crackLine3[5], sign: 1, size: 5.5, fill: '#57534e', delay: 1690 },
  ]
    .filter((c) => Boolean(c.pt))
    .map((c) => ({
      points: buildSpallPolygon(c.pt, px * c.sign, py * c.sign, c.size),
      fill: c.fill,
      delay: c.delay,
    }));

  // Detailed multi-length impact stress cracks radiating tightly from Saitama's fist entry
  const fistMicroCracks = [
    { pts: buildJaggedCrackLine(ox - 3, oy - 2, ox - 28, oy - 11, [4, -4.5, 3]), w: 1.9 },
    { pts: buildJaggedCrackLine(ox + 4, oy - 2, ox + 30, oy - 9, [-4, 4.5, -2.5]), w: 1.8 },
    { pts: buildJaggedCrackLine(ox - 2, oy + 3, ox - 22, oy + 20, [-3.5, 4, -2]), w: 1.6 },
    { pts: buildJaggedCrackLine(ox + 3, oy + 3, ox + 25, oy + 18, [4, -3.5, 2.5]), w: 1.6 },
    { pts: buildJaggedCrackLine(ox - 6, oy + 1, ox - 24, oy + 5, [3, -2.5]), w: 1.15 },
    { pts: buildJaggedCrackLine(ox + 6, oy + 1, ox + 23, oy + 4, [-2.5, 3]), w: 1.15 },
  ];

  const gradPrefix = `tf-fist-${vfx.id}`;

  return (
    <div
      data-testid="saitama-table-flip-ground"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Full-board detailed ground cracks & fist-impact pit (rendered directly on the board floor beneath pieces) */}
      <svg
        viewBox="0 0 800 800"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* Phase 1 (0.15s): Compact multi-layered shattered entry pit & branching stress fissures under knuckles */}
        <g className="animate-tf-hand-crater-svg">
          {fistMicroCracks.map((mc, idx) => (
            <React.Fragment key={`fm-${idx}`}>
              <path
                d={ptsToPath(offsetPts(mc.pts, 0.9, 0.9))}
                fill="none"
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={mc.w + 0.7}
                strokeLinejoin="miter"
                strokeLinecap="butt"
              />
              <path
                d={ptsToPath(mc.pts)}
                fill="none"
                stroke="#09090b"
                strokeWidth={mc.w}
                strokeLinejoin="miter"
                strokeLinecap="butt"
              />
            </React.Fragment>
          ))}
          {/* Outer chipped stone bezel around fist cavity */}
          <polygon
            points={`${(ox - 15).toFixed(1)},${(oy - 3).toFixed(1)} ${(ox - 7).toFixed(1)},${(oy - 10).toFixed(1)} ${(ox + 6).toFixed(1)},${(oy - 9).toFixed(1)} ${(ox + 15).toFixed(1)},${(oy - 1).toFixed(1)} ${(ox + 11).toFixed(1)},${(oy + 9).toFixed(1)} ${(ox - 2).toFixed(1)},${(oy + 11).toFixed(1)} ${(ox - 13).toFixed(1)},${(oy + 6).toFixed(1)}`}
            fill="#292524"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1.1}
            strokeLinejoin="miter"
          />
          {/* Deep dark inner entry pit */}
          <polygon
            points={`${(ox - 11).toFixed(1)},${(oy - 2).toFixed(1)} ${(ox - 4).toFixed(1)},${(oy - 7).toFixed(1)} ${(ox + 6).toFixed(1)},${(oy - 6).toFixed(1)} ${(ox + 11).toFixed(1)},${(oy + 1).toFixed(1)} ${(ox + 6).toFixed(1)},${(oy + 7).toFixed(1)} ${(ox - 5).toFixed(1)},${(oy + 8).toFixed(1)}`}
            fill="#070709"
            stroke="#1c1917"
            strokeWidth={1}
            strokeLinejoin="miter"
          />
        </g>

        {/* Phase 2 (0.78s - 2.50s): Detailed 3-layer tapered cracks, hairline splinters & fractured spall chips */}
        <g className="animate-tf-fracture-fade" fill="none" strokeLinejoin="miter" strokeLinecap="butt">
          {/* Layer 1: Chipped light-stone raised bevel highlight along every fissure */}
          {mainSegments.map((seg, idx) => (
            <path
              key={`cb-${idx}`}
              d={seg.bevelD}
              pathLength={100}
              stroke="rgba(255, 255, 255, 0.28)"
              strokeWidth={seg.width + 0.9}
              className="animate-tf-crack-travel"
              style={{
                animationDuration: `${seg.dur}ms`,
                animationDelay: `${seg.delay}ms`,
              }}
            />
          ))}
          {splinterSpurs.map((spur, idx) => (
            <path
              key={`sb-${idx}`}
              d={spur.bevelD}
              pathLength={100}
              stroke="rgba(255, 255, 255, 0.22)"
              strokeWidth={spur.width + 0.6}
              className="animate-tf-crack-travel"
              style={{
                animationDuration: `${spur.dur}ms`,
                animationDelay: `${spur.delay}ms`,
              }}
            />
          ))}

          {/* Layer 2: Crushed dark slate fracture rim giving 3D crevice wall thickness */}
          {mainSegments.map((seg, idx) => (
            <path
              key={`cw-${idx}`}
              d={seg.d}
              pathLength={100}
              stroke="rgba(41, 37, 36, 0.78)"
              strokeWidth={seg.wallWidth}
              className="animate-tf-crack-travel"
              style={{
                animationDuration: `${seg.dur}ms`,
                animationDelay: `${seg.delay}ms`,
              }}
            />
          ))}

          {/* Layer 3: Razor-crisp pitch-black deep central split & acute hairline offshoots */}
          {mainSegments.map((seg, idx) => (
            <path
              key={`cc-${idx}`}
              d={seg.d}
              pathLength={100}
              stroke="#070709"
              strokeWidth={seg.width}
              className="animate-tf-crack-travel"
              style={{
                animationDuration: `${seg.dur}ms`,
                animationDelay: `${seg.delay}ms`,
              }}
            />
          ))}
          {splinterSpurs.map((spur, idx) => (
            <path
              key={`sc-${idx}`}
              d={spur.d}
              pathLength={100}
              stroke="#09090b"
              strokeWidth={spur.width}
              className="animate-tf-crack-travel"
              style={{
                animationDuration: `${spur.dur}ms`,
                animationDelay: `${spur.delay}ms`,
              }}
            />
          ))}

          {/* Layer 4: Small angular fractured stone flakes snapping open along key bends */}
          {spallChips.map((chip, idx) => (
            <polygon
              key={`sp-${idx}`}
              points={chip.points}
              fill={chip.fill}
              stroke="#09090b"
              strokeWidth={0.9}
              className="animate-tf-crack-spall"
              style={{ animationDelay: `${chip.delay}ms` }}
            />
          ))}
        </g>
      </svg>

      {/* Phase 1: Compact anime-shaded red-gloved fist slamming into the board beneath Saitama's piece */}
      <div
        className="absolute"
        style={{
          left: `${impactXPct}%`,
          top: `${impactYPct}%`,
        }}
      >
        {/* Crisp dust/impact shockwave ring right as the fist slams into the board */}
        <div
          className="animate-tf-hand-ring absolute h-[48px] w-[48px] rounded-full border-[1.5px] border-stone-200/80"
          style={{
            boxShadow: '0 0 6px rgba(255, 255, 255, 0.32), inset 0 0 4px rgba(0, 0, 0, 0.28)',
          }}
        />

        {/* Small stone chips popping upward from the 0.15s fist slam */}
        {HAND_ENTRY_CHIPS.map((chip) => (
          <svg
            key={chip.id}
            viewBox="0 0 24 24"
            className="animate-tf-hand-chip absolute h-[9px] w-[9px] overflow-visible"
            style={
              {
                '--chip-dx': `${chip.dx}px`,
                '--chip-dy': `${chip.dy}px`,
                '--chip-rot': `${chip.rot}deg`,
              } as React.CSSProperties
            }
          >
            <polygon
              points="4,16 10,3 21,9 17,21 6,20"
              fill={chip.id % 2 === 0 ? '#78716c' : '#292524'}
              stroke="#141010"
              strokeWidth="1.2"
            />
          </svg>
        ))}

        {/* Compact detailed anime-shaded red-gloved fist & forearm plunging into the ground */}
        <svg
          data-testid="table-flip-hand"
          viewBox="0 0 180 210"
          className="animate-tf-hand-shove absolute h-[64px] w-[55px] overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]"
        >
          <defs>
            {/* Hero suit yellow forearm shading */}
            <linearGradient id={`${gradPrefix}-sleeve`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="32%" stopColor="#facc15" />
              <stop offset="70%" stopColor="#ca8a04" />
              <stop offset="100%" stopColor="#854d0e" />
            </linearGradient>

            {/* Crimson leather gauntlet cuff gradient */}
            <linearGradient id={`${gradPrefix}-cuff`} x1="0%" y1="0%" x2="100%" y2="12%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="28%" stopColor="#dc2626" />
              <stop offset="72%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#580e0e" />
            </linearGradient>

            {/* Back of gloved fist volumetric shading */}
            <linearGradient id={`${gradPrefix}-hand`} x1="8%" y1="0%" x2="94%" y2="25%">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="22%" stopColor="#dc2626" />
              <stop offset="62%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#450a0a" />
            </linearGradient>

            {/* Curled finger knuckles lower shadow gradient */}
            <linearGradient id={`${gradPrefix}-knuckle`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="48%" stopColor="#b91c1c" />
              <stop offset="100%" stopColor="#450a0a" />
            </linearGradient>

            {/* Ground contact cavity ambient shadow */}
            <radialGradient id={`${gradPrefix}-pit`} cx="50%" cy="52%" r="50%">
              <stop offset="0%" stopColor="#050506" stopOpacity="0.96" />
              <stop offset="68%" stopColor="#1c1917" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#1c1917" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft ground-entry shadow collar */}
          <ellipse cx="90" cy="176" rx="54" ry="16" fill={`url(#${gradPrefix}-pit)`} />

          {/* Muscular yellow hero sleeve tapering toward the wrist */}
          <path
            d="M 60 6 L 120 6 C 119 28 114 48 110 66 L 70 66 C 66 48 61 28 60 6 Z"
            fill={`url(#${gradPrefix}-sleeve)`}
            stroke="#1a1210"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Subtle forearm muscle & sleeve tension creases */}
          <path
            d="M 74 14 C 77 32 76 48 77 62 M 104 16 C 102 34 103 48 101 62"
            fill="none"
            stroke="#854d0e"
            strokeWidth="1.15"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M 67 44 Q 88 50 112 43 M 70 55 Q 90 60 110 54"
            fill="none"
            stroke="#713f12"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Cast shadow from flared crimson gauntlet cuff onto sleeve */}
          <path d="M 68 61 L 112 61 L 111 67 L 69 67 Z" fill="#422006" opacity="0.48" />

          {/* Folded crimson hero gauntlet cuff with leather seam */}
          <path
            d="M 61 62 Q 90 57 119 62 L 124 89 Q 90 95 56 89 Z"
            fill={`url(#${gradPrefix}-cuff)`}
            stroke="#181010"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Top rim leather sheen + lower cuff fold crease */}
          <path
            d="M 64 65 Q 88 61 112 64"
            fill="none"
            stroke="#fca5a5"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M 61 81 Q 90 86 119 81"
            fill="none"
            stroke="#450a0a"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* Wrist transition & shadow beneath cuff */}
          <path
            d="M 63 89 L 117 89 L 122 106 L 58 106 Z"
            fill="#7f1d1d"
            stroke="#181010"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 61 91 Q 90 96 119 91 L 118 96 Q 90 100 62 96 Z"
            fill="#360808"
            opacity="0.65"
          />

          {/* Sculpted back of gloved hand (anatomical trapezoid with thumb eminence on left) */}
          <path
            d="M 56 102 C 50 116 47 132 51 150 C 56 164 68 175 90 177 C 112 175 125 163 129 148 C 132 131 128 115 122 102 Z"
            fill={`url(#${gradPrefix}-hand)`}
            stroke="#181010"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />

          {/* Tucked side thumb bracing against the index finger */}
          <path
            d="M 55 112 C 42 120 39 138 45 154 C 49 162 57 166 64 163 C 62 149 61 132 61 116 Z"
            fill={`url(#${gradPrefix}-cuff)`}
            stroke="#181010"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 47 132 Q 53 135 58 134"
            fill="none"
            stroke="#450a0a"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Subtle metacarpal tendon ridges running down the back of the gloved hand */}
          <path
            d="M 73 108 L 71 142 M 90 106 L 90 145 M 106 108 L 108 142 M 119 113 L 122 140"
            fill="none"
            stroke="#fca5a5"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.32"
          />
          <path
            d="M 79 112 L 79 144 M 97 111 L 98 144 M 113 114 L 115 142"
            fill="none"
            stroke="#450a0a"
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.52"
          />

          {/* 4 sculpted individual knuckles & curled proximal fingers driving into the board crust */}
          {/* Index knuckle */}
          <path
            d="M 58 146 Q 67 139 76 146 L 77 173 Q 67 178 59 172 Z"
            fill={`url(#${gradPrefix}-knuckle)`}
            stroke="#181010"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Middle knuckle (most prominent) */}
          <path
            d="M 76 145 Q 87 137 97 145 L 97 176 Q 87 182 77 176 Z"
            fill={`url(#${gradPrefix}-knuckle)`}
            stroke="#181010"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Ring knuckle */}
          <path
            d="M 97 146 Q 106 139 115 147 L 114 174 Q 105 179 97 175 Z"
            fill={`url(#${gradPrefix}-knuckle)`}
            stroke="#181010"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Pinky knuckle */}
          <path
            d="M 115 148 Q 123 142 129 149 L 127 169 Q 121 174 114 172 Z"
            fill={`url(#${gradPrefix}-knuckle)`}
            stroke="#181010"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Crisp specular highlights across the 4 strained knuckle crests */}
          <path
            d="M 63 148 Q 68 145 73 148 M 80 147 Q 87 143 93 147 M 100 149 Q 106 146 111 149 M 118 151 Q 122 149 125 151"
            fill="none"
            stroke="#fecaca"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.72"
          />
          {/* Glove tension fold lines just above the knuckles */}
          <path
            d="M 64 134 Q 88 129 116 135 M 69 124 Q 90 120 110 125"
            fill="none"
            stroke="#450a0a"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.48"
          />

          {/* Broken earth lip & angular dark stone shards overlapping the sunk fingertips */}
          <path
            d="M 42 172 Q 66 166 90 171 Q 114 166 138 172 L 130 182 Q 90 188 50 182 Z"
            fill="#141110"
            stroke="#292524"
            strokeWidth="1.2"
            opacity="0.92"
          />
          <polygon points="50,175 61,168 68,178 54,181" fill="#44403c" stroke="#141010" strokeWidth="1" />
          <polygon points="111,177 121,169 131,176 119,182" fill="#292524" stroke="#141010" strokeWidth="1" />
          <polygon points="82,179 93,174 101,182 87,185" fill="#57534e" stroke="#141010" strokeWidth="0.9" />
        </svg>
      </div>
    </div>
  );
};

/**
 * Killer Move: Serious Series — SERIOUS TABLE FLIP Air/Upheaval Layer (z-50: ABOVE pieces)
 * - Phase 3 (2.50s - 5.85s): Original 3D Board-Ripping Flip-Up launching right on the 2.50s SFX boom!
 *   (Paired with SeriousTableFlipGroundVfx at z-25 underneath Saitama & all board pieces.)
 */
export const SeriousTableFlipVfx: React.FC<{
  vfx: VfxOverlay;
  flipped: boolean;
  lightColor: string;
  darkColor: string;
}> = ({ vfx, flipped, lightColor, darkColor }) => {
  const squares = vfx.squares ?? [{ row: vfx.originRow, col: vfx.originCol }];
  const dRows = squares.map((s) => (flipped ? 7 - s.row : s.row));
  const dCols = squares.map((s) => (flipped ? 7 - s.col : s.col));
  const minR = Math.min(...dRows);
  const maxR = Math.max(...dRows);
  const minC = Math.min(...dCols);
  const maxC = Math.max(...dCols);

  const rowCount = maxR - minR + 1;
  const colCount = maxC - minC + 1;
  const leftPct = minC * 12.5;
  const topPct = minR * 12.5;
  const widthPct = colCount * 12.5;
  const heightPct = rowCount * 12.5;
  const centerX = leftPct + widthPct / 2;
  const centerY = topPct + heightPct / 2;

  return (
    <div
      data-testid="saitama-table-flip"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ perspective: '850px' }}
    >
      {/* ===== PHASE 3 (2.50s - 5.85s): ORIGINAL 3D GROUND FLIP-UP ANIMATION ===== */}

      {/* Split-second manga impact flash when Saitama rips the earth upward (2.50s) */}
      <div
        className="animate-tf-impact-flash absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #ffffff 0%, #fef3c7 52%, #09090b 100%)',
        }}
      />

      {/* Sharp vertical black & white manga upheaval speedlines */}
      <svg viewBox="0 0 800 800" className="animate-tf-speedlines absolute inset-0 h-full w-full">
        {Array.from({ length: 28 }).map((_, i) => {
          const x = 18 + i * 28;
          const h = 150 + ((i * 67) % 210);
          const y = 760 - ((i * 97) % 260);
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x}
              y2={y - h}
              stroke={i % 3 === 0 ? '#09090b' : i % 2 === 0 ? '#ffffff' : '#facc15'}
              strokeWidth={i % 4 === 0 ? 5 : 2.5}
              strokeLinecap="round"
              opacity="0.82"
            />
          );
        })}
      </svg>

      {/* Pitch-black shattered abyss crater left behind where the 3x3 board was ripped out */}
      <div
        className="animate-tf-crater absolute"
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: `${widthPct}%`,
          height: `${heightPct}%`,
        }}
      >
        <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible">
          {/* Jagged torn earth outer rim */}
          <polygon
            points="18,22 78,6 146,16 218,4 282,24 294,92 284,162 296,232 276,284 206,294 134,282 62,296 14,274 4,202 14,132 2,66"
            fill="#09090b"
            stroke="#44403c"
            strokeWidth="10"
            strokeLinejoin="miter"
          />
          {/* Cracked inner rock ledges descending into pitch-black abyss */}
          <polygon
            points="38,42 96,28 158,36 220,26 264,46 272,110 260,176 270,242 246,266 184,272 118,262 56,270 34,244 26,174 36,112"
            fill="#18181b"
            stroke="#292524"
            strokeWidth="6"
          />
          <polygon
            points="68,72 132,58 212,68 238,136 226,216 154,234 78,218 60,148"
            fill="#09090b"
            stroke="#1c1917"
            strokeWidth="4"
          />
          {/* Deep fissure cracks radiating past crater rim into surrounding tiles */}
          <g fill="none" stroke="#09090b" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="miter">
            <path d="M 18 22 L -18 -14 L -34 -10" />
            <path d="M 282 24 L 318 -8 L 336 -2" />
            <path d="M 14 274 L -20 310 L -14 332" />
            <path d="M 276 284 L 316 314 L 334 308" />
            <path d="M 146 16 L 152 -24" />
            <path d="M 134 282 L 128 326" />
          </g>
        </svg>
      </div>

      {/* Explosive comic dust & smoke billows bursting asymmetrically around crater rim */}
      <div
        className="absolute"
        style={{
          left: `${centerX}%`,
          top: `${centerY}%`,
        }}
      >
        {DUST_CLOUDS.map((cloud) => (
          <svg
            key={cloud.id}
            viewBox="0 0 120 90"
            className="animate-tf-dust absolute overflow-visible"
            style={
              {
                width: `${cloud.size}px`,
                height: `${Math.round(cloud.size * 0.75)}px`,
                animationDelay: `${2500 + cloud.delay}ms`,
                '--dust-dx': `${cloud.dx}px`,
                '--dust-dy': `${cloud.dy}px`,
              } as React.CSSProperties
            }
          >
            <g
              transform={`translate(60 45) rotate(${cloud.rot}) scale(${cloud.flip ? -1 : 1} 1) translate(-60 -45)`}
              opacity="0.92"
            >
              <path
                d="M 22 74 Q 4 68 8 46 Q 6 24 30 22 Q 44 4 70 14 Q 94 8 104 30 Q 118 40 110 60 Q 108 76 86 74 Z"
                fill="#f5f5f4"
                stroke="#09090b"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <path
                d="M 26 70 Q 48 56 76 64 Q 94 68 104 54 Q 106 72 86 72 Z"
                fill="#d6d3d1"
              />
            </g>
          </svg>
        ))}
      </div>

      {/* THE ACTUAL 3x3 CHESSBOARD SLAB RIPPING UP & FLIPPING IN 3D PERSPECTIVE! */}
      <div
        data-testid="table-flip-slab"
        className="animate-tf-slab-flip absolute"
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: `${widthPct}%`,
          height: `${heightPct}%`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Jagged broken rock slab base thickness */}
        <div
          className="relative h-full w-full overflow-hidden rounded-[6px] border-[4px] border-[#09090b]"
          style={{
            boxShadow:
              '0 18px 0 #292524, 0 24px 0 #09090b, 0 36px 42px rgba(0,0,0,0.85)',
          }}
        >
          {/* Exact checkered squares matching the active board skin! */}
          <div
            className="grid h-full w-full"
            style={{
              gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rowCount}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: rowCount * colCount }).map((_, idx) => {
              const rOff = Math.floor(idx / colCount);
              const cOff = idx % colCount;
              const boardR = flipped ? 7 - (minR + rOff) : minR + rOff;
              const boardC = flipped ? 7 - (minC + cOff) : minC + cOff;
              const isLight = (boardR + boardC) % 2 === 0;
              return (
                <div
                  key={idx}
                  style={{ backgroundColor: isLight ? lightColor : darkColor }}
                />
              );
            })}
          </div>

          {/* Heavy black manga crack lines running directly across the torn chessboard slab */}
          <svg
            viewBox="0 0 300 300"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <g fill="none" stroke="#09090b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="miter">
              <path d="M 148 152 L 106 84 L 38 42" />
              <path d="M 148 152 L 216 96 L 284 56" />
              <path d="M 148 152 L 94 218 L 28 274" />
              <path d="M 148 152 L 208 214 L 272 268" />
              <path d="M 106 84 L 164 62 L 216 96" strokeWidth="4" />
            </g>
            <g fill="none" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
              <path d="M 148 152 L 106 84 L 38 42" />
              <path d="M 148 152 L 216 96 L 284 56" />
              <path d="M 148 152 L 94 218 L 28 274" />
              <path d="M 148 152 L 208 214 L 272 268" />
            </g>
          </svg>
        </div>
      </div>

      {/* Jagged polygon stone & rubble boulders flying outward in manga ink style */}
      <div
        className="absolute"
        style={{
          left: `${centerX}%`,
          top: `${centerY}%`,
        }}
      >
        {RUBBLE_SHARDS.map((shard) => (
          <svg
            key={shard.id}
            viewBox="0 0 60 48"
            className="animate-tf-shard absolute overflow-visible"
            style={
              {
                width: `${Math.round(38 * shard.scale)}px`,
                height: `${Math.round(30 * shard.scale)}px`,
                animationDelay: `${2500 + shard.delay}ms`,
                '--shard-dx': `${shard.dx}px`,
                '--shard-dy': `${shard.dy}px`,
                '--shard-rot': `${shard.rot}deg`,
              } as React.CSSProperties
            }
          >
            <polygon
              points={shard.pts}
              fill={shard.id % 2 === 0 ? '#57534e' : '#292524'}
              stroke="#09090b"
              strokeWidth="4"
              strokeLinejoin="miter"
            />
            <polygon
              points={shard.pts}
              fill={shard.id % 3 === 0 ? lightColor : darkColor}
              opacity="0.45"
              transform="scale(0.65) translate(8,4)"
            />
          </svg>
        ))}
      </div>

      {/* Bold Manga Action Stamp for Serious Table Flip */}
      <div className="animate-tf-banner absolute inset-x-0 bottom-[10%] flex flex-col items-center justify-center text-center">
        <div className="inline-flex flex-col items-center border-y-[3px] border-[#09090b] bg-[#09090b]/85 px-6 py-1.5 shadow-[0_6px_0_rgba(234,88,12,0.95)]">
          <span className="text-[10px] font-black tracking-[0.3em] text-amber-300 uppercase">
            SERIOUS SERIES · マジちゃぶ台返し
          </span>
          <span
            className="text-xl font-black italic tracking-[0.08em] text-white uppercase sm:text-2xl"
            style={{ textShadow: '0 2px 0 #ea580c' }}
          >
            SERIOUS TABLE FLIP
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Saitama Capture Move — Volumetric "NORMAL PUNCH" Impact Burst (620ms)
 * Grounded 3D perspective impact crater, bevel-shaded gold/crimson starburst, Mach shock-cone +
 * speedlines driving Saitama's red gauntlet fist, and flying impact debris shards.
 */
export const SaitamaNormalPunchVfx: React.FC<{
  vfx: VfxOverlay;
  origin: BoardPoint;
  target: BoardPoint;
}> = ({ origin, target }) => {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const leftPct = (target.x / 800) * 100;
  const topPct = (target.y / 800) * 100;

  return (
    <div
      data-testid="saitama-normal-punch"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Ground-plane 3D perspective impact crater & contact shadow */}
      <div
        className="absolute"
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: '32%',
          height: '32%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-snp-ground absolute inset-[4%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(254,240,138,0.45) 0%, rgba(239,68,68,0.36) 44%, rgba(9,9,11,0.86) 68%, rgba(0,0,0,0) 80%)',
            border: '2.5px solid rgba(254,240,138,0.86)',
            boxShadow: '0 12px 28px rgba(0,0,0,0.9), 0 0 32px rgba(239,68,68,0.65)',
          }}
        />
      </div>

      {/* Layer 2: Volumetric gold-crimson impact aura bloom */}
      <div
        className="animate-snp-ring absolute rounded-full"
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: '25%',
          height: '25%',
          background:
            'radial-gradient(circle, #ffffff 0%, #fef08a 26%, rgba(249,115,22,0.82) 54%, rgba(220,38,38,0.46) 76%, rgba(0,0,0,0) 100%)',
          boxShadow: '0 0 32px #facc15, 0 0 56px #ef4444',
        }}
      />

      {/* Layer 3: Depth-shaded manga 14-spike comic impact starburst */}
      <div
        className="absolute"
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: '30%',
          height: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-snp-starburst h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="snp-burst-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="35%" stopColor="#fef08a" />
              <stop offset="72%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <filter id="snp-burst-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#000000" floodOpacity="0.9" />
            </filter>
          </defs>
          <g filter="url(#snp-burst-shadow)">
            <polygon
              points="100,4 114,68 164,22 132,78 196,68 140,102 194,138 130,124 156,184 108,136 96,196 86,134 38,178 68,122 6,132 62,98 10,60 72,76 42,18 88,68"
              fill="url(#snp-burst-grad)"
              stroke="#09090b"
              strokeWidth="5.5"
              strokeLinejoin="miter"
            />
            <polygon
              points="100,34 110,76 144,54 124,94 162,102 122,114 144,148 106,124 94,162 84,120 50,142 72,106 38,94 76,84 54,50 90,74"
              fill="#fef9c3"
            />
            <circle cx="100" cy="100" r="24" fill="#ffffff" stroke="#09090b" strokeWidth="3" />
          </g>
        </svg>
      </div>

      {/* Layer 4: Directional Mach pressure cone + Red Hero Glove Fist */}
      <div
        className="absolute"
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: '22%',
          height: '15%',
          transform: `translate(-50%, -50%) rotate(${angleDeg}deg)`,
        }}
      >
        <svg
          viewBox="0 0 180 120"
          className="animate-dio-cap-cone absolute inset-0 h-full w-full overflow-visible"
        >
          <path
            d="M 10 22 L 72 44 M 4 60 L 66 60 M 10 98 L 72 76"
            stroke="#fef08a"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M 100 10 Q 158 60 100 110"
            fill="none"
            stroke="#09090b"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 100 10 Q 158 60 100 110"
            fill="none"
            stroke="#f97316"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M 110 22 Q 150 60 110 98"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
        <div className="animate-snp-fist absolute left-[18%] top-[16%] h-[68%] w-[68%]">
          <SaitamaRedFistSvg className="h-full w-full drop-shadow-[0_6px_6px_rgba(0,0,0,0.92)]" />
        </div>
      </div>

      {/* Layer 5: Parallax flying rock & gold punch debris shards */}
      <div
        className="absolute"
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: '30%',
          height: '30%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          viewBox="0 0 200 200"
          className="animate-dio-ts-shards-fg h-full w-full overflow-visible"
        >
          <polygon points="30,50 48,58 34,68 22,58" fill="#fef08a" stroke="#09090b" strokeWidth="2.4" />
          <polygon points="164,44 182,34 174,54 156,56" fill="#ef4444" stroke="#09090b" strokeWidth="2.4" />
          <polygon points="156,148 178,162 158,168 146,154" fill="#57534e" stroke="#09090b" strokeWidth="2.4" />
          <polygon points="34,146 48,158 30,166 22,152" fill="#ffffff" stroke="#09090b" strokeWidth="2.4" />
        </svg>
      </div>
    </div>
  );
};

/**
 * Saitama Regular Move — Volumetric Sonic Dash & Cape Afterimage Trail (420ms)
 * Grounded 3D takeoff dust crater, Mach sonic V-cone + white/gold speedlines + crimson cape wake,
 * and landing air-pressure shock ring.
 */
export const SaitamaSonicDashVfx: React.FC<{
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
      data-testid="saitama-sonic-dash"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Origin 3D takeoff sonic crater & pavement crack puff */}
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
          className="animate-sdash-ground absolute inset-[12%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(254,240,138,0.38) 0%, rgba(168,162,158,0.34) 50%, rgba(9,9,11,0.82) 76%, rgba(0,0,0,0) 100%)',
            border: '2px solid rgba(254,240,138,0.8)',
            boxShadow: '0 8px 18px rgba(0,0,0,0.82), 0 0 18px rgba(250,204,21,0.55)',
          }}
        />
        <svg
          viewBox="0 0 120 120"
          className="animate-sdash-puff absolute inset-0 h-full w-full overflow-visible"
        >
          <path
            d="M 60 60 L 28 36 M 60 60 L 90 34 M 60 60 L 26 84 M 60 60 L 92 86"
            stroke="#09090b"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle cx="60" cy="60" r="44" fill="none" stroke="#fef08a" strokeWidth="3.5" strokeDasharray="16 8" />
        </svg>
      </div>

      {/* Layer 2: Multi-layered Mach speedlines & red-gold hero cape wake */}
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
        {/* Dark pressure shadow beneath wind tunnel */}
        <div
          className="animate-sdash-streak absolute inset-y-[14%] left-0 right-0 rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(9,9,11,0) 0%, rgba(220,38,38,0.38) 40%, rgba(254,240,138,0.82) 86%, rgba(255,255,255,0.96) 100%)',
            boxShadow: '0 6px 16px rgba(0,0,0,0.72), 0 0 22px rgba(250,204,21,0.7)',
          }}
        />
        {/* Crisp manga wind-shear streaks + leading Mach V-cone */}
        <svg
          viewBox="0 0 240 60"
          preserveAspectRatio="none"
          className="animate-sdash-streak h-full w-full overflow-visible"
        >
          <path d="M 16 14 L 180 18 M 4 30 L 228 30 M 18 46 L 186 42" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 36 22 L 150 24 M 44 38 L 160 36" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" opacity="0.82" />
          <path
            d="M 188 8 Q 232 30 188 52"
            fill="none"
            stroke="#09090b"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M 188 8 Q 232 30 188 52"
            fill="none"
            stroke="#fef08a"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Layer 3: Landing sonic air-compression ring */}
      <div
        className="absolute"
        style={{
          left: `${txPct}%`,
          top: `${tyPct}%`,
          width: '20%',
          height: '20%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="animate-sdash-ground absolute inset-[14%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.36) 0%, rgba(250,204,21,0.32) 52%, rgba(9,9,11,0.72) 78%, rgba(0,0,0,0) 100%)',
            border: '2px solid rgba(255,255,255,0.85)',
            boxShadow: '0 8px 18px rgba(0,0,0,0.8)',
          }}
        />
      </div>
    </div>
  );
};
