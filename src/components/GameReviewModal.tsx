import React from 'react';
import { scoreToNumericCp } from '../engine/gameReview';
import { GameReviewReport, MoveClassification } from '../engine/types';
import { Award, BarChart3, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';

interface GameReviewModalProps {
  open: boolean;
  analyzing: boolean;
  progress: { completed: number; total: number };
  report: GameReviewReport | null;
  selectedPly: number | null;
  onSelectPly: (ply: number) => void;
  onClose: () => void;
}

const CLASS_META: Record<
  MoveClassification,
  { label: string; symbol: string; color: string; bg: string }
> = {
  brilliant: { label: 'Brilliant', symbol: '!!', color: '#26c2a3', bg: 'rgba(38, 194, 163, 0.16)' },
  great: { label: 'Great', symbol: '!', color: '#5c8bb0', bg: 'rgba(92, 139, 176, 0.16)' },
  best: { label: 'Best', symbol: '★', color: '#81b64c', bg: 'rgba(129, 182, 76, 0.16)' },
  excellent: { label: 'Excellent', symbol: '✓', color: '#96bc4b', bg: 'rgba(150, 188, 75, 0.14)' },
  good: { label: 'Good', symbol: '○', color: '#a3b18a', bg: 'rgba(163, 177, 138, 0.12)' },
  inaccuracy: { label: 'Inaccuracy', symbol: '?!', color: '#f0c15c', bg: 'rgba(240, 193, 92, 0.16)' },
  mistake: { label: 'Mistake', symbol: '?', color: '#e6912c', bg: 'rgba(230, 145, 44, 0.16)' },
  blunder: { label: 'Blunder', symbol: '??', color: '#ca3431', bg: 'rgba(202, 52, 49, 0.18)' },
};

const CLASS_ORDER: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
];

export const GameReviewModal: React.FC<GameReviewModalProps> = ({
  open,
  analyzing,
  progress,
  report,
  selectedPly,
  onSelectPly,
  onClose,
}) => {
  if (!open) return null;

  const pct =
    progress.total > 0 ? Math.min(100, Math.round((progress.completed / progress.total) * 100)) : 0;

  const activeIndex =
    report && selectedPly !== null
      ? report.moves.findIndex((m) => m.ply === selectedPly)
      : report && report.moves.length > 0
      ? report.moves.length - 1
      : -1;

  const activeMove = report && activeIndex >= 0 ? report.moves[activeIndex] : null;

  // Build SVG evaluation graph coordinates
  const graphW = 540;
  const graphH = 120;
  const points = (report?.moves ?? []).map((m, idx, arr) => {
    const x = arr.length <= 1 ? graphW / 2 : (idx / (arr.length - 1)) * graphW;
    const cp = Math.max(-1000, Math.min(1000, scoreToNumericCp(m.evalAfter)));
    // +1000 => y = 6 (top), 0 => y = 60, -1000 => y = 114 (bottom)
    const y = graphH / 2 - (cp / 1000) * (graphH / 2 - 8);
    return { x, y, move: m };
  });

  const areaPath =
    points.length > 0
      ? `M 0 ${graphH / 2} L ${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')} L ${points[points.length - 1].x.toFixed(1)} ${graphH} L 0 ${graphH} Z`
      : '';

  const linePath =
    points.length > 0
      ? `M ${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')}`
      : '';

  return (
    <div
      data-testid="game-review-modal"
      className="pointer-events-none fixed inset-0 z-50 flex items-stretch justify-end p-3 sm:p-4"
    >
      <div className="pointer-events-auto flex h-full max-h-[calc(100vh-24px)] w-full max-w-[410px] flex-col overflow-hidden rounded-[8px] border border-white/15 bg-[#262421] shadow-[0_16px_48px_rgba(0,0,0,0.7)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 bg-[#211f1c] px-4 py-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#81b64c]" />
            <h2 className="text-base font-extrabold text-white">Game Review</h2>
            <span className="text-xs text-[#9e9b96]">Stockfish 19 Analysis</span>
          </div>
          <button
            type="button"
            aria-label="Close Game Review"
            onClick={onClose}
            className="rounded p-1.5 text-[#9e9b96] hover:bg-[#383531] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {analyzing ? (
            <div className="space-y-3 rounded-[6px] bg-[#211f1c] p-6 text-center">
              <Sparkles className="mx-auto h-8 w-8 animate-pulse text-[#81b64c]" />
              <div className="text-sm font-bold text-white">
                Analyzing match with Stockfish 19…
              </div>
              <div className="font-mono-tabular text-xs text-[#9e9b96]">
                Position {progress.completed} / {progress.total} ({pct}%)
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#383531]">
                <div
                  className="h-full bg-[#81b64c] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          ) : report ? (
            <>
              {/* Accuracy & Estimated Rating Header */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[6px] border border-white/10 bg-[#211f1c] p-3 text-center">
                  <div className="text-xs font-semibold text-[#b8b5b0]">White Accuracy</div>
                  <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-white">
                    {report.whiteAccuracy.toFixed(1)}%
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded bg-[#383531] px-2.5 py-1">
                    <Award className="h-3.5 w-3.5 text-[#81b64c]" />
                    <span className="font-mono-tabular text-xs font-extrabold text-[#f1f1f1]">
                      Est. {report.whiteEstimatedElo}
                    </span>
                  </div>
                </div>

                <div className="rounded-[6px] border border-white/10 bg-[#211f1c] p-3 text-center">
                  <div className="text-xs font-semibold text-[#b8b5b0]">Black Accuracy</div>
                  <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-white">
                    {report.blackAccuracy.toFixed(1)}%
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded bg-[#383531] px-2.5 py-1">
                    <Award className="h-3.5 w-3.5 text-[#81b64c]" />
                    <span className="font-mono-tabular text-xs font-extrabold text-[#f1f1f1]">
                      Est. {report.blackEstimatedElo}
                    </span>
                  </div>
                </div>
              </div>

              {/* Interactive Evaluation Graph */}
              <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#e7e5e2]">Evaluation Graph</span>
                  <span className="text-[#9e9b96]">Click any point to inspect board</span>
                </div>
                {points.length > 0 ? (
                  <svg
                    viewBox={`0 0 ${graphW} ${graphH}`}
                    className="h-28 w-full cursor-pointer overflow-hidden rounded bg-[#1a1816]"
                    role="img"
                    aria-label="Interactive evaluation chart"
                  >
                    {/* Black region background */}
                    <rect x="0" y="0" width={graphW} height={graphH} fill="#262421" />
                    {/* White advantage fill under curve */}
                    <path d={areaPath} fill="rgba(241, 241, 241, 0.22)" />
                    {/* Center equal line */}
                    <line
                      x1="0"
                      y1={graphH / 2}
                      x2={graphW}
                      y2={graphH / 2}
                      stroke="rgba(255,255,255,0.2)"
                      strokeDasharray="4 4"
                    />
                    {/* Eval line */}
                    <path d={linePath} fill="none" stroke="#f1f1f1" strokeWidth="2.2" />
                    {/* Clickable move nodes */}
                    {points.map((pt, i) => {
                      const isSel = i === activeIndex;
                      const meta = CLASS_META[pt.move.classification];
                      return (
                        <g
                          key={pt.move.ply}
                          onClick={() => onSelectPly(pt.move.ply)}
                          className="cursor-pointer"
                        >
                          <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isSel ? 5.5 : 3.2}
                            fill={meta.color}
                            stroke={isSel ? '#ffffff' : '#1a1816'}
                            strokeWidth={isSel ? 2 : 1}
                          />
                        </g>
                      );
                    })}
                  </svg>
                ) : (
                  <div className="py-6 text-center text-xs text-[#8b8884]">
                    No moves played in this match yet.
                  </div>
                )}

                {/* Active Move Inspector */}
                {activeMove && (
                  <div className="mt-2.5 flex items-center justify-between rounded bg-[#2c2926] px-3 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-tabular inline-flex h-6 min-w-[26px] items-center justify-center rounded px-1.5 font-extrabold"
                        style={{
                          color: CLASS_META[activeMove.classification].color,
                          backgroundColor: CLASS_META[activeMove.classification].bg,
                        }}
                      >
                        {CLASS_META[activeMove.classification].symbol}
                      </span>
                      <div>
                        <span className="font-mono-tabular font-bold text-white">
                          {activeMove.moveNumber}
                          {activeMove.mover === 'w' ? '.' : '...'} {activeMove.san}
                        </span>
                        <span
                          className="ml-2 font-semibold"
                          style={{ color: CLASS_META[activeMove.classification].color }}
                        >
                          {CLASS_META[activeMove.classification].label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous analyzed move"
                        disabled={activeIndex <= 0}
                        onClick={() => {
                          if (activeIndex > 0) onSelectPly(report.moves[activeIndex - 1].ply);
                        }}
                        className="rounded bg-[#383531] p-1 text-white disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next analyzed move"
                        disabled={activeIndex >= report.moves.length - 1}
                        onClick={() => {
                          if (activeIndex < report.moves.length - 1) {
                            onSelectPly(report.moves[activeIndex + 1].ply);
                          }
                        }}
                        className="rounded bg-[#383531] p-1 text-white disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Classification Breakdown Table */}
              <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
                <div className="mb-2 grid grid-cols-[1fr_auto_1fr] items-center text-[11px] font-bold text-[#9e9b96]">
                  <span className="text-left">White</span>
                  <span className="text-center">Move Quality</span>
                  <span className="text-right">Black</span>
                </div>
                <div className="space-y-1">
                  {CLASS_ORDER.map((cls) => {
                    const meta = CLASS_META[cls];
                    return (
                      <div
                        key={cls}
                        className="grid grid-cols-[1fr_auto_1fr] items-center rounded px-2 py-1 text-xs hover:bg-[#2a2724]"
                      >
                        <span
                          className="font-mono-tabular font-bold"
                          style={{ color: report.whiteCounts[cls] > 0 ? meta.color : '#6b6864' }}
                        >
                          {report.whiteCounts[cls]}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="font-mono-tabular inline-flex h-5 min-w-[22px] items-center justify-center rounded text-[11px] font-extrabold"
                            style={{ color: meta.color, backgroundColor: meta.bg }}
                          >
                            {meta.symbol}
                          </span>
                          <span className="w-20 text-center font-medium text-[#d6d3cd]">
                            {meta.label}
                          </span>
                        </div>
                        <span
                          className="font-mono-tabular text-right font-bold"
                          style={{ color: report.blackCounts[cls] > 0 ? meta.color : '#6b6864' }}
                        >
                          {report.blackCounts[cls]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Clickable Move List */}
              {report.moves.length > 0 && (
                <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-2">
                  <div className="max-h-40 space-y-0.5 overflow-y-auto">
                    {report.moves.map((m) => {
                      const meta = CLASS_META[m.classification];
                      const active = m.ply === selectedPly;
                      return (
                        <button
                          key={m.ply}
                          type="button"
                          onClick={() => onSelectPly(m.ply)}
                          className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs transition-colors ${
                            active ? 'bg-[#3c3935] text-white' : 'text-[#d6d3cd] hover:bg-[#2d2a27]'
                          }`}
                        >
                          <span className="font-mono-tabular font-semibold">
                            {m.moveNumber}
                            {m.mover === 'w' ? '.' : '...'} {m.san}
                          </span>
                          <div className="flex items-center gap-2">
                            {m.bestMoveUci && m.classification !== 'best' && (
                              <span className="font-mono-tabular text-[10px] text-[#81b64c]">
                                Best: {m.bestMoveUci}
                              </span>
                            )}
                            <span
                              className="font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-bold"
                              style={{ color: meta.color, backgroundColor: meta.bg }}
                            >
                              {meta.symbol} {meta.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
