import React, { useMemo, useRef, useState } from 'react';
import { BOARD_SKIN_MAP } from '../data/skins';
import {
  chebyshevDist,
  FILES,
  getAreaSquares,
  getCleaveTargets,
  getHollowPurpleRay,
  getPieceAt,
  getPieceDisplayName,
  getSeriousPunchCone,
  getShieldBashTargets,
  isValidRoadRollerAnchor,
  RANKS,
  squareToAlgebraic,
} from '../engine/rules';
import {
  BoardAnnotationArrow,
  BoardSkinId,
  ChessMove,
  GameState,
  Piece,
  PieceSkinId,
  SkillId,
  VfxOverlay,
} from '../engine/types';
import { DyingPiece, PieceLayer } from './PieceLayer';

interface ChessBoardProps {
  state: GameState;
  dyingPieces: DyingPiece[];
  boardSkin: BoardSkinId;
  pieceSkin: PieceSkinId;
  flipped: boolean;
  selectedPieceId: string | null;
  legalMovesForSelected: ChessMove[];
  activeSkill: { piece: Piece; skillId: SkillId } | null;
  vfxList: VfxOverlay[];
  bestMoveArrow?: { fromRow: number; fromCol: number; toRow: number; toCol: number } | null;
  interactive: boolean;
  editorMode?: boolean;
  onSquareClick: (row: number, col: number) => void;
  onPieceDragDrop: (pieceId: string, toRow: number, toCol: number) => void;
  onSkillConfirmSquare?: (row: number, col: number) => void;
  onEditorRightClick?: (row: number, col: number) => void;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  state,
  dyingPieces,
  boardSkin,
  pieceSkin,
  flipped,
  selectedPieceId,
  legalMovesForSelected,
  activeSkill,
  vfxList,
  bestMoveArrow,
  interactive,
  editorMode = false,
  onSquareClick,
  onPieceDragDrop,
  onSkillConfirmSquare,
  onEditorRightClick,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const skin = BOARD_SKIN_MAP[boardSkin];

  // Drag-and-drop state
  const [draggingPieceId, setDraggingPieceId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const dragStartRef = useRef<{ row: number; col: number; x: number; y: number; moved: boolean } | null>(null);

  // Hover square for live skill targeting preview
  const [hoverSq, setHoverSq] = useState<{ row: number; col: number } | null>(null);

  // Chess.com-style right-click coral highlights & right-drag orange arrows
  const [coralSquares, setCoralSquares] = useState<Set<string>>(new Set());
  const [userArrows, setUserArrows] = useState<BoardAnnotationArrow[]>([]);
  const rightDragOriginRef = useRef<{ row: number; col: number } | null>(null);

  const selectedPiece = useMemo(
    () => state.pieces.find((p) => p.id === selectedPieceId) ?? null,
    [state.pieces, selectedPieceId]
  );

  const legalTargetMap = useMemo(() => {
    const map = new Map<string, ChessMove>();
    for (const m of legalMovesForSelected) {
      if (!m.skillId) {
        map.set(`${m.toRow},${m.toCol}`, m);
      }
    }
    return map;
  }, [legalMovesForSelected]);

  // Compute live skill telegraph squares based on activeSkill + hoverSq
  const { validSkillTargets, telegraphSquares } = useMemo(() => {
    const valid = new Set<string>();
    const telegraph = new Set<string>();
    if (!activeSkill) return { validSkillTargets: valid, telegraphSquares: telegraph };

    const { piece, skillId } = activeSkill;

    switch (skillId) {
      case 'shield_bash': {
        for (const t of getShieldBashTargets(state, piece)) {
          valid.add(`${t.target.row},${t.target.col}`);
          if (hoverSq && hoverSq.row === t.target.row && hoverSq.col === t.target.col) {
            telegraph.add(`${t.target.row},${t.target.col}`);
            telegraph.add(`${t.pushRow},${t.pushCol}`);
          }
        }
        break;
      }
      case 'warp_strike': {
        for (const ally of state.pieces) {
          if (ally.color === piece.color && ally.id !== piece.id && ally.type !== 'k') {
            valid.add(`${ally.row},${ally.col}`);
            if (hoverSq && hoverSq.row === ally.row && hoverSq.col === ally.col) {
              telegraph.add(`${ally.row},${ally.col}`);
              telegraph.add(`${piece.row},${piece.col}`);
            }
          }
        }
        break;
      }
      case 'cleave': {
        for (const t of getCleaveTargets(state, piece)) {
          valid.add(`${t.row},${t.col}`);
          if (hoverSq && hoverSq.row === t.row && hoverSq.col === t.col) {
            telegraph.add(`${t.row},${t.col}`);
          }
        }
        break;
      }
      case 'hollow_purple': {
        const dirs = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ];
        for (const [dr, dc] of dirs) {
          for (const sq of getHollowPurpleRay(piece.row, piece.col, dr, dc)) {
            valid.add(`${sq.row},${sq.col}`);
          }
        }
        if (hoverSq && (hoverSq.row !== piece.row || hoverSq.col !== piece.col)) {
          const drRaw = hoverSq.row - piece.row;
          const dcRaw = hoverSq.col - piece.col;
          const isOrthoOrDiag = drRaw === 0 || dcRaw === 0 || Math.abs(drRaw) === Math.abs(dcRaw);
          if (isOrthoOrDiag) {
            for (const sq of getHollowPurpleRay(piece.row, piece.col, Math.sign(drRaw), Math.sign(dcRaw))) {
              telegraph.add(`${sq.row},${sq.col}`);
            }
          }
        }
        break;
      }
      case 'serious_punch': {
        const dirs = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ];
        for (const [dr, dc] of dirs) {
          const nr = piece.row + dr;
          const nc = piece.col + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            for (const sq of getSeriousPunchCone(piece.row, piece.col, dr, dc)) {
              valid.add(`${sq.row},${sq.col}`);
            }
          }
        }
        if (hoverSq && (hoverSq.row !== piece.row || hoverSq.col !== piece.col)) {
          const drRaw = hoverSq.row - piece.row;
          const dcRaw = hoverSq.col - piece.col;
          const dr = Math.abs(drRaw) >= Math.abs(dcRaw) ? Math.sign(drRaw) : 0;
          const dc = dr === 0 ? Math.sign(dcRaw) : 0;
          if (dr !== 0 || dc !== 0) {
            for (const sq of getSeriousPunchCone(piece.row, piece.col, dr, dc)) {
              telegraph.add(`${sq.row},${sq.col}`);
            }
          }
        }
        break;
      }
      case 'serious_table_flip': {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            valid.add(`${r},${c}`);
          }
        }
        if (hoverSq) {
          for (const sq of getAreaSquares(hoverSq.row, hoverSq.col, 3)) {
            telegraph.add(`${sq.row},${sq.col}`);
          }
        }
        break;
      }
      case 'road_roller': {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if (isValidRoadRollerAnchor(piece, r, c)) {
              valid.add(`${r},${c}`);
            }
          }
        }
        if (hoverSq && isValidRoadRollerAnchor(piece, hoverSq.row, hoverSq.col)) {
          for (const sq of getAreaSquares(hoverSq.row, hoverSq.col, 2)) {
            telegraph.add(`${sq.row},${sq.col}`);
          }
        }
        break;
      }
    }

    return { validSkillTargets: valid, telegraphSquares: telegraph };
  }, [activeSkill, hoverSq, state]);

  const getBoardCoordsFromPointer = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const dCol = Math.floor((x / rect.width) * 8);
    const dRow = Math.floor((y / rect.height) * 8);
    if (dCol < 0 || dCol > 7 || dRow < 0 || dRow > 7) return null;
    const row = flipped ? 7 - dRow : dRow;
    const col = flipped ? 7 - dCol : dCol;
    return { row, col, x, y };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const coords = getBoardCoordsFromPointer(e.clientX, e.clientY);
    if (!coords) return;

    // Right click: annotations (or delete piece in editor mode)
    if (e.button === 2) {
      if (editorMode && onEditorRightClick) {
        onEditorRightClick(coords.row, coords.col);
        return;
      }
      rightDragOriginRef.current = { row: coords.row, col: coords.col };
      return;
    }

    if (e.button !== 0) return;

    // Left click clears right-click annotations
    if (coralSquares.size > 0) setCoralSquares(new Set());
    if (userArrows.length > 0) setUserArrows([]);

    if (!interactive) return;

    if (activeSkill && onSkillConfirmSquare) {
      onSkillConfirmSquare(coords.row, coords.col);
      return;
    }

    const piece = getPieceAt(state.pieces, coords.row, coords.col);
    const canDrag =
      piece && (editorMode || piece.color === state.turn);

    if (canDrag) {
      dragStartRef.current = {
        row: coords.row,
        col: coords.col,
        x: coords.x,
        y: coords.y,
        moved: false,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      // Select piece immediately on pointer down in play mode so legal move dots appear during drag
      if (!editorMode && piece.id !== selectedPieceId) {
        onSquareClick(coords.row, coords.col);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const coords = getBoardCoordsFromPointer(e.clientX, e.clientY);
    if (coords) {
      if (!hoverSq || hoverSq.row !== coords.row || hoverSq.col !== coords.col) {
        setHoverSq({ row: coords.row, col: coords.col });
      }
    }

    if (!dragStartRef.current) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const dist = Math.hypot(x - dragStartRef.current.x, y - dragStartRef.current.y);
    if (!dragStartRef.current.moved && dist > 6) {
      dragStartRef.current.moved = true;
      const p = getPieceAt(state.pieces, dragStartRef.current.row, dragStartRef.current.col);
      if (p) {
        setDraggingPieceId(p.id);
      }
    }
    if (dragStartRef.current.moved) {
      setDragPos({ x, y });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const coords = getBoardCoordsFromPointer(e.clientX, e.clientY);

    // Handle right-click release (coral highlight or orange arrow)
    if (e.button === 2 && rightDragOriginRef.current && !editorMode) {
      const origin = rightDragOriginRef.current;
      rightDragOriginRef.current = null;
      if (coords) {
        if (coords.row === origin.row && coords.col === origin.col) {
          const key = `${coords.row},${coords.col}`;
          setCoralSquares((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
          });
        } else {
          setUserArrows((prev) => {
            const exists = prev.findIndex(
              (a) =>
                a.fromRow === origin.row &&
                a.fromCol === origin.col &&
                a.toRow === coords.row &&
                a.toCol === coords.col
            );
            if (exists >= 0) {
              return prev.filter((_, i) => i !== exists);
            }
            return [
              ...prev,
              {
                fromRow: origin.row,
                fromCol: origin.col,
                toRow: coords.row,
                toCol: coords.col,
                color: 'rgba(255, 170, 0, 0.84)',
              },
            ];
          });
        }
      }
      return;
    }

    if (dragStartRef.current) {
      const wasDragging = dragStartRef.current.moved;
      const draggedId = draggingPieceId;
      dragStartRef.current = null;
      setDraggingPieceId(null);
      setDragPos(null);

      if (wasDragging && draggedId && coords) {
        onPieceDragDrop(draggedId, coords.row, coords.col);
        return;
      }
    }
  };

  // Helper to convert board square -> SVG center in 0..800 coordinate space
  const sqCenter = (row: number, col: number) => {
    const dCol = flipped ? 7 - col : col;
    const dRow = flipped ? 7 - row : row;
    return { x: dCol * 100 + 50, y: dRow * 100 + 50 };
  };

  const renderArrowSvg = (
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number,
    color: string,
    key: string
  ) => {
    const start = sqCenter(fromRow, fromCol);
    const end = sqCenter(toRow, toCol);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return null;

    const ux = dx / len;
    const uy = dy / len;
    const shaftEnd = { x: end.x - ux * 24, y: end.y - uy * 24 };
    const headBase = { x: end.x - ux * 30, y: end.y - uy * 30 };
    const perpX = -uy * 19;
    const perpY = ux * 19;

    return (
      <g key={key} opacity="0.88">
        <line
          x1={start.x + ux * 14}
          y1={start.y + uy * 14}
          x2={shaftEnd.x}
          y2={shaftEnd.y}
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
        />
        <polygon
          points={`${end.x},${end.y} ${headBase.x + perpX},${headBase.y + perpY} ${headBase.x - perpX},${headBase.y - perpY}`}
          fill={color}
        />
      </g>
    );
  };

  const unlimitedVoidActive = state.activeZones.some((z) => z.type === 'unlimited_void');
  const malevolentShrines = state.activeZones.filter((z) => z.type === 'malevolent_shrine');

  const checkedKing = state.inCheck
    ? state.pieces.find((p) => p.color === state.inCheck && p.type === 'k')
    : null;

  return (
    <div
      ref={boardRef}
      data-testid="chess-board"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => setHoverSq(null)}
      className="relative aspect-square w-full overflow-hidden rounded-[4px] shadow-[0_8px_28px_rgba(0,0,0,0.45)] select-none touch-none"
      style={{
        outline: skin.borderAccent ? `2px solid ${skin.borderAccent}` : '1px solid rgba(0,0,0,0.45)',
      }}
    >
      {/* 8x8 Square Grid */}
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {Array.from({ length: 64 }).map((_, idx) => {
          const dRow = Math.floor(idx / 8);
          const dCol = idx % 8;
          const row = flipped ? 7 - dRow : dRow;
          const col = flipped ? 7 - dCol : dCol;
          const isLight = (row + col) % 2 === 0;
          const sqKey = `${row},${col}`;
          const alg = squareToAlgebraic(row, col);
          const pieceHere = getPieceAt(state.pieces, row, col);

          const isLastFrom =
            state.lastMove && state.lastMove.fromRow === row && state.lastMove.fromCol === col;
          const isLastTo =
            state.lastMove && state.lastMove.toRow === row && state.lastMove.toCol === col;
          const isSelected = selectedPiece && selectedPiece.row === row && selectedPiece.col === col;
          const isCheckedKing = checkedKing && checkedKing.row === row && checkedKing.col === col;
          const legalMove = legalTargetMap.get(sqKey);
          const isCoral = coralSquares.has(sqKey);
          const isSkillTarget = validSkillTargets.has(sqKey);
          const isTelegraph = telegraphSquares.has(sqKey);

          const inMalevolentShrine = malevolentShrines.some(
            (z) => chebyshevDist(row, col, z.centerRow, z.centerCol) <= z.radius
          );

          const pieceLabel = pieceHere
            ? `, ${pieceHere.color === 'w' ? 'White' : 'Black'} ${getPieceDisplayName(pieceHere)}`
            : '';

          return (
            <button
              key={sqKey}
              type="button"
              data-square={alg}
              aria-label={`Square ${alg}${pieceLabel}`}
              onClick={() => {
                if (!interactive) return;
                if (activeSkill && onSkillConfirmSquare) {
                  return; // handled on pointer down for crisp skill confirmation
                }
                onSquareClick(row, col);
              }}
              className="relative flex h-full w-full items-center justify-center p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#81b64c]"
              style={{
                backgroundColor: isLight ? skin.light : skin.dark,
              }}
            >
              {/* Last move highlight */}
              {(isLastFrom || isLastTo) && (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor: isLastTo ? skin.highlightTo : skin.highlightFrom,
                  }}
                />
              )}

              {/* Selected square highlight */}
              {isSelected && (
                <span className="pointer-events-none absolute inset-0 bg-[#f6f669]/65" />
              )}

              {/* Malevolent Shrine crimson 5x5 aura */}
              {inMalevolentShrine && (
                <span
                  className="pointer-events-none absolute inset-0 border border-red-500/35 bg-red-700/30"
                />
              )}

              {/* Red Check Glow */}
              {isCheckedKing && (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(239,68,68,0.92) 0%, rgba(220,38,38,0.58) 55%, rgba(220,38,38,0) 78%)',
                  }}
                />
              )}

              {/* Right-click Coral Highlight */}
              {isCoral && (
                <span className="pointer-events-none absolute inset-0 bg-[#eb6150]/75" />
              )}

              {/* Skill Valid Target & Hover Telegraph */}
              {isSkillTarget && !isTelegraph && (
                <span className="pointer-events-none absolute inset-0 bg-violet-500/20 ring-1 ring-inset ring-violet-400/45" />
              )}
              {isTelegraph && (
                <span className="pointer-events-none absolute inset-0 bg-fuchsia-500/45 ring-2 ring-inset ring-fuchsia-200/90" />
              )}

              {/* Legal Move Dot (empty) or Capture Ring (occupied) */}
              {legalMove && !activeSkill && (
                pieceHere && pieceHere.color !== state.turn ? (
                  <span className="pointer-events-none absolute inset-[6%] rounded-full border-[5px] border-black/22" />
                ) : (
                  <span className="pointer-events-none h-[30%] w-[30%] rounded-full bg-black/22" />
                )
              )}

              {/* Inner-edge Coordinates (Chess.com style: rank on left column, file on bottom row) */}
              {dCol === 0 && (
                <span
                  className="pointer-events-none absolute top-[2px] left-[3px] text-[10px] font-bold leading-none sm:text-[11px]"
                  style={{ color: isLight ? skin.coordLight : skin.coordDark }}
                >
                  {RANKS[row]}
                </span>
              )}
              {dRow === 7 && (
                <span
                  className="pointer-events-none absolute right-[3px] bottom-[2px] text-[10px] font-bold leading-none sm:text-[11px]"
                  style={{ color: isLight ? skin.coordLight : skin.coordDark }}
                >
                  {FILES[col]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Domain Expansion: Unlimited Void Cosmic Starfield Overlay */}
      {unlimitedVoidActive && (
        <div
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(30, 27, 75, 0.35), rgba(10, 8, 32, 0.62))',
          }}
        >
          <svg viewBox="0 0 800 800" className="h-full w-full opacity-70" aria-hidden="true">
            {[
              [80, 120, 2.2],
              [210, 60, 1.5],
              [340, 190, 2.6],
              [520, 90, 1.8],
              [690, 160, 2.2],
              [140, 340, 1.6],
              [420, 390, 3.0],
              [630, 320, 2.0],
              [740, 480, 1.8],
              [110, 590, 2.5],
              [290, 680, 1.6],
              [510, 620, 2.4],
              [670, 710, 2.0],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#e0e7ff" />
            ))}
            <circle cx="400" cy="400" r="240" fill="none" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="8 12" opacity="0.5" />
          </svg>
        </div>
      )}

      {/* Time Stop (ZA WARUDO!) subtle golden monochrome edge frame */}
      {state.extraTurnsRemaining > 0 && (
        <div
          className="pointer-events-none absolute inset-0 z-10 border-4 border-amber-400/75"
          style={{
            boxShadow: 'inset 0 0 42px rgba(234, 179, 8, 0.35)',
          }}
        />
      )}

      {/* Animated Piece Layer (always GPU-smooth translate3d transitions) */}
      <PieceLayer
        state={state}
        dyingPieces={dyingPieces}
        pieceSkin={pieceSkin}
        flipped={flipped}
        draggingPieceId={draggingPieceId}
        dragPosition={dragPos}
      />

      {/* Arrows SVG Layer (User Orange Right-Drag Arrows + Game Review Best Move Green Arrow) */}
      <svg
        viewBox="0 0 800 800"
        className="pointer-events-none absolute inset-0 z-40 h-full w-full"
        aria-hidden="true"
      >
        {bestMoveArrow &&
          renderArrowSvg(
            bestMoveArrow.fromRow,
            bestMoveArrow.fromCol,
            bestMoveArrow.toRow,
            bestMoveArrow.toCol,
            '#81b64c',
            'best-move'
          )}
        {userArrows.map((a, i) =>
          renderArrowSvg(a.fromRow, a.fromCol, a.toRow, a.toCol, a.color, `u-${i}`)
        )}
      </svg>

      {/* Dedicated Anime & Requiem Ability VFX Layer */}
      {vfxList.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden">
          {vfxList.map((vfx) => {
            const origin = sqCenter(vfx.originRow, vfx.originCol);

            if (vfx.kind === 'hollow_purple') {
              const dir = vfx.direction ?? {
                dr: Math.sign((vfx.targetRow ?? vfx.originRow) - vfx.originRow),
                dc: Math.sign((vfx.targetCol ?? vfx.originCol) - vfx.originCol),
              };
              const sDr = (flipped ? -1 : 1) * dir.dr;
              const sDc = (flipped ? -1 : 1) * dir.dc;
              const angle = (Math.atan2(sDr, sDc) * 180) / Math.PI;
              const raySquares = vfx.squares ?? [];
              let beamLenPct = 120;
              if (raySquares.length > 0) {
                const lastSq = raySquares[raySquares.length - 1];
                const endPt = sqCenter(lastSq.row, lastSq.col);
                beamLenPct = (Math.hypot(endPt.x - origin.x, endPt.y - origin.y) / 800) * 100 + 6.25;
              }
              return (
                <React.Fragment key={vfx.id}>
                  {/* Subtle violet impact flash along each vaporized square */}
                  {raySquares.map((sq, i) => {
                    const dR = flipped ? 7 - sq.row : sq.row;
                    const dC = flipped ? 7 - sq.col : sq.col;
                    return (
                      <div
                        key={`${vfx.id}-sq-${i}`}
                        className="animate-shockwave absolute rounded-sm"
                        style={{
                          left: `${dC * 12.5}%`,
                          top: `${dR * 12.5}%`,
                          width: '12.5%',
                          height: '12.5%',
                          backgroundColor: 'rgba(168, 85, 247, 0.42)',
                        }}
                      />
                    );
                  })}
                  {/* Outer rotated wrapper (never animated, preserves exact firing angle) */}
                  <div
                    data-testid="hollow-purple-beam"
                    data-angle={Math.round(angle)}
                    className="absolute"
                    style={{
                      left: `${(origin.x / 800) * 100}%`,
                      top: `${(origin.y / 800) * 100 - 4.5}%`,
                      width: `${beamLenPct}%`,
                      height: '9%',
                      transform: `rotate(${angle}deg)`,
                      transformOrigin: '0% 50%',
                    }}
                  >
                    <div
                      className="animate-hollow-purple h-full w-full origin-left rounded-full"
                      style={{
                        background:
                          'linear-gradient(90deg, #ffffff 0%, #e9d5ff 12%, #a855f7 48%, #7e22ce 85%, rgba(126,34,206,0.2) 100%)',
                        boxShadow: '0 0 28px #a855f7, 0 0 56px #7e22ce',
                      }}
                    />
                  </div>
                  {/* Glowing Hollow Purple origin core at Gojo's square */}
                  <div
                    className="animate-shockwave absolute rounded-full"
                    style={{
                      left: `${(origin.x / 800) * 100 - 5.5}%`,
                      top: `${(origin.y / 800) * 100 - 5.5}%`,
                      width: '11%',
                      height: '11%',
                      background:
                        'radial-gradient(circle, #ffffff 0%, #d8b4fe 45%, rgba(126,34,206,0) 75%)',
                      boxShadow: '0 0 24px #c084fc',
                    }}
                  />
                </React.Fragment>
              );
            }

            if (vfx.kind === 'za_warudo') {
              return (
                <div
                  key={vfx.id}
                  className="animate-za-warudo absolute rounded-full border-4 border-amber-300"
                  style={{
                    left: `${(origin.x / 800) * 100 - 25}%`,
                    top: `${(origin.y / 800) * 100 - 25}%`,
                    width: '50%',
                    height: '50%',
                    background:
                      'radial-gradient(circle, rgba(250,204,21,0.45) 0%, rgba(15,23,42,0.55) 70%, transparent 100%)',
                  }}
                />
              );
            }

            if (vfx.kind === 'return_to_zero') {
              return (
                <div
                  key={vfx.id}
                  className="animate-rewind absolute inset-0 flex items-center justify-center"
                >
                  <div className="h-[72%] w-[72%] rounded-full border-[6px] border-dashed border-amber-400/90 shadow-[0_0_40px_rgba(245,158,11,0.7)]" />
                </div>
              );
            }

            if (vfx.kind === 'road_roller' && vfx.squares && vfx.squares.length > 0) {
              const minR = Math.min(...vfx.squares.map((s) => (flipped ? 7 - s.row : s.row)));
              const minC = Math.min(...vfx.squares.map((s) => (flipped ? 7 - s.col : s.col)));
              return (
                <div
                  key={vfx.id}
                  className="animate-road-roller absolute flex items-center justify-center rounded-md border-2 border-amber-300 bg-amber-500/75 text-center shadow-[0_0_24px_rgba(245,158,11,0.9)]"
                  style={{
                    left: `${minC * 12.5}%`,
                    top: `${minR * 12.5}%`,
                    width: '25%',
                    height: '25%',
                  }}
                >
                  <span className="text-xs font-extrabold tracking-tight text-slate-950">
                    ROAD ROLLER!
                  </span>
                </div>
              );
            }

            // Tile-based bursts (Cleave, Malevolent Shrine, Serious Punch, Table Flip, Shockwave, Shield Bash)
            const colorMap: Record<string, string> = {
              cleave: 'rgba(239, 68, 68, 0.72)',
              malevolent_shrine: 'rgba(220, 38, 38, 0.58)',
              serious_punch: 'rgba(250, 204, 21, 0.65)',
              table_flip: 'rgba(251, 146, 60, 0.55)',
              shockwave: 'rgba(192, 132, 252, 0.65)',
              shield_bash: 'rgba(56, 189, 248, 0.65)',
              warp_strike: 'rgba(192, 132, 252, 0.65)',
              unlimited_void: 'rgba(99, 102, 241, 0.55)',
              capture_burst: 'rgba(255, 255, 255, 0.5)',
            };
            const bg = colorMap[vfx.kind] ?? 'rgba(255,255,255,0.45)';
            const squares = vfx.squares ?? [{ row: vfx.originRow, col: vfx.originCol }];

            return (
              <React.Fragment key={vfx.id}>
                {squares.map((sq, i) => {
                  const dR = flipped ? 7 - sq.row : sq.row;
                  const dC = flipped ? 7 - sq.col : sq.col;
                  return (
                    <div
                      key={`${vfx.id}-${i}`}
                      className="animate-shockwave absolute rounded-sm"
                      style={{
                        left: `${dC * 12.5}%`,
                        top: `${dR * 12.5}%`,
                        width: '12.5%',
                        height: '12.5%',
                        backgroundColor: bg,
                        boxShadow: `0 0 14px ${bg}`,
                      }}
                    />
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};
