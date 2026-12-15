import React from 'react';
import { BookOpen, Sparkles, ShieldAlert } from 'lucide-react';
import { ChessPieceSvg } from '../data/skins';
import { getPieceCodexEntry, SKILL_DEFINITIONS } from '../data/pieceCodex';
import { AnimeHeroId, Color, GameState, Piece, PieceSkinId, PieceTier, PieceType, SkillId } from '../engine/types';

export interface CodexPreviewPiece {
  id?: string;
  color: Color;
  type: PieceType;
  tier: PieceTier;
  heroId?: AnimeHeroId;
  hasMoved?: boolean;
  cooldowns?: Piece['cooldowns'];
  usedOnce?: Piece['usedOnce'];
  infinityBrokenTurns?: number;
  stunnedTurns?: number;
  awakened?: boolean;
}

interface PieceCodexCardProps {
  piece: CodexPreviewPiece;
  pieceSkin: PieceSkinId;
  activeSkillId?: SkillId | null;
  state?: GameState;
  requireMovedForAnimeSkills?: boolean;
}

export const PieceCodexCard: React.FC<PieceCodexCardProps> = ({
  piece,
  pieceSkin,
  activeSkillId = null,
  state,
  requireMovedForAnimeSkills = false,
}) => {
  const entry = getPieceCodexEntry(piece);
  if (!entry) return null;

  const specialCd =
    entry.specialMoveCooldownKey && piece.cooldowns
      ? piece.cooldowns[entry.specialMoveCooldownKey] ?? 0
      : 0;

  const ownedShrine =
    piece.tier === 'anime' && piece.heroId === 'sukuna' && state
      ? state.activeZones.find(
          (z) =>
            z.type === 'malevolent_shrine' &&
            (piece.id ? z.sourcePieceId === piece.id : z.owner === piece.color)
        )
      : undefined;

  const lockedByOnlineMoveRule = Boolean(
    requireMovedForAnimeSkills && piece.tier === 'anime' && piece.hasMoved === false
  );

  const statusNotes: string[] = [];
  if (lockedByOnlineMoveRule) {
    statusNotes.push('Online Rule: Move this piece at least 1x to unlock abilities.');
  }
  if ((piece.stunnedTurns ?? 0) > 0) {
    statusNotes.push(`Stunned (${piece.stunnedTurns}t)`);
  }
  if (piece.heroId === 'gojo' && (piece.infinityBrokenTurns ?? 0) > 0) {
    statusNotes.push(`Infinity Shattered (${piece.infinityBrokenTurns}t)`);
  }
  if (ownedShrine) {
    statusNotes.push(
      ownedShrine.remainingEnemyTurns === 1
        ? 'Shrine Active · Final Move (R/Q/B/N safe)'
        : `Shrine Active · ${ownedShrine.remainingEnemyTurns} moves left`
    );
  }

  return (
    <aside
      data-testid="piece-codex-card"
      aria-label={`${entry.name} Codex Info`}
      className="flex max-h-full w-full flex-col overflow-hidden rounded-[6px] border border-white/10 bg-[#262421] shadow-xl"
      style={{
        borderTopWidth: '3px',
        borderTopColor: entry.accentColor,
      }}
    >
      {/* Card Header: Piece Portrait + Name + Tier */}
      <div className="flex items-center gap-2.5 border-b border-white/8 bg-[#211f1c] px-3 py-2.5">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border bg-[#191715] p-1"
          style={{ borderColor: `${entry.accentColor}55` }}
        >
          <ChessPieceSvg
            piece={{
              type: piece.type,
              color: piece.color,
              tier: piece.tier,
              heroId: piece.heroId,
              awakened: piece.awakened,
            }}
            skin={pieceSkin}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider">
            <BookOpen className="h-3 w-3 shrink-0" style={{ color: entry.accentColor }} />
            <span className="truncate" style={{ color: entry.accentColor }}>
              {entry.tierLabel}
            </span>
          </div>
          <div className="truncate text-sm font-extrabold leading-tight text-white">
            {entry.name}
          </div>
          <div className="truncate text-[11px] font-medium text-[#9e9b96]">
            {entry.subtitle}
          </div>
        </div>
      </div>

      {/* Scrollable Codex Details */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-[11px] leading-relaxed">
        {/* Live Tactical Status (when applicable) */}
        {statusNotes.length > 0 && (
          <div className="space-y-1 rounded-[5px] border border-red-500/30 bg-red-950/35 px-2.5 py-1.5 text-[10px] font-semibold text-red-200">
            {statusNotes.map((note, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <ShieldAlert className="h-3 w-3 shrink-0 text-red-400" />
                <span>{note}</span>
              </div>
            ))}
          </div>
        )}

        {/* Movement */}
        <div className="rounded-[5px] border border-white/6 bg-[#1e1c1a] px-2.5 py-2">
          <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9e9b96]">
            Movement
          </div>
          <p className="text-[#e7e5e2]">{entry.movementSummary}</p>
        </div>

        {/* Passive / Tier Trait */}
        {entry.passiveName && entry.passiveDesc && (
          <div className="rounded-[5px] border border-white/6 bg-[#1e1c1a] px-2.5 py-2">
            <div className="mb-0.5 flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Passive · {entry.passiveName}
              </span>
              {entry.specialMoveCooldownKey && (
                <span
                  className={`font-mono-tabular shrink-0 text-[10px] font-bold ${
                    specialCd > 0 ? 'text-amber-400' : 'text-[#81b64c]'
                  }`}
                >
                  {specialCd > 0
                    ? `CD ${specialCd}`
                    : `READY (CD ${entry.specialMoveCooldownBase})`}
                </span>
              )}
            </div>
            <p className="text-[#d6d3cd]">{entry.passiveDesc}</p>
          </div>
        )}

        {/* Active Skills */}
        {entry.skillIds.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="h-3 w-3" />
              <span>Active Skills</span>
            </div>
            {entry.skillIds.map((skillId) => {
              const skill = SKILL_DEFINITIONS[skillId];
              const isArmed = activeSkillId === skillId;
              const cd = piece.cooldowns?.[skillId] ?? 0;
              const used = Boolean(skill.oncePerGame && piece.usedOnce?.[skillId]);
              const statusText = isArmed
                ? 'ARMED'
                : used
                ? 'USED'
                : lockedByOnlineMoveRule
                ? 'MOVE 1x'
                : cd > 0
                ? `CD ${cd}`
                : skill.oncePerGame
                ? 'READY · 1/Match'
                : skill.cooldown === 0
                ? 'NO CD'
                : `CD ${skill.cooldown}`;

              const statusColor = isArmed
                ? 'text-fuchsia-300'
                : used
                ? 'text-[#787570]'
                : lockedByOnlineMoveRule
                ? 'text-amber-400'
                : cd > 0
                ? 'text-amber-400'
                : 'text-[#81b64c]';

              return (
                <div
                  key={skillId}
                  className={`rounded-[5px] border px-2.5 py-2 transition-colors ${
                    isArmed
                      ? 'border-fuchsia-400/70 bg-fuchsia-950/35'
                      : 'border-white/6 bg-[#1e1c1a]'
                  }`}
                  style={
                    !isArmed
                      ? { borderLeftWidth: '2px', borderLeftColor: skill.accentColor }
                      : undefined
                  }
                >
                  <div className="mb-0.5 flex items-start justify-between gap-1.5">
                    <span className="font-bold leading-snug text-white">{skill.shortName}</span>
                    <span className={`font-mono-tabular shrink-0 text-[10px] font-bold ${statusColor}`}>
                      {statusText}
                    </span>
                  </div>
                  {skill.description.trim().length > 0 && (
                    <p className="text-[11px] leading-relaxed text-[#b8b5b0]">
                      {skill.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
