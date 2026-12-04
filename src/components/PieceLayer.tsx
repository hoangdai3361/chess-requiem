import React from 'react';
import { ChessPieceSvg } from '../data/skins';
import { isGojoWithInfinity, isSaitama } from '../engine/rules';
import { GameState, Piece, PieceSkinId } from '../engine/types';

export interface DyingPiece {
  piece: Piece;
  capturedAt: number;
}

interface PieceLayerProps {
  state: GameState;
  dyingPieces: DyingPiece[];
  pieceSkin: PieceSkinId;
  flipped: boolean;
  draggingPieceId: string | null;
  dragPosition: { x: number; y: number } | null; // pixel offset relative to board top-left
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
}) => {
  const renderPieceNode = (piece: Piece, isDying: boolean) => {
    const displayCol = flipped ? 7 - piece.col : piece.col;
    const displayRow = flipped ? 7 - piece.row : piece.row;
    const isDragging = !isDying && draggingPieceId === piece.id && dragPosition !== null;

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
          zIndex: isDying ? 15 : 30,
        };

    const hasInfinity = !isDying && isGojoWithInfinity(piece, state);
    const isStunned = !isDying && (piece.stunnedTurns ?? 0) > 0 && !isSaitama(piece);

    return (
      <div
        key={piece.id}
        data-piece-id={piece.id}
        className={`piece-sprite pointer-events-none absolute top-0 left-0 flex items-center justify-center select-none ${
          isDragging ? 'piece-dragging' : ''
        } ${isDying ? 'piece-captured-fade' : ''}`}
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

        {/* Unlimited Void Stun Freeze Indicator */}
        {isStunned && (
          <div
            className="pointer-events-none absolute inset-[6%] rounded-full bg-indigo-950/55 ring-2 ring-indigo-400/80"
          />
        )}

        <ChessPieceSvg piece={piece} skin={pieceSkin} />

        {isStunned && (
          <span className="pointer-events-none absolute top-[4%] right-[4%] rounded bg-indigo-900/95 px-1 text-[8px] font-bold text-indigo-200">
            STUN
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Dying / captured pieces stay mounted while the attacker glides in, then fade cleanly */}
      {dyingPieces.map((d) => renderPieceNode(d.piece, true))}
      {/* Active pieces */}
      {state.pieces.map((p) => renderPieceNode(p, false))}
    </div>
  );
};
