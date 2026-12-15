import React from 'react';
import {
  getPieceDisplayName,
  getPieceSkills,
  isAnimeSkillLockedByMoveRequirement,
  isSkillAvailable,
  SKILL_DEFINITIONS,
} from '../engine/rules';
import { GameState, Piece, SkillId } from '../engine/types';
import { Lock, Sparkles, X, SkipForward } from 'lucide-react';

interface SkillBarProps {
  state: GameState;
  selectedPiece: Piece | null;
  activeSkill: { piece: Piece; skillId: SkillId } | null;
  canRewind: boolean;
  canPassTurn: boolean;
  disabled?: boolean;
  requireMovedForAnimeSkills?: boolean;
  onSelectSkill: (piece: Piece, skillId: SkillId) => void;
  onCancelSkill: () => void;
  onPassTurn: () => void;
}

export const SkillBar: React.FC<SkillBarProps> = ({
  state,
  selectedPiece,
  activeSkill,
  canRewind,
  canPassTurn,
  disabled = false,
  requireMovedForAnimeSkills = false,
  onSelectSkill,
  onCancelSkill,
  onPassTurn,
}) => {
  // Show bar when selected piece has active skills, OR when player is stunned and can Pass Turn,
  // OR when ZA WARUDO / Unlimited Void / Malevolent Shrine is active,
  // OR when an Online Match contains unmoved anime pieces (to inform players of the rebalance rule).
  const skills = selectedPiece ? getPieceSkills(selectedPiece) : [];
  const activeShrines = state.activeZones.filter((z) => z.type === 'malevolent_shrine');
  const selectedLockedByMove = Boolean(
    selectedPiece &&
      isAnimeSkillLockedByMoveRequirement(selectedPiece, { requireMovedForAnimeSkills })
  );
  const hasUnmovedOnlineAnime = Boolean(
    requireMovedForAnimeSkills &&
      state.status === 'playing' &&
      state.pieces.some((p) => p.tier === 'anime' && !p.hasMoved)
  );
  const hasContent =
    skills.length > 0 ||
    Boolean(activeSkill) ||
    canPassTurn ||
    state.extraTurnsRemaining > 0 ||
    activeShrines.length > 0 ||
    hasUnmovedOnlineAnime;

  if (!hasContent) {
    return null;
  }

  return (
    <div
      data-testid="skill-bar"
      className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-white/10 bg-[#262421] px-3 py-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        {state.extraTurnsRemaining > 0 && (
          <span
            data-testid="time-stop-banner"
            className={`font-mono-tabular text-xs font-bold ${
              state.timeStopSource === 'unlimited_void'
                ? 'text-sky-300'
                : state.timeStopSource === 'time_erase'
                ? 'text-rose-400'
                : 'text-amber-400'
            }`}
          >
            {state.timeStopSource === 'unlimited_void'
              ? `Unlimited Void! ${state.extraTurnsRemaining} turn${state.extraTurnsRemaining > 1 ? 's' : ''} remaining (R/Q/K protected)`
              : state.timeStopSource === 'time_erase'
              ? `TIME ERASE! ${state.extraTurnsRemaining} turn${state.extraTurnsRemaining > 1 ? 's' : ''} remaining (King protected)`
              : `ZA WARUDO! ${state.extraTurnsRemaining} turn${state.extraTurnsRemaining > 1 ? 's' : ''} remaining (King protected)`}
          </span>
        )}

        {activeShrines.map((shrine) => (
          <span
            key={shrine.id}
            data-testid="malevolent-shrine-banner"
            className="font-mono-tabular text-xs font-bold text-red-400"
          >
            Malevolent Shrine · {shrine.remainingEnemyTurns}{' '}
            {shrine.remainingEnemyTurns === 1 ? 'move left (R/Q/B/N safe)' : 'moves left'}
          </span>
        ))}

        {selectedPiece && skills.length > 0 && (
          <>
            <div className="flex items-center gap-1.5 pr-1 text-xs font-semibold text-[#d6d3cd]">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span className="whitespace-nowrap">{getPieceDisplayName(selectedPiece)}</span>
            </div>

            {skills.map((skill) => {
              const cd = selectedPiece.cooldowns[skill.id] ?? 0;
              const used = Boolean(skill.oncePerGame && selectedPiece.usedOnce[skill.id]);
              const lockedByMove = isAnimeSkillLockedByMoveRequirement(selectedPiece, {
                requireMovedForAnimeSkills,
              });
              const ready =
                !disabled &&
                isSkillAvailable(selectedPiece, skill.id, state, canRewind, {
                  requireMovedForAnimeSkills,
                });
              const isArmed =
                activeSkill?.piece.id === selectedPiece.id && activeSkill?.skillId === skill.id;

              return (
                <button
                  key={skill.id}
                  type="button"
                  data-testid={`skill-btn-${skill.id}`}
                  disabled={!ready}
                  onClick={() => onSelectSkill(selectedPiece, skill.id)}
                  title={
                    lockedByMove
                      ? 'Online Match Rule: Move this anime piece at least once before activating its abilities.'
                      : skill.description || undefined
                  }
                  className={`flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    isArmed
                      ? 'bg-fuchsia-600 text-white ring-2 ring-fuchsia-300'
                      : ready
                      ? 'bg-[#383531] text-white hover:bg-[#494540]'
                      : 'cursor-not-allowed bg-[#1f1d1a] text-[#787570]'
                  }`}
                  style={
                    ready && !isArmed
                      ? { boxShadow: `inset 0 -2px 0 ${skill.accentColor}` }
                      : undefined
                  }
                >
                  <span>{skill.shortName}</span>
                  {used ? (
                    <span className="font-mono-tabular text-[10px] text-[#8b8884]">USED</span>
                  ) : lockedByMove ? (
                    <span className="font-mono-tabular flex items-center gap-0.5 text-[10px] text-amber-400">
                      <Lock className="h-2.5 w-2.5" />
                      Move 1x
                    </span>
                  ) : cd > 0 ? (
                    <span className="font-mono-tabular text-[10px] text-amber-400">CD {cd}</span>
                  ) : skill.oncePerGame ? (
                    <span className="font-mono-tabular text-[10px] text-amber-300">1/Match</span>
                  ) : null}
                </button>
              );
            })}
          </>
        )}

        {hasUnmovedOnlineAnime && (
          <span
            data-testid="online-anime-rebalance-note"
            className="flex items-center gap-1 rounded-[4px] border border-amber-400/25 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-200"
          >
            <Lock className="h-3 w-3 shrink-0 text-amber-400" />
            {selectedLockedByMove
              ? 'Online Rule: Move this piece at least 1x to unlock abilities'
              : 'Online Rule: Move anime pieces at least 1x before using abilities'}
          </span>
        )}

        {canPassTurn && (
          <button
            type="button"
            disabled={disabled}
            onClick={onPassTurn}
            className="flex items-center gap-1.5 rounded-[5px] bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Pass Turn (Unlimited Void)
          </button>
        )}
      </div>

      {activeSkill && (
        <div className="flex items-center gap-2 text-xs text-fuchsia-200">
          <span className="hidden sm:inline">
            {SKILL_DEFINITIONS[activeSkill.skillId].targeting === 'direction_8' ||
            SKILL_DEFINITIONS[activeSkill.skillId].targeting === 'direction_4'
              ? 'Click a direction on the board to fire'
              : SKILL_DEFINITIONS[activeSkill.skillId].targeting === 'any_square'
              ? 'Click any square on the board to fire'
              : 'Click highlighted target on the board'}
          </span>
          <button
            type="button"
            onClick={onCancelSkill}
            className="flex items-center gap-1 rounded bg-[#383531] px-2 py-1 text-xs font-semibold text-white hover:bg-[#4b4742]"
          >
            <X className="h-3 w-3" />
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};
