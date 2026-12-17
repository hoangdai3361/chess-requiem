import React from 'react';
import { ChessPieceSvg } from '../data/skins';
import { isInstantTeleportHero } from '../engine/animeMoveVfx';
import { isGojoWithInfinity, isSaitama } from '../engine/rules';
import { GameState, Piece, PieceSkinId } from '../engine/types';

export interface DyingPiece {
  piece: Piece;
  capturedAt: number;
  delayedVaporize?: boolean;
  delayedSlash?: boolean;
  delayedTurnSlash?: boolean;
  delayedPunch?: boolean;
  delayedRoadRoller?: boolean;
  delayedAnnihilation?: boolean;
}

interface PieceLayerProps {
  state: GameState;
  dyingPieces: DyingPiece[];
  pieceSkin: PieceSkinId;
  flipped: boolean;
  draggingPieceId: string | null;
  dragPosition: { x: number; y: number } | null; // pixel offset relative to board top-left
  hiddenPieceIds?: Set<string>;
  suppressStunVisuals?: boolean;
  fadingStunPieceIds?: Set<string>;
  piecePositionOverrides?: Record<string, { row: number; col: number }>;
  tremblingPieceIds?: Set<string>;
  flingingPieceIds?: Set<string>;
}

/**
 * Animated Piece Layer:
 * Keyed strictly by persistent `piece.id` (never square index) and positioned via
 * GPU-composited `translate3d(col * 100%, row * 100%, 0)` so BOTH player and opponent/AI
 * moves glide smoothly across the board over ~240ms with zero snapping.
 */
export const PieceLayer: React.FC<PieceLayerProps> = ({
  state,
  dyingPieces,
  pieceSkin,
  flipped,
  draggingPieceId,
  dragPosition,
  hiddenPieceIds,
  suppressStunVisuals = false,
  fadingStunPieceIds,
  piecePositionOverrides,
  tremblingPieceIds,
  flingingPieceIds,
}) => {
  const renderPieceNode = (
    piece: Piece,
    isDying: boolean,
    delayedVaporize = false,
    delayedSlash = false,
    delayedTurnSlash = false,
    delayedPunch = false,
    delayedRoadRoller = false,
    delayedAnnihilation = false
  ) => {
    const posOverride = !isDying ? piecePositionOverrides?.[piece.id] : undefined;
    const effectiveRow = posOverride ? posOverride.row : piece.row;
    const effectiveCol = posOverride ? posOverride.col : piece.col;
    const displayCol = flipped ? 7 - effectiveCol : effectiveCol;
    const displayRow = flipped ? 7 - effectiveRow : effectiveRow;
    const isDragging = !isDying && draggingPieceId === piece.id && dragPosition !== null;
    const isHidden = !isDying && Boolean(hiddenPieceIds?.has(piece.id));
    const isTrembling = !isDying && Boolean(tremblingPieceIds?.has(piece.id));
    const isFlinging = !isDying && Boolean(flingingPieceIds?.has(piece.id));

    const style: React.CSSProperties = isDragging
      ? {
          width: '12.5%',
          height: '12.5%',
          transform: `translate3d(${dragPosition.x}px, ${dragPosition.y}px, 0) translate(-50%, -50%) scale(1.12)`,
          zIndex: 60,
        }
      : {
          width: '12.5%',
          height: '12.5%',
          transform: `translate3d(${displayCol * 100}%, ${displayRow * 100}%, 0)`,
          zIndex: isDying ? 15 : isFlinging ? 55 : 30,
          opacity: isHidden ? 0 : undefined,
        };

    const hasInfinity = !isDying && isGojoWithInfinity(piece, state);
    const isActivelyStunned =
      !isDying && !suppressStunVisuals && (piece.stunnedTurns ?? 0) > 0 && !isSaitama(piece);
    const isFadingStun =
      !isDying && !isActivelyStunned && Boolean(fadingStunPieceIds?.has(piece.id));
    const showStunVisual = isActivelyStunned || isFadingStun;
    const stunAnimClass = isFadingStun
      ? 'animate-uv-unified-fadeout'
      : 'animate-uv-stun-indicator-in';

    const dyingClass = isDying
      ? delayedVaporize
        ? 'piece-vaporize-delayed'
        : delayedSlash
        ? 'piece-slash-delayed'
        : delayedTurnSlash
        ? 'piece-turn-slash-delayed'
        : delayedPunch
        ? 'piece-punch-delayed'
        : delayedRoadRoller
        ? 'piece-roadroller-delayed'
        : delayedAnnihilation
        ? 'piece-annihilation-delayed'
        : 'piece-captured-fade'
      : '';

    const isTimeStopped =
      state.extraTurnsRemaining > 0 && state.timeStopSource !== 'unlimited_void';
    const isInstantTeleport = !isDying && isInstantTeleportHero(piece.heroId, isTimeStopped);

    return (
      <div
        key={piece.id}
        data-piece-id={piece.id}
        data-hero-id={piece.heroId ?? undefined}
        className={`piece-sprite pointer-events-none absolute top-0 left-0 flex items-center justify-center select-none ${
          isDragging ? 'piece-dragging' : ''
        } ${isInstantTeleport ? 'piece-instant-teleport' : ''} ${
          isFlinging ? 'piece-tableflip-fling' : ''
        } ${dyingClass}`}
        style={style}
      >
        {/* Gojo Infinity Shimmer Ring */}
        {hasInfinity && (
          <div
            className="pointer-events-none absolute inset-[1%] rounded-full border border-sky-400/70"
            style={{
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.55), inset 0 0 8px rgba(168, 85, 247, 0.35)',
            }}
          />
        )}

        {/* Unlimited Void Stun Freeze Indicator (only shown after Stage 1 initiates; fades out with domain) */}
        {showStunVisual && (
          <div
            data-testid="piece-stun-ring"
            className={`${stunAnimClass} pointer-events-none absolute inset-[5%] rounded-full bg-indigo-950/48 ring-2 ring-sky-300/85`}
            style={{
              boxShadow:
                '0 0 14px rgba(56, 189, 248, 0.65), inset 0 0 10px rgba(99, 102, 241, 0.7)',
            }}
          />
        )}

        <div
          className={`flex h-full w-full items-center justify-center ${
            isFlinging ? 'piece-tf-airborne' : isTrembling ? 'piece-tf-tremble' : ''
          }`}
        >
          <ChessPieceSvg piece={piece} skin={pieceSkin} />
        </div>

        {showStunVisual && (
          <span
            data-testid="piece-stun-badge"
            className={`${stunAnimClass} pointer-events-none absolute top-[4%] right-[4%] rounded bg-indigo-950/95 px-1 text-[8px] font-extrabold tracking-wide text-sky-200 ring-1 ring-sky-400/60`}
          >
            STUN
          </span>
        )}
      </div>
    );
  };

  // Combine active and dying pieces in a single stable-order list keyed by piece.id
  // so when an active piece is captured (e.g. Sukuna taken during Malevolent Shrine),
  // React reuses the exact same DOM node in-place and plays the capture fade smoothly
  // instead of unmounting and remounting it at opacity 0.
  const activeIdSet = new Set(state.pieces.map((p) => p.id));
  const combinedEntries: Array<{
    piece: Piece;
    isDying: boolean;
    delayedVaporize?: boolean;
    delayedSlash?: boolean;
    delayedTurnSlash?: boolean;
    delayedPunch?: boolean;
    delayedRoadRoller?: boolean;
    delayedAnnihilation?: boolean;
  }> = [
    ...state.pieces.map((piece) => ({ piece, isDying: false })),
    ...dyingPieces
      .filter((d) => !activeIdSet.has(d.piece.id))
      .map((d) => ({
        piece: d.piece,
        isDying: true,
        delayedVaporize: d.delayedVaporize,
        delayedSlash: d.delayedSlash,
        delayedTurnSlash: d.delayedTurnSlash,
        delayedPunch: d.delayedPunch,
        delayedRoadRoller: d.delayedRoadRoller,
        delayedAnnihilation: d.delayedAnnihilation,
      })),
  ].sort((a, b) => a.piece.id.localeCompare(b.piece.id));

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {combinedEntries.map((entry) =>
        renderPieceNode(
          entry.piece,
          entry.isDying,
          entry.delayedVaporize,
          entry.delayedSlash,
          entry.delayedTurnSlash,
          entry.delayedPunch,
          entry.delayedRoadRoller,
          entry.delayedAnnihilation
        )
      )}
    </div>
  );
};
