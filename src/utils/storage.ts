import { BoardSkinId, CustomPreset, PieceSkinId } from '../engine/types';
import { BOARD_SKINS, PIECE_SKINS } from '../data/skins';

const KEYS = {
  boardSkin: 'chess_requiem_board_skin_v1',
  pieceSkin: 'chess_requiem_piece_skin_v1',
  muted: 'chess_requiem_muted_v1',
  elo: 'chess_requiem_elo_v1',
  customPresets: 'chess_requiem_custom_presets_v1',
};

const VALID_BOARD_SKINS = new Set<string>(BOARD_SKINS.map((s) => s.id));
const VALID_PIECE_SKINS = new Set<string>(PIECE_SKINS.map((s) => s.id));

export function loadBoardSkin(): BoardSkinId {
  try {
    const val = localStorage.getItem(KEYS.boardSkin);
    if (val && VALID_BOARD_SKINS.has(val)) return val as BoardSkinId;
  } catch {
    // ignore storage error
  }
  return 'green';
}

export function saveBoardSkin(skin: BoardSkinId) {
  try {
    localStorage.setItem(KEYS.boardSkin, skin);
  } catch {
    // ignore
  }
}

export function loadPieceSkin(): PieceSkinId {
  try {
    const val = localStorage.getItem(KEYS.pieceSkin);
    if (val && VALID_PIECE_SKINS.has(val)) return val as PieceSkinId;
  } catch {
    // ignore
  }
  return 'neo';
}

export function savePieceSkin(skin: PieceSkinId) {
  try {
    localStorage.setItem(KEYS.pieceSkin, skin);
  } catch {
    // ignore
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(KEYS.muted) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean) {
  try {
    localStorage.setItem(KEYS.muted, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadElo(): number {
  try {
    const raw = Number(localStorage.getItem(KEYS.elo));
    if (Number.isFinite(raw) && raw >= 400 && raw <= 3200) {
      return Math.round(raw);
    }
  } catch {
    // ignore
  }
  return 1600;
}

export function saveElo(elo: number) {
  try {
    localStorage.setItem(KEYS.elo, String(Math.round(elo)));
  } catch {
    // ignore
  }
}

export function loadCustomPresets(): CustomPreset[] {
  try {
    const raw = localStorage.getItem(KEYS.customPresets);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is CustomPreset =>
        Boolean(p) &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        (p.turn === 'w' || p.turn === 'b') &&
        Array.isArray(p.pieces)
    );
  } catch {
    return [];
  }
}

export function saveCustomPresets(presets: CustomPreset[]) {
  try {
    localStorage.setItem(KEYS.customPresets, JSON.stringify(presets));
  } catch {
    // ignore
  }
}
