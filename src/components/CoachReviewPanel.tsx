import React, { useState } from 'react';
import { CoachVoiceInfo } from '../audio/coachVoice';
import {
  MOVE_CLASSIFICATION_META,
  scoreToNumericCp,
} from '../engine/gameReview';
import { AnalyzedMove, EvalScore, GameReviewReport } from '../engine/types';
import { CoachVoicePrefs } from '../utils/storage';
import { MoveBadgeIcon } from './MoveBadgeIcon';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  LogOut,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

export interface RetryFeedbackState {
  status: 'idle' | 'awaiting' | 'success' | 'wrong';
  playedSan?: string;
  matchedBest?: boolean;
  evalLabel?: string;
  evalScore?: EvalScore;
}

interface CoachReviewPanelProps {
  report: GameReviewReport;
  selectedPly: number;
  previewingBest: boolean;
  previewEvalLabel?: string;
  retryState: RetryFeedbackState;
  showBadgesOnBoard: boolean;
  showBestMoveArrow: boolean;
  voicePrefs: CoachVoicePrefs;
  availableVoices: CoachVoiceInfo[];
  voiceSupported: boolean;
  isSpeaking: boolean;
  onUpdateVoicePrefs: (partial: Partial<CoachVoicePrefs>) => void;
  onToggleVoiceMute: () => void;
  onReplayCoachSpeech: () => void;
  onToggleBadges: () => void;
  onToggleBestArrow: () => void;
  onSelectPly: (ply: number) => void;
  onShowBest: () => void;
  onBackToGame: () => void;
  onStartRetry: () => void;
  onJumpNextKeyMove: () => void;
  onOpenSummary: () => void;
  onExitReview: () => void;
}

const CoachAvatarSvg: React.FC<{ accentColor: string; isSpeaking: boolean }> = ({
  accentColor,
  isSpeaking,
}) => (
  <div className="flex shrink-0 flex-col items-center gap-1.5">
    <div className="relative h-12 w-12">
      {isSpeaking && (
        <span
          className="animate-coach-ring pointer-events-none absolute -inset-1 rounded-full border-2"
          style={{ borderColor: accentColor }}
          aria-hidden="true"
        />
      )}
      <div
        className="relative h-12 w-12 overflow-hidden rounded-full border-2 bg-[#34312d] shadow-md transition-colors"
        style={{ borderColor: accentColor }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" className="h-full w-full">
          <rect width="48" height="48" fill="#2d2a26" />
          {/* Warm green sweater shoulders */}
          <path d="M6 48 C8 36 16 33 24 33 C32 33 40 36 42 48 Z" fill="#5e8c36" />
          <path d="M18 33 L24 41 L30 33 Z" fill="#f3f1ec" />
          <path d="M22.5 36.5 L24 41 L25.5 36.5 L24 34.5 Z" fill="#262421" />
          {/* Neck & head */}
          <rect x="20.5" y="27" width="7" height="7" rx="2" fill="#eab896" />
          <ellipse cx="24" cy="20" rx="9.5" ry="10.5" fill="#f1c3a2" />
          {/* Silver-brown coach hair */}
          <path
            d="M14 19 C14 11 19 7.5 24.5 7.5 C30.5 7.5 34.5 11.5 34 19 C32.8 14 29 12.2 24 12.2 C19 12.2 15.5 14.5 14 19 Z"
            fill="#6b645c"
          />
          {/* Glasses */}
          <g fill="none" stroke="#262421" strokeWidth="1.5">
            <rect x="16.2" y="17.8" width="6.2" height="4.6" rx="1.5" fill="rgba(255,255,255,0.22)" />
            <rect x="25.6" y="17.8" width="6.2" height="4.6" rx="1.5" fill="rgba(255,255,255,0.22)" />
            <line x1="22.4" y1="20" x2="25.6" y2="20" />
          </g>
          {/* Eyes */}
          <circle cx="19.3" cy="20.1" r="1.05" fill="#1e1c1a" />
          <circle cx="28.7" cy="20.1" r="1.05" fill="#1e1c1a" />
          {/* Friendly mustache & smile */}
          <path d="M20 24.8 Q24 23.2 28 24.8" fill="none" stroke="#5b544c" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M21 26.8 Q24 28.4 27 26.8" fill="none" stroke="#8a5a44" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </div>
    </div>

    {/* Mini equalizer bars while Coach is actively talking */}
    {isSpeaking && (
      <div
        data-testid="coach-speaking-indicator"
        aria-label="Coach is speaking"
        className="flex h-3 items-end gap-[2.5px]"
      >
        <span
          className="animate-coach-eq h-3 w-[3px] rounded-full"
          style={{ backgroundColor: accentColor, animationDelay: '0ms' }}
        />
        <span
          className="animate-coach-eq h-3 w-[3px] rounded-full"
          style={{ backgroundColor: accentColor, animationDelay: '180ms' }}
        />
        <span
          className="animate-coach-eq h-3 w-[3px] rounded-full"
          style={{ backgroundColor: accentColor, animationDelay: '340ms' }}
        />
      </div>
    )}
  </div>
);

export const CoachReviewPanel: React.FC<CoachReviewPanelProps> = ({
  report,
  selectedPly,
  previewingBest,
  previewEvalLabel,
  retryState,
  showBadgesOnBoard,
  showBestMoveArrow,
  voicePrefs,
  availableVoices,
  voiceSupported,
  isSpeaking,
  onUpdateVoicePrefs,
  onToggleVoiceMute,
  onReplayCoachSpeech,
  onToggleBadges,
  onToggleBestArrow,
  onSelectPly,
  onShowBest,
  onBackToGame,
  onStartRetry,
  onJumpNextKeyMove,
  onOpenSummary,
  onExitReview,
}) => {
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);

  const activeIndex = report.moves.findIndex((m) => m.ply === selectedPly);
  const activeMove: AnalyzedMove | null = activeIndex >= 0 ? report.moves[activeIndex] : null;
  const meta = activeMove ? MOVE_CLASSIFICATION_META[activeMove.classification] : null;

  const hasKeyMoves = report.moves.some((m) => m.isKeyMoment);
  const canShowBest = Boolean(
    activeMove &&
      activeMove.bestMoveCoords &&
      activeMove.bestMoveUci !== activeMove.uci
  );
  const canRetry = Boolean(activeMove && meta?.isError && !activeMove.isVariantSpecial);

  // Build compact interactive SVG eval graph
  const graphW = 360;
  const graphH = 74;
  const points = report.moves.map((m, idx, arr) => {
    const x = arr.length <= 1 ? graphW / 2 : (idx / (arr.length - 1)) * graphW;
    const cp = Math.max(-1000, Math.min(1000, scoreToNumericCp(m.evalAfter)));
    const y = graphH / 2 - (cp / 1000) * (graphH / 2 - 6);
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

  const accentColor =
    retryState.status === 'success'
      ? '#81b64c'
      : retryState.status === 'wrong'
      ? '#e68a2e'
      : previewingBest
      ? '#81b64c'
      : meta?.color ?? '#81b64c';

  const voiceToolbar = (
    <div className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        data-testid="coach-voice-replay-btn"
        aria-label="Replay coach voiceover"
        title="Replay Coach voiceover"
        disabled={!voiceSupported}
        onClick={onReplayCoachSpeech}
        className="flex h-6 w-6 items-center justify-center rounded text-[#4a453f] transition-colors hover:bg-[#e2dfd8] hover:text-[#1f1d1a] disabled:opacity-40"
      >
        <RotateCw className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        data-testid="coach-voice-mute-btn"
        aria-label={voicePrefs.enabled ? 'Mute coach voice' : 'Unmute coach voice'}
        aria-pressed={!voicePrefs.enabled}
        title={voicePrefs.enabled ? 'Mute Coach voice' : 'Enable Coach voice'}
        disabled={!voiceSupported}
        onClick={onToggleVoiceMute}
        className={`flex h-6 w-6 items-center justify-center rounded transition-colors disabled:opacity-40 ${
          voicePrefs.enabled
            ? 'text-[#4e7a27] hover:bg-[#e2dfd8]'
            : 'text-[#b53733] hover:bg-[#e2dfd8]'
        }`}
      >
        {voicePrefs.enabled ? (
          <Volume2 className="h-3.5 w-3.5" />
        ) : (
          <VolumeX className="h-3.5 w-3.5" />
        )}
      </button>
      <button
        type="button"
        data-testid="coach-voice-settings-btn"
        aria-label="Coach voice settings"
        aria-expanded={voiceSettingsOpen}
        title="Coach voice settings"
        onClick={() => setVoiceSettingsOpen((open) => !open)}
        className={`flex h-6 w-6 items-center justify-center rounded transition-colors ${
          voiceSettingsOpen
            ? 'bg-[#262421] text-white'
            : 'text-[#4a453f] hover:bg-[#e2dfd8] hover:text-[#1f1d1a]'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <aside
      data-testid="coach-review-panel"
      className="flex h-full w-full flex-col overflow-hidden rounded-[6px] border border-white/10 bg-[#262421] shadow-xl lg:w-[370px] xl:w-[400px]"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#211f1c] px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 shrink-0 text-[#81b64c]" />
            <h2 className="truncate text-sm font-extrabold text-white">Coach Review</h2>
          </div>
          <div className="font-mono-tabular whitespace-nowrap text-[10.5px] text-[#9e9b96]">
            W {report.whiteAccuracy.toFixed(1)}% · B {report.blackAccuracy.toFixed(1)}%
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSummary}
            title="Open Full Accuracy Summary"
            className="flex items-center gap-1 whitespace-nowrap rounded-[5px] bg-[#33302c] px-2 py-1.5 text-[11px] font-bold text-[#e7e5e2] hover:bg-[#413d38]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#81b64c]" />
            Summary
          </button>
          <button
            type="button"
            data-testid="exit-review-btn"
            onClick={onExitReview}
            className="flex items-center gap-1 whitespace-nowrap rounded-[5px] bg-[#3a2f2e] px-2 py-1.5 text-[11px] font-bold text-red-200 hover:bg-[#4d3937]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Exit Review
          </button>
        </div>
      </div>

      {/* Coach Speech Card */}
      <div className="border-b border-white/8 bg-[#2b2825] p-3">
        <div
          data-testid="coach-card"
          data-coach-speaking={isSpeaking ? 'true' : 'false'}
          className="flex items-start gap-2.5"
        >
          <CoachAvatarSvg accentColor={accentColor} isSpeaking={isSpeaking} />

          <div className="relative min-w-0 flex-1 rounded-[8px] bg-[#f4f3ef] px-3 py-2.5 text-[#1f1d1a] shadow-md">
            {/* Speech bubble pointer */}
            <span
              className="pointer-events-none absolute top-4 -left-1.5 h-3 w-3 rotate-45 bg-[#f4f3ef]"
              aria-hidden="true"
            />

            {!activeMove ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#1f1d1a]">Starting Position</div>
                  {voiceToolbar}
                </div>
                <p className="text-[12px] leading-snug text-[#46423d]">
                  Step forward with Next, Next Key Move, or the Left/Right arrow keys to review every turning point.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Headline + Eval + Voice Toolbar */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <MoveBadgeIcon
                      classification={
                        retryState.status === 'success'
                          ? retryState.matchedBest
                            ? 'best'
                            : 'excellent'
                          : previewingBest
                          ? 'best'
                          : activeMove.classification
                      }
                      size={20}
                    />
                    <span
                      data-testid="coach-headline"
                      className="truncate text-xs font-extrabold text-[#1f1d1a]"
                    >
                      {retryState.status === 'success'
                        ? 'Great Find!'
                        : retryState.status === 'wrong'
                        ? 'Try Another Move'
                        : retryState.status === 'awaiting'
                        ? 'Retry This Position'
                        : previewingBest
                        ? `Best Move: ${activeMove.bestMoveSan ?? activeMove.bestMoveUci}`
                        : activeMove.coachHeadline}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="font-mono-tabular shrink-0 rounded bg-[#262421] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      {previewingBest && previewEvalLabel
                        ? previewEvalLabel
                        : retryState.evalLabel ?? activeMove.evalAfterLabel}
                    </span>
                    {voiceToolbar}
                  </div>
                </div>

                {/* Variant / Skill Tag */}
                {activeMove.variantTag && (
                  <div
                    data-testid="coach-variant-tag"
                    className="inline-flex items-center gap-1 rounded bg-[#3b2954] px-2 py-0.5 text-[10px] font-bold text-[#e9d5ff]"
                  >
                    <Zap className="h-3 w-3 text-amber-300" />
                    {activeMove.variantTag}
                  </div>
                )}

                {/* Dynamic Speech Text */}
                <p
                  data-testid="coach-explanation"
                  className="text-[12px] leading-relaxed font-medium text-[#35322e]"
                >
                  {retryState.status === 'awaiting'
                    ? `Board rewound before ${activeMove.san}. Play a stronger move directly on the board!`
                    : retryState.status === 'success'
                    ? retryState.matchedBest
                      ? `Nice! ${retryState.playedSan} was the best move.`
                      : `Nice! ${retryState.playedSan} is much stronger than ${activeMove.san}.`
                    : retryState.status === 'wrong'
                    ? `Not quite—${retryState.playedSan} still gives up too much. Try again or click Show Best.`
                    : previewingBest
                    ? `Previewing the engine's recommendation: ${activeMove.bestMoveSan ?? activeMove.bestMoveUci}. Click Back to Game to resume the played move.`
                    : activeMove.coachExplanation}
                </p>

                {retryState.status === 'idle' && !previewingBest && activeMove.coachTip && (
                  <p className="text-[11px] leading-snug text-[#66615b]">{activeMove.coachTip}</p>
                )}

                {/* Coach Interactive Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {previewingBest ? (
                    <button
                      type="button"
                      data-testid="coach-back-to-game-btn"
                      onClick={onBackToGame}
                      className="rounded-[5px] bg-[#262421] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#3a3733]"
                    >
                      Back to Game
                    </button>
                  ) : retryState.status === 'awaiting' ? (
                    <>
                      {canShowBest && (
                        <button
                          type="button"
                          data-testid="coach-show-best-btn"
                          onClick={onShowBest}
                          className="flex items-center gap-1 rounded-[5px] bg-[#629924] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#72ad2e]"
                        >
                          <Eye className="h-3 w-3" />
                          Show Best
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="coach-back-to-game-btn"
                        onClick={onBackToGame}
                        className="rounded-[5px] bg-[#dedbd4] px-2.5 py-1 text-[11px] font-bold text-[#262421] hover:bg-[#cfcbc2]"
                      >
                        Cancel Retry
                      </button>
                    </>
                  ) : retryState.status === 'wrong' ? (
                    <>
                      <button
                        type="button"
                        data-testid="coach-retry-btn"
                        onClick={onStartRetry}
                        className="flex items-center gap-1 rounded-[5px] bg-[#e68a2e] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#cf7721]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Try Again
                      </button>
                      {canShowBest && (
                        <button
                          type="button"
                          data-testid="coach-show-best-btn"
                          onClick={onShowBest}
                          className="flex items-center gap-1 rounded-[5px] bg-[#629924] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#72ad2e]"
                        >
                          <Eye className="h-3 w-3" />
                          Show Best
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="coach-back-to-game-btn"
                        onClick={onBackToGame}
                        className="rounded-[5px] bg-[#dedbd4] px-2.5 py-1 text-[11px] font-bold text-[#262421] hover:bg-[#cfcbc2]"
                      >
                        Back to Game
                      </button>
                    </>
                  ) : retryState.status === 'success' ? (
                    <>
                      {hasKeyMoves && (
                        <button
                          type="button"
                          data-testid="coach-next-key-btn"
                          onClick={onJumpNextKeyMove}
                          className="flex items-center gap-1 rounded-[5px] bg-[#629924] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#72ad2e]"
                        >
                          <Zap className="h-3 w-3" />
                          Next Key Moment
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="coach-back-to-game-btn"
                        onClick={onBackToGame}
                        className="rounded-[5px] bg-[#dedbd4] px-2.5 py-1 text-[11px] font-bold text-[#262421] hover:bg-[#cfcbc2]"
                      >
                        Back to Game
                      </button>
                    </>
                  ) : (
                    <>
                      {canShowBest && (
                        <button
                          type="button"
                          data-testid="coach-show-best-btn"
                          onClick={onShowBest}
                          className="flex items-center gap-1 rounded-[5px] bg-[#629924] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#72ad2e]"
                        >
                          <Eye className="h-3 w-3" />
                          Show Best
                        </button>
                      )}
                      {canRetry && (
                        <button
                          type="button"
                          data-testid="coach-retry-btn"
                          onClick={onStartRetry}
                          className="flex items-center gap-1 rounded-[5px] bg-[#262421] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#3a3733]"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Retry
                        </button>
                      )}
                      {hasKeyMoves && (
                        <button
                          type="button"
                          data-testid="coach-next-key-btn"
                          onClick={onJumpNextKeyMove}
                          className="flex items-center gap-1 rounded-[5px] bg-[#dedbd4] px-2.5 py-1 text-[11px] font-bold text-[#262421] hover:bg-[#cfcbc2]"
                        >
                          <Zap className="h-3 w-3 text-[#d97706]" />
                          Next Key Moment
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Coach Voiceover Settings */}
        {voiceSettingsOpen && (
          <div
            data-testid="coach-voice-settings-panel"
            className="mt-2.5 space-y-2 rounded-[6px] border border-white/10 bg-[#211f1c] p-2.5 text-[11px]"
          >
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-1.5 font-bold text-[#e7e5e2] select-none">
                <input
                  type="checkbox"
                  data-testid="coach-autospeak-toggle"
                  checked={voicePrefs.enabled}
                  disabled={!voiceSupported}
                  onChange={(e) => onUpdateVoicePrefs({ enabled: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#81b64c]"
                />
                Auto-Speak Coach
              </label>
              <span className="text-[10px] text-[#9e9b96]">
                {voiceSupported
                  ? voicePrefs.enabled
                    ? 'Voice On'
                    : 'Voice Muted'
                  : 'Unsupported in browser'}
              </span>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="coach-voice-select"
                className="block text-[10px] font-bold uppercase tracking-wider text-[#9e9b96]"
              >
                Coach Voice
              </label>
              <select
                id="coach-voice-select"
                data-testid="coach-voice-select"
                disabled={!voiceSupported}
                value={voicePrefs.voiceURI}
                onChange={(e) => onUpdateVoicePrefs({ voiceURI: e.target.value })}
                className="w-full rounded-[5px] border border-white/10 bg-[#2c2926] px-2 py-1.5 text-[11px] font-medium text-[#f1f1f1] focus:border-[#81b64c] focus:outline-none disabled:opacity-50"
              >
                <option value="">
                  {availableVoices.length > 0
                    ? `Auto (${availableVoices[0].name})`
                    : 'Auto (Browser Default)'}
                </option>
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="coach-voice-rate-slider"
                  className="text-[10px] font-bold uppercase tracking-wider text-[#9e9b96]"
                >
                  Speech Speed
                </label>
                <span
                  data-testid="coach-voice-rate-value"
                  className="font-mono-tabular text-[11px] font-bold text-[#81b64c]"
                >
                  {voicePrefs.rate.toFixed(2)}x
                </span>
              </div>
              <input
                id="coach-voice-rate-slider"
                data-testid="coach-voice-rate-slider"
                type="range"
                min={0.85}
                max={1.3}
                step={0.05}
                disabled={!voiceSupported}
                value={voicePrefs.rate}
                onChange={(e) => onUpdateVoicePrefs({ rate: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-[#81b64c] disabled:opacity-50"
              />
              <div className="flex justify-between text-[9.5px] text-[#8b8884]">
                <span>0.85x</span>
                <span>1.05x</span>
                <span>1.30x</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Eval Graph + On-Board Overlay Toggles */}
      <div className="space-y-2 border-b border-white/8 bg-[#211f1c] px-3 py-2.5">
        {points.length > 0 && (
          <svg
            viewBox={`0 0 ${graphW} ${graphH}`}
            className="h-[68px] w-full cursor-pointer overflow-hidden rounded bg-[#1a1816]"
            role="img"
            aria-label="Coach review evaluation graph"
          >
            <rect x="0" y="0" width={graphW} height={graphH} fill="#262421" />
            <path d={areaPath} fill="rgba(241, 241, 241, 0.22)" />
            <line
              x1="0"
              y1={graphH / 2}
              x2={graphW}
              y2={graphH / 2}
              stroke="rgba(255,255,255,0.2)"
              strokeDasharray="4 4"
            />
            <path d={linePath} fill="none" stroke="#f1f1f1" strokeWidth="2" />
            {points.map((pt, i) => {
              const isSel = i === activeIndex;
              const ptMeta = MOVE_CLASSIFICATION_META[pt.move.classification];
              return (
                <g
                  key={pt.move.ply}
                  onClick={() => onSelectPly(pt.move.ply)}
                  className="cursor-pointer"
                >
                  <circle cx={pt.x} cy={pt.y} r="9" fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSel ? 5 : 3}
                    fill={ptMeta.color}
                    stroke={isSel ? '#ffffff' : '#1a1816'}
                    strokeWidth={isSel ? 2 : 1}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* On-Board Display Toggles */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-[#d6d3cd] select-none">
            <input
              type="checkbox"
              data-testid="toggle-board-badges"
              checked={showBadgesOnBoard}
              onChange={onToggleBadges}
              className="h-3.5 w-3.5 accent-[#81b64c]"
            />
            Show Badges on Board
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-[#d6d3cd] select-none">
            <input
              type="checkbox"
              data-testid="toggle-best-arrow"
              checked={showBestMoveArrow}
              onChange={onToggleBestArrow}
              className="h-3.5 w-3.5 accent-[#81b64c]"
            />
            Show Best Move Arrow
          </label>
        </div>
      </div>

      {/* Analyzed Move List */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        <div className="space-y-0.5">
          {report.moves.map((m) => {
            const mMeta = MOVE_CLASSIFICATION_META[m.classification];
            const isSel = m.ply === selectedPly;
            return (
              <button
                key={m.ply}
                type="button"
                data-testid={`review-move-ply-${m.ply}`}
                onClick={() => onSelectPly(m.ply)}
                className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs transition-colors ${
                  isSel
                    ? 'bg-[#3d3a35] text-white ring-1 ring-inset ring-[#81b64c]/60'
                    : 'text-[#d6d3cd] hover:bg-[#2f2c28]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MoveBadgeIcon classification={m.classification} size={17} />
                  <span className="font-mono-tabular truncate font-semibold">
                    {m.moveNumber}
                    {m.mover === 'w' ? '.' : '...'} {m.san}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {m.bestMoveSan && mMeta.isError && (
                    <span className="font-mono-tabular text-[10px] font-semibold text-[#81b64c]">
                      Best {m.bestMoveSan}
                    </span>
                  )}
                  <span
                    className="font-mono-tabular text-[10px] font-bold"
                    style={{ color: mMeta.color }}
                  >
                    {mMeta.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Step Navigation Controls */}
      <div className="space-y-2 border-t border-white/8 bg-[#211f1c] p-3">
        <div className="grid grid-cols-5 gap-1.5">
          <button
            type="button"
            aria-label="Start of game"
            disabled={selectedPly <= 0}
            onClick={() => onSelectPly(0)}
            className="flex items-center justify-center rounded bg-[#302e2b] py-2 text-[#d6d3cd] hover:bg-[#3c3935] disabled:opacity-35"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Previous move"
            data-testid="review-prev-btn"
            disabled={selectedPly <= 0}
            onClick={() => onSelectPly(Math.max(0, selectedPly - 1))}
            className="flex items-center justify-center rounded bg-[#302e2b] py-2 text-[#d6d3cd] hover:bg-[#3c3935] disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next move"
            data-testid="review-next-btn"
            disabled={report.moves.length === 0 || selectedPly >= report.moves.length}
            onClick={() => onSelectPly(Math.min(report.moves.length, selectedPly + 1))}
            className="flex items-center justify-center rounded bg-[#81b64c] py-2 text-white hover:bg-[#90c659] disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next key move"
            data-testid="review-next-key-btn"
            disabled={!hasKeyMoves}
            onClick={onJumpNextKeyMove}
            title="Jump to Next Key Move"
            className="flex items-center justify-center rounded bg-[#302e2b] py-2 text-amber-300 hover:bg-[#3c3935] disabled:opacity-35"
          >
            <Zap className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Last move"
            disabled={report.moves.length === 0 || selectedPly >= report.moves.length}
            onClick={() => onSelectPly(report.moves.length)}
            className="flex items-center justify-center rounded bg-[#302e2b] py-2 text-[#d6d3cd] hover:bg-[#3c3935] disabled:opacity-35"
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center justify-between text-[10px] text-[#8b8884]">
          <span>Use ← / → arrow keys to step through moves</span>
          <span className="font-mono-tabular">
            {(() => {
              const totalMoves =
                report.moves.length === 0
                  ? 0
                  : Math.max(
                      1,
                      report.moves[report.moves.length - 1].moveNumber -
                        report.moves[0].moveNumber +
                        1
                    );
              return activeMove
                ? `Move ${activeMove.moveNumber} / ${totalMoves}`
                : `Start · ${totalMoves} ${totalMoves === 1 ? 'move' : 'moves'}`;
            })()}
          </span>
        </div>
      </div>
    </aside>
  );
};
