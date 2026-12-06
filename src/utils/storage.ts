import { BoardSkinId, Color, CustomPreset, PieceSkinId } from '../engine/types';
import { BOARD_SKINS, PIECE_SKINS } from '../data/skins';

const KEYS = {
  boardSkin: 'chess_requiem_board_skin_v1',
  pieceSkin: 'chess_requiem_piece_skin_v1',
  muted: 'chess_requiem_muted_v1',
  elo: 'chess_requiem_elo_v1',
  customPresets: 'chess_requiem_custom_presets_v1',
  coachVoice: 'chess_requiem_coach_voice_v1',
  editorDraft: 'chess_requiem_editor_draft_v1',
  playerAvatar: 'chess_requiem_player_avatar_v1',
  welcomeSeen: 'chess_requiem_welcome_seen_v1',
};

export type EditorDraftPiece = CustomPreset['pieces'][number];

export interface EditorDraft {
  turn: Color;
  pieces: EditorDraftPiece[];
}

export interface CoachVoicePrefs {
  enabled: boolean;
  voiceURI: string;
  rate: number;
}

export const DEFAULT_COACH_VOICE_PREFS: CoachVoicePrefs = {
  enabled: true,
  voiceURI: '',
  rate: 1.05,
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

export function loadEditorDraft(): EditorDraft | null {
  try {
    const raw = localStorage.getItem(KEYS.editorDraft);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed.turn !== 'w' && parsed.turn !== 'b') ||
      !Array.isArray(parsed.pieces)
    ) {
      return null;
    }
    const pieces = parsed.pieces.filter(
      (p: unknown): p is EditorDraftPiece =>
        Boolean(p) &&
        typeof p === 'object' &&
        ((p as EditorDraftPiece).color === 'w' || (p as EditorDraftPiece).color === 'b') &&
        typeof (p as EditorDraftPiece).type === 'string' &&
        typeof (p as EditorDraftPiece).tier === 'string' &&
        typeof (p as EditorDraftPiece).row === 'number' &&
        typeof (p as EditorDraftPiece).col === 'number'
    );
    return { turn: parsed.turn, pieces };
  } catch {
    return null;
  }
}

export function saveEditorDraft(draft: EditorDraft) {
  try {
    localStorage.setItem(KEYS.editorDraft, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function loadCoachVoicePrefs(): CoachVoicePrefs {
  try {
    const raw = localStorage.getItem(KEYS.coachVoice);
    if (!raw) return { ...DEFAULT_COACH_VOICE_PREFS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_COACH_VOICE_PREFS };
    const enabled =
      typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_COACH_VOICE_PREFS.enabled;
    const voiceURI =
      typeof parsed.voiceURI === 'string' ? parsed.voiceURI : DEFAULT_COACH_VOICE_PREFS.voiceURI;
    const rawRate = Number(parsed.rate);
    const rate =
      Number.isFinite(rawRate) && rawRate >= 0.85 && rawRate <= 1.3
        ? Math.round(rawRate * 100) / 100
        : DEFAULT_COACH_VOICE_PREFS.rate;
    return { enabled, voiceURI, rate };
  } catch {
    return { ...DEFAULT_COACH_VOICE_PREFS };
  }
}

export function saveCoachVoicePrefs(prefs: CoachVoicePrefs) {
  try {
    const clampedRate = Math.min(1.3, Math.max(0.85, Math.round(prefs.rate * 100) / 100));
    localStorage.setItem(
      KEYS.coachVoice,
      JSON.stringify({
        enabled: Boolean(prefs.enabled),
        voiceURI: typeof prefs.voiceURI === 'string' ? prefs.voiceURI : '',
        rate: clampedRate,
      })
    );
  } catch {
    // ignore
  }
}

const AVATAR_DATA_URL_REGEX = /^data:image\/(webp|jpeg|png|gif);base64,[A-Za-z0-9+/=]+$/;
export const MAX_AVATAR_DATA_URL_LENGTH = 75_000;

export function sanitizeAvatarDataUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length < 15 || raw.length > MAX_AVATAR_DATA_URL_LENGTH) return null;
  return AVATAR_DATA_URL_REGEX.test(raw) ? raw : null;
}

export function loadPlayerAvatar(): string | null {
  try {
    const val = localStorage.getItem(KEYS.playerAvatar);
    return sanitizeAvatarDataUrl(val);
  } catch {
    // ignore
  }
  return null;
}

export function savePlayerAvatar(dataUrl: string | null) {
  try {
    const clean = sanitizeAvatarDataUrl(dataUrl);
    if (!clean) {
      localStorage.removeItem(KEYS.playerAvatar);
    } else {
      localStorage.setItem(KEYS.playerAvatar, clean);
    }
  } catch {
    // ignore
  }
}

export function loadWelcomeSeen(): boolean {
  try {
    return localStorage.getItem(KEYS.welcomeSeen) === '1';
  } catch {
    return false;
  }
}

export function saveWelcomeSeen(seen: boolean) {
  try {
    if (seen) {
      localStorage.setItem(KEYS.welcomeSeen, '1');
    } else {
      localStorage.removeItem(KEYS.welcomeSeen);
    }
  } catch {
    // ignore
  }
}

export function resizeImageFileToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select an image file (PNG, JPG, WEBP, or GIF).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        try {
          const encodeAtSize = (size: number, mime: string, quality: number): string | null => {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return null;
            const minSide = Math.min(img.width, img.height);
            const sx = Math.max(0, (img.width - minSide) / 2);
            const sy = Math.max(0, (img.height - minSide) / 2);
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            return canvas.toDataURL(mime, quality);
          };

          const candidates = [
            encodeAtSize(128, 'image/webp', 0.84),
            encodeAtSize(128, 'image/webp', 0.64),
            encodeAtSize(128, 'image/jpeg', 0.72),
            encodeAtSize(96, 'image/jpeg', 0.65),
            encodeAtSize(72, 'image/jpeg', 0.55),
          ];
          for (const candidate of candidates) {
            const valid = sanitizeAvatarDataUrl(candidate);
            if (valid) {
              resolve(valid);
              return;
            }
          }
          const fallback = sanitizeAvatarDataUrl(rawDataUrl);
          if (fallback) {
            resolve(fallback);
          } else {
            reject(new Error('Image is too large after compression. Please pick a smaller image.'));
          }
        } catch {
          const fallback = sanitizeAvatarDataUrl(rawDataUrl);
          if (fallback) {
            resolve(fallback);
          } else {
            reject(new Error('Unable to process this image file.'));
          }
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
