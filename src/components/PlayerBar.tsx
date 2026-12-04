import React from 'react';
import { ChessPieceSvg } from '../data/skins';
import { Color, Piece, PieceSkinId } from '../engine/types';
import { Cpu, User } from 'lucide-react';

interface PlayerBarProps {
  name: string;
  eloLabel: string;
  color: Color;
  isAI: boolean;
  isActiveTurn: boolean;
  timeSeconds: number | null; // null = unlimited
  capturedByThisPlayer: Piece[];
  materialAdvantage: number; // > 0 if this player is ahead
  pieceSkin: PieceSkinId;
  thinking?: boolean;
}

function formatClock(totalSeconds: number | null): string {
  if (totalSeconds === null) return '∞';
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  name,
  eloLabel,
  color,
  isAI,
  isActiveTurn,
  timeSeconds,
  capturedByThisPlayer,
  materialAdvantage,
  pieceSkin,
  thinking = false,
}) => {
  const lowTime = timeSeconds !== null && timeSeconds <= 30 && timeSeconds > 0;

  // Sort captured pieces by standard order
  const order = { q: 1, r: 2, b: 3, n: 4, p: 5, k: 0 };
  const sortedCaptured = [...capturedByThisPlayer].sort(
    (a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9)
  );

  return (
    <div className="flex w-full items-center justify-between gap-3 py-1.5">
      {/* Left: Avatar + Name + Captured strip */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border ${
            isAI
              ? 'border-[#81b64c]/40 bg-[#262421] text-[#81b64c]'
              : 'border-white/15 bg-[#3c3935] text-[#e7e5e2]'
          }`}
        >
          {isAI ? <Cpu className="h-5 w-5" /> : <User className="h-5 w-5" />}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-bold text-[#f1f1f1]">{name}</span>
            <span className="font-mono-tabular text-xs font-medium text-[#9e9b96]">
              ({eloLabel})
            </span>
            {thinking && (
              <span className="text-xs font-medium text-[#81b64c]">thinking…</span>
            )}
          </div>

          <div className="mt-0.5 flex h-4 items-center gap-0.5">
            {sortedCaptured.slice(0, 14).map((p) => (
              <div key={p.id} className="h-4 w-4 shrink-0">
                <ChessPieceSvg piece={p} skin={pieceSkin} />
              </div>
            ))}
            {materialAdvantage > 0 && (
              <span className="font-mono-tabular ml-1 text-[11px] font-bold text-[#b8b5b0]">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Chess.com style tabular clock */}
      <div
        className={`font-mono-tabular flex h-9 min-w-[84px] shrink-0 items-center justify-end rounded-[4px] px-3 text-base font-bold transition-colors ${
          isActiveTurn
            ? lowTime
              ? 'bg-[#b33430] text-white'
              : color === 'w'
              ? 'bg-[#f1f1f1] text-[#211f1c]'
              : 'bg-[#181715] text-[#f1f1f1] ring-1 ring-white/20'
            : 'bg-[#262421] text-[#8b8884]'
        }`}
      >
        {formatClock(timeSeconds)}
      </div>
    </div>
  );
};
