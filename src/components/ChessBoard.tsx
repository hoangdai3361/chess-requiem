import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BOARD_SKIN_MAP } from '../data/skins';
import {
  BlockedCaptureRejection,
  chebyshevDist,
  FILES,
  getAreaSquares,
  getCleaveTargets,
  getCrimsonChopTargets,
  getHollowPurpleRay,
  getPieceAt,
  getPieceDisplayName,
  getSeriousPunchCone,
  getShieldBashTargets,
  getStarFingerRay,
  isSaitama,
  isValidRoadRollerAnchor,
  RANKS,
  squareToAlgebraic,
} from '../engine/rules';
import { MOVE_CLASSIFICATION_META } from '../engine/gameReview';
import {
  ActiveZone,
  AnimeHeroId,
  BoardAnnotationArrow,
  BoardSkinId,
  ChessMove,
  Color,
  GameState,
  MoveClassification,
  Piece,
  PieceSkinId,
  SkillId,
  SquareArrowCoords,
  VfxOverlay,
} from '../engine/types';
import {
  MalevolentShrineActivation,
  MalevolentShrineAmbient,
  MalevolentShrineTurnSlashVfx,
  MS_UNIFIED_FADEOUT_MS,
  UnlimitedVoidDomainLayer,
  UV_STAGE1_START_MS,
  UV_UNIFIED_FADEOUT_MS,
} from './DomainExpansionVfx';
import {
  SaitamaNormalPunchVfx,
  SaitamaSonicDashVfx,
  SeriousPunchVfx,
  SeriousTableFlipGroundVfx,
  SeriousTableFlipVfx,
} from './SaitamaVfx';
import {
  KingCrimsonCaptureVfx,
  KingCrimsonChopVfx,
  DiavoloBoardShatterLayer,
  DiavoloMovingVoidBackdrop,
  KingCrimsonMoveVfx,
  KingCrimsonTimeEraseField,
  KingCrimsonTimeEraseVfx,
} from './KingCrimsonVfx';
import {
  DioCaptureVfx,
  DioTimeSkipMoveVfx,
  GojoCaptureVfx,
  GojoMoveVfx,
  SukunaCaptureVfx,
  SukunaMoveVfx,
} from './AnimeMoveVfx';
import { HollowPurpleVfx } from './HollowPurpleVfx';
import { MoveBadgeIcon } from './MoveBadgeIcon';
import { DyingPiece, PieceLayer } from './PieceLayer';
import { RoadRollerVfx } from './RoadRollerVfx';
import { StarFingerVfx } from './StarFingerVfx';
import { CleaveVfx } from './CleaveVfx';
import {
  LevyAnnihilationVignette,
  LevyAwakeningVfx,
  LevyCaptureExplosionVfx,
  LevyLaserEyeVfx,
  LevyPhase2BlackBorderOverlay,
  LevyPhase2BlackoutLayer,
} from './LevyGothamVfx';

export interface BoardReviewOverlay {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  classification: MoveClassification;
  tooltip: string;
}

interface ChessBoardProps {
  state: GameState;
  dyingPieces: DyingPiece[];
  boardSkin: BoardSkinId;
  pieceSkin: PieceSkinId;
  flipped: boolean;
  selectedPieceId: string | null;
  legalMovesForSelected: ChessMove[];
  blockedCapturesForSelected?: BlockedCaptureRejection[];
  knockbackImpactSquare?: { row: number; col: number; heroId?: AnimeHeroId } | null;
  activeSkill: { piece: Piece; skillId: SkillId } | null;
  vfxList: VfxOverlay[];
  bestMoveArrow?: SquareArrowCoords | null;
  threatArrow?: SquareArrowCoords | null;
  reviewMoveOverlay?: BoardReviewOverlay | null;
  showReviewBadge?: boolean;
  interactive: boolean;
  editorMode?: boolean;
  timeStopVisualDelayed?: boolean;
  piecePositionOverrides?: Record<string, { row: number; col: number }>;
  tremblingPieceIds?: Set<string>;
  flingingPieceIds?: Set<string>;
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
  blockedCapturesForSelected = [],
  knockbackImpactSquare = null,
  activeSkill,
  vfxList,
  bestMoveArrow,
  threatArrow,
  reviewMoveOverlay,
  showReviewBadge = true,
  interactive,
  editorMode = false,
  timeStopVisualDelayed = false,
  piecePositionOverrides,
  tremblingPieceIds,
  flingingPieceIds,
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
  const selectedOnPointerDownRef = useRef<string | null>(null);

  // Hover square for live skill targeting preview
  const [hoverSq, setHoverSq] = useState<{ row: number; col: number } | null>(null);

  // Chess.com-style right-click coral highlights & right-drag orange arrows
  const [coralSquares, setCoralSquares] = useState<Set<string>>(new Set());
  const [userArrows, setUserArrows] = useState<BoardAnnotationArrow[]>([]);
  const rightDragOriginRef = useRef<{ row: number; col: number } | null>(null);

  useEffect(() => {
    if (state.fullmoveNumber === 1 && state.halfmoveClock === 0 && !state.lastMove) {
      setCoralSquares(new Set());
      setUserArrows([]);
      setDraggingPieceId(null);
      setDragPos(null);
      setHoverSq(null);
      dragStartRef.current = null;
    }
  }, [state.fullmoveNumber, state.halfmoveClock, state.lastMove]);

  const selectedPiece = useMemo(
    () => state.pieces.find((p) => p.id === selectedPieceId) ?? null,
    [state.pieces, selectedPieceId]
  );

  const hiddenPieceIds = useMemo(() => {
    const ids = new Set<string>();
    for (const vfx of vfxList) {
      if (vfx.kind === 'road_roller' && vfx.pieceId) {
        ids.add(vfx.pieceId);
      }
    }
    return ids.size > 0 ? ids : undefined;
  }, [vfxList]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<string, ChessMove>();
    for (const m of legalMovesForSelected) {
      if (!m.skillId) {
        map.set(`${m.toRow},${m.toCol}`, m);
      }
    }
    return map;
  }, [legalMovesForSelected]);

  const blockedTargetMap = useMemo(() => {
    const map = new Map<string, BlockedCaptureRejection>();
    for (const b of blockedCapturesForSelected) {
      map.set(`${b.toRow},${b.toCol}`, b);
    }
    return map;
  }, [blockedCapturesForSelected]);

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
      case 'crimson_chop': {
        for (const t of getCrimsonChopTargets(state, piece)) {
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
      case 'star_finger': {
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
          for (const sq of getStarFingerRay(piece.row, piece.col, dr, dc)) {
            valid.add(`${sq.row},${sq.col}`);
          }
        }
        if (hoverSq && (hoverSq.row !== piece.row || hoverSq.col !== piece.col)) {
          const drRaw = hoverSq.row - piece.row;
          const dcRaw = hoverSq.col - piece.col;
          const isOrthoOrDiag = drRaw === 0 || dcRaw === 0 || Math.abs(drRaw) === Math.abs(dcRaw);
          if (isOrthoOrDiag) {
            for (const sq of getStarFingerRay(piece.row, piece.col, Math.sign(drRaw), Math.sign(dcRaw))) {
              telegraph.add(`${sq.row},${sq.col}`);
            }
          }
        }
        break;
      }
      case 'laser_eye': {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            valid.add(`${r},${c}`);
          }
        }
        if (hoverSq) {
          telegraph.add(`${hoverSq.row},${hoverSq.col}`);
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
        selectedOnPointerDownRef.current = piece.id;
        onSquareClick(coords.row, coords.col);
      } else {
        selectedOnPointerDownRef.current = null;
      }
    } else {
      selectedOnPointerDownRef.current = null;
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
        selectedOnPointerDownRef.current = null;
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

  const unlimitedVoidZone = useMemo(
    () => state.activeZones.find((z) => z.type === 'unlimited_void') ?? null,
    [state.activeZones]
  );
  const uvVfx = useMemo(
    () => vfxList.find((v) => v.kind === 'unlimited_void') ?? null,
    [vfxList]
  );

  interface UvVisualState {
    zoneId: string;
    owner: Color;
    originRow: number;
    originCol: number;
    skipIntro: boolean;
    stage1Started: boolean;
    fadingOut: boolean;
    stunnedSquares: Array<{ row: number; col: number }>;
    fadingStunPieceIds: Set<string>;
  }

  const [uvVisual, setUvVisual] = useState<UvVisualState | null>(null);
  const uvStage1TimerRef = useRef<number | null>(null);
  const uvFadeTimerRef = useRef<number | null>(null);
  const lastUvStunnedIdsRef = useRef<string[]>([]);

  // Track latest stunned piece IDs while Unlimited Void is active so they fade out with the domain
  if (unlimitedVoidZone) {
    lastUvStunnedIdsRef.current = state.pieces
      .filter((p) => (p.stunnedTurns ?? 0) > 0 && !isSaitama(p))
      .map((p) => p.id);
  }

  useEffect(() => {
    if (unlimitedVoidZone) {
      if (uvFadeTimerRef.current !== null) {
        window.clearTimeout(uvFadeTimerRef.current);
        uvFadeTimerRef.current = null;
      }

      setUvVisual((prev) => {
        if (prev && prev.zoneId === unlimitedVoidZone.id && !prev.fadingOut) {
          return prev;
        }
        const isLiveActivation = Boolean(uvVfx);
        const stunnedSquares =
          uvVfx?.squares ??
          state.pieces
            .filter((p) => (p.stunnedTurns ?? 0) > 0 && !isSaitama(p))
            .map((p) => ({ row: p.row, col: p.col }));

        if (uvStage1TimerRef.current !== null) {
          window.clearTimeout(uvStage1TimerRef.current);
          uvStage1TimerRef.current = null;
        }
        if (isLiveActivation) {
          const targetZoneId = unlimitedVoidZone.id;
          uvStage1TimerRef.current = window.setTimeout(() => {
            uvStage1TimerRef.current = null;
            setUvVisual((cur) =>
              cur && cur.zoneId === targetZoneId ? { ...cur, stage1Started: true } : cur
            );
          }, UV_STAGE1_START_MS);
        }

        return {
          zoneId: unlimitedVoidZone.id,
          owner: unlimitedVoidZone.owner,
          originRow: unlimitedVoidZone.centerRow,
          originCol: unlimitedVoidZone.centerCol,
          skipIntro: !isLiveActivation,
          stage1Started: !isLiveActivation,
          fadingOut: false,
          stunnedSquares,
          fadingStunPieceIds: new Set<string>(),
        };
      });
    } else {
      if (uvStage1TimerRef.current !== null) {
        window.clearTimeout(uvStage1TimerRef.current);
        uvStage1TimerRef.current = null;
      }

      setUvVisual((prev) => {
        if (!prev || prev.fadingOut) return prev;
        const endedNaturally =
          state.lastMove !== null &&
          (state.turn !== prev.owner || state.status !== 'playing');

        if (!endedNaturally) {
          return null;
        }

        if (uvFadeTimerRef.current !== null) {
          window.clearTimeout(uvFadeTimerRef.current);
        }
        uvFadeTimerRef.current = window.setTimeout(() => {
          uvFadeTimerRef.current = null;
          setUvVisual(null);
        }, UV_UNIFIED_FADEOUT_MS);

        return {
          ...prev,
          fadingOut: true,
          fadingStunPieceIds: prev.stage1Started
            ? new Set(lastUvStunnedIdsRef.current)
            : new Set<string>(),
        };
      });
    }
  }, [unlimitedVoidZone, uvVfx, state.lastMove, state.turn, state.status, state.pieces]);

  useEffect(() => {
    return () => {
      if (uvStage1TimerRef.current !== null) {
        window.clearTimeout(uvStage1TimerRef.current);
      }
      if (uvFadeTimerRef.current !== null) {
        window.clearTimeout(uvFadeTimerRef.current);
      }
      if (msFadeTimerRef.current !== null) {
        window.clearTimeout(msFadeTimerRef.current);
      }
    };
  }, []);

  // Derive frame-0 render descriptor so UnlimitedVoidDomainLayer never flashes or unmounts
  // across either activation (t=0) or Turn-3 fade-out transition
  const uvEndedNaturally =
    !unlimitedVoidZone &&
    Boolean(uvVisual) &&
    !uvVisual!.fadingOut &&
    state.lastMove !== null &&
    (state.turn !== uvVisual!.owner || state.status !== 'playing');

  const renderedUv = unlimitedVoidZone
    ? uvVisual && uvVisual.zoneId === unlimitedVoidZone.id
      ? uvVisual
      : {
          zoneId: unlimitedVoidZone.id,
          owner: unlimitedVoidZone.owner,
          originRow: unlimitedVoidZone.centerRow,
          originCol: unlimitedVoidZone.centerCol,
          skipIntro: !uvVfx,
          stage1Started: !uvVfx,
          fadingOut: false,
          stunnedSquares:
            uvVfx?.squares ??
            state.pieces
              .filter((p) => (p.stunnedTurns ?? 0) > 0 && !isSaitama(p))
              .map((p) => ({ row: p.row, col: p.col })),
          fadingStunPieceIds: new Set<string>(),
        }
    : uvVisual && (uvVisual.fadingOut || uvEndedNaturally)
    ? {
        ...uvVisual,
        fadingOut: true,
        fadingStunPieceIds: uvVisual.fadingOut
          ? uvVisual.fadingStunPieceIds
          : uvVisual.stage1Started
          ? new Set(lastUvStunnedIdsRef.current)
          : new Set<string>(),
      }
    : null;

  const suppressStunVisuals = Boolean(unlimitedVoidZone && renderedUv && !renderedUv.stage1Started);
  const fadingStunPieceIds = renderedUv?.fadingOut ? renderedUv.fadingStunPieceIds : undefined;

  const uvOriginSq = renderedUv
    ? { row: renderedUv.originRow, col: renderedUv.originCol }
    : null;

  const malevolentShrines = useMemo(
    () => state.activeZones.filter((z) => z.type === 'malevolent_shrine'),
    [state.activeZones]
  );
  const isMsActivating = vfxList.some((v) => v.kind === 'malevolent_shrine');

  interface MsVisualState {
    zones: ActiveZone[];
    sukunaSquares: Array<{ owner: Color; row: number; col: number }>;
    fadingOut: boolean;
  }

  const [msVisual, setMsVisual] = useState<MsVisualState | null>(null);
  const msFadeTimerRef = useRef<number | null>(null);

  const liveSukunaSquares = useMemo(
    () =>
      state.pieces
        .filter((p) => p.heroId === 'sukuna')
        .map((p) => ({ owner: p.color, row: p.row, col: p.col })),
    [state.pieces]
  );

  useEffect(() => {
    if (malevolentShrines.length > 0) {
      if (msFadeTimerRef.current !== null) {
        window.clearTimeout(msFadeTimerRef.current);
        msFadeTimerRef.current = null;
      }
      setMsVisual({
        zones: malevolentShrines,
        sukunaSquares: liveSukunaSquares,
        fadingOut: false,
      });
    } else {
      setMsVisual((prev) => {
        if (!prev || prev.fadingOut) return prev;
        // Fade out smoothly when the domain finishes during the match (skip on fresh board reset)
        const endedInMatch = Boolean(state.lastMove) || state.fullmoveNumber > 1;
        if (!endedInMatch) {
          return null;
        }
        if (msFadeTimerRef.current !== null) {
          window.clearTimeout(msFadeTimerRef.current);
        }
        msFadeTimerRef.current = window.setTimeout(() => {
          msFadeTimerRef.current = null;
          setMsVisual(null);
        }, MS_UNIFIED_FADEOUT_MS);
        return {
          ...prev,
          fadingOut: true,
        };
      });
    }
  }, [malevolentShrines, liveSukunaSquares, state.lastMove, state.fullmoveNumber]);

  const msEndedNaturally =
    malevolentShrines.length === 0 &&
    Boolean(msVisual) &&
    !msVisual!.fadingOut &&
    (Boolean(state.lastMove) || state.fullmoveNumber > 1);

  const renderedMs: MsVisualState | null =
    malevolentShrines.length > 0
      ? {
          zones: malevolentShrines,
          sukunaSquares: liveSukunaSquares,
          fadingOut: false,
        }
      : msVisual && (msVisual.fadingOut || msEndedNaturally)
      ? {
          ...msVisual,
          fadingOut: true,
        }
      : null;

  const checkedKing = state.inCheck
    ? state.pieces.find((p) => p.color === state.inCheck && p.type === 'k')
    : null;

  const isTimeEraseActive =
    state.extraTurnsRemaining > 0 && state.timeStopSource === 'time_erase';
  const activeTimeEraseVfx = vfxList.find((v) => v.kind === 'time_erase');
  const isLevyPhase2Active =
    state.pieces.some((p) => p.heroId === 'levy_gotham' && p.awakened) ||
    vfxList.some((v) => v.kind === 'levy_awakening');
  const isLevyAnnihilationActive =
    state.status === 'levy_annihilation' || vfxList.some((v) => v.kind === 'annihilation');

  return (
    <div
      ref={boardRef}
      data-testid="chess-board"
      data-time-erase-void={isTimeEraseActive ? 'true' : undefined}
      data-levy-phase2={isLevyPhase2Active ? 'true' : undefined}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => setHoverSq(null)}
      className="relative z-[1] aspect-square w-full overflow-hidden rounded-[4px] shadow-[0_8px_28px_rgba(0,0,0,0.45)] select-none touch-none"
      style={{
        outline: isTimeEraseActive
          ? '2px solid rgba(244, 63, 94, 0.85)'
          : isLevyPhase2Active
          ? '1.5px solid rgba(0, 0, 0, 0.88)'
          : skin.borderAccent
          ? `2px solid ${skin.borderAccent}`
          : '1px solid rgba(0,0,0,0.45)',
        boxShadow: isLevyPhase2Active
          ? '0 0 0 2px rgba(0, 0, 0, 0.55), 0 0 24px 6px rgba(0, 0, 0, 0.72), 0 0 46px 12px rgba(0, 0, 0, 0.4)'
          : undefined,
      }}
    >
      {/* Diavolo: Time Erase — Continuous Moving Cosmic Void (z-0, behind dissolved squares) */}
      {isTimeEraseActive && <DiavoloMovingVoidBackdrop />}

      {/* 8x8 Square Grid */}
      <div className="relative z-[1] grid h-full w-full grid-cols-8 grid-rows-8">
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

          const inMalevolentShrine = (renderedMs?.zones ?? malevolentShrines).some(
            (z) => chebyshevDist(row, col, z.centerRow, z.centerCol) <= z.radius
          );

          const pieceLabel = pieceHere
            ? `, ${pieceHere.color === 'w' ? 'White' : 'Black'} ${getPieceDisplayName(pieceHere)}`
            : '';

          const isReviewFrom =
            reviewMoveOverlay &&
            reviewMoveOverlay.fromRow === row &&
            reviewMoveOverlay.fromCol === col;
          const isReviewTo =
            reviewMoveOverlay &&
            reviewMoveOverlay.toRow === row &&
            reviewMoveOverlay.toCol === col;
          const reviewMeta = reviewMoveOverlay
            ? MOVE_CLASSIFICATION_META[reviewMoveOverlay.classification]
            : null;

          return (
            <button
              key={sqKey}
              type="button"
              data-square={alg}
              title={isReviewTo && reviewMoveOverlay ? reviewMoveOverlay.tooltip : undefined}
              aria-label={`Square ${alg}${pieceLabel}`}
              onClick={() => {
                if (!interactive) return;
                if (activeSkill && onSkillConfirmSquare) {
                  return; // handled on pointer down for crisp skill confirmation
                }
                if (pieceHere && selectedOnPointerDownRef.current === pieceHere.id) {
                  selectedOnPointerDownRef.current = null;
                  return; // already selected on this click's pointerdown
                }
                selectedOnPointerDownRef.current = null;
                onSquareClick(row, col);
              }}
              className="relative flex h-full w-full items-center justify-center p-0 transition-[background-color,box-shadow] duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#81b64c]"
              style={{
                backgroundColor: isTimeEraseActive
                  ? isLight
                    ? 'rgba(225, 29, 72, 0.13)'
                    : 'rgba(10, 2, 14, 0.34)'
                  : isLight
                  ? skin.light
                  : skin.dark,
                boxShadow: isTimeEraseActive
                  ? 'inset 0 0 0 1px rgba(251, 113, 133, 0.16)'
                  : undefined,
              }}
            >
              {/* Last move highlight (tinted subtly by review classification when reviewing) */}
              {(isLastFrom || isLastTo || isReviewFrom || isReviewTo) && (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor:
                      reviewMeta && (isReviewTo || isReviewFrom)
                        ? isReviewTo
                          ? reviewMeta.tintTo
                          : reviewMeta.tintFrom
                        : isLastTo
                        ? skin.highlightTo
                        : skin.highlightFrom,
                    boxShadow:
                      reviewMeta && isReviewTo
                        ? `inset 0 0 0 2.5px ${reviewMeta.ringColor}`
                        : undefined,
                  }}
                />
              )}

              {/* Malevolent Shrine crimson 5x5 subtle tile accent (enhanced by MalevolentShrineAmbient overlay) */}
              {inMalevolentShrine && !isMsActivating && (
                <span
                  className={`pointer-events-none absolute inset-0 border border-red-500/20 bg-red-900/18 ${
                    renderedMs?.fadingOut ? 'animate-ms-unified-fadeout' : ''
                  }`}
                />
              )}

              {/* Inner-edge Coordinates (Chess.com style: rank on left column, file on bottom row) */}
              {dCol === 0 && (
                <span
                  className="pointer-events-none absolute top-[2px] left-[3px] text-[10px] font-bold leading-none sm:text-[11px]"
                  style={{
                    color: isTimeEraseActive
                      ? 'rgba(253, 164, 175, 0.88)'
                      : isLight
                      ? skin.coordLight
                      : skin.coordDark,
                  }}
                >
                  {RANKS[row]}
                </span>
              )}
              {dRow === 7 && (
                <span
                  className="pointer-events-none absolute right-[3px] bottom-[2px] text-[10px] font-bold leading-none sm:text-[11px]"
                  style={{
                    color: isTimeEraseActive
                      ? 'rgba(253, 164, 175, 0.88)'
                      : isLight
                      ? skin.coordLight
                      : skin.coordDark,
                  }}
                >
                  {FILES[col]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Diavolo: Time Erase — Whole-Board 64-Tile Shatter & Dissolve Layer (z-12: above moving void, strictly below pieces) */}
      {activeTimeEraseVfx && (
        <DiavoloBoardShatterLayer
          key={`shatter-${activeTimeEraseVfx.id}`}
          originRow={activeTimeEraseVfx.originRow}
          originCol={activeTimeEraseVfx.originCol}
          flipped={flipped}
          lightColor={skin.light}
          darkColor={skin.dark}
        />
      )}

      {/* Domain Expansion: Unified Unlimited Void Layer (z-10: strictly ABOVE board skin, strictly BELOW pieces) */}
      {renderedUv && uvOriginSq && (
        <UnlimitedVoidDomainLayer
          key={renderedUv.zoneId}
          origin={sqCenter(uvOriginSq.row, uvOriginSq.col)}
          stunnedSquares={renderedUv.stunnedSquares}
          flipped={flipped}
          skipIntro={renderedUv.skipIntro}
          fadingOut={renderedUv.fadingOut}
        />
      )}

      {/* Domain Expansion: Malevolent Shrine Persistent 5x5 Shrine Perimeter & Embers */}
      {renderedMs && renderedMs.zones.length > 0 && (
        <MalevolentShrineAmbient
          key={renderedMs.zones.map((z) => z.id).join(',')}
          zones={renderedMs.zones}
          flipped={flipped}
          delayedReveal={isMsActivating && !renderedMs.fadingOut}
          fadingOut={renderedMs.fadingOut}
          sukunaSquares={renderedMs.sukunaSquares}
        />
      )}

      {/* Move, Selection, Check & Skill Indicator Layer (z-20: strictly ABOVE domain overlays, strictly BELOW pieces) */}
      {(() => {
        const isUvActive = Boolean(renderedUv && renderedUv.stage1Started);
        return (
          <div
            data-testid="board-indicator-layer"
            className="pointer-events-none absolute inset-0 z-20 grid grid-cols-8 grid-rows-8"
          >
            {Array.from({ length: 64 }).map((_, idx) => {
              const dRow = Math.floor(idx / 8);
              const dCol = idx % 8;
              const row = flipped ? 7 - dRow : dRow;
              const col = flipped ? 7 - dCol : dCol;
              const sqKey = `${row},${col}`;
              const pieceHere = getPieceAt(state.pieces, row, col);

              const isSelected =
                selectedPiece && selectedPiece.row === row && selectedPiece.col === col;
              const isCheckedKing =
                checkedKing && checkedKing.row === row && checkedKing.col === col;
              const legalMove = legalTargetMap.get(sqKey);
              const blockedCapture = blockedTargetMap.get(sqKey);
              const isKnockbackImpact =
                knockbackImpactSquare &&
                knockbackImpactSquare.row === row &&
                knockbackImpactSquare.col === col;
              const isCoral = coralSquares.has(sqKey);
              const isSkillTarget = validSkillTargets.has(sqKey);
              const isTelegraph = telegraphSquares.has(sqKey);

              if (
                !isSelected &&
                !isCheckedKing &&
                !legalMove &&
                !blockedCapture &&
                !isKnockbackImpact &&
                !isCoral &&
                !isSkillTarget &&
                !isTelegraph
              ) {
                return <div key={sqKey} className="relative h-full w-full" />;
              }

              return (
                <div
                  key={sqKey}
                  className="relative flex h-full w-full items-center justify-center"
                >
                  {/* Selected square highlight */}
                  {isSelected && (
                    <span
                      className={
                        isTimeEraseActive
                          ? 'pointer-events-none absolute inset-0 bg-rose-400/26 ring-1 ring-inset ring-rose-200/70'
                          : isUvActive
                          ? 'pointer-events-none absolute inset-0 bg-white/14 ring-1 ring-inset ring-white/35'
                          : 'pointer-events-none absolute inset-0 bg-[#f6f669]/65'
                      }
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
                    <span
                      className={
                        isUvActive && activeSkill?.skillId === 'hollow_purple'
                          ? 'pointer-events-none absolute inset-0 bg-violet-500/10 ring-1 ring-inset ring-violet-300/22'
                          : 'pointer-events-none absolute inset-0 bg-violet-500/25 ring-1 ring-inset ring-violet-300/65'
                      }
                    />
                  )}
                  {isTelegraph && (
                    <span
                      className={
                        isUvActive && activeSkill?.skillId === 'hollow_purple'
                          ? 'pointer-events-none absolute inset-0 bg-fuchsia-500/22 ring-1 ring-inset ring-fuchsia-200/45'
                          : 'pointer-events-none absolute inset-0 bg-fuchsia-500/45 ring-2 ring-inset ring-fuchsia-200/90'
                      }
                    />
                  )}

                  {/* Legal Move Dot (empty) or Capture Ring (occupied, including attemptable anime captures) */}
                  {!isLevyPhase2Active && (legalMove || blockedCapture) && !activeSkill && (
                    pieceHere && pieceHere.color !== state.turn ? (
                      <span
                        data-testid="legal-capture-ring"
                        className={
                          isTimeEraseActive
                            ? 'pointer-events-none absolute inset-[8%] rounded-full border-[4px] border-rose-200/75 shadow-[0_0_12px_rgba(244,63,94,0.6)]'
                            : isUvActive
                            ? 'pointer-events-none absolute inset-[10%] rounded-full border-[3.5px] border-white/35'
                            : 'pointer-events-none absolute inset-[6%] rounded-full border-[5px] border-black/22'
                        }
                      />
                    ) : (
                      <span
                        data-testid="legal-move-dot"
                        className={
                          isTimeEraseActive
                            ? 'pointer-events-none h-[26%] w-[26%] rounded-full bg-rose-200/60 ring-1 ring-rose-500/50 shadow-[0_0_10px_rgba(244,63,94,0.65)]'
                            : isUvActive
                            ? 'pointer-events-none h-[22%] w-[22%] rounded-full bg-white/32 ring-1 ring-black/25'
                            : 'pointer-events-none h-[30%] w-[30%] rounded-full bg-black/22'
                        }
                      />
                    )
                  )}

                  {/* Repel Barrier Shockwave on Rejected Capture Impact */}
                  {isKnockbackImpact && (
                    <span
                      data-testid="knockback-barrier-ring"
                      className={`pointer-events-none absolute inset-[-8%] animate-ping rounded-full border-[4px] ${
                        knockbackImpactSquare?.heroId === 'gojo'
                          ? 'border-sky-400 bg-sky-400/30 shadow-[0_0_24px_rgba(56,189,248,0.85)]'
                          : knockbackImpactSquare?.heroId === 'king_crimson'
                          ? 'border-rose-500 bg-rose-500/30 shadow-[0_0_24px_rgba(244,63,94,0.9)]'
                          : 'border-amber-400 bg-amber-400/30 shadow-[0_0_24px_rgba(251,191,36,0.85)]'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* Serious Table Flip Ground Layer (z-25: strictly BELOW Saitama & all chess pieces) */}
      {vfxList.some((v) => v.kind === 'table_flip') && (
        <div className="pointer-events-none absolute inset-0 z-[25] overflow-hidden">
          {vfxList
            .filter((v) => v.kind === 'table_flip')
            .map((vfx) => (
              <SeriousTableFlipGroundVfx
                key={`ground-${vfx.id}`}
                vfx={vfx}
                origin={sqCenter(vfx.originRow, vfx.originCol)}
                flipped={flipped}
              />
            ))}
        </div>
      )}

      {/* Levy Gotham Phase 2: Pure pitch-black board strictly ABOVE squares & direction dots, strictly BELOW pieces */}
      {isLevyPhase2Active && <LevyPhase2BlackoutLayer />}

      {/* Animated Piece Layer (z-30: always GPU-smooth translate3d transitions strictly above pitch-black Phase 2 board) */}
      <PieceLayer
        state={state}
        dyingPieces={dyingPieces}
        pieceSkin={pieceSkin}
        flipped={flipped}
        draggingPieceId={draggingPieceId}
        dragPosition={dragPos}
        hiddenPieceIds={hiddenPieceIds}
        suppressStunVisuals={suppressStunVisuals}
        fadingStunPieceIds={fadingStunPieceIds}
        piecePositionOverrides={piecePositionOverrides}
        tremblingPieceIds={tremblingPieceIds}
        flingingPieceIds={flingingPieceIds}
      />

      {/* Time Stop (ZA WARUDO!) board-only greyscale overlay over squares & pieces */}
      {state.extraTurnsRemaining > 0 &&
        state.timeStopSource !== 'unlimited_void' &&
        state.timeStopSource !== 'time_erase' &&
        !timeStopVisualDelayed && (
        <div
          data-testid="timestop-greyscale"
          className="animate-za-warudo-greyscale pointer-events-none absolute inset-0 z-[35] border-4 border-amber-400/75"
          style={{
            backdropFilter: 'grayscale(1) contrast(1.08) brightness(0.92)',
            WebkitBackdropFilter: 'grayscale(1) contrast(1.08) brightness(0.92)',
            boxShadow: 'inset 0 0 42px rgba(234, 179, 8, 0.35)',
          }}
        />
      )}

      {/* King Crimson: Time Erase persistent crimson void overlay */}
      {state.extraTurnsRemaining > 0 && state.timeStopSource === 'time_erase' && (
        <KingCrimsonTimeEraseField remainingTurns={state.extraTurnsRemaining} />
      )}

      {/* Levy Gotham Phase 2: Faint black border vignette strictly ABOVE pieces layer (z-32) */}
      {isLevyPhase2Active && !isLevyAnnihilationActive && <LevyPhase2BlackBorderOverlay />}

      {/* Levy Gotham: Annihilation creepy dark vignette / crimson-shadow border shader */}
      {isLevyAnnihilationActive && <LevyAnnihilationVignette intense />}

      {/* Arrows SVG Layer (User Orange Right-Drag Arrows + Best Move Green Arrow + Threat Red Arrow) */}
      <svg
        viewBox="0 0 800 800"
        className="pointer-events-none absolute inset-0 z-40 h-full w-full"
        aria-hidden="true"
      >
        {threatArrow &&
          renderArrowSvg(
            threatArrow.fromRow,
            threatArrow.fromCol,
            threatArrow.toRow,
            threatArrow.toCol,
            '#e04843',
            'threat-arrow'
          )}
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

      {/* Chess.com-Style On-Board Move Quality Badge Layer (always above pieces & arrows, never blocks clicks) */}
      {reviewMoveOverlay && showReviewBadge && (() => {
        const dRow = flipped ? 7 - reviewMoveOverlay.toRow : reviewMoveOverlay.toRow;
        const dCol = flipped ? 7 - reviewMoveOverlay.toCol : reviewMoveOverlay.toCol;
        const isHovered =
          hoverSq?.row === reviewMoveOverlay.toRow && hoverSq?.col === reviewMoveOverlay.toCol;
        const nearRightEdge = dCol >= 6;
        const nearTopEdge = dRow === 0;
        return (
          <div className="pointer-events-none absolute inset-0 z-[45]">
            <div
              data-testid="board-move-badge"
              data-classification={reviewMoveOverlay.classification}
              className="pointer-events-none absolute"
              style={{
                left: `${(dCol + 1) * 12.5}%`,
                top: `${dRow * 12.5}%`,
                width: 'clamp(20px, 4.1%, 28px)',
                height: 'clamp(20px, 4.1%, 28px)',
                transform: 'translate(-88%, 12%)',
              }}
            >
              <MoveBadgeIcon
                classification={reviewMoveOverlay.classification}
                className="h-full w-full"
              />
            </div>

            {isHovered && (
              <div
                data-testid="board-move-badge-tooltip"
                className="pointer-events-none absolute whitespace-nowrap rounded-[5px] border border-white/15 bg-[#1d1b18]/95 px-2 py-1 text-[11px] font-bold text-white shadow-xl"
                style={{
                  left: `${(dCol + (nearRightEdge ? 0.15 : 0.92)) * 12.5}%`,
                  top: `${(dRow + (nearTopEdge ? 0.92 : -0.05)) * 12.5}%`,
                  transform: nearRightEdge
                    ? nearTopEdge
                      ? 'translate(-100%, 4px)'
                      : 'translate(-100%, -100%)'
                    : nearTopEdge
                    ? 'translate(0%, 4px)'
                    : 'translate(0%, -100%)',
                }}
              >
                {reviewMoveOverlay.tooltip}
              </div>
            )}
          </div>
        );
      })()}

      {/* Dedicated Anime & Requiem Ability VFX Layer */}
      {vfxList.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden">
          {vfxList.map((vfx) => {
            const origin = sqCenter(vfx.originRow, vfx.originCol);

            if (vfx.kind === 'hollow_purple') {
              return (
                <HollowPurpleVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  flipped={flipped}
                  sqCenter={sqCenter}
                />
              );
            }

            if (vfx.kind === 'za_warudo') {
              return (
                <React.Fragment key={vfx.id}>
                  {/* Board-only rainbow color inversion & prismatic chromatic overlay */}
                  <div
                    data-testid="za-warudo-rainbow"
                    className="animate-za-warudo-backdrop absolute inset-0"
                    style={{
                      background:
                        'conic-gradient(from 0deg at 50% 50%, rgba(255,0,85,0.28), rgba(255,140,0,0.26), rgba(255,238,0,0.24), rgba(0,230,118,0.26), rgba(0,200,255,0.28), rgba(110,80,255,0.28), rgba(225,50,255,0.28), rgba(255,0,85,0.28))',
                    }}
                  />
                  {/* Expanding prismatic rainbow shockwave ring centered on DIO */}
                  <div
                    className="animate-za-warudo-rainbow absolute rounded-full"
                    style={{
                      left: `${(origin.x / 800) * 100}%`,
                      top: `${(origin.y / 800) * 100}%`,
                      width: '56%',
                      height: '56%',
                      background:
                        'conic-gradient(from 0deg, #ff004c, #ff8800, #ffee00, #00e676, #00c8ff, #6366f1, #d946ef, #ff004c)',
                      WebkitMaskImage:
                        'radial-gradient(circle, transparent 52%, rgba(0,0,0,0.95) 68%, rgba(0,0,0,0.6) 86%, transparent 100%)',
                      maskImage:
                        'radial-gradient(circle, transparent 52%, rgba(0,0,0,0.95) 68%, rgba(0,0,0,0.6) 86%, transparent 100%)',
                      filter: 'blur(2px) saturate(1.8)',
                    }}
                  />
                </React.Fragment>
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

            if (vfx.kind === 'unlimited_void') {
              // All Unlimited Void effects live strictly below chess pieces in UnlimitedVoidDomainLayer (z-10)
              return null;
            }

            if (vfx.kind === 'malevolent_shrine') {
              return (
                <MalevolentShrineActivation
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  flipped={flipped}
                />
              );
            }

            if (vfx.kind === 'malevolent_shrine_slash') {
              return (
                <MalevolentShrineTurnSlashVfx
                  key={vfx.id}
                  vfx={vfx}
                  flipped={flipped}
                />
              );
            }

            if (vfx.kind === 'serious_punch') {
              return (
                <SeriousPunchVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  flipped={flipped}
                />
              );
            }

            if (vfx.kind === 'table_flip') {
              return (
                <SeriousTableFlipVfx
                  key={vfx.id}
                  vfx={vfx}
                  flipped={flipped}
                  lightColor={skin.light}
                  darkColor={skin.dark}
                />
              );
            }

            if (vfx.kind === 'saitama_normal_punch') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return (
                <SaitamaNormalPunchVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  target={target}
                />
              );
            }

            if (vfx.kind === 'saitama_dash') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return (
                <SaitamaSonicDashVfx
                  key={vfx.id}
                  origin={origin}
                  target={target}
                />
              );
            }

            if (vfx.kind === 'gojo_move') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <GojoMoveVfx key={vfx.id} origin={origin} target={target} />;
            }

            if (vfx.kind === 'gojo_capture') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <GojoCaptureVfx key={vfx.id} origin={origin} target={target} />;
            }

            if (vfx.kind === 'sukuna_move') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <SukunaMoveVfx key={vfx.id} origin={origin} target={target} />;
            }

            if (vfx.kind === 'sukuna_capture') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <SukunaCaptureVfx key={vfx.id} target={target} />;
            }

            if (vfx.kind === 'dio_timeskip_move') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <DioTimeSkipMoveVfx key={vfx.id} origin={origin} target={target} />;
            }

            if (vfx.kind === 'dio_capture') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <DioCaptureVfx key={vfx.id} origin={origin} target={target} />;
            }

            if (vfx.kind === 'king_crimson_move') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <KingCrimsonMoveVfx key={vfx.id} origin={origin} target={target} />;
            }

            if (vfx.kind === 'king_crimson_capture') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return <KingCrimsonCaptureVfx key={vfx.id} origin={origin} target={target} />;
            }

            if (vfx.kind === 'time_erase') {
              return <KingCrimsonTimeEraseVfx key={vfx.id} origin={origin} />;
            }

            if (vfx.kind === 'crimson_chop') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.squares?.[0]?.row ?? vfx.originRow,
                vfx.targetCol ?? vfx.squares?.[0]?.col ?? vfx.originCol
              );
              return (
                <KingCrimsonChopVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  target={target}
                />
              );
            }

            if (vfx.kind === 'road_roller' && vfx.squares && vfx.squares.length > 0) {
              return (
                <RoadRollerVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  flipped={flipped}
                  pieceSkin={pieceSkin}
                />
              );
            }

            if (vfx.kind === 'star_finger') {
              return (
                <StarFingerVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  sqCenter={sqCenter}
                />
              );
            }

            if (vfx.kind === 'cleave') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.squares?.[0]?.row ?? vfx.originRow,
                vfx.targetCol ?? vfx.squares?.[0]?.col ?? vfx.originCol
              );
              return (
                <CleaveVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={origin}
                  target={target}
                  flipped={flipped}
                  pieceSkin={pieceSkin}
                />
              );
            }

            if (vfx.kind === 'levy_awakening') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return (
                <LevyAwakeningVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={{ x: (origin.x / 800) * 100, y: (origin.y / 800) * 100 }}
                  target={{ x: (target.x / 800) * 100, y: (target.y / 800) * 100 }}
                  pieceSkin={pieceSkin}
                />
              );
            }

            if (vfx.kind === 'laser_eye') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return (
                <LevyLaserEyeVfx
                  key={vfx.id}
                  vfx={vfx}
                  origin={{ x: (origin.x / 800) * 100, y: (origin.y / 800) * 100 }}
                  target={{ x: (target.x / 800) * 100, y: (target.y / 800) * 100 }}
                  pieceSkin={pieceSkin}
                />
              );
            }

            if (vfx.kind === 'levy_capture_explosion') {
              const target = sqCenter(
                vfx.targetRow ?? vfx.originRow,
                vfx.targetCol ?? vfx.originCol
              );
              return (
                <LevyCaptureExplosionVfx
                  key={vfx.id}
                  target={{ x: (target.x / 800) * 100, y: (target.y / 800) * 100 }}
                />
              );
            }

            if (vfx.kind === 'annihilation') {
              // Full-screen blinking blackout strobe is rendered at top level in App.tsx
              return null;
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
