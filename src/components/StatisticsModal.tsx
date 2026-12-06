import React, { useMemo } from 'react';
import { computePlayerStats, MatchRecord } from '../utils/matchHistory';
import { BarChart3, Flame, Trophy, X } from 'lucide-react';

interface StatisticsModalProps {
  open: boolean;
  records: MatchRecord[];
  displayName?: string | null;
  onClose: () => void;
  onOpenMatchHistory: () => void;
}

export const StatisticsModal: React.FC<StatisticsModalProps> = ({
  open,
  records,
  displayName,
  onClose,
  onOpenMatchHistory,
}) => {
  const stats = useMemo(() => computePlayerStats(records), [records]);

  if (!open) return null;

  return (
    <div
      data-testid="statistics-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[540px] flex-col overflow-hidden rounded-[8px] border border-white/12 bg-[#262421] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 bg-[#211f1c] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-[#81b64c]" />
            <div>
              <h2 className="text-base font-extrabold text-white">Player Statistics</h2>
              <p className="text-[11px] text-[#9e9b96]">
                {displayName ? `${displayName} · ` : ''}
                {stats.totalGames} {stats.totalGames === 1 ? 'completed match' : 'completed matches'} recorded
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close statistics"
            onClick={onClose}
            className="rounded-[5px] p-1.5 text-[#9e9b96] hover:bg-[#302e2b] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {stats.totalGames === 0 ? (
            <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-8 text-center">
              <Trophy className="mx-auto mb-2.5 h-8 w-8 text-[#81b64c]" />
              <div className="text-sm font-bold text-white">No finished matches yet</div>
              <p className="mt-1 text-xs text-[#9e9b96]">
                Finish any offline or online game and your win rate, streaks, and mode breakdown will appear here automatically.
              </p>
            </div>
          ) : (
            <>
              {/* 4 KPI Summary Strip */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
                  <div className="text-[11px] font-semibold text-[#9e9b96]">Games</div>
                  <div className="font-mono-tabular mt-1 text-xl font-extrabold text-white">
                    {stats.totalGames}
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[#8b8884]">
                    {stats.onlineGames} online · {stats.botGames} local
                  </div>
                </div>

                <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
                  <div className="text-[11px] font-semibold text-[#9e9b96]">Win Rate</div>
                  <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#81b64c]">
                    {stats.winRate}%
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[#8b8884]">
                    {stats.wins}W / {stats.losses}L / {stats.draws}D
                  </div>
                </div>

                <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
                  <div className="text-[11px] font-semibold text-[#9e9b96]">Win Streak</div>
                  <div className="font-mono-tabular mt-1 flex items-center gap-1 text-xl font-extrabold text-amber-300">
                    <Flame className="h-4 w-4" />
                    {stats.currentWinStreak}
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[#8b8884]">
                    Best: {stats.bestWinStreak}
                  </div>
                </div>

                <div className="rounded-[6px] border border-white/8 bg-[#211f1c] p-3">
                  <div className="text-[11px] font-semibold text-[#9e9b96]">Avg Length</div>
                  <div className="font-mono-tabular mt-1 text-xl font-extrabold text-white">
                    {stats.averageMoves}
                  </div>
                  <div className="text-[10px] text-[#8b8884]">moves / game</div>
                </div>
              </div>

              {/* Recent Form */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#e7e5e2]">Recent Form (Last 10)</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMatchHistory();
                    }}
                    className="font-semibold text-[#81b64c] hover:underline"
                  >
                    View Match History
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  {stats.recentForm.map((res, idx) => (
                    <span
                      key={idx}
                      className={`font-mono-tabular flex h-7 w-7 items-center justify-center rounded-[4px] text-xs font-extrabold ${
                        res === 'win'
                          ? 'bg-[#81b64c] text-white'
                          : res === 'loss'
                          ? 'bg-red-500/80 text-white'
                          : 'bg-[#46433e] text-[#e7e5e2]'
                      }`}
                    >
                      {res === 'win' ? 'W' : res === 'loss' ? 'L' : 'D'}
                    </span>
                  ))}
                </div>
              </div>

              {/* Breakdown by Game Mode Category */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-[#e7e5e2]">Performance by Mode</h3>
                <div className="space-y-2">
                  {stats.byCategory.map((cat) => {
                    const winPct = cat.played > 0 ? (cat.wins / cat.played) * 100 : 0;
                    const drawPct = cat.played > 0 ? (cat.draws / cat.played) * 100 : 0;
                    const lossPct = cat.played > 0 ? (cat.losses / cat.played) * 100 : 0;
                    return (
                      <div
                        key={cat.category}
                        className="rounded-[6px] border border-white/8 bg-[#211f1c] p-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">{cat.label}</span>
                          <span className="font-mono-tabular text-[11px] text-[#b8b5b0]">
                            {cat.wins}W · {cat.draws}D · {cat.losses}L ({cat.winRate}%)
                          </span>
                        </div>
                        <div className="mt-2 flex h-2 w-full overflow-hidden rounded-[3px] bg-[#302e2b]">
                          {winPct > 0 && (
                            <div
                              style={{ width: `${winPct}%` }}
                              className="bg-[#81b64c]"
                              title={`Wins: ${cat.wins}`}
                            />
                          )}
                          {drawPct > 0 && (
                            <div
                              style={{ width: `${drawPct}%` }}
                              className="bg-[#7b7873]"
                              title={`Draws: ${cat.draws}`}
                            />
                          )}
                          {lossPct > 0 && (
                            <div
                              style={{ width: `${lossPct}%` }}
                              className="bg-red-500/85"
                              title={`Losses: ${cat.losses}`}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
