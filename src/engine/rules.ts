import {
  ActiveZone,
  AnimeHeroId,
  ChessMove,
  Color,
  CustomPreset,
  GameModeId,
  GameState,
  HistorySnapshot,
  NineExtraConfig,
  Piece,
  PieceTier,
  PieceType,
  SkillDefinition,
  SkillId,
} from './types';

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export const DEFAULT_NINE_EXTRA: PieceType[] = ['q', 'r', 'r', 'b', 'b', 'n', 'n', 'p', 'p'];

export const SKILL_DEFINITIONS: Record<SkillId, SkillDefinition> = {
  shield_bash: {
    id: 'shield_bash',
    name: 'Shield Bash',
    shortName: 'Shield Bash',
    cooldown: 0,
    targeting: 'adjacent_enemy_push',
    description: 'Push an adjacent enemy non-King piece 1 square backward if the tile behind it is empty.',
    accentColor: '#38bdf8',
  },
  warp_strike: {
    id: 'warp_strike',
    name: 'Warp Strike',
    shortName: 'Warp Swap',
    cooldown: 4,
    targeting: 'friendly_non_king',
    description: 'Swap places with any friendly non-King piece on the board.',
    accentColor: '#c084fc',
  },
  return_to_zero: {
    id: 'return_to_zero',
    name: 'Return to Zero',
    shortName: 'Return to Zero',
    cooldown: 99,
    oncePerGame: true,
    targeting: 'instant',
    description: 'Once per match: Rewind the last full turn, undoing the opponent move and restoring captured pieces.',
    accentColor: '#f59e0b',
  },
  hollow_purple: {
    id: 'hollow_purple',
    name: 'Hollow Purple',
    shortName: 'Hollow Purple',
    cooldown: 4,
    targeting: 'direction_8',
    description: 'Fire a violet beam along any orthogonal or diagonal ray, vaporizing all enemy non-King pieces in its path.',
    accentColor: '#a855f7',
  },
  unlimited_void: {
    id: 'unlimited_void',
    name: 'Domain Expansion: Unlimited Void',
    shortName: 'Unlimited Void',
    cooldown: 7,
    oncePerGame: true,
    targeting: 'instant',
    description: 'Once per match: Stun enemy pieces for 3 consecutive turns like Time Stop. Gojo and allies cannot take Rooks, Queens, or Kings during the domain.',
    accentColor: '#6366f1',
  },
  cleave: {
    id: 'cleave',
    name: 'Cleave',
    shortName: 'Cleave',
    cooldown: 3,
    targeting: 'enemy_within_2',
    description: 'Slice and destroy any enemy non-King piece within 2 squares without moving Sukuna. Bypasses Infinity.',
    accentColor: '#ef4444',
  },
  malevolent_shrine: {
    id: 'malevolent_shrine',
    name: 'Domain Expansion: Malevolent Shrine',
    shortName: 'Malevolent Shrine',
    cooldown: 7,
    targeting: 'instant',
    description: 'Manifest a 5x5 crimson shrine for 3 moves. Slashes enemy non-King pieces inside and shatters Infinity (on its 3rd move, cannot kill Rooks, Queens, Bishops, or Knights).',
    accentColor: '#dc2626',
  },
  serious_punch: {
    id: 'serious_punch',
    name: 'Serious Punch',
    shortName: 'Serious Punch',
    cooldown: 4,
    targeting: 'direction_4',
    description: '3x4 shockwave cone: obliterates all enemy non-King pieces caught inside the blast radius.',
    accentColor: '#facc15',
  },
  serious_table_flip: {
    id: 'serious_table_flip',
    name: 'Serious Table Flip',
    shortName: 'Table Flip',
    cooldown: 6,
    targeting: 'area_3x3',
    description: 'Clears active Domains in a 3x3 region and scrambles enemy non-King pieces inside to random back-half tiles.',
    accentColor: '#fb923c',
  },
  za_warudo: {
    id: 'za_warudo',
    name: 'ZA WARUDO! (Time Stop)',
    shortName: 'ZA WARUDO!',
    cooldown: 5,
    targeting: 'instant',
    description: 'Freeze time and immediately take 2 consecutive turns in a row while the opponent cannot act.',
    accentColor: '#eab308',
  },
  road_roller: {
    id: 'road_roller',
    name: 'Road Roller Da!',
    shortName: 'Road Roller',
    cooldown: 5,
    targeting: 'area_2x2',
    description: 'Fly skyward, slam a Road Roller onto a 2x2 area within 4 squares to crush all enemy non-King pieces, then return to your square.',
    accentColor: '#f59e0b',
  },
  star_finger: {
    id: 'star_finger',
    name: 'Star Finger',
    shortName: 'Star Finger',
    cooldown: 4,
    targeting: 'direction_8',
    description: 'Extend Star Platinum’s fingers in a 3-square straight lance (any direction) to impale all enemy non-King pieces in its path (bypasses Infinity).',
    accentColor: '#a855f7',
  },
  time_erase: {
    id: 'time_erase',
    name: 'Diavolo: Time Erase',
    shortName: 'Time Erase',
    cooldown: 5,
    targeting: 'instant',
    description: 'Shatter the entire chessboard and dissolve it into a moving crimson void for 2 consecutive turns while phasing through blockers. Enemy Kings cannot be captured during Erased Time.',
    accentColor: '#e11d48',
  },
  crimson_chop: {
    id: 'crimson_chop',
    name: 'Crimson Chop',
    shortName: 'Crimson Chop',
    cooldown: 3,
    targeting: 'enemy_within_2',
    description: 'Time-skip onto any enemy non-King piece within 2 squares to obliterate it (bypasses Infinity) and reduce Time Erase cooldown by 1 turn.',
    accentColor: '#fb7185',
  },
  laser_eye: {
    id: 'laser_eye',
    name: 'Laser Eye',
    shortName: 'Laser Eye',
    cooldown: 0,
    targeting: 'any_square',
    description: 'Fire twin crimson lasers at any square on the board to vaporize any non-King enemy piece on it (0 cooldown; counts as your move).',
    accentColor: '#ef4444',
  },
  annihilation: {
    id: 'annihilation',
    name: 'Annihilation',
    shortName: 'Annihilation',
    cooldown: 0,
    targeting: 'instant',
    description: '',
    accentColor: '#991b1b',
  },
};

export const PIECE_MATERIAL_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

let nextIdCounter = 1;

export function makePieceId(prefix: string): string {
  nextIdCounter += 1;
  return `${prefix}_${nextIdCounter}`;
}

export function oppositeColor(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function chebyshevDist(r1: number, c1: number, r2: number, c2: number): number {
  return Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2));
}

export function squareToAlgebraic(row: number, col: number): string {
  return `${FILES[col]}${RANKS[row]}`;
}

export function algebraicToSquare(sq: string): { row: number; col: number } | null {
  if (sq.length < 2) return null;
  const col = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const row = RANKS.indexOf(sq[1] as (typeof RANKS)[number]);
  if (col < 0 || row < 0) return null;
  return { row, col };
}

export function cloneState(state: GameState): GameState {
  return {
    pieces: state.pieces.map((p) => ({
      ...p,
      cooldowns: { ...p.cooldowns },
      usedOnce: { ...p.usedOnce },
    })),
    turn: state.turn,
    castling: { ...state.castling },
    enPassantTarget: state.enPassantTarget ? { ...state.enPassantTarget } : null,
    halfmoveClock: state.halfmoveClock,
    fullmoveNumber: state.fullmoveNumber,
    activeZones: state.activeZones.map((z) => ({ ...z })),
    extraTurnsRemaining: state.extraTurnsRemaining,
    timeStopOwner: state.timeStopOwner,
    timeStopSource: state.timeStopSource ?? null,
    positionCounts: { ...state.positionCounts },
    status: state.status,
    winner: state.winner,
    inCheck: state.inCheck,
    lastMove: state.lastMove ? { ...state.lastMove } : undefined,
  };
}

export function getPieceAt(pieces: Piece[], row: number, col: number): Piece | undefined {
  return pieces.find((p) => p.row === row && p.col === col);
}

export function getPieceById(pieces: Piece[], id: string): Piece | undefined {
  return pieces.find((p) => p.id === id);
}

export function getKing(pieces: Piece[], color: Color): Piece | undefined {
  return pieces.find((p) => p.color === color && p.type === 'k');
}

export function isSaitama(piece: Piece | undefined): boolean {
  return Boolean(piece && piece.tier === 'anime' && piece.heroId === 'saitama');
}

export function isGojoWithInfinity(piece: Piece | undefined, state: GameState): boolean {
  if (!piece || piece.tier !== 'anime' || piece.heroId !== 'gojo') return false;
  if ((piece.infinityBrokenTurns ?? 0) > 0) return false;
  // Malevolent Shrine shatters Gojo's Infinity while active
  const insideEnemyShrine = state.activeZones.some(
    (z) =>
      z.type === 'malevolent_shrine' &&
      z.owner !== piece.color &&
      chebyshevDist(piece.row, piece.col, z.centerRow, z.centerCol) <= z.radius
  );
  if (insideEnemyShrine) return false;
  return true;
}

export function isProtectedByUnlimitedVoid(
  target: Piece,
  attackerColor: Color,
  state: GameState
): boolean {
  return Boolean(
    state.extraTurnsRemaining > 0 &&
      state.timeStopSource === 'unlimited_void' &&
      state.timeStopOwner === attackerColor &&
      (target.type === 'r' || target.type === 'q' || target.type === 'k')
  );
}

export function isKingCrimsonWithEpitaph(piece: Piece | undefined): boolean {
  if (!piece || piece.tier !== 'anime' || piece.heroId !== 'king_crimson') return false;
  return (piece.cooldowns.time_erase ?? 0) === 0;
}

export function isProtectedByTimeStop(
  target: Piece,
  attackerColor: Color,
  state: GameState
): boolean {
  return Boolean(
    state.extraTurnsRemaining > 0 &&
      (state.timeStopSource === 'za_warudo' || state.timeStopSource === 'time_erase') &&
      state.timeStopOwner === attackerColor &&
      target.type === 'k'
  );
}

export interface BlockedCaptureRejection {
  attackerId: string;
  targetId: string;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  title: string;
  reason: string;
  heroId?: AnimeHeroId;
}

export function getCaptureBlockReason(
  attacker: Piece,
  target: Piece,
  state: GameState
): { title: string; reason: string; heroId?: AnimeHeroId } | null {
  if (attacker.color === target.color) return null;

  if (isProtectedByTimeStop(target, attacker.color, state)) {
    const isTimeErase = state.timeStopSource === 'time_erase';
    return {
      title: isTimeErase ? 'Time Erase · Diavolo' : 'Time Stop · ZA WARUDO!',
      reason: isTimeErase
        ? 'During Erased Time, the enemy King cannot be captured.'
        : 'During Time Stop, the enemy King cannot be captured.',
      heroId: isTimeErase ? 'king_crimson' : 'dio',
    };
  }

  if (isProtectedByUnlimitedVoid(target, attacker.color, state)) {
    return {
      title: 'Domain Expansion · Unlimited Void',
      reason: 'During Unlimited Void, enemy Rooks, Queens, and Kings cannot be captured.',
      heroId: 'gojo',
    };
  }

  // Gojo passive: Limitless (Infinity)
  if (isGojoWithInfinity(target, state)) {
    const dist = chebyshevDist(attacker.row, attacker.col, target.row, target.col);
    if (dist > 1) {
      return {
        title: 'Limitless · Infinity',
        reason: 'Due to Infinity, this piece cannot be taken from more than 1 square away.',
        heroId: 'gojo',
      };
    }
  }

  // King Crimson passive: Epitaph (Foresight)
  if (isKingCrimsonWithEpitaph(target)) {
    const dist = chebyshevDist(attacker.row, attacker.col, target.row, target.col);
    if (dist >= 2 && attacker.type !== 'k' && attacker.tier !== 'anime') {
      return {
        title: 'Epitaph · Foresight',
        reason:
          'Diavolo foresaw this ranged strike while Time Erase is ready. Attack from 1 square away, use an Anime hero, or bait Time Erase first.',
        heroId: 'king_crimson',
      };
    }
  }

  // Saitama passive: One Punch / Unbothered — can only be captured by direct King/Queen/Anime melee capture
  if (isSaitama(target)) {
    const isHeavyAttacker =
      attacker.type === 'k' || attacker.type === 'q' || attacker.tier === 'anime';
    if (!isHeavyAttacker) {
      return {
        title: 'One Punch · Immovable Hero',
        reason: 'This piece can only be taken using the King/Queen.',
        heroId: 'saitama',
      };
    }
  }

  return null;
}

export function canPieceBeCapturedBy(
  attacker: Piece,
  target: Piece,
  state: GameState
): boolean {
  if (attacker.color === target.color) return false;
  return getCaptureBlockReason(attacker, target, state) === null;
}

export function getPieceSkills(piece: Piece): SkillDefinition[] {
  const skills: SkillDefinition[] = [];
  if (piece.tier === 'buffed' && piece.type === 'r') {
    skills.push(SKILL_DEFINITIONS.shield_bash);
  }
  if (piece.tier === 'requiem' && piece.type === 'q') {
    skills.push(SKILL_DEFINITIONS.warp_strike);
  }
  if (piece.tier === 'requiem' && piece.type === 'k') {
    skills.push(SKILL_DEFINITIONS.return_to_zero);
  }
  if (piece.tier === 'anime') {
    switch (piece.heroId) {
      case 'gojo':
        skills.push(SKILL_DEFINITIONS.hollow_purple, SKILL_DEFINITIONS.unlimited_void);
        break;
      case 'sukuna':
        skills.push(SKILL_DEFINITIONS.cleave, SKILL_DEFINITIONS.malevolent_shrine);
        break;
      case 'saitama':
        skills.push(SKILL_DEFINITIONS.serious_punch, SKILL_DEFINITIONS.serious_table_flip);
        break;
      case 'dio':
        skills.push(SKILL_DEFINITIONS.za_warudo, SKILL_DEFINITIONS.road_roller);
        break;
      case 'jotaro':
        skills.push(SKILL_DEFINITIONS.za_warudo, SKILL_DEFINITIONS.star_finger);
        break;
      case 'king_crimson':
        skills.push(SKILL_DEFINITIONS.time_erase, SKILL_DEFINITIONS.crimson_chop);
        break;
      case 'levy_gotham':
        if (piece.awakened) {
          skills.push(SKILL_DEFINITIONS.laser_eye, SKILL_DEFINITIONS.annihilation);
        }
        break;
    }
  }
  return skills;
}

export interface SkillRuleOptions {
  requireMovedForAnimeSkills?: boolean;
  blindToLevyTrap?: boolean;
}

export function isAnimeSkillLockedByMoveRequirement(
  piece: Piece,
  options?: SkillRuleOptions
): boolean {
  if (piece.heroId === 'levy_gotham' && piece.awakened) return false;
  return Boolean(options?.requireMovedForAnimeSkills && piece.tier === 'anime' && !piece.hasMoved);
}

export function isSkillAvailable(
  piece: Piece,
  skillId: SkillId,
  state: GameState,
  canRewind = false,
  options?: SkillRuleOptions
): boolean {
  if (piece.color !== state.turn) return false;
  if ((piece.stunnedTurns ?? 0) > 0 && !isSaitama(piece)) return false;
  if (isAnimeSkillLockedByMoveRequirement(piece, options)) return false;
  const def = SKILL_DEFINITIONS[skillId];
  if (!def) return false;
  if (def.oncePerGame && piece.usedOnce[skillId]) return false;
  if ((piece.cooldowns[skillId] ?? 0) > 0) return false;

  if (skillId === 'return_to_zero') {
    return canRewind;
  }
  if (skillId === 'shield_bash') {
    return getShieldBashTargets(state, piece).length > 0;
  }
  if (skillId === 'warp_strike') {
    return state.pieces.some(
      (p) => p.color === piece.color && p.id !== piece.id && p.type !== 'k'
    );
  }
  if (skillId === 'cleave') {
    return getCleaveTargets(state, piece).length > 0;
  }
  if (skillId === 'crimson_chop') {
    return getCrimsonChopTargets(state, piece).length > 0;
  }
  if (skillId === 'unlimited_void' || skillId === 'za_warudo' || skillId === 'time_erase') {
    return state.extraTurnsRemaining === 0;
  }
  return true;
}

export function getShieldBashTargets(
  state: GameState,
  rook: Piece
): Array<{ target: Piece; pushRow: number; pushCol: number }> {
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const results: Array<{ target: Piece; pushRow: number; pushCol: number }> = [];
  for (const [dr, dc] of dirs) {
    const tr = rook.row + dr;
    const tc = rook.col + dc;
    const pr = tr + dr;
    const pc = tc + dc;
    if (!inBounds(tr, tc) || !inBounds(pr, pc)) continue;
    const target = getPieceAt(state.pieces, tr, tc);
    if (!target || target.color === rook.color || target.type === 'k' || isSaitama(target)) continue;
    if (!getPieceAt(state.pieces, pr, pc)) {
      results.push({ target, pushRow: pr, pushCol: pc });
    }
  }
  return results;
}

export function getCleaveTargets(state: GameState, sukuna: Piece): Piece[] {
  return state.pieces.filter(
    (p) =>
      p.color !== sukuna.color &&
      p.type !== 'k' &&
      !isSaitama(p) &&
      !isProtectedByUnlimitedVoid(p, sukuna.color, state) &&
      chebyshevDist(sukuna.row, sukuna.col, p.row, p.col) <= 2
  );
}

export function getCrimsonChopTargets(state: GameState, kingCrimson: Piece): Piece[] {
  return state.pieces.filter(
    (p) =>
      p.color !== kingCrimson.color &&
      p.type !== 'k' &&
      !isSaitama(p) &&
      !isProtectedByUnlimitedVoid(p, kingCrimson.color, state) &&
      chebyshevDist(kingCrimson.row, kingCrimson.col, p.row, p.col) <= 2
  );
}

export function getHollowPurpleRay(
  originRow: number,
  originCol: number,
  dr: number,
  dc: number
): Array<{ row: number; col: number }> {
  const squares: Array<{ row: number; col: number }> = [];
  let r = originRow + dr;
  let c = originCol + dc;
  while (inBounds(r, c)) {
    squares.push({ row: r, col: c });
    r += dr;
    c += dc;
  }
  return squares;
}

export function getStarFingerRay(
  originRow: number,
  originCol: number,
  dr: number,
  dc: number
): Array<{ row: number; col: number }> {
  const squares: Array<{ row: number; col: number }> = [];
  for (let step = 1; step <= 3; step++) {
    const r = originRow + dr * step;
    const c = originCol + dc * step;
    if (!inBounds(r, c)) break;
    squares.push({ row: r, col: c });
  }
  return squares;
}

export function getSeriousPunchCone(
  originRow: number,
  originCol: number,
  dr: number,
  dc: number
): Array<{ row: number; col: number }> {
  // 3 tiles wide, 4 tiles long starting 1 square ahead in cardinal direction (dr, dc)
  const perpR = dc !== 0 ? 1 : 0;
  const perpC = dr !== 0 ? 1 : 0;
  const squares: Array<{ row: number; col: number }> = [];
  for (let dist = 1; dist <= 4; dist++) {
    for (let offset = -1; offset <= 1; offset++) {
      const r = originRow + dr * dist + perpR * offset;
      const c = originCol + dc * dist + perpC * offset;
      if (inBounds(r, c)) {
        squares.push({ row: r, col: c });
      }
    }
  }
  return squares;
}

export function getAreaSquares(
  centerRow: number,
  centerCol: number,
  size: 2 | 3
): Array<{ row: number; col: number }> {
  const squares: Array<{ row: number; col: number }> = [];
  if (size === 3) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = centerRow + dr;
        const c = centerCol + dc;
        if (inBounds(r, c)) squares.push({ row: r, col: c });
      }
    }
  } else {
    // 2x2 top-left anchored, clamped inside board
    const topR = Math.min(Math.max(centerRow, 0), 6);
    const leftC = Math.min(Math.max(centerCol, 0), 6);
    for (let dr = 0; dr <= 1; dr++) {
      for (let dc = 0; dc <= 1; dc++) {
        squares.push({ row: topR + dr, col: leftC + dc });
      }
    }
  }
  return squares;
}

export function isValidRoadRollerAnchor(dio: Piece, row: number, col: number): boolean {
  const topR = Math.min(Math.max(row, 0), 6);
  const leftC = Math.min(Math.max(col, 0), 6);
  // Any corner of the 2x2 is within 4 squares of DIO
  const cells = getAreaSquares(topR, leftC, 2);
  return cells.some((sq) => chebyshevDist(dio.row, dio.col, sq.row, sq.col) <= 4);
}

export function getPromotionRank(piece: Piece): number {
  if (piece.tier === 'buffed') {
    return piece.color === 'w' ? 1 : 6; // 1 rank earlier (rank 7 for White, rank 2 for Black)
  }
  return piece.color === 'w' ? 0 : 7;
}

function generateSlidingMoves(
  state: GameState,
  piece: Piece,
  directions: Array<[number, number]>,
  maxSteps: number,
  phaseThroughFriendly: boolean,
  phaseThroughAny: boolean,
  siegeThroughPawn: boolean,
  ignoreCaptureImmunity = false
): ChessMove[] {
  const moves: ChessMove[] = [];
  for (const [dr, dc] of directions) {
    let passedBlockers = 0;
    for (let step = 1; step <= maxSteps; step++) {
      const nr = piece.row + dr * step;
      const nc = piece.col + dc * step;
      if (!inBounds(nr, nc)) break;
      const occupant = getPieceAt(state.pieces, nr, nc);
      if (!occupant) {
        moves.push({
          pieceId: piece.id,
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: nr,
          toCol: nc,
        });
        continue;
      }

      if (occupant.color === piece.color) {
        if ((phaseThroughFriendly || phaseThroughAny) && passedBlockers < 1) {
          passedBlockers += 1;
          continue;
        }
        if (siegeThroughPawn && occupant.type === 'p' && passedBlockers < 1) {
          passedBlockers += 1;
          continue;
        }
        break;
      } else {
        // Enemy occupant
        if (ignoreCaptureImmunity || canPieceBeCapturedBy(piece, occupant, state)) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: nr,
            toCol: nc,
          });
        }
        if (phaseThroughAny && passedBlockers < 1) {
          passedBlockers += 1;
          continue;
        }
        if (siegeThroughPawn && occupant.type === 'p' && passedBlockers < 1) {
          passedBlockers += 1;
          continue;
        }
        break;
      }
    }
  }
  return moves;
}

function generateKnightMoves(
  state: GameState,
  piece: Piece,
  isKnightHop = false,
  ignoreCaptureImmunity = false
): ChessMove[] {
  const offsets: Array<[number, number]> = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  const moves: ChessMove[] = [];
  for (const [dr, dc] of offsets) {
    const nr = piece.row + dr;
    const nc = piece.col + dc;
    if (!inBounds(nr, nc)) continue;
    const occupant = getPieceAt(state.pieces, nr, nc);
    if (!occupant) {
      moves.push({
        pieceId: piece.id,
        fromRow: piece.row,
        fromCol: piece.col,
        toRow: nr,
        toCol: nc,
        isKnightHop: isKnightHop || undefined,
      });
    } else if (
      occupant.color !== piece.color &&
      (ignoreCaptureImmunity || canPieceBeCapturedBy(piece, occupant, state))
    ) {
      moves.push({
        pieceId: piece.id,
        fromRow: piece.row,
        fromCol: piece.col,
        toRow: nr,
        toCol: nc,
        isKnightHop: isKnightHop || undefined,
      });
    }
  }
  return moves;
}

export function generatePseudoLegalMovesForPiece(
  state: GameState,
  piece: Piece,
  includeCastling = true,
  ignoreCaptureImmunity = false
): ChessMove[] {
  // Stunned by Unlimited Void (non-King, non-Saitama)
  if ((piece.stunnedTurns ?? 0) > 0 && piece.type !== 'k' && !isSaitama(piece)) {
    return [];
  }

  const moves: ChessMove[] = [];
  const ortho: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const diag: Array<[number, number]> = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  const all8 = [...ortho, ...diag];

  // Anime Hero movement overrides
  if (piece.tier === 'anime') {
    switch (piece.heroId) {
      case 'gojo':
        // Queen up to 3 squares + Knight hops
        moves.push(
          ...generateSlidingMoves(state, piece, all8, 3, false, false, false, ignoreCaptureImmunity)
        );
        moves.push(...generateKnightMoves(state, piece, false, ignoreCaptureImmunity));
        return moves;
      case 'sukuna':
        // Rook + King (1 square any) + 2-square diagonal strikes
        moves.push(
          ...generateSlidingMoves(state, piece, ortho, 7, false, false, false, ignoreCaptureImmunity)
        );
        moves.push(
          ...generateSlidingMoves(state, piece, diag, 2, false, false, false, ignoreCaptureImmunity)
        );
        return moves;
      case 'saitama':
        // Moves up to 2 squares in any direction
        moves.push(
          ...generateSlidingMoves(state, piece, all8, 2, false, false, false, ignoreCaptureImmunity)
        );
        return moves;
      case 'dio':
      case 'jotaro':
        // Bishop + Knight
        moves.push(
          ...generateSlidingMoves(state, piece, diag, 7, false, false, false, ignoreCaptureImmunity)
        );
        moves.push(...generateKnightMoves(state, piece, false, ignoreCaptureImmunity));
        return moves;
      case 'king_crimson': {
        // 2-tile Queen + Knight ambush leaps (phases through 1 blocker while Time Erase is active)
        const isInTimeErase =
          state.extraTurnsRemaining > 0 &&
          state.timeStopOwner === piece.color &&
          state.timeStopSource === 'time_erase';
        moves.push(
          ...generateSlidingMoves(
            state,
            piece,
            all8,
            2,
            false,
            isInTimeErase,
            false,
            ignoreCaptureImmunity
          )
        );
        moves.push(...generateKnightMoves(state, piece, false, ignoreCaptureImmunity));
        return moves;
      }
      case 'levy_gotham': {
        if (piece.awakened) {
          // Phase 2: Unrestricted teleport to ANY empty square OR capture ANY enemy piece on the board
          for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
              if (r === piece.row && c === piece.col) continue;
              const occ = getPieceAt(state.pieces, r, c);
              if (!occ || occ.color !== piece.color) {
                moves.push({
                  pieceId: piece.id,
                  fromRow: piece.row,
                  fromCol: piece.col,
                  toRow: r,
                  toCol: c,
                });
              }
            }
          }
          return moves;
        }
        // Phase 1: Behaves identically to a standard Pawn (fall through to case 'p')
        break;
      }
    }
  }

  switch (piece.type) {
    case 'p': {
      const dir = piece.color === 'w' ? -1 : 1;
      const startRow = piece.color === 'w' ? 6 : 1;
      const promoRank = getPromotionRank(piece);

      const pushPawnMove = (toRow: number, toCol: number, isEnPassant = false) => {
        if (toRow === promoRank || toRow === 0 || toRow === 7) {
          for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow,
              toCol,
              promotion: promo,
              isEnPassant: isEnPassant || undefined,
            });
          }
        } else {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow,
            toCol,
            isEnPassant: isEnPassant || undefined,
          });
        }
      };

      // 1 square forward
      const r1 = piece.row + dir;
      if (inBounds(r1, piece.col) && !getPieceAt(state.pieces, r1, piece.col)) {
        pushPawnMove(r1, piece.col);

        // 2 squares forward
        const canDoubleStep =
          piece.tier === 'buffed' ||
          piece.tier === 'requiem' ||
          piece.row === startRow;
        const r2 = piece.row + dir * 2;
        if (canDoubleStep && inBounds(r2, piece.col) && !getPieceAt(state.pieces, r2, piece.col)) {
          pushPawnMove(r2, piece.col);
        }
      }

      // Diagonal forward (capture, en passant, or non-capture for Requiem Pawn)
      for (const dc of [-1, 1]) {
        const nr = piece.row + dir;
        const nc = piece.col + dc;
        if (!inBounds(nr, nc)) continue;
        const target = getPieceAt(state.pieces, nr, nc);
        if (
          target &&
          target.color !== piece.color &&
          (ignoreCaptureImmunity || canPieceBeCapturedBy(piece, target, state))
        ) {
          pushPawnMove(nr, nc);
        } else if (!target && piece.tier === 'requiem') {
          // Requiem Pawn: 1 diagonally forward even without capturing
          pushPawnMove(nr, nc);
        } else if (
          !target &&
          state.enPassantTarget &&
          state.enPassantTarget.row === nr &&
          state.enPassantTarget.col === nc
        ) {
          const epVictim = getPieceAt(state.pieces, piece.row, nc);
          if (epVictim && epVictim.color !== piece.color && epVictim.type === 'p') {
            pushPawnMove(nr, nc, true);
          }
        }
      }
      break;
    }

    case 'n': {
      moves.push(...generateKnightMoves(state, piece, false, ignoreCaptureImmunity));
      // Buffed Knight: can also step 1 square orthogonally (non-capturing)
      if (piece.tier === 'buffed') {
        for (const [dr, dc] of ortho) {
          const nr = piece.row + dr;
          const nc = piece.col + dc;
          if (inBounds(nr, nc) && !getPieceAt(state.pieces, nr, nc)) {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: nr,
              toCol: nc,
            });
          }
        }
      }
      break;
    }

    case 'b': {
      moves.push(
        ...generateSlidingMoves(
          state,
          piece,
          diag,
          7,
          piece.tier === 'buffed',
          piece.tier === 'requiem',
          false,
          ignoreCaptureImmunity
        )
      );
      break;
    }

    case 'r': {
      moves.push(
        ...generateSlidingMoves(
          state,
          piece,
          ortho,
          7,
          false,
          false,
          piece.tier === 'requiem',
          ignoreCaptureImmunity
        )
      );
      // Requiem Rook: can also move 1 square diagonally
      if (piece.tier === 'requiem') {
        moves.push(
          ...generateSlidingMoves(
            state,
            piece,
            diag,
            1,
            false,
            false,
            false,
            ignoreCaptureImmunity
          )
        );
      }
      break;
    }

    case 'q': {
      moves.push(
        ...generateSlidingMoves(state, piece, all8, 7, false, false, false, ignoreCaptureImmunity)
      );
      // Buffed Queen: knight move once every 3 turns
      if (piece.tier === 'buffed' && (piece.cooldowns.knight_hop ?? 0) === 0) {
        moves.push(...generateKnightMoves(state, piece, true, ignoreCaptureImmunity));
      }
      // Requiem Queen: permanent Queen + Knight movement
      if (piece.tier === 'requiem') {
        moves.push(...generateKnightMoves(state, piece, false, ignoreCaptureImmunity));
      }
      break;
    }

    case 'k': {
      moves.push(
        ...generateSlidingMoves(state, piece, all8, 1, false, false, false, ignoreCaptureImmunity)
      );

      // Buffed King: up to 2 squares orthogonally once every 4 turns (unblocked)
      if (piece.tier === 'buffed' && (piece.cooldowns.king_dash ?? 0) === 0) {
        for (const [dr, dc] of ortho) {
          const r1 = piece.row + dr;
          const c1 = piece.col + dc;
          const r2 = piece.row + dr * 2;
          const c2 = piece.col + dc * 2;
          if (!inBounds(r2, c2)) continue;
          if (getPieceAt(state.pieces, r1, c1)) continue; // cannot leap over pieces
          const target = getPieceAt(state.pieces, r2, c2);
          if (
            !target ||
            (target.color !== piece.color &&
              (ignoreCaptureImmunity || canPieceBeCapturedBy(piece, target, state)))
          ) {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: r2,
              toCol: c2,
              isKingDash: true,
            });
          }
        }
      }

      // Castling
      if (includeCastling && !piece.hasMoved) {
        const homeRow = piece.color === 'w' ? 7 : 0;
        if (piece.row === homeRow && piece.col === 4 && !isSquareAttacked(state, homeRow, 4, oppositeColor(piece.color))) {
          const canK = piece.color === 'w' ? state.castling.wK : state.castling.bK;
          const canQ = piece.color === 'w' ? state.castling.wQ : state.castling.bQ;

          if (canK) {
            const rook = getPieceAt(state.pieces, homeRow, 7);
            if (
              rook &&
              rook.color === piece.color &&
              rook.type === 'r' &&
              !rook.hasMoved &&
              !getPieceAt(state.pieces, homeRow, 5) &&
              !getPieceAt(state.pieces, homeRow, 6) &&
              !isSquareAttacked(state, homeRow, 5, oppositeColor(piece.color)) &&
              !isSquareAttacked(state, homeRow, 6, oppositeColor(piece.color))
            ) {
              moves.push({
                pieceId: piece.id,
                fromRow: homeRow,
                fromCol: 4,
                toRow: homeRow,
                toCol: 6,
                isCastle: 'kingside',
              });
            }
          }

          if (canQ) {
            const rook = getPieceAt(state.pieces, homeRow, 0);
            if (
              rook &&
              rook.color === piece.color &&
              rook.type === 'r' &&
              !rook.hasMoved &&
              !getPieceAt(state.pieces, homeRow, 1) &&
              !getPieceAt(state.pieces, homeRow, 2) &&
              !getPieceAt(state.pieces, homeRow, 3) &&
              !isSquareAttacked(state, homeRow, 3, oppositeColor(piece.color)) &&
              !isSquareAttacked(state, homeRow, 2, oppositeColor(piece.color))
            ) {
              moves.push({
                pieceId: piece.id,
                fromRow: homeRow,
                fromCol: 4,
                toRow: homeRow,
                toCol: 2,
                isCastle: 'queenside',
              });
            }
          }
        }
      }
      break;
    }
  }

  return moves;
}

export function getBlockedCapturesForPiece(
  state: GameState,
  piece: Piece
): BlockedCaptureRejection[] {
  if (state.status !== 'playing' || piece.color !== state.turn) return [];
  const rawMoves = generatePseudoLegalMovesForPiece(state, piece, false, true);
  const results: BlockedCaptureRejection[] = [];
  const seen = new Set<string>();

  for (const m of rawMoves) {
    const sqKey = `${m.toRow},${m.toCol}`;
    if (seen.has(sqKey)) continue;
    const target = getPieceAt(state.pieces, m.toRow, m.toCol);
    if (!target || target.color === piece.color) continue;
    const block = getCaptureBlockReason(piece, target, state);
    if (!block) continue;
    seen.add(sqKey);
    results.push({
      attackerId: piece.id,
      targetId: target.id,
      fromRow: piece.row,
      fromCol: piece.col,
      toRow: m.toRow,
      toCol: m.toCol,
      title: block.title,
      reason: block.reason,
      heroId: block.heroId,
    });
  }

  return results;
}

export function getBlockedCaptureAt(
  state: GameState,
  pieceId: string,
  toRow: number,
  toCol: number
): BlockedCaptureRejection | null {
  const piece = getPieceById(state.pieces, pieceId);
  if (!piece) return null;
  const all = getBlockedCapturesForPiece(state, piece);
  return all.find((b) => b.toRow === toRow && b.toCol === toCol) ?? null;
}

export function isSquareAttacked(
  state: GameState,
  row: number,
  col: number,
  byColor: Color
): boolean {
  for (const piece of state.pieces) {
    if (piece.color !== byColor) continue;
    // Phase 2 Awakened Levy Gotham moves to empty squares only (uses Laser Eye to eliminate pieces)
    if (piece.tier === 'anime' && piece.heroId === 'levy_gotham' && piece.awakened) {
      continue;
    }
    if (
      piece.type === 'p' &&
      (piece.tier !== 'anime' || (piece.heroId === 'levy_gotham' && !piece.awakened))
    ) {
      const dir = piece.color === 'w' ? -1 : 1;
      if (piece.row + dir === row && Math.abs(piece.col - col) === 1) {
        return true;
      }
      continue;
    }
    if (piece.type === 'k' && piece.tier === 'standard') {
      if (chebyshevDist(piece.row, piece.col, row, col) === 1) return true;
      continue;
    }
    const pseudo = generatePseudoLegalMovesForPiece(state, piece, false);
    for (const m of pseudo) {
      // Buffed Knight's 1-step ortho is non-capturing, already excluded if occupied; for attack check skip ortho 1-step on Buffed Knight
      if (piece.tier === 'buffed' && piece.type === 'n') {
        const dr = Math.abs(m.toRow - piece.row);
        const dc = Math.abs(m.toCol - piece.col);
        if (dr + dc === 1) continue;
      }
      if (m.toRow === row && m.toCol === col) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Returns true if any friendly piece other than `target` defends `target`'s current square.
 * Used to determine whether capturing Phase 1 Levy Gotham is a free/undefended blunder trap.
 */
export function isPieceDefendedByAlly(state: GameState, target: Piece): boolean {
  const probePieces: Piece[] = state.pieces.map((p) =>
    p.id === target.id
      ? {
          ...p,
          id: '__levy_defense_probe__',
          color: oppositeColor(target.color),
          type: 'p',
          tier: 'standard',
          heroId: undefined,
          awakened: false,
        }
      : p
  );
  const probeState: GameState = {
    ...state,
    pieces: probePieces,
  };
  return isSquareAttacked(probeState, target.row, target.col, target.color);
}

export function isKingInCheck(state: GameState, color: Color): boolean {
  const king = getKing(state.pieces, color);
  if (!king) return false;
  return isSquareAttacked(state, king.row, king.col, oppositeColor(color));
}

export function generateSkillMovesForPiece(
  state: GameState,
  piece: Piece,
  options?: SkillRuleOptions
): ChessMove[] {
  if (piece.color !== state.turn) return [];
  if ((piece.stunnedTurns ?? 0) > 0 && !isSaitama(piece)) return [];
  if (isAnimeSkillLockedByMoveRequirement(piece, options)) return [];

  const moves: ChessMove[] = [];
  const skills = getPieceSkills(piece);

  for (const skill of skills) {
    if (skill.id === 'return_to_zero') continue; // Handled via UI rewind action
    if (!isSkillAvailable(piece, skill.id, state, false, options)) continue;

    switch (skill.id) {
      case 'shield_bash': {
        for (const t of getShieldBashTargets(state, piece)) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: t.target.row,
            toCol: t.target.col,
            skillId: 'shield_bash',
            targetPieceId: t.target.id,
          });
        }
        break;
      }
      case 'warp_strike': {
        for (const ally of state.pieces) {
          if (ally.color === piece.color && ally.id !== piece.id && ally.type !== 'k') {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: ally.row,
              toCol: ally.col,
              skillId: 'warp_strike',
              targetPieceId: ally.id,
            });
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
          const ray = getHollowPurpleRay(piece.row, piece.col, dr, dc);
          const hits = ray.some((sq) => {
            const p = getPieceAt(state.pieces, sq.row, sq.col);
            return (
              p &&
              p.color !== piece.color &&
              p.type !== 'k' &&
              !isSaitama(p) &&
              !isProtectedByUnlimitedVoid(p, piece.color, state)
            );
          });
          if (hits && ray.length > 0) {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: ray[ray.length - 1].row,
              toCol: ray[ray.length - 1].col,
              skillId: 'hollow_purple',
              skillDirection: { dr, dc },
            });
          }
        }
        break;
      }
      case 'unlimited_void': {
        if (state.extraTurnsRemaining === 0) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: piece.row,
            toCol: piece.col,
            skillId: 'unlimited_void',
          });
        }
        break;
      }
      case 'cleave': {
        for (const target of getCleaveTargets(state, piece)) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: target.row,
            toCol: target.col,
            skillId: 'cleave',
            targetPieceId: target.id,
          });
        }
        break;
      }
      case 'malevolent_shrine': {
        moves.push({
          pieceId: piece.id,
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId: 'malevolent_shrine',
        });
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
          const cone = getSeriousPunchCone(piece.row, piece.col, dr, dc);
          const hits = cone.some((sq) => {
            const p = getPieceAt(state.pieces, sq.row, sq.col);
            return (
              p &&
              p.color !== piece.color &&
              p.type !== 'k' &&
              !isSaitama(p) &&
              !isProtectedByUnlimitedVoid(p, piece.color, state)
            );
          });
          if (hits && cone.length > 0) {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: piece.row + dr,
              toCol: piece.col + dc,
              skillId: 'serious_punch',
              skillDirection: { dr, dc },
            });
          }
        }
        break;
      }
      case 'serious_table_flip': {
        // Generate candidate 3x3 centers where enemy non-king pieces or enemy domains exist
        const seen = new Set<string>();
        const candidates: Array<{ r: number; c: number }> = [];
        for (const p of state.pieces) {
          if (p.color !== piece.color && p.type !== 'k') {
            const r = Math.min(Math.max(p.row, 1), 6);
            const c = Math.min(Math.max(p.col, 1), 6);
            const k = `${r},${c}`;
            if (!seen.has(k)) {
              seen.add(k);
              candidates.push({ r, c });
            }
          }
        }
        for (const z of state.activeZones) {
          if (z.owner !== piece.color) {
            const r = Math.min(Math.max(z.centerRow, 1), 6);
            const c = Math.min(Math.max(z.centerCol, 1), 6);
            const k = `${r},${c}`;
            if (!seen.has(k)) {
              seen.add(k);
              candidates.push({ r, c });
            }
          }
        }
        for (const { r, c } of candidates) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: r,
            toCol: c,
            skillId: 'serious_table_flip',
          });
        }
        break;
      }
      case 'za_warudo': {
        if (state.extraTurnsRemaining === 0) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: piece.row,
            toCol: piece.col,
            skillId: 'za_warudo',
          });
        }
        break;
      }
      case 'road_roller': {
        const seen = new Set<string>();
        for (let r = 0; r <= 6; r++) {
          for (let c = 0; c <= 6; c++) {
            if (!isValidRoadRollerAnchor(piece, r, c)) continue;
            const cells = getAreaSquares(r, c, 2);
            const hits = cells.some((sq) => {
              const p = getPieceAt(state.pieces, sq.row, sq.col);
              return (
                p &&
                p.color !== piece.color &&
                p.type !== 'k' &&
                !isSaitama(p) &&
                !isProtectedByUnlimitedVoid(p, piece.color, state)
              );
            });
            if (hits) {
              const key = `${r},${c}`;
              if (!seen.has(key)) {
                seen.add(key);
                moves.push({
                  pieceId: piece.id,
                  fromRow: piece.row,
                  fromCol: piece.col,
                  toRow: r,
                  toCol: c,
                  skillId: 'road_roller',
                });
              }
            }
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
          const ray = getStarFingerRay(piece.row, piece.col, dr, dc);
          if (ray.length === 0) continue;
          const hitsEnemy = ray.some((sq) => {
            const p = getPieceAt(state.pieces, sq.row, sq.col);
            return (
              p &&
              p.color !== piece.color &&
              p.type !== 'k' &&
              !isSaitama(p) &&
              !isProtectedByUnlimitedVoid(p, piece.color, state)
            );
          });
          if (hitsEnemy) {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: ray[ray.length - 1].row,
              toCol: ray[ray.length - 1].col,
              skillId: 'star_finger',
              skillDirection: { dr, dc },
            });
          }
        }
        break;
      }
      case 'time_erase': {
        if (state.extraTurnsRemaining === 0) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: piece.row,
            toCol: piece.col,
            skillId: 'time_erase',
          });
        }
        break;
      }
      case 'crimson_chop': {
        for (const target of getCrimsonChopTargets(state, piece)) {
          moves.push({
            pieceId: piece.id,
            fromRow: piece.row,
            fromCol: piece.col,
            toRow: target.row,
            toCol: target.col,
            skillId: 'crimson_chop',
            targetPieceId: target.id,
          });
        }
        break;
      }
      case 'laser_eye': {
        // In move enumeration (AI/legal search), only emit Laser Eye on squares with non-King enemy pieces
        // so zero-cooldown non-turn-consuming search stays strictly finite; UI allows targeting any square.
        for (const target of state.pieces) {
          if (target.color !== piece.color && target.type !== 'k') {
            moves.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: target.row,
              toCol: target.col,
              skillId: 'laser_eye',
              targetPieceId: target.id,
            });
          }
        }
        break;
      }
      case 'annihilation': {
        moves.push({
          pieceId: piece.id,
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId: 'annihilation',
        });
        break;
      }
    }
  }
  return moves;
}

export interface LevyAwakeningEvent {
  levyId: string;
  levyRow: number;
  levyCol: number;
  attackerPiece: Piece;
  fromRow: number;
  fromCol: number;
  alreadyAwakened?: boolean;
}

export interface ApplyMoveResult {
  state: GameState;
  capturedPieces: Piece[];
  san: string;
  uci?: string;
  vfxSquares?: Array<{ row: number; col: number }>;
  pushedPieces?: Array<{ pieceId: string; fromRow: number; fromCol: number; toRow: number; toCol: number }>;
  shrineSlashSquares?: Array<{ row: number; col: number }>;
  shrineSlashedPieceIds?: string[];
  levyAwakening?: LevyAwakeningEvent;
}

function positionSignature(state: GameState): string {
  const piecesKey = state.pieces
    .map((p) => `${p.color}${p.type}${p.tier[0]}${p.heroId?.[0] ?? ''}${p.row}${p.col}`)
    .sort()
    .join(',');
  const castle = `${state.castling.wK ? 'K' : ''}${state.castling.wQ ? 'Q' : ''}${state.castling.bK ? 'k' : ''}${state.castling.bQ ? 'q' : ''}`;
  return `${state.turn}|${castle}|${piecesKey}`;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed >>> 0;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function applyMoveUnchecked(
  prevState: GameState,
  move: ChessMove,
  skipTerminationCheck = false,
  options?: SkillRuleOptions
): ApplyMoveResult {
  const next = cloneState(prevState);
  const capturedPieces: Piece[] = [];
  const pushedPieces: Array<{ pieceId: string; fromRow: number; fromCol: number; toRow: number; toCol: number }> = [];
  const shrineSlashSquares: Array<{ row: number; col: number }> = [];
  const shrineSlashedPieceIds: string[] = [];
  let vfxSquares: Array<{ row: number; col: number }> = [];
  const moverColor = next.turn;
  const enemyColor = oppositeColor(moverColor);

  // Handle Pass Turn (e.g., Unlimited Void stun when King cannot move safely)
  if (move.isPassTurn) {
    finishTurnProgression(
      next,
      moverColor,
      capturedPieces,
      false,
      false,
      skipTerminationCheck,
      shrineSlashSquares,
      shrineSlashedPieceIds,
      false,
      options
    );
    return {
      state: next,
      capturedPieces,
      san: 'Pass',
      shrineSlashSquares,
      shrineSlashedPieceIds,
    };
  }

  const piece = getPieceById(next.pieces, move.pieceId);
  if (!piece) {
    return { state: next, capturedPieces, san: '—' };
  }

  let san = '';
  let uci: string | undefined;
  let isPawnOrCapture = false;

  const removePiece = (target: Piece) => {
    const idx = next.pieces.findIndex((p) => p.id === target.id);
    if (idx !== -1) {
      capturedPieces.push(next.pieces[idx]);
      next.pieces.splice(idx, 1);
      isPawnOrCapture = true;
    }
  };

  if (move.skillId) {
    const def = SKILL_DEFINITIONS[move.skillId];
    if (def.cooldown > 0) {
      piece.cooldowns[move.skillId] = def.cooldown;
    }
    if (def.oncePerGame) {
      piece.usedOnce[move.skillId] = true;
    }

    switch (move.skillId) {
      case 'shield_bash': {
        const target = move.targetPieceId
          ? getPieceById(next.pieces, move.targetPieceId)
          : getPieceAt(next.pieces, move.toRow, move.toCol);
        if (target && target.color !== piece.color && target.type !== 'k' && !isSaitama(target)) {
          const dr = Math.sign(target.row - piece.row);
          const dc = Math.sign(target.col - piece.col);
          const pr = target.row + dr;
          const pc = target.col + dc;
          if (inBounds(pr, pc) && !getPieceAt(next.pieces, pr, pc)) {
            pushedPieces.push({
              pieceId: target.id,
              fromRow: target.row,
              fromCol: target.col,
              toRow: pr,
              toCol: pc,
            });
            target.row = pr;
            target.col = pc;
            vfxSquares = [{ row: pr, col: pc }];
          }
        }
        san = `R-Bash ${squareToAlgebraic(move.toRow, move.toCol)}`;
        break;
      }

      case 'warp_strike': {
        const ally = move.targetPieceId
          ? getPieceById(next.pieces, move.targetPieceId)
          : getPieceAt(next.pieces, move.toRow, move.toCol);
        if (ally && ally.color === piece.color && ally.type !== 'k') {
          const origR = piece.row;
          const origC = piece.col;
          piece.row = ally.row;
          piece.col = ally.col;
          piece.hasMoved = true;
          ally.row = origR;
          ally.col = origC;
          ally.hasMoved = true;
          vfxSquares = [
            { row: piece.row, col: piece.col },
            { row: ally.row, col: ally.col },
          ];
        }
        san = `Q-Warp ${squareToAlgebraic(move.toRow, move.toCol)}`;
        break;
      }

      case 'hollow_purple': {
        const dr = move.skillDirection?.dr ?? Math.sign(move.toRow - piece.row);
        const dc = move.skillDirection?.dc ?? Math.sign(move.toCol - piece.col);
        const ray = getHollowPurpleRay(piece.row, piece.col, dr, dc);
        vfxSquares = ray;
        for (const sq of ray) {
          const target = getPieceAt(next.pieces, sq.row, sq.col);
          if (
            target &&
            target.color !== piece.color &&
            target.type !== 'k' &&
            !isSaitama(target) &&
            !isProtectedByUnlimitedVoid(target, piece.color, next)
          ) {
            removePiece(target);
          }
        }
        san = `Hollow Purple (${capturedPieces.length})`;
        break;
      }

      case 'unlimited_void': {
        const stunnedSquares: Array<{ row: number; col: number }> = [];
        for (const p of next.pieces) {
          if (p.color === enemyColor && p.type !== 'k' && !isSaitama(p)) {
            p.stunnedTurns = 3;
            stunnedSquares.push({ row: p.row, col: p.col });
          }
        }
        next.activeZones = next.activeZones.filter(
          (z) => !(z.type === 'unlimited_void' && z.owner === moverColor)
        );
        next.activeZones.push({
          id: `uv_${next.fullmoveNumber}_${moverColor}`,
          type: 'unlimited_void',
          owner: moverColor,
          sourcePieceId: piece.id,
          centerRow: piece.row,
          centerCol: piece.col,
          radius: 8,
          remainingEnemyTurns: 3,
        });
        next.extraTurnsRemaining = 3;
        next.timeStopOwner = moverColor;
        next.timeStopSource = 'unlimited_void';
        next.lastMove = {
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId: 'unlimited_void',
        };
        san = 'Unlimited Void';
        if (!skipTerminationCheck) {
          updateCheckAndTermination(next, options);
        }
        return {
          state: next,
          capturedPieces,
          san,
          vfxSquares: stunnedSquares,
        };
      }

      case 'cleave': {
        const target = move.targetPieceId
          ? getPieceById(next.pieces, move.targetPieceId)
          : getPieceAt(next.pieces, move.toRow, move.toCol);
        if (
          target &&
          target.color !== piece.color &&
          target.type !== 'k' &&
          !isSaitama(target) &&
          !isProtectedByUnlimitedVoid(target, piece.color, next)
        ) {
          vfxSquares = [{ row: target.row, col: target.col }];
          removePiece(target);
        }
        san = `Cleave ${squareToAlgebraic(move.toRow, move.toCol)}`;
        break;
      }

      case 'malevolent_shrine': {
        next.activeZones = next.activeZones.filter(
          (z) => !(z.type === 'malevolent_shrine' && z.owner === moverColor)
        );
        const shrine: ActiveZone = {
          id: `ms_${next.fullmoveNumber}_${moverColor}`,
          type: 'malevolent_shrine',
          owner: moverColor,
          sourcePieceId: piece.id,
          centerRow: piece.row,
          centerCol: piece.col,
          radius: 2,
          remainingEnemyTurns: 3,
        };
        next.activeZones.push(shrine);
        const victims = next.pieces.filter(
          (p) =>
            p.color === enemyColor &&
            p.type !== 'k' &&
            !isSaitama(p) &&
            !isProtectedByUnlimitedVoid(p, piece.color, next) &&
            chebyshevDist(p.row, p.col, shrine.centerRow, shrine.centerCol) <= shrine.radius
        );
        for (const v of victims) {
          if (v.heroId === 'gojo') {
            v.infinityBrokenTurns = 3;
          }
          vfxSquares.push({ row: v.row, col: v.col });
          removePiece(v);
        }
        san = 'Malevolent Shrine';
        break;
      }

      case 'serious_punch': {
        const dr = move.skillDirection?.dr ?? Math.sign(move.toRow - piece.row);
        const dc = move.skillDirection?.dc ?? Math.sign(move.toCol - piece.col);
        const cone = getSeriousPunchCone(piece.row, piece.col, dr, dc);
        vfxSquares = cone;

        const hitEnemies = next.pieces.filter(
          (p) =>
            p.color !== piece.color &&
            p.type !== 'k' &&
            !isSaitama(p) &&
            !isProtectedByUnlimitedVoid(p, piece.color, next) &&
            cone.some((sq) => sq.row === p.row && sq.col === p.col)
        );

        for (const victim of hitEnemies) {
          removePiece(victim);
        }
        san = `Serious Punch`;
        break;
      }

      case 'serious_table_flip': {
        const area = getAreaSquares(move.toRow, move.toCol, 3);
        vfxSquares = area;
        next.activeZones = next.activeZones.filter((z) => {
          const intersects = area.some(
            (sq) => chebyshevDist(sq.row, sq.col, z.centerRow, z.centerCol) <= z.radius
          );
          return !intersects;
        });

        const affected = next.pieces.filter(
          (p) =>
            p.color !== piece.color &&
            p.type !== 'k' &&
            !isSaitama(p) &&
            area.some((sq) => sq.row === p.row && sq.col === p.col)
        );
        const backRows = enemyColor === 'b' ? [0, 1, 2, 3] : [4, 5, 6, 7];
        const emptyBackSquares: Array<{ row: number; col: number }> = [];
        for (const r of backRows) {
          for (let c = 0; c < 8; c++) {
            if (!getPieceAt(next.pieces, r, c)) {
              emptyBackSquares.push({ row: r, col: c });
            }
          }
        }
        const shuffled = deterministicShuffle(
          emptyBackSquares,
          next.fullmoveNumber * 97 + move.toRow * 13 + move.toCol * 7 + affected.length
        );
        for (let i = 0; i < affected.length && i < shuffled.length; i++) {
          const target = affected[i];
          const dest = shuffled[i];
          pushedPieces.push({
            pieceId: target.id,
            fromRow: target.row,
            fromCol: target.col,
            toRow: dest.row,
            toCol: dest.col,
          });
          target.row = dest.row;
          target.col = dest.col;
        }
        san = `Table Flip ${squareToAlgebraic(move.toRow, move.toCol)}`;
        break;
      }

      case 'za_warudo': {
        next.extraTurnsRemaining = 2;
        next.timeStopOwner = moverColor;
        next.timeStopSource = 'za_warudo';
        next.lastMove = {
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId: 'za_warudo',
        };
        san = 'ZA WARUDO!';
        if (!skipTerminationCheck) {
          updateCheckAndTermination(next, options);
        }
        return {
          state: next,
          capturedPieces,
          san,
          vfxSquares: [{ row: piece.row, col: piece.col }],
        };
      }

      case 'road_roller': {
        const area = getAreaSquares(move.toRow, move.toCol, 2);
        vfxSquares = area;
        for (const sq of area) {
          const target = getPieceAt(next.pieces, sq.row, sq.col);
          if (
            target &&
            target.color !== piece.color &&
            target.type !== 'k' &&
            !isSaitama(target) &&
            !isProtectedByUnlimitedVoid(target, piece.color, next)
          ) {
            removePiece(target);
          }
        }
        // DIO flies out, slams the Road Roller down on the 2x2 target, and returns to his original square
        san = `Road Roller ${squareToAlgebraic(move.toRow, move.toCol)}`;
        break;
      }

      case 'star_finger': {
        const dir = move.skillDirection ?? {
          dr: Math.sign(move.toRow - piece.row),
          dc: Math.sign(move.toCol - piece.col),
        };
        const ray = getStarFingerRay(piece.row, piece.col, dir.dr, dir.dc);
        vfxSquares = ray;
        for (const sq of ray) {
          const target = getPieceAt(next.pieces, sq.row, sq.col);
          if (
            target &&
            target.color !== piece.color &&
            target.type !== 'k' &&
            !isSaitama(target) &&
            !isProtectedByUnlimitedVoid(target, piece.color, next)
          ) {
            removePiece(target);
          }
        }
        const tip = ray[ray.length - 1] ?? { row: move.toRow, col: move.toCol };
        san = `Star Finger ${squareToAlgebraic(tip.row, tip.col)}`;
        break;
      }

      case 'time_erase': {
        next.extraTurnsRemaining = 2;
        next.timeStopOwner = moverColor;
        next.timeStopSource = 'time_erase';
        next.lastMove = {
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId: 'time_erase',
        };
        san = 'Time Erase!';
        if (!skipTerminationCheck) {
          updateCheckAndTermination(next, options);
        }
        return {
          state: next,
          capturedPieces,
          san,
          vfxSquares: [{ row: piece.row, col: piece.col }],
        };
      }

      case 'crimson_chop': {
        const target = move.targetPieceId
          ? getPieceById(next.pieces, move.targetPieceId)
          : getPieceAt(next.pieces, move.toRow, move.toCol);
        if (
          target &&
          target.color !== piece.color &&
          target.type !== 'k' &&
          !isSaitama(target) &&
          !isProtectedByUnlimitedVoid(target, piece.color, next)
        ) {
          const targetRow = target.row;
          const targetCol = target.col;
          removePiece(target);
          // King Crimson time-skips directly onto the obliterated target's square
          piece.row = targetRow;
          piece.col = targetCol;
          piece.hasMoved = true;
          // Shave 1 turn off Time Erase cooldown on a lethal ambush chop
          if ((piece.cooldowns.time_erase ?? 0) > 0) {
            piece.cooldowns.time_erase = Math.max(0, (piece.cooldowns.time_erase ?? 0) - 1);
          }
          vfxSquares = [{ row: targetRow, col: targetCol }];
          san = `Crimson Chop x${squareToAlgebraic(targetRow, targetCol)}`;
        }
        break;
      }

      case 'laser_eye': {
        const target = getPieceAt(next.pieces, move.toRow, move.toCol);
        vfxSquares = [{ row: move.toRow, col: move.toCol }];
        if (target && target.color !== piece.color && target.type !== 'k') {
          if (target.type === 'r') {
            if (target.row === 7 && target.col === 7) next.castling.wK = false;
            if (target.row === 7 && target.col === 0) next.castling.wQ = false;
            if (target.row === 0 && target.col === 7) next.castling.bK = false;
            if (target.row === 0 && target.col === 0) next.castling.bQ = false;
          }
          removePiece(target);
        }
        san = `Laser Eye ${squareToAlgebraic(move.toRow, move.toCol)}`;
        break;
      }

      case 'annihilation': {
        const victims = next.pieces.filter((p) => p.id !== piece.id);
        vfxSquares = victims.map((p) => ({ row: p.row, col: p.col }));
        for (const v of victims) {
          capturedPieces.push(v);
        }
        next.pieces = [piece];
        next.activeZones = [];
        next.extraTurnsRemaining = 0;
        next.timeStopOwner = null;
        next.timeStopSource = null;
        next.enPassantTarget = null;
        next.inCheck = null;
        next.status = 'levy_annihilation';
        next.winner = moverColor;
        next.lastMove = {
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: piece.row,
          toCol: piece.col,
          skillId: 'annihilation',
        };
        san = 'Annihilation';
        return {
          state: next,
          capturedPieces,
          san,
          vfxSquares,
        };
      }
    }

    next.lastMove = {
      fromRow: move.fromRow,
      fromCol: move.fromCol,
      toRow: move.toRow,
      toCol: move.toCol,
      skillId: move.skillId,
    };
    next.enPassantTarget = null;
    finishTurnProgression(
      next,
      moverColor,
      capturedPieces,
      isPawnOrCapture,
      false,
      skipTerminationCheck,
      shrineSlashSquares,
      shrineSlashedPieceIds,
      move.skillId === 'malevolent_shrine',
      options
    );
    return {
      state: next,
      capturedPieces,
      san,
      vfxSquares,
      pushedPieces,
      shrineSlashSquares,
      shrineSlashedPieceIds,
    };
  }

  // --- Standard / Tier / Anime Piece Movement ---
  const fromAlg = squareToAlgebraic(move.fromRow, move.fromCol);
  const toAlg = squareToAlgebraic(move.toRow, move.toCol);
  uci = `${fromAlg}${toAlg}${move.promotion ?? ''}`;

  const directVictim = getPieceAt(next.pieces, move.toRow, move.toCol);
  const attemptedVictim = move.isEnPassant
    ? getPieceAt(next.pieces, move.fromRow, move.toCol)
    : directVictim;

  // Levy Gotham Counter-Laser:
  // - Phase 1 Trap: attempting to capture Phase 1 Levy (defended or undefended) rejects the capture,
  //   awakens Levy into Phase 2, and counter-lasers the attacking piece on its own square.
  // - Phase 2 Passive: attempting to capture an already-awakened Phase 2 Levy (defended or not)
  //   ALWAYS rejects the capture and counter-lasers the attacking piece on its own square.
  const isPhase1LevyTrap =
    !options?.blindToLevyTrap &&
    Boolean(attemptedVictim) &&
    attemptedVictim!.color !== piece.color &&
    attemptedVictim!.tier === 'anime' &&
    attemptedVictim!.heroId === 'levy_gotham' &&
    !attemptedVictim!.awakened;

  const isPhase2LevyCounter =
    Boolean(attemptedVictim) &&
    attemptedVictim!.color !== piece.color &&
    attemptedVictim!.tier === 'anime' &&
    attemptedVictim!.heroId === 'levy_gotham' &&
    Boolean(attemptedVictim!.awakened);

  if (attemptedVictim && (isPhase1LevyTrap || isPhase2LevyCounter)) {
    const alreadyAwakened = Boolean(attemptedVictim.awakened);
    const attackerSnapshot: Piece = {
      ...piece,
      cooldowns: { ...piece.cooldowns },
      usedOnce: { ...piece.usedOnce },
    };
    attemptedVictim.awakened = true;
    attemptedVictim.hasMoved = true;

    if (piece.type === 'k') {
      if (piece.color === 'w') {
        next.castling.wK = false;
        next.castling.wQ = false;
      } else {
        next.castling.bK = false;
        next.castling.bQ = false;
      }
    }
    if (piece.type === 'r') {
      if (piece.row === 7 && piece.col === 7) next.castling.wK = false;
      if (piece.row === 7 && piece.col === 0) next.castling.wQ = false;
      if (piece.row === 0 && piece.col === 7) next.castling.bK = false;
      if (piece.row === 0 && piece.col === 0) next.castling.bQ = false;
    }

    removePiece(piece);
    next.enPassantTarget = null;
    next.lastMove = {
      fromRow: move.fromRow,
      fromCol: move.fromCol,
      toRow: attemptedVictim.row,
      toCol: attemptedVictim.col,
    };
    san = alreadyAwakened ? `Levy Laser (${fromAlg}⚡)` : `Levy Awakens! (${fromAlg}⚡)`;

    finishTurnProgression(
      next,
      moverColor,
      capturedPieces,
      true,
      true,
      skipTerminationCheck,
      shrineSlashSquares,
      shrineSlashedPieceIds,
      false,
      options
    );

    return {
      state: next,
      capturedPieces,
      san,
      uci,
      vfxSquares: [
        { row: attemptedVictim.row, col: attemptedVictim.col },
        { row: move.fromRow, col: move.fromCol },
      ],
      levyAwakening: {
        levyId: attemptedVictim.id,
        levyRow: attemptedVictim.row,
        levyCol: attemptedVictim.col,
        attackerPiece: attackerSnapshot,
        fromRow: move.fromRow,
        fromCol: move.fromCol,
        alreadyAwakened,
      },
      pushedPieces,
      shrineSlashSquares,
      shrineSlashedPieceIds,
    };
  }

  let wasCapture = false;

  if (move.isEnPassant) {
    const epVictim = getPieceAt(next.pieces, move.fromRow, move.toCol);
    if (epVictim) {
      removePiece(epVictim);
      wasCapture = true;
    }
  } else if (directVictim && directVictim.color !== piece.color) {
    removePiece(directVictim);
    wasCapture = true;
  }

  if (piece.type === 'k') {
    if (piece.color === 'w') {
      next.castling.wK = false;
      next.castling.wQ = false;
    } else {
      next.castling.bK = false;
      next.castling.bQ = false;
    }
  }
  if (piece.type === 'r') {
    if (piece.row === 7 && piece.col === 7) next.castling.wK = false;
    if (piece.row === 7 && piece.col === 0) next.castling.wQ = false;
    if (piece.row === 0 && piece.col === 7) next.castling.bK = false;
    if (piece.row === 0 && piece.col === 0) next.castling.bQ = false;
  }
  if (directVictim && directVictim.type === 'r') {
    if (directVictim.row === 7 && directVictim.col === 7) next.castling.wK = false;
    if (directVictim.row === 7 && directVictim.col === 0) next.castling.wQ = false;
    if (directVictim.row === 0 && directVictim.col === 7) next.castling.bK = false;
    if (directVictim.row === 0 && directVictim.col === 0) next.castling.bQ = false;
  }

  if (move.isCastle) {
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (move.isCastle === 'kingside') {
      const rook = getPieceAt(next.pieces, homeRow, 7);
      if (rook) {
        rook.col = 5;
        rook.hasMoved = true;
      }
      san = 'O-O';
    } else {
      const rook = getPieceAt(next.pieces, homeRow, 0);
      if (rook) {
        rook.col = 3;
        rook.hasMoved = true;
      }
      san = 'O-O-O';
    }
  }

  if (piece.type === 'p' && Math.abs(move.toRow - move.fromRow) === 2) {
    next.enPassantTarget = {
      row: (move.fromRow + move.toRow) / 2,
      col: move.fromCol,
    };
  } else {
    next.enPassantTarget = null;
  }

  if (piece.type === 'p') isPawnOrCapture = true;

  piece.row = move.toRow;
  piece.col = move.toCol;
  piece.hasMoved = true;

  if (move.isKnightHop) {
    piece.cooldowns.knight_hop = 3;
  }
  if (move.isKingDash) {
    piece.cooldowns.king_dash = 4;
  }

  if (piece.type === 'p' && move.promotion) {
    piece.type = move.promotion;
  }

  if (wasCapture) {
    if (piece.tier === 'requiem' && piece.type === 'n') {
      const adjacentEnemies = next.pieces.filter(
        (p) =>
          p.color !== piece.color &&
          p.type !== 'k' &&
          !isSaitama(p) &&
          chebyshevDist(piece.row, piece.col, p.row, p.col) === 1
      );
      for (const adj of adjacentEnemies) {
        if (adj.type === 'p') {
          vfxSquares.push({ row: adj.row, col: adj.col });
          removePiece(adj);
        } else {
          const dr = Math.sign(adj.row - piece.row);
          const dc = Math.sign(adj.col - piece.col);
          const pr = adj.row + dr;
          const pc = adj.col + dc;
          if (inBounds(pr, pc) && !getPieceAt(next.pieces, pr, pc)) {
            pushedPieces.push({
              pieceId: adj.id,
              fromRow: adj.row,
              fromCol: adj.col,
              toRow: pr,
              toCol: pc,
            });
            adj.row = pr;
            adj.col = pc;
            vfxSquares.push({ row: pr, col: pc });
          }
        }
      }
    }

    if (piece.tier === 'anime' && piece.heroId === 'sukuna') {
      const adjGojo = next.pieces.find(
        (p) =>
          p.color !== piece.color &&
          p.tier === 'anime' &&
          p.heroId === 'gojo' &&
          chebyshevDist(piece.row, piece.col, p.row, p.col) <= 2
      );
      const adjPawn = next.pieces.find(
        (p) =>
          p.color !== piece.color &&
          p.type === 'p' &&
          chebyshevDist(piece.row, piece.col, p.row, p.col) === 1
      );
      if (adjPawn) {
        vfxSquares.push({ row: adjPawn.row, col: adjPawn.col });
        removePiece(adjPawn);
      } else if (adjGojo) {
        adjGojo.infinityBrokenTurns = 2;
        vfxSquares.push({ row: adjGojo.row, col: adjGojo.col });
      }
    }

    if (piece.tier === 'anime' && (piece.heroId === 'dio' || piece.heroId === 'jotaro')) {
      for (const key of ['za_warudo', 'road_roller', 'star_finger'] as const) {
        if ((piece.cooldowns[key] ?? 0) > 0) {
          piece.cooldowns[key] = Math.max(0, (piece.cooldowns[key] ?? 0) - 1);
        }
      }
    }
  }

  if (!san) {
    const heroTag =
      piece.tier === 'anime'
        ? piece.heroId === 'gojo'
          ? 'Gojo '
          : piece.heroId === 'sukuna'
          ? 'Sukuna '
          : piece.heroId === 'saitama'
          ? 'Saitama '
          : piece.heroId === 'king_crimson'
          ? 'Diavolo '
          : piece.heroId === 'jotaro'
          ? 'Jotaro '
          : piece.heroId === 'levy_gotham'
          ? 'Levy '
          : 'DIO '
        : '';
    const pieceLetter =
      piece.tier === 'anime'
        ? heroTag
        : piece.type === 'p'
        ? wasCapture
          ? FILES[move.fromCol]
          : ''
        : piece.type.toUpperCase();
    const capMark = wasCapture ? 'x' : '';
    const promoMark = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
    san = `${pieceLetter}${capMark}${toAlg}${promoMark}`;
  }

  next.lastMove = {
    fromRow: move.fromRow,
    fromCol: move.fromCol,
    toRow: move.toRow,
    toCol: move.toCol,
  };

  finishTurnProgression(
    next,
    moverColor,
    capturedPieces,
    isPawnOrCapture,
    true,
    skipTerminationCheck,
    shrineSlashSquares,
    shrineSlashedPieceIds,
    false,
    options
  );

  if (!skipTerminationCheck) {
    if (next.status === 'checkmate') {
      san += '#';
    } else if (next.inCheck) {
      san += '+';
    }
  }

  return {
    state: next,
    capturedPieces,
    san,
    uci,
    vfxSquares,
    pushedPieces,
    shrineSlashSquares,
    shrineSlashedPieceIds,
  };
}

function applyMalevolentShrineSlashes(
  state: GameState,
  victimColor: Color,
  capturedPieces: Piece[],
  shrineSlashSquares?: Array<{ row: number; col: number }>,
  shrineSlashedPieceIds?: string[]
) {
  // If a shrine's Sukuna has been captured, his Malevolent Shrine collapses immediately
  state.activeZones = state.activeZones.filter(
    (z) =>
      z.type !== 'malevolent_shrine' ||
      Boolean(getPieceById(state.pieces, z.sourcePieceId))
  );

  // Always keep every active Malevolent Shrine centered on its Sukuna (including during
  // Gojo's Unlimited Void or DIO's ZA WARUDO extra turns before turn hands over)
  for (const z of state.activeZones) {
    if (z.type === 'malevolent_shrine') {
      const ownerSukuna = getPieceById(state.pieces, z.sourcePieceId);
      if (ownerSukuna) {
        z.centerRow = ownerSukuna.row;
        z.centerCol = ownerSukuna.col;
      }
    }
  }

  const enemyShrines = state.activeZones.filter(
    (z) => z.type === 'malevolent_shrine' && z.owner !== victimColor
  );
  if (enemyShrines.length === 0) return;

  for (const shrine of enemyShrines) {
    const isThirdMove = shrine.remainingEnemyTurns <= 1;
    const targets = state.pieces.filter(
      (p) =>
        p.color === victimColor &&
        p.type !== 'k' &&
        !isSaitama(p) &&
        !isProtectedByUnlimitedVoid(p, shrine.owner, state) &&
        !(
          isThirdMove &&
          p.tier !== 'anime' &&
          (p.type === 'r' || p.type === 'q' || p.type === 'b' || p.type === 'n')
        ) &&
        chebyshevDist(p.row, p.col, shrine.centerRow, shrine.centerCol) <= shrine.radius
    );
    for (const t of targets) {
      const idx = state.pieces.findIndex((p) => p.id === t.id);
      if (idx !== -1) {
        const victim = state.pieces[idx];
        if (victim.heroId === 'gojo') {
          victim.infinityBrokenTurns = 3;
        }
        capturedPieces.push(victim);
        shrineSlashSquares?.push({ row: victim.row, col: victim.col });
        shrineSlashedPieceIds?.push(victim.id);
        state.pieces.splice(idx, 1);
      }
    }
  }
}

function finishTurnProgression(
  state: GameState,
  moverColor: Color,
  capturedPieces: Piece[],
  isPawnOrCapture: boolean,
  _wasPieceMove: boolean,
  skipTerminationCheck = false,
  shrineSlashSquares?: Array<{ row: number; col: number }>,
  shrineSlashedPieceIds?: string[],
  justCastMalevolentShrine = false,
  options?: SkillRuleOptions
) {
  const enemyColor = oppositeColor(moverColor);

  applyMalevolentShrineSlashes(
    state,
    moverColor,
    capturedPieces,
    shrineSlashSquares,
    shrineSlashedPieceIds
  );

  applyMalevolentShrineSlashes(
    state,
    enemyColor,
    capturedPieces,
    shrineSlashSquares,
    shrineSlashedPieceIds
  );

  const moverFrozenByVoid = state.activeZones.some(
    (z) => z.type === 'unlimited_void' && z.owner !== moverColor
  );

  for (const p of state.pieces) {
    if (p.color === moverColor) {
      if ((p.stunnedTurns ?? 0) > 0) {
        p.stunnedTurns = Math.max(0, (p.stunnedTurns ?? 0) - 1);
      }
      if ((p.infinityBrokenTurns ?? 0) > 0) {
        p.infinityBrokenTurns = Math.max(0, (p.infinityBrokenTurns ?? 0) - 1);
      }
      if (!moverFrozenByVoid) {
        for (const key of Object.keys(p.cooldowns) as Array<keyof Piece['cooldowns']>) {
          const val = p.cooldowns[key];
          if (val && val > 0) {
            p.cooldowns[key] = val - 1;
          }
        }
      }
    }
  }

  state.activeZones = state.activeZones
    .map((z) => {
      if (z.type === 'malevolent_shrine') {
        // Malevolent Shrine lasts for 3 moves of Sukuna's side after activation:
        // Move 1 (remainingEnemyTurns=3 -> 2), Move 2 (remainingEnemyTurns=2 -> 1),
        // Move 3 (remainingEnemyTurns=1 -> 0, with R/Q/B/N spared on Move 3).
        if (z.owner === moverColor && !justCastMalevolentShrine) {
          return { ...z, remainingEnemyTurns: z.remainingEnemyTurns - 1 };
        }
        return z;
      }
      if (z.owner !== moverColor) {
        return { ...z, remainingEnemyTurns: z.remainingEnemyTurns - 1 };
      }
      return z;
    })
    .filter((z) => z.remainingEnemyTurns > 0);

  if (isPawnOrCapture) {
    state.halfmoveClock = 0;
  } else {
    state.halfmoveClock += 1;
  }

  if (state.extraTurnsRemaining > 0 && state.timeStopOwner === moverColor) {
    state.extraTurnsRemaining -= 1;
    if (state.timeStopSource === 'unlimited_void') {
      for (const p of state.pieces) {
        if (p.color === enemyColor && (p.stunnedTurns ?? 0) > 0) {
          p.stunnedTurns = state.extraTurnsRemaining;
        }
      }
      state.activeZones = state.activeZones
        .map((z) =>
          z.type === 'unlimited_void' && z.owner === moverColor
            ? { ...z, remainingEnemyTurns: state.extraTurnsRemaining }
            : z
        )
        .filter((z) => z.remainingEnemyTurns > 0);
    }
    if (state.extraTurnsRemaining > 0) {
      applyMalevolentShrineSlashes(
        state,
        enemyColor,
        capturedPieces,
        shrineSlashSquares,
        shrineSlashedPieceIds
      );
      if (!skipTerminationCheck) updateCheckAndTermination(state, options);
      return;
    } else {
      state.timeStopOwner = null;
      state.timeStopSource = null;
    }
  }

  state.turn = enemyColor;
  if (moverColor === 'b') {
    state.fullmoveNumber += 1;
  }

  applyMalevolentShrineSlashes(
    state,
    enemyColor,
    capturedPieces,
    shrineSlashSquares,
    shrineSlashedPieceIds
  );

  const sig = positionSignature(state);
  state.positionCounts[sig] = (state.positionCounts[sig] ?? 0) + 1;

  if (!skipTerminationCheck) {
    updateCheckAndTermination(state, options);
  }
}

export function generateLegalMoves(
  state: GameState,
  includeSkills = true,
  options?: SkillRuleOptions
): ChessMove[] {
  if (state.status !== 'playing') return [];

  const color = state.turn;
  const enemy = oppositeColor(color);
  const myKing = getKing(state.pieces, color);
  const enemyKing = getKing(state.pieces, enemy);

  if (!myKing || !enemyKing) return [];

  const legal: ChessMove[] = [];
  const duringTimeStop = state.extraTurnsRemaining > 0 && state.timeStopOwner === color;

  for (const piece of state.pieces) {
    if (piece.color !== color) continue;
    const pseudo = generatePseudoLegalMovesForPiece(state, piece, true);
    for (const m of pseudo) {
      const sim = simulateMoveOnlyBoard(state, m);
      const simKing = getKing(sim.pieces, color);
      if (!simKing) continue;
      if (isSquareAttacked(sim, simKing.row, simKing.col, enemy)) continue;
      if (duringTimeStop && !getKing(sim.pieces, enemy)) continue;
      legal.push(m);
    }

    if (includeSkills) {
      const skillMoves = generateSkillMovesForPiece(state, piece, options);
      for (const sm of skillMoves) {
        if (sm.skillId === 'annihilation') {
          legal.push(sm);
          continue;
        }
        const sim = applyMoveUnchecked(state, sm, true, options).state;
        const simKing = getKing(sim.pieces, color);
        if (!simKing) continue;
        if (isSquareAttacked(sim, simKing.row, simKing.col, enemy)) continue;
        if (duringTimeStop && !getKing(sim.pieces, enemy)) continue;
        legal.push(sm);
      }
    }
  }

  // If player is stunned by Unlimited Void and has NO legal moves AND is NOT in check, allow a clean "Pass" turn so Unlimited Void never causes an unintended stalemate!
  const isStunnedByVoid = state.activeZones.some(
    (z) => z.type === 'unlimited_void' && z.owner !== color
  );
  if (legal.length === 0 && isStunnedByVoid && !isKingInCheck(state, color)) {
    legal.push({
      pieceId: myKing.id,
      fromRow: myKing.row,
      fromCol: myKing.col,
      toRow: myKing.row,
      toCol: myKing.col,
      isPassTurn: true,
    });
  }

  return legal;
}

// Fast board-only move simulation for check validation
function simulateMoveOnlyBoard(state: GameState, move: ChessMove): GameState {
  const sim = cloneState(state);
  const piece = getPieceById(sim.pieces, move.pieceId);
  if (!piece) return sim;

  if (move.isEnPassant) {
    const idx = sim.pieces.findIndex(
      (p) => p.row === move.fromRow && p.col === move.toCol && p.color !== piece.color
    );
    if (idx !== -1) sim.pieces.splice(idx, 1);
  } else {
    const idx = sim.pieces.findIndex(
      (p) => p.row === move.toRow && p.col === move.toCol && p.id !== piece.id
    );
    if (idx !== -1) sim.pieces.splice(idx, 1);
  }

  if (move.isCastle) {
    const homeRow = piece.color === 'w' ? 7 : 0;
    const rookCol = move.isCastle === 'kingside' ? 7 : 0;
    const newRookCol = move.isCastle === 'kingside' ? 5 : 3;
    const rook = getPieceAt(sim.pieces, homeRow, rookCol);
    if (rook) rook.col = newRookCol;
  }

  piece.row = move.toRow;
  piece.col = move.toCol;
  if (move.promotion) {
    piece.type = move.promotion;
  }
  return sim;
}

export function updateCheckAndTermination(
  state: GameState,
  options?: SkillRuleOptions
): void {
  const wKing = getKing(state.pieces, 'w');
  const bKing = getKing(state.pieces, 'b');

  if (!wKing && !bKing) {
    state.status = 'stalemate';
    state.winner = 'draw';
    state.inCheck = null;
    return;
  }
  if (!wKing) {
    state.status = 'king_captured';
    state.winner = 'b';
    state.inCheck = null;
    return;
  }
  if (!bKing) {
    state.status = 'king_captured';
    state.winner = 'w';
    state.inCheck = null;
    return;
  }

  const sideToMove = state.turn;
  const sideInCheck = isKingInCheck(state, sideToMove);
  state.inCheck = sideInCheck ? sideToMove : null;

  // Check threefold repetition (only when not mid-time-stop)
  const sig = positionSignature(state);
  if ((state.positionCounts[sig] ?? 0) >= 3 && state.extraTurnsRemaining === 0) {
    state.status = 'draw_repetition';
    state.winner = 'draw';
    return;
  }

  if (state.halfmoveClock >= 100) {
    state.status = 'draw_fifty';
    state.winner = 'draw';
    return;
  }

  const legal = generateLegalMoves(state, true, options);
  if (legal.length === 0) {
    if (sideInCheck) {
      state.status = 'checkmate';
      state.winner = oppositeColor(sideToMove);
    } else {
      state.status = 'stalemate';
      state.winner = 'draw';
    }
  } else {
    state.status = 'playing';
    state.winner = null;
  }
}

export function applyMove(
  state: GameState,
  move: ChessMove,
  options?: SkillRuleOptions
): ApplyMoveResult {
  return applyMoveUnchecked(state, move, false, options);
}

// --- Stockfish 19 Strict Orthodox FEN Guard & Sanitizer ---

export function isStrictlyOrthodoxPosition(state: GameState): boolean {
  if (state.activeZones.length > 0) return false;
  if (state.extraTurnsRemaining > 0) return false;

  let wKings = 0;
  let bKings = 0;
  let wCount = 0;
  let bCount = 0;
  let wPawns = 0;
  let bPawns = 0;

  for (const p of state.pieces) {
    if (p.tier !== 'standard' || p.heroId) return false;
    if (p.color === 'w') {
      wCount += 1;
      if (p.type === 'k') wKings += 1;
      if (p.type === 'p') {
        wPawns += 1;
        if (p.row === 0 || p.row === 7) return false;
      }
    } else {
      bCount += 1;
      if (p.type === 'k') bKings += 1;
      if (p.type === 'p') {
        bPawns += 1;
        if (p.row === 0 || p.row === 7) return false;
      }
    }
  }

  if (wKings !== 1 || bKings !== 1) return false;
  if (wCount > 16 || bCount > 16 || wPawns > 8 || bPawns > 8) return false;

  // Stockfish 19 strictly rejects FENs where the side NOT to move is already in check
  const nonMover = oppositeColor(state.turn);
  if (isKingInCheck(state, nonMover)) return false;

  return true;
}

export function toOrthodoxFen(state: GameState): string | null {
  if (!isStrictlyOrthodoxPosition(state)) return null;
  return buildSanitizedFenFromPieces(state.pieces, state.turn, state.castling, state.enPassantTarget, state.halfmoveClock, state.fullmoveNumber);
}

/**
 * Stockfish Blindness Adapter for Phase 1 Levy Gotham:
 * When the board is otherwise strictly orthodox and contains only unawakened Phase 1 Levy Gotham
 * piece(s) (which behave identically to standard Pawns), encodes Phase 1 Levy as a standard Pawn
 * ('P' / 'p') so Stockfish 19 evaluates him as a normal 1-point pawn and naturally falls for
 * undefended blunder traps.
 */
export function toPhase1LevyStockfishFen(state: GameState): string | null {
  if (state.activeZones.length > 0) return null;
  if (state.extraTurnsRemaining > 0) return null;

  let hasPhase1Levy = false;
  let wKings = 0;
  let bKings = 0;
  let wCount = 0;
  let bCount = 0;
  let wPawns = 0;
  let bPawns = 0;
  const projected: Piece[] = [];

  for (const p of state.pieces) {
    const isPhase1Levy =
      p.tier === 'anime' && p.heroId === 'levy_gotham' && !p.awakened && p.type === 'p';
    if (isPhase1Levy) {
      hasPhase1Levy = true;
    } else if (p.tier !== 'standard' || p.heroId) {
      return null;
    }

    if (p.color === 'w') {
      wCount += 1;
      if (p.type === 'k') wKings += 1;
      if (p.type === 'p') {
        wPawns += 1;
        if (p.row === 0 || p.row === 7) return null;
      }
    } else {
      bCount += 1;
      if (p.type === 'k') bKings += 1;
      if (p.type === 'p') {
        bPawns += 1;
        if (p.row === 0 || p.row === 7) return null;
      }
    }

    projected.push(
      isPhase1Levy
        ? { ...p, type: 'p', tier: 'standard', heroId: undefined, awakened: false }
        : p
    );
  }

  if (!hasPhase1Levy) return null;
  if (wKings !== 1 || bKings !== 1) return null;
  if (wCount > 16 || bCount > 16 || wPawns > 8 || bPawns > 8) return null;

  const nonMover = oppositeColor(state.turn);
  if (isKingInCheck(state, nonMover)) return null;

  return buildSanitizedFenFromPieces(
    projected,
    state.turn,
    state.castling,
    state.enPassantTarget,
    state.halfmoveClock,
    state.fullmoveNumber
  );
}

/**
 * Builds a Stockfish-safe structural projection FEN even for non-standard/variant boards
 * (for hybrid evaluation probing). Returns null if a valid king-pair projection cannot be formed.
 */
export function toSanitizedProjectionFen(state: GameState): string | null {
  let wKings = 0;
  let bKings = 0;
  let wTotal = 0;
  let bTotal = 0;
  const counts: Record<Color, Record<PieceType, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };
  const projected: Piece[] = [];

  for (const p of state.pieces) {
    if (p.type === 'k') {
      if (p.color === 'w') wKings += 1;
      else bKings += 1;
    }
    const safeType: PieceType =
      p.type === 'p' && (p.row === 0 || p.row === 7) ? 'n' : p.type;
    if (p.color === 'w') wTotal += 1;
    else bTotal += 1;
    counts[p.color][safeType] += 1;
    projected.push({
      ...p,
      type: safeType,
      tier: 'standard',
      heroId: undefined,
    });
  }

  if (wKings !== 1 || bKings !== 1) return null;
  if (wTotal > 16 || bTotal > 16) return null;

  // Enforce strict Stockfish 19 orthodox promotion-count legality for both sides
  for (const c of ['w', 'b'] as Color[]) {
    const side = counts[c];
    if (side.p > 8) return null;
    const extraPromos =
      Math.max(0, side.q - 1) +
      Math.max(0, side.r - 2) +
      Math.max(0, side.b - 2) +
      Math.max(0, side.n - 2);
    if (extraPromos > 8 - side.p) return null;
  }

  const projState: GameState = {
    ...state,
    pieces: projected,
    activeZones: [],
    extraTurnsRemaining: 0,
    timeStopSource: null,
  };
  if (isKingInCheck(projState, oppositeColor(state.turn))) {
    return null;
  }

  return buildSanitizedFenFromPieces(
    projected,
    state.turn,
    state.castling,
    null,
    Math.min(state.halfmoveClock, 99),
    Math.max(1, state.fullmoveNumber)
  );
}

function buildSanitizedFenFromPieces(
  pieces: Piece[],
  turn: Color,
  castling: GameState['castling'],
  enPassantTarget: GameState['enPassantTarget'],
  halfmoveClock: number,
  fullmoveNumber: number
): string {
  const grid: Array<Array<Piece | null>> = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  );
  for (const p of pieces) {
    if (inBounds(p.row, p.col)) {
      grid[p.row][p.col] = p;
    }
  }

  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let rowStr = '';
    for (let c = 0; c < 8; c++) {
      const p = grid[r][c];
      if (!p) {
        empty += 1;
      } else {
        if (empty > 0) {
          rowStr += String(empty);
          empty = 0;
        }
        rowStr += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) rowStr += String(empty);
    rows.push(rowStr);
  }

  // Strictly validate castling flags against actual K/R squares
  const wK = grid[7][4]?.color === 'w' && grid[7][4]?.type === 'k';
  const bK = grid[0][4]?.color === 'b' && grid[0][4]?.type === 'k';
  let castleStr = '';
  if (castling.wK && wK && grid[7][7]?.color === 'w' && grid[7][7]?.type === 'r') castleStr += 'K';
  if (castling.wQ && wK && grid[7][0]?.color === 'w' && grid[7][0]?.type === 'r') castleStr += 'Q';
  if (castling.bK && bK && grid[0][7]?.color === 'b' && grid[0][7]?.type === 'r') castleStr += 'k';
  if (castling.bQ && bK && grid[0][0]?.color === 'b' && grid[0][0]?.type === 'r') castleStr += 'q';
  if (!castleStr) castleStr = '-';

  // Strictly validate en passant square
  let epStr = '-';
  if (enPassantTarget && inBounds(enPassantTarget.row, enPassantTarget.col)) {
    const validRank = turn === 'w' ? 2 : 5;
    if (enPassantTarget.row === validRank && !grid[enPassantTarget.row][enPassantTarget.col]) {
      const victimRow = turn === 'w' ? 3 : 4;
      const victim = grid[victimRow][enPassantTarget.col];
      if (victim && victim.type === 'p' && victim.color !== turn) {
        epStr = squareToAlgebraic(enPassantTarget.row, enPassantTarget.col);
      }
    }
  }

  return `${rows.join('/')} ${turn} ${castleStr} ${epStr} ${halfmoveClock} ${fullmoveNumber}`;
}

export function uciToChessMove(state: GameState, uci: string): ChessMove | null {
  if (!uci || uci.length < 4) return null;
  const from = algebraicToSquare(uci.slice(0, 2));
  const to = algebraicToSquare(uci.slice(2, 4));
  if (!from || !to) return null;
  const promo = uci.length >= 5 ? (uci[4].toLowerCase() as PieceType) : undefined;

  const legal = generateLegalMoves(state, false);
  return (
    legal.find(
      (m) =>
        m.fromRow === from.row &&
        m.fromCol === from.col &&
        m.toRow === to.row &&
        m.toCol === to.col &&
        (!promo || m.promotion === promo)
    ) ?? null
  );
}

// --- Starting Positions & Game Modes ---

function makePiece(
  color: Color,
  type: PieceType,
  row: number,
  col: number,
  tier: PieceTier = 'standard',
  heroId?: AnimeHeroId
): Piece {
  return {
    id: makePieceId(`${color}${heroId ?? type}`),
    color,
    type,
    tier,
    heroId,
    row,
    col,
    hasMoved: false,
    cooldowns: {},
    usedOnce: {},
  };
}

function buildStandardArmy(color: Color, tier: PieceTier): Piece[] {
  const backRow = color === 'w' ? 7 : 0;
  const pawnRow = color === 'w' ? 6 : 1;
  const backOrder: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const list: Piece[] = [];
  for (let c = 0; c < 8; c++) {
    list.push(makePiece(color, backOrder[c], backRow, c, tier));
    list.push(makePiece(color, 'p', pawnRow, c, tier));
  }
  return list;
}

export function createGameStateFromPieces(
  pieces: Piece[],
  turn: Color = 'w'
): GameState {
  const wKing = pieces.find((p) => p.color === 'w' && p.type === 'k');
  const bKing = pieces.find((p) => p.color === 'b' && p.type === 'k');
  const castling = {
    wK: Boolean(
      wKing && wKing.row === 7 && wKing.col === 4 && pieces.some((p) => p.color === 'w' && p.type === 'r' && p.row === 7 && p.col === 7)
    ),
    wQ: Boolean(
      wKing && wKing.row === 7 && wKing.col === 4 && pieces.some((p) => p.color === 'w' && p.type === 'r' && p.row === 7 && p.col === 0)
    ),
    bK: Boolean(
      bKing && bKing.row === 0 && bKing.col === 4 && pieces.some((p) => p.color === 'b' && p.type === 'r' && p.row === 0 && p.col === 7)
    ),
    bQ: Boolean(
      bKing && bKing.row === 0 && bKing.col === 4 && pieces.some((p) => p.color === 'b' && p.type === 'r' && p.row === 0 && p.col === 0)
    ),
  };

  const state: GameState = {
    pieces,
    turn,
    castling,
    enPassantTarget: null,
    halfmoveClock: 0,
    fullmoveNumber: 1,
    activeZones: [],
    extraTurnsRemaining: 0,
    timeStopOwner: null,
    timeStopSource: null,
    positionCounts: {},
    status: 'playing',
    winner: null,
    inCheck: null,
  };
  const sig = positionSignature(state);
  state.positionCounts[sig] = 1;
  updateCheckAndTermination(state);
  return state;
}

export function createModeState(
  mode: GameModeId,
  options?: {
    flipSides?: boolean;
    nineExtra?: NineExtraConfig;
    customPreset?: CustomPreset;
  }
): GameState {
  const flip = options?.flipSides ?? false;

  if (mode === 'custom' && options?.customPreset) {
    const pieces = options.customPreset.pieces.map((spec) =>
      makePiece(spec.color, spec.type, spec.row, spec.col, spec.tier, spec.heroId)
    );
    return createGameStateFromPieces(pieces, options.customPreset.turn);
  }

  let whitePieces: Piece[] = [];
  let blackPieces: Piece[] = [];

  switch (mode) {
    case 'classic':
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
      break;

    case 'requiem_vs_standard':
      whitePieces = buildStandardArmy('w', flip ? 'standard' : 'requiem');
      blackPieces = buildStandardArmy('b', flip ? 'requiem' : 'standard');
      break;

    case 'buffed_opponent':
      whitePieces = buildStandardArmy('w', flip ? 'buffed' : 'standard');
      blackPieces = buildStandardArmy('b', flip ? 'standard' : 'buffed');
      break;

    case 'requiem_opponent':
      whitePieces = buildStandardArmy('w', flip ? 'requiem' : 'standard');
      blackPieces = buildStandardArmy('b', flip ? 'standard' : 'requiem');
      break;

    case 'requiem_chaos':
      whitePieces = buildStandardArmy('w', 'requiem');
      blackPieces = buildStandardArmy('b', 'requiem');
      break;

    case 'nine_extra': {
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
      const recipient = options?.nineExtra?.recipient ?? (flip ? 'w' : 'b');
      const extraTypes = options?.nineExtra?.pieceTypes?.slice(0, 9) ?? DEFAULT_NINE_EXTRA;
      // Deploy 9 extra pieces cleanly on ranks 6–5 (rows 2 & 3) for Black, or ranks 3–4 (rows 5 & 4) for White
      const slots: Array<[number, number]> =
        recipient === 'b'
          ? [
              [2, 0],
              [2, 1],
              [2, 2],
              [2, 3],
              [2, 4],
              [2, 5],
              [2, 6],
              [2, 7],
              [3, 4],
            ]
          : [
              [5, 0],
              [5, 1],
              [5, 2],
              [5, 3],
              [5, 4],
              [5, 5],
              [5, 6],
              [5, 7],
              [4, 4],
            ];
      const extras = extraTypes.map((t, i) =>
        makePiece(recipient, t, slots[i][0], slots[i][1], 'standard')
      );
      if (recipient === 'b') blackPieces.push(...extras);
      else whitePieces.push(...extras);
      break;
    }

    case 'gojo_vs_sukuna': {
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
      const whiteHero: AnimeHeroId = flip ? 'sukuna' : 'gojo';
      const blackHero: AnimeHeroId = flip ? 'gojo' : 'sukuna';
      // Replace Queen on d1/d8 with Gojo / Sukuna
      whitePieces = whitePieces.map((p) =>
        p.type === 'q' ? makePiece('w', 'q', p.row, p.col, 'anime', whiteHero) : p
      );
      blackPieces = blackPieces.map((p) =>
        p.type === 'q' ? makePiece('b', 'q', p.row, p.col, 'anime', blackHero) : p
      );
      break;
    }

    case 'anime_squad': {
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
      const applySquad = (army: Piece[], color: Color) => {
        const backRow = color === 'w' ? 7 : 0;
        return army.map((p) => {
          if (p.row === backRow && p.col === 3) return makePiece(color, 'q', p.row, p.col, 'anime', 'gojo');
          if (p.row === backRow && p.col === 2) return makePiece(color, 'q', p.row, p.col, 'anime', 'sukuna');
          if (p.row === backRow && p.col === 5) return makePiece(color, 'q', p.row, p.col, 'anime', 'saitama');
          if (p.row === backRow && p.col === 1) return makePiece(color, 'b', p.row, p.col, 'anime', 'dio');
          return p;
        });
      };
      whitePieces = applySquad(whitePieces, 'w');
      blackPieces = applySquad(blackPieces, 'b');
      break;
    }

    case 'king_crimson_lab': {
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
      const whiteHero: AnimeHeroId = flip ? 'dio' : 'king_crimson';
      const blackHero: AnimeHeroId = flip ? 'king_crimson' : 'dio';
      whitePieces = whitePieces.map((p) =>
        p.type === 'q'
          ? makePiece('w', whiteHero === 'dio' ? 'b' : 'q', p.row, p.col, 'anime', whiteHero)
          : p
      );
      blackPieces = blackPieces.map((p) =>
        p.type === 'q'
          ? makePiece('b', blackHero === 'dio' ? 'b' : 'q', p.row, p.col, 'anime', blackHero)
          : p
      );
      break;
    }

    case 'jotaro_vs_dio': {
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
      const whiteHero: AnimeHeroId = flip ? 'dio' : 'jotaro';
      const blackHero: AnimeHeroId = flip ? 'jotaro' : 'dio';
      whitePieces = whitePieces.map((p) =>
        p.type === 'q' ? makePiece('w', 'b', p.row, p.col, 'anime', whiteHero) : p
      );
      blackPieces = blackPieces.map((p) =>
        p.type === 'q' ? makePiece('b', 'b', p.row, p.col, 'anime', blackHero) : p
      );
      break;
    }

    case 'levy_gotham_lab': {
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
      if (!flip) {
        whitePieces = whitePieces.map((p) =>
          p.type === 'p' && p.row === 6 && p.col === 4
            ? makePiece('w', 'p', p.row, p.col, 'anime', 'levy_gotham')
            : p
        );
      } else {
        blackPieces = blackPieces.map((p) =>
          p.type === 'p' && p.row === 1 && p.col === 4
            ? makePiece('b', 'p', p.row, p.col, 'anime', 'levy_gotham')
            : p
        );
      }
      break;
    }

    default:
      whitePieces = buildStandardArmy('w', 'standard');
      blackPieces = buildStandardArmy('b', 'standard');
  }

  return createGameStateFromPieces([...whitePieces, ...blackPieces], 'w');
}

export function getPieceDisplayName(piece: Piece): string {
  if (piece.tier === 'anime') {
    switch (piece.heroId) {
      case 'gojo':
        return 'Gojo Satoru';
      case 'sukuna':
        return 'Ryomen Sukuna';
      case 'saitama':
        return 'Saitama';
      case 'dio':
        return 'DIO';
      case 'jotaro':
        return 'Jotaro Kujo';
      case 'king_crimson':
        return 'Diavolo';
      case 'levy_gotham':
        return piece.awakened ? 'Levy Gotham (Awakened)' : 'Levy Gotham';
    }
  }
  const typeNames: Record<PieceType, string> = {
    p: 'Pawn',
    n: 'Knight',
    b: 'Bishop',
    r: 'Rook',
    q: 'Queen',
    k: 'King',
  };
  const tierPrefix =
    piece.tier === 'buffed' ? 'Buffed ' : piece.tier === 'requiem' ? 'Requiem ' : '';
  return `${tierPrefix}${typeNames[piece.type]}`;
}

export function computeMaterialSummary(pieces: Piece[]): {
  whiteScore: number;
  blackScore: number;
  advantage: number; // + = White ahead, - = Black ahead
} {
  const pieceValue = (p: Piece): number => {
    if (p.type === 'k') return 0;
    if (p.tier === 'anime') {
      if (p.heroId === 'saitama') return 12;
      if (p.heroId === 'gojo' || p.heroId === 'sukuna') return 11;
      if (p.heroId === 'king_crimson') return 10;
      return 8;
    }
    const base = PIECE_MATERIAL_VALUES[p.type];
    if (p.tier === 'requiem') return Math.round(base * 1.45);
    if (p.tier === 'buffed') return Math.round(base * 1.2);
    return base;
  };

  let whiteScore = 0;
  let blackScore = 0;
  for (const p of pieces) {
    if (p.color === 'w') whiteScore += pieceValue(p);
    else blackScore += pieceValue(p);
  }
  return { whiteScore, blackScore, advantage: whiteScore - blackScore };
}

/**
 * Returns the canonical chess full-move count played in a match.
 * A full move is one White + Black turn pair (e.g., Fool's Mate = 2 moves / 4 plies,
 * Scholar's Mate = 4 moves / 7 plies), and extra stopped-time turns (DIO ZA WARUDO)
 * stay anchored to the same move number rather than inflating the total.
 */
export function getMatchMoveCount(history: HistorySnapshot[]): number {
  if (history.length === 0) return 0;
  const firstMoveNum = history[0].stateBefore.fullmoveNumber;
  const lastMoveNum = history[history.length - 1].stateBefore.fullmoveNumber;
  return Math.max(1, lastMoveNum - firstMoveNum + 1);
}

export interface MoveTableRow {
  moveNum: number;
  white?: HistorySnapshot;
  black?: HistorySnapshot;
}

/**
 * Groups move snapshots into White/Black move-table rows using actual mover color
 * and canonical fullmoveNumber, keeping columns aligned even across DIO Time Stop
 * extra turns or custom positions starting on Black's turn.
 */
export function groupHistoryIntoMoveRows(history: HistorySnapshot[]): MoveTableRow[] {
  const rows: MoveTableRow[] = [];
  for (const snap of history) {
    const moveNum = snap.stateBefore.fullmoveNumber;
    if (snap.mover === 'w') {
      rows.push({ moveNum, white: snap });
    } else {
      const last = rows[rows.length - 1];
      if (last && last.moveNum === moveNum && !last.black) {
        last.black = snap;
      } else {
        rows.push({ moveNum, black: snap });
      }
    }
  }
  return rows;
}

