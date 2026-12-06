import { MoveClassification } from '../engine/types';

export type CoachSpeechTone =
  | MoveClassification
  | 'checkmate'
  | 'success'
  | 'retry'
  | 'neutral';

export interface CoachSpeakOptions {
  tone?: CoachSpeechTone;
  rate?: number;
  voiceURI?: string;
  debounceMs?: number;
  delayMs?: number;
}

export interface CoachVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

const PIECE_NAMES: Record<string, string> = {
  K: 'King',
  Q: 'Queen',
  R: 'Rook',
  B: 'Bishop',
  N: 'Knight',
};

function suffixForCheck(checkSymbol?: string): string {
  if (checkSymbol === '#') return ', checkmate';
  if (checkSymbol === '+') return ', check';
  return '';
}

function formatSquareSpoken(file: string, rank: string): string {
  return `${file.toLowerCase()} ${rank}`;
}

/**
 * Converts chess notation, evaluation symbols, character acronyms, and UI glyphs
 * into clean, natural spoken English for Web Speech synthesis without altering
 * the displayed on-screen text.
 */
export function formatCoachTextForSpeech(rawText: string): string {
  if (!rawText) return '';

  let text = rawText;

  // 1. Strip emoji & raw classification badge glyphs (keep standard punctuation)
  text = text
    .replace(/[★☆✕✖✗✘✓✔⚡●•▪▫]/g, ' ')
    .replace(
      /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}]/gu,
      ' '
    );

  // 2. Normalize typography & connectors for smooth spoken pauses
  text = text
    .replace(/\s*→\s*/g, ' to ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\b(\d+)\s*[×x]\s*(\d+)\b/g, '$1 by $2');

  // 3. Character & skill pronunciation fixes
  text = text
    .replace(/\bDIO(?='s\b|\b)/g, 'Dio')
    .replace(/\bZA WARUDO\b/g, 'Za Warudo');

  // 4. Castling notation (process queenside O-O-O before kingside O-O)
  text = text.replace(
    /(?<![A-Za-z0-9])(?:O-O-O|0-0-0)([+#])?(?:[!?]{1,2})?(?![A-Za-z0-9])/g,
    (_, checkSym?: string) => `castles queenside${suffixForCheck(checkSym)}`
  );
  text = text.replace(
    /(?<![A-Za-z0-9])(?:O-O|0-0)([+#])?(?:[!?]{1,2})?(?![A-Za-z0-9])/g,
    (_, checkSym?: string) => `castles kingside${suffixForCheck(checkSym)}`
  );

  // 5. Piece SAN moves (e.g. Nxf7+, Qxh7#, Bxc6, Rbd1, R1d3, Nf3, Qh4e1)
  text = text.replace(
    /(?<![A-Za-z0-9])([KQRBN])([a-h])?([1-8])?(x)?([a-h])([1-8])(?:=([QRBN]))?([+#])?(?:[!?]{1,2})?(?![A-Za-z0-9])/g,
    (
      _,
      pieceChar: string,
      disambFile: string | undefined,
      disambRank: string | undefined,
      capture: string | undefined,
      toFile: string,
      toRank: string,
      promo: string | undefined,
      checkSym: string | undefined
    ) => {
      const pieceName = PIECE_NAMES[pieceChar] ?? pieceChar;
      const dest = formatSquareSpoken(toFile, toRank);
      const action = capture ? 'takes' : 'to';

      let subject = pieceName;
      if (disambFile && disambRank) {
        subject = `${pieceName} from ${formatSquareSpoken(disambFile, disambRank)}`;
      } else if (disambFile) {
        subject = `${disambFile.toLowerCase()}-file ${pieceName}`;
      } else if (disambRank) {
        subject = `rank ${disambRank} ${pieceName}`;
      }

      const promoText = promo ? ` promotes to a ${PIECE_NAMES[promo] ?? promo}` : '';
      return `${subject} ${action} ${dest}${promoText}${suffixForCheck(checkSym)}`;
    }
  );

  // 6. Pawn capture SAN moves (e.g. exd5, dxe8=Q+, fxg6#)
  text = text.replace(
    /(?<![A-Za-z0-9])([a-h])x([a-h])([1-8])(?:=([QRBN]))?([+#])?(?:[!?]{1,2})?(?![A-Za-z0-9])/g,
    (
      _,
      fromFile: string,
      toFile: string,
      toRank: string,
      promo: string | undefined,
      checkSym: string | undefined
    ) => {
      const dest = formatSquareSpoken(toFile, toRank);
      const promoText = promo ? ` promotes to a ${PIECE_NAMES[promo] ?? promo}` : '';
      return `${fromFile.toLowerCase()} takes ${dest}${promoText}${suffixForCheck(checkSym)}`;
    }
  );

  // 7. Pawn push & promotion SAN moves (e.g. e8=Q, e8=N+, e4, f7+, h7#)
  text = text.replace(
    /(?<![A-Za-z0-9])([a-h])([1-8])(?:=([QRBN]))?([+#])?(?:[!?]{1,2})?(?![A-Za-z0-9])/g,
    (
      _,
      toFile: string,
      toRank: string,
      promo: string | undefined,
      checkSym: string | undefined
    ) => {
      const dest = formatSquareSpoken(toFile, toRank);
      const promoText = promo ? ` promotes to a ${PIECE_NAMES[promo] ?? promo}` : '';
      return `${dest}${promoText}${suffixForCheck(checkSym)}`;
    }
  );

  // 8. Mate evaluation notation (e.g. M3, +M3, -M2)
  text = text.replace(
    /(?<![A-Za-z0-9])([+-])?M(\d+)(?![A-Za-z0-9])/g,
    (_, _sign: string | undefined, plies: string) => `mate in ${plies}`
  );

  // 9. Signed numeric evaluation notation (e.g. +2.4 -> "plus 2 point 4", -1.5 -> "minus 1 point 5")
  text = text.replace(
    /(?<![A-Za-z0-9])([+-])(\d+)(?:\.(\d+))?(?![A-Za-z0-9])/g,
    (_, sign: string, whole: string, frac: string | undefined) => {
      const signWord = sign === '+' ? 'plus' : 'minus';
      return frac !== undefined ? `${signWord} ${whole} point ${frac}` : `${signWord} ${whole}`;
    }
  );

  // 10. Strip remaining raw chess annotation glyphs (!!, ?!, ??, !?)
  text = text.replace(/(?:\!\!|\?\!|\?\?|\!\?)/g, '');

  // 11. Avoid awkward double-checkmate phrasing ("Queen takes h 7, checkmate is checkmate")
  text = text.replace(/,\s*checkmate\s+is\s+checkmate\b/gi, ' is checkmate');

  // 12. Clean punctuation and whitespace
  text = text
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/,{2,}/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return text;
}

/**
 * Computes subtle expressive speech rate & pitch variations by move tone.
 */
export function getDeliveryProfile(
  tone: CoachSpeechTone = 'neutral',
  baseRate = 1.05
): { rate: number; pitch: number } {
  const safeBase = Number.isFinite(baseRate) ? Math.min(1.3, Math.max(0.85, baseRate)) : 1.05;
  let rateMult = 1.0;
  let pitch = 1.0;

  switch (tone) {
    case 'brilliant':
    case 'checkmate':
      rateMult = 1.04;
      pitch = 1.09;
      break;
    case 'great':
    case 'success':
      rateMult = 1.03;
      pitch = 1.07;
      break;
    case 'best':
    case 'excellent':
      rateMult = 1.01;
      pitch = 1.03;
      break;
    case 'good':
    case 'book':
    case 'neutral':
      rateMult = 1.0;
      pitch = 1.0;
      break;
    case 'inaccuracy':
      rateMult = 0.97;
      pitch = 0.98;
      break;
    case 'mistake':
    case 'miss':
    case 'blunder':
    case 'retry':
      rateMult = 0.94;
      pitch = 0.94;
      break;
  }

  return {
    rate: Number(Math.min(1.45, Math.max(0.75, safeBase * rateMult)).toFixed(2)),
    pitch: Number(Math.min(1.2, Math.max(0.85, pitch)).toFixed(2)),
  };
}

/**
 * Ranks English voices so natural-sounding neural / Google / Microsoft / Apple voices appear first.
 */
export function scoreEnglishVoice(voice: Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService'>): number {
  const name = voice.name || '';
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.startsWith('en')) return -1;

  let score = lang === 'en-us' || lang === 'en-gb' ? 30 : 20;

  if (/\bnatural\b/i.test(name)) score += 120;
  if (/google us english/i.test(name)) score += 105;
  if (/google uk english/i.test(name)) score += 100;
  if (/microsoft\s+(aria|guy|jenny|ana|christopher|ryan|sonia|libby)/i.test(name)) score += 95;
  if (/\b(samantha|daniel|karen|alex|moira|tessa|serena)\b/i.test(name)) score += 85;
  if (/google/i.test(name)) score += 60;
  if (/\b(enhanced|premium|neural|online)\b/i.test(name)) score += 45;
  if (voice.localService) score += 4;

  return score;
}

class CoachVoiceController {
  private voices: SpeechSynthesisVoice[] = [];
  private speaking = false;
  private lastSpokenText = '';
  private speakTimer: number | null = null;
  private speakToken = 0;
  private voiceListeners = new Set<() => void>();
  private speakingListeners = new Set<(speaking: boolean) => void>();

  constructor() {
    if (this.isSupported()) {
      this.refreshVoices();
      const synth = window.speechSynthesis;
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', this.handleVoicesChanged);
      } else {
        synth.onvoiceschanged = this.handleVoicesChanged;
      }
    }
  }

  private handleVoicesChanged = () => {
    this.refreshVoices();
  };

  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private refreshVoices() {
    if (!this.isSupported()) return;
    try {
      const raw = window.speechSynthesis.getVoices() || [];
      this.voices = raw
        .filter((v) => /^en\b/i.test(v.lang))
        .sort((a, b) => scoreEnglishVoice(b) - scoreEnglishVoice(a));
      this.voiceListeners.forEach((cb) => cb());
    } catch {
      this.voices = [];
    }
  }

  public getEnglishVoices(): CoachVoiceInfo[] {
    if (this.voices.length === 0 && this.isSupported()) {
      this.refreshVoices();
    }
    return this.voices.map((v) => ({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: v.localService,
    }));
  }

  public resolveVoice(voiceURI?: string): SpeechSynthesisVoice | null {
    if (this.voices.length === 0 && this.isSupported()) {
      this.refreshVoices();
    }
    if (this.voices.length === 0) return null;
    if (voiceURI) {
      const exact = this.voices.find((v) => v.voiceURI === voiceURI);
      if (exact) return exact;
    }
    return this.voices[0] ?? null;
  }

  public onVoicesChange(cb: () => void): () => void {
    this.voiceListeners.add(cb);
    return () => {
      this.voiceListeners.delete(cb);
    };
  }

  public onSpeakingChange(cb: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(cb);
    return () => {
      this.speakingListeners.delete(cb);
    };
  }

  private setSpeaking(next: boolean) {
    if (this.speaking === next) return;
    this.speaking = next;
    this.speakingListeners.forEach((cb) => cb(next));
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public getLastSpokenText(): string {
    return this.lastSpokenText;
  }

  public stop() {
    this.speakToken += 1;
    if (this.speakTimer !== null) {
      window.clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancel exceptions
      }
    }
    this.setSpeaking(false);
  }

  public speak(rawText: string, options: CoachSpeakOptions = {}) {
    if (!this.isSupported()) return;

    const spoken = formatCoachTextForSpeech(rawText);
    if (!spoken) {
      this.stop();
      return;
    }

    // Always cancel pending timer and any active speech so lines never overlap
    this.speakToken += 1;
    const token = this.speakToken;
    if (this.speakTimer !== null) {
      window.clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
    this.setSpeaking(false);

    const waitMs = Math.max(options.debounceMs ?? 0, options.delayMs ?? 0);

    const runUtterance = () => {
      if (token !== this.speakToken || !this.isSupported()) return;
      try {
        const utterance = new window.SpeechSynthesisUtterance(spoken);
        const voice = this.resolveVoice(options.voiceURI);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang || 'en-US';
        } else {
          utterance.lang = 'en-US';
        }

        const profile = getDeliveryProfile(options.tone ?? 'neutral', options.rate ?? 1.05);
        utterance.rate = profile.rate;
        utterance.pitch = profile.pitch;
        utterance.volume = 1;

        this.lastSpokenText = spoken;

        utterance.onstart = () => {
          if (token === this.speakToken) {
            this.setSpeaking(true);
          }
        };
        utterance.onend = () => {
          if (token === this.speakToken) {
            this.setSpeaking(false);
          }
        };
        utterance.onerror = () => {
          if (token === this.speakToken) {
            this.setSpeaking(false);
          }
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        if (token === this.speakToken) {
          this.setSpeaking(false);
        }
      }
    };

    if (waitMs > 0) {
      this.speakTimer = window.setTimeout(() => {
        this.speakTimer = null;
        runUtterance();
      }, waitMs);
    } else {
      runUtterance();
    }
  }
}

export const coachVoice = new CoachVoiceController();
