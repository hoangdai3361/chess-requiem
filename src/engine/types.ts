export type Color = 'w' | 'b';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type PieceTier = 'standard' | 'buffed' | 'requiem' | 'anime';

export type AnimeHeroId =
  | 'gojo'
  | 'sukuna'
  | 'saitama'
  | 'dio'
  | 'jotaro'
  | 'king_crimson'
  | 'levy_gotham';

export type SkillId =
  | 'shield_bash'
  | 'warp_strike'
  | 'return_to_zero'
  | 'hollow_purple'
  | 'unlimited_void'
  | 'cleave'
  | 'malevolent_shrine'
  | 'serious_punch'
  | 'serious_table_flip'
  | 'za_warudo'
  | 'road_roller'
  | 'star_finger'
  | 'time_erase'
  | 'crimson_chop'
  | 'laser_eye'
  | 'annihilation';

export type GameModeId =
  | 'classic'
  | 'requiem_vs_standard'
  | 'buffed_opponent'
  | 'requiem_opponent'
  | 'nine_extra'
  | 'requiem_chaos'
  | 'gojo_vs_sukuna'
  | 'anime_squad'
  | 'king_crimson_lab'
  | 'jotaro_vs_dio'
  | 'levy_gotham_lab'
  | 'custom';

export type BoardSkinId =
  | 'green'
  | 'walnut'
  | 'icy_sea'
  | 'tournament'
  | 'newspaper'
  | 'marble'
  | 'midnight_neon'
  | 'purple_requiem';

export type PieceSkinId =
  | 'neo'
  | 'classic'
  | 'alpha'
  | 'wood'
  | 'glass'
  | 'pixel';

export interface Piece {
  id: string;
  color: Color;
  type: PieceType;
  tier: PieceTier;
  heroId?: AnimeHeroId;
  row: number; // 0 = rank 8, 7 = rank 1
  col: number; // 0 = file a, 7 = file h
  hasMoved: boolean;
  cooldowns: Partial<Record<SkillId | 'knight_hop' | 'king_dash', number>>;
  usedOnce: Partial<Record<SkillId, boolean>>;
  infinityBrokenTurns?: number;
  stunnedTurns?: number;
  awakened?: boolean; // Levy Gotham Phase 2 state (true = Awakened / Creepy)
}

export interface ActiveZone {
  id: string;
  type: 'unlimited_void' | 'malevolent_shrine';
  owner: Color;
  sourcePieceId: string;
  centerRow: number;
  centerCol: number;
  radius: number; // Chebyshev radius (2 => 5x5; 8 => full board)
  remainingEnemyTurns: number;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface GameState {
  pieces: Piece[];
  turn: Color;
  castling: CastlingRights;
  enPassantTarget: { row: number; col: number } | null;
  halfmoveClock: number;
  fullmoveNumber: number;
  activeZones: ActiveZone[];
  extraTurnsRemaining: number; // Used by DIO's ZA WARUDO!, Gojo's Unlimited Void, and King Crimson's Time Erase
  timeStopOwner: Color | null;
  timeStopSource?: 'za_warudo' | 'unlimited_void' | 'time_erase' | null;
  positionCounts: Record<string, number>;
  status:
    | 'playing'
    | 'checkmate'
    | 'stalemate'
    | 'draw_repetition'
    | 'draw_fifty'
    | 'draw_agreement'
    | 'resigned'
    | 'timeout'
    | 'king_captured'
    | 'levy_annihilation';
  winner: Color | 'draw' | null;
  inCheck: Color | null;
  lastMove?: {
    fromRow: number;
    fromCol: number;
    toRow: number;
    toCol: number;
    skillId?: SkillId;
  };
}

export interface ChessMove {
  pieceId: string;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  promotion?: PieceType;
  isCastle?: 'kingside' | 'queenside';
  isEnPassant?: boolean;
  isKnightHop?: boolean; // Buffed Queen knight hop
  isKingDash?: boolean; // Buffed King 2-square dash
  skillId?: SkillId;
  skillDirection?: { dr: number; dc: number }; // For Hollow Purple / Serious Punch
  targetPieceId?: string; // For Warp Strike / Cleave / Shield Bash
  isPassTurn?: boolean; // When stunned by Unlimited Void and King cannot move safely or player passes
}

export interface SkillDefinition {
  id: SkillId;
  name: string;
  shortName: string;
  cooldown: number;
  oncePerGame?: boolean;
  targeting:
    | 'instant'
    | 'direction_8'
    | 'direction_4'
    | 'enemy_within_2'
    | 'area_3x3'
    | 'area_2x2'
    | 'friendly_non_king'
    | 'adjacent_enemy_push'
    | 'any_square';
  description: string;
  accentColor: string;
}

export interface HistorySnapshot {
  ply: number;
  san: string;
  uci?: string;
  mover: Color;
  move: ChessMove;
  stateBefore: GameState;
  stateAfter: GameState;
  capturedPieces: Piece[];
  evalCpBefore?: number;
  evalCpAfter?: number;
}

export interface EvalScore {
  type: 'cp' | 'mate';
  value: number; // Always from White's perspective (+ = White better, - = Black better)
  depth: number;
  bestMoveUci?: string;
  source: 'stockfish19' | 'stockfish19_hybrid' | 'variant_ai';
}

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

export interface SquareArrowCoords {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
}

export interface AnalyzedMove {
  ply: number;
  moveNumber: number;
  mover: Color;
  san: string;
  uci?: string;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  evalBefore: EvalScore;
  evalAfter: EvalScore;
  evalBeforeLabel: string;
  evalAfterLabel: string;
  evalDeltaLabel: string;
  bestMoveUci?: string;
  bestMoveSan?: string;
  bestMoveCoords?: SquareArrowCoords;
  threatArrow?: SquareArrowCoords & { targetName?: string };
  cpLoss: number;
  classification: MoveClassification;
  isKeyMoment: boolean;
  isVariantSpecial: boolean;
  variantTag?: string;
  coachHeadline: string;
  coachExplanation: string;
  coachTip?: string;
}

export interface GameReviewReport {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteEstimatedElo: number;
  blackEstimatedElo: number;
  whiteCounts: Record<MoveClassification, number>;
  blackCounts: Record<MoveClassification, number>;
  moves: AnalyzedMove[];
}

export interface VfxOverlay {
  id: string;
  kind:
    | 'hollow_purple'
    | 'unlimited_void'
    | 'malevolent_shrine'
    | 'malevolent_shrine_slash'
    | 'cleave'
    | 'serious_punch'
    | 'table_flip'
    | 'saitama_normal_punch'
    | 'saitama_dash'
    | 'gojo_move'
    | 'gojo_capture'
    | 'sukuna_move'
    | 'sukuna_capture'
    | 'dio_timeskip_move'
    | 'dio_capture'
    | 'za_warudo'
    | 'road_roller'
    | 'star_finger'
    | 'king_crimson_move'
    | 'king_crimson_capture'
    | 'time_erase'
    | 'crimson_chop'
    | 'levy_awakening'
    | 'laser_eye'
    | 'levy_capture_explosion'
    | 'annihilation'
    | 'return_to_zero'
    | 'shockwave'
    | 'shield_bash'
    | 'warp_strike'
    | 'capture_burst';
  originRow: number;
  originCol: number;
  targetRow?: number;
  targetCol?: number;
  direction?: { dr: number; dc: number };
  squares?: Array<{ row: number; col: number }>;
  pieceId?: string;
  pieceColor?: Color;
  targetPiece?: Piece;
  label?: string;
}

export interface BoardAnnotationArrow {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  color: string;
}

export interface CustomPreset {
  id: string;
  name: string;
  createdAt: number;
  turn: Color;
  pieces: Array<{
    color: Color;
    type: PieceType;
    tier: PieceTier;
    heroId?: AnimeHeroId;
    row: number;
    col: number;
  }>;
}

export interface NineExtraConfig {
  recipient: Color; // 'b' = opponent gets 9 extra, 'w' = player gets 9 extra
  pieceTypes: PieceType[]; // 9 pieces deployed on ranks 6-5 (or 3-4 for White)
}

export interface MatchSettings {
  mode: GameModeId;
  playerColor: Color;
  elo: number;
  timeControlSeconds: number; // 0 = unlimited, 180 = 3min, 300 = 5min, 600 = 10min
  incrementSeconds: number;
  vsHuman: boolean;
  flipSides: boolean;
  nineExtra: NineExtraConfig;
}
