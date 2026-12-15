import { SkillId } from '../engine/types';

const ZA_WARUDO_SFX_URL =
  '/assets/aistudio/YTSave.to_YouTube_Media_sWk9qsxEWKg_ZA-WARUDO-Dio-s-The-World-Sound-Effect_006_144p_2d49441e.mp4';

const DIO_TIMESKIP_SFX_URL =
  '/assets/aistudio/1205_b1923938.mp4';

const DIO_CAPTURE_SFX_URL =
  '/assets/aistudio/muda_3e2e8b93.mp4';

const HOLLOW_PURPLE_SFX_URL =
  '/assets/aistudio/1205_4__3fccab90.mp4';

const SERIOUS_PUNCH_SFX_URL =
  '/assets/aistudio/1205_5__6dfa378e.mp4';

const SAITAMA_CAPTURE_SFX_URL =
  '/assets/aistudio/taking_sfx_43beb61e.mp4';

const SAITAMA_MOVE_SFX_URL =
  '/assets/aistudio/moving_anim_9b45322f.mp4';

const GOJO_CAPTURE_SFX_URL =
  '/assets/aistudio/gojo_take_sfx_2bf52c1d.mp4';

const GOJO_MOVE_SFX_URL =
  '/assets/aistudio/gojo_moving_sfx_dc660976.mp4';

const ROAD_ROLLER_SFX_URL =
  '/assets/aistudio/road_roller_29e19772.mp4';

const GOJO_DOMAIN_SFX_URL =
  '/assets/aistudio/gojo_domain_a25871c4.mp4';

const CLEAVE_SFX_URL =
  '/assets/aistudio/cleave_sfx_f0041e47.mp4';

const SUKUNA_MOVE_SFX_URL =
  '/assets/aistudio/sukuna_move_5075d275.mp4';

const SUKUNA_CAPTURE_SFX_URL =
  '/assets/aistudio/taking_sfx_sakuna_5346c3df.mp4';

const MALEVOLENT_SHRINE_SFX_URL =
  '/assets/aistudio/malevolent_shrine_e79a4793.mp4';

const MALEVOLENT_SHRINE_LOOP_SFX_URL =
  '/assets/aistudio/domain_slice_sfx_cb7fd84b.mp4';

const TABLE_FLIP_SFX_URL =
  '/assets/aistudio/table_flip_97fe05cf.mp4';

const SAITAMA_BLOCK_SFX_URL =
  '/assets/aistudio/saitama_block_sfx_f936f966.mp4';

const GOJO_BLOCK_SFX_URL =
  '/assets/aistudio/gojo_block_sfx_f788d7d0.mp4';

type CustomSfxKey =
  | 'za_warudo'
  | 'dio_timeskip'
  | 'dio_capture'
  | 'hollow_purple'
  | 'serious_punch'
  | 'saitama_capture'
  | 'saitama_move'
  | 'saitama_block'
  | 'gojo_capture'
  | 'gojo_move'
  | 'gojo_block'
  | 'road_roller'
  | 'unlimited_void'
  | 'cleave'
  | 'sukuna_move'
  | 'sukuna_capture'
  | 'malevolent_shrine'
  | 'malevolent_shrine_loop'
  | 'serious_table_flip';

interface CustomSfxEntry {
  url: string;
  volume: number;
  el: HTMLAudioElement | null;
  unlocked: boolean;
  unlocking: boolean;
  isPlaying: boolean;
  playEpoch: number;
  rawBytes: ArrayBuffer | null;
  rawPromise: Promise<ArrayBuffer | null> | null;
  buffer: AudioBuffer | null;
  decodePromise: Promise<AudioBuffer | null> | null;
  activeSource: AudioBufferSourceNode | null;
}

const CUSTOM_SFX_SPECS: Record<CustomSfxKey, { url: string; volume: number }> = {
  za_warudo: { url: ZA_WARUDO_SFX_URL, volume: 0.9 },
  dio_timeskip: { url: DIO_TIMESKIP_SFX_URL, volume: 0.92 },
  dio_capture: { url: DIO_CAPTURE_SFX_URL, volume: 0.95 },
  hollow_purple: { url: HOLLOW_PURPLE_SFX_URL, volume: 0.92 },
  serious_punch: { url: SERIOUS_PUNCH_SFX_URL, volume: 0.96 },
  saitama_capture: { url: SAITAMA_CAPTURE_SFX_URL, volume: 0.95 },
  saitama_move: { url: SAITAMA_MOVE_SFX_URL, volume: 0.92 },
  saitama_block: { url: SAITAMA_BLOCK_SFX_URL, volume: 0.95 },
  gojo_capture: { url: GOJO_CAPTURE_SFX_URL, volume: 0.95 },
  gojo_move: { url: GOJO_MOVE_SFX_URL, volume: 0.92 },
  gojo_block: { url: GOJO_BLOCK_SFX_URL, volume: 0.95 },
  road_roller: { url: ROAD_ROLLER_SFX_URL, volume: 0.96 },
  unlimited_void: { url: GOJO_DOMAIN_SFX_URL, volume: 0.96 },
  cleave: { url: CLEAVE_SFX_URL, volume: 0.96 },
  sukuna_move: { url: SUKUNA_MOVE_SFX_URL, volume: 0.92 },
  sukuna_capture: { url: SUKUNA_CAPTURE_SFX_URL, volume: 0.95 },
  malevolent_shrine: { url: MALEVOLENT_SHRINE_SFX_URL, volume: 0.98 },
  malevolent_shrine_loop: { url: MALEVOLENT_SHRINE_LOOP_SFX_URL, volume: 0.28 },
  serious_table_flip: { url: TABLE_FLIP_SFX_URL, volume: 0.98 },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private ctxPrimed = false;
  private muted = false;
  private listenersInstalled = false;
  private customSfx: Record<CustomSfxKey, CustomSfxEntry>;
  private loopingDesired: Partial<Record<CustomSfxKey, boolean>> = {};

  constructor() {
    this.customSfx = {
      za_warudo: this.createCustomEntry(CUSTOM_SFX_SPECS.za_warudo),
      dio_timeskip: this.createCustomEntry(CUSTOM_SFX_SPECS.dio_timeskip),
      dio_capture: this.createCustomEntry(CUSTOM_SFX_SPECS.dio_capture),
      hollow_purple: this.createCustomEntry(CUSTOM_SFX_SPECS.hollow_purple),
      serious_punch: this.createCustomEntry(CUSTOM_SFX_SPECS.serious_punch),
      saitama_capture: this.createCustomEntry(CUSTOM_SFX_SPECS.saitama_capture),
      saitama_move: this.createCustomEntry(CUSTOM_SFX_SPECS.saitama_move),
      saitama_block: this.createCustomEntry(CUSTOM_SFX_SPECS.saitama_block),
      gojo_capture: this.createCustomEntry(CUSTOM_SFX_SPECS.gojo_capture),
      gojo_move: this.createCustomEntry(CUSTOM_SFX_SPECS.gojo_move),
      gojo_block: this.createCustomEntry(CUSTOM_SFX_SPECS.gojo_block),
      road_roller: this.createCustomEntry(CUSTOM_SFX_SPECS.road_roller),
      unlimited_void: this.createCustomEntry(CUSTOM_SFX_SPECS.unlimited_void),
      cleave: this.createCustomEntry(CUSTOM_SFX_SPECS.cleave),
      sukuna_move: this.createCustomEntry(CUSTOM_SFX_SPECS.sukuna_move),
      sukuna_capture: this.createCustomEntry(CUSTOM_SFX_SPECS.sukuna_capture),
      malevolent_shrine: this.createCustomEntry(CUSTOM_SFX_SPECS.malevolent_shrine),
      malevolent_shrine_loop: this.createCustomEntry(CUSTOM_SFX_SPECS.malevolent_shrine_loop),
      serious_table_flip: this.createCustomEntry(CUSTOM_SFX_SPECS.serious_table_flip),
    };

    if (typeof window !== 'undefined') {
      this.installUnlockListeners();
      // Pre-fetch custom SFX bytes immediately so AudioContext.decodeAudioData
      // can decode instantly as soon as the mobile user interacts.
      (Object.keys(this.customSfx) as CustomSfxKey[]).forEach((key) => {
        void this.prefetchRawBytes(key);
      });
    }
  }

  private createCustomEntry(spec: { url: string; volume: number }): CustomSfxEntry {
    let el: HTMLAudioElement | null = null;
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      try {
        el = new Audio(spec.url);
        el.preload = 'auto';
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', '');
        (el as HTMLMediaElement & { playsInline?: boolean }).playsInline = true;
      } catch {
        el = null;
      }
    }
    return {
      url: spec.url,
      volume: spec.volume,
      el,
      unlocked: false,
      unlocking: false,
      isPlaying: false,
      playEpoch: 0,
      rawBytes: null,
      rawPromise: null,
      buffer: null,
      decodePromise: null,
      activeSource: null,
    };
  }

  private installUnlockListeners() {
    if (this.listenersInstalled || typeof window === 'undefined') return;
    this.listenersInstalled = true;

    const onUserGesture = () => {
      this.unlock();
    };

    const gestureEvents: Array<keyof WindowEventMap> = [
      'touchend',
      'pointerup',
      'click',
      'keydown',
      'pointerdown',
      'touchstart',
    ];
    for (const evt of gestureEvents) {
      window.addEventListener(evt, onUserGesture, { capture: true, passive: true });
    }

    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
          this.ctx.resume().catch(() => {});
        }
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
    window.addEventListener('pageshow', onVisibility);
  }

  /**
   * Unlocks Web Audio API and primes custom HTMLAudioElement fallbacks inside a
   * mobile user gesture (`touchend` / `pointerup` / `click`) so delayed AI moves
   * and instant player skills play reliably on iOS Safari & Android Chrome.
   */
  public unlock() {
    if (typeof window === 'undefined') return;

    const ctx = this.ensureRawCtx();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            this.primeCtxSilence(ctx);
            this.decodeAllCustomSfx();
          })
          .catch(() => {});
      } else {
        this.primeCtxSilence(ctx);
        this.decodeAllCustomSfx();
      }
    }

    (Object.keys(this.customSfx) as CustomSfxKey[]).forEach((key) => {
      const entry = this.customSfx[key];
      const el = entry.el;
      if (!el || entry.unlocked || entry.unlocking || entry.isPlaying) return;

      const epoch = entry.playEpoch;
      entry.unlocking = true;
      const prevMuted = el.muted;
      el.muted = true;
      try {
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            entry.unlocking = false;
            entry.unlocked = true;
            // Only pause & rewind if a real custom SFX did not start while priming
            if (entry.playEpoch === epoch) {
              try {
                el.pause();
                if (el.readyState >= 1) {
                  el.currentTime = 0;
                }
              } catch {
                // Ignore seek restrictions on mobile WebKit
              }
              el.muted = prevMuted;
            }
          }).catch(() => {
            entry.unlocking = false;
            if (entry.playEpoch === epoch) {
              el.muted = prevMuted;
            }
          });
        } else {
          entry.unlocking = false;
        }
      } catch {
        entry.unlocking = false;
        if (entry.playEpoch === epoch) {
          el.muted = prevMuted;
        }
      }
    });

    this.resumeDesiredLoops();
  }

  private primeCtxSilence(ctx: AudioContext) {
    if (this.ctxPrimed || ctx.state !== 'running') return;
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      this.ctxPrimed = true;
    } catch {
      // Ignore if context is not yet writable
    }
  }

  private prefetchRawBytes(key: CustomSfxKey): Promise<ArrayBuffer | null> {
    const entry = this.customSfx[key];
    if (entry.rawBytes) return Promise.resolve(entry.rawBytes);
    if (entry.rawPromise) return entry.rawPromise;
    if (typeof fetch !== 'function') return Promise.resolve(null);

    entry.rawPromise = fetch(entry.url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (buf && buf.byteLength > 0) {
          entry.rawBytes = buf;
          return buf;
        }
        return null;
      })
      .catch(() => null);

    return entry.rawPromise;
  }

  private decodeAllCustomSfx() {
    (Object.keys(this.customSfx) as CustomSfxKey[]).forEach((key) => {
      void this.ensureDecodedBuffer(key);
    });
  }

  private ensureDecodedBuffer(key: CustomSfxKey): Promise<AudioBuffer | null> {
    const entry = this.customSfx[key];
    if (entry.buffer) return Promise.resolve(entry.buffer);
    if (entry.decodePromise) return entry.decodePromise;

    const ctx = this.ensureRawCtx();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }

    entry.decodePromise = this.prefetchRawBytes(key)
      .then((bytes) => {
        if (!bytes) return null;
        // Slice so AudioBuffer decoding never detaches the cached rawBytes,
        // and support both Promise and callback decodeAudioData for older iOS Safari.
        const copy = bytes.slice(0);
        return new Promise<AudioBuffer | null>((resolve, reject) => {
          try {
            const maybePromise = ctx.decodeAudioData(
              copy,
              (decoded) => resolve(decoded),
              (err) => reject(err)
            );
            if (maybePromise && typeof maybePromise.then === 'function') {
              maybePromise.then(resolve, reject);
            }
          } catch (err) {
            reject(err);
          }
        });
      })
      .then((decoded) => {
        if (decoded) {
          entry.buffer = decoded;
        }
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        if (!entry.buffer) {
          entry.decodePromise = null;
        }
      });

    return entry.decodePromise;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      (Object.keys(this.customSfx) as CustomSfxKey[]).forEach((key) => {
        this.stopCustomSfx(key);
      });
    } else {
      this.resumeDesiredLoops();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMalevolentShrineLoopActive(active: boolean) {
    this.setLoopingCustomSfx('malevolent_shrine_loop', active);
  }

  private setLoopingCustomSfx(key: CustomSfxKey, active: boolean) {
    this.loopingDesired[key] = active;
    if (!active) {
      this.stopCustomSfx(key);
      return;
    }
    if (this.muted || typeof window === 'undefined') return;
    const entry = this.customSfx[key];
    if (entry.activeSource || entry.isPlaying) return;
    this.startLoopingCustomSfx(key);
  }

  private resumeDesiredLoops() {
    if (this.muted || typeof window === 'undefined') return;
    (Object.keys(this.loopingDesired) as CustomSfxKey[]).forEach((key) => {
      if (!this.loopingDesired[key]) return;
      const entry = this.customSfx[key];
      if (!entry.activeSource && !entry.isPlaying) {
        this.startLoopingCustomSfx(key);
      }
    });
  }

  private startLoopingCustomSfx(key: CustomSfxKey) {
    if (this.muted || !this.loopingDesired[key] || typeof window === 'undefined') return;
    const entry = this.customSfx[key];
    this.stopCustomSfx(key);
    const epoch = entry.playEpoch;

    const ctx = this.getCtx();
    if (ctx && entry.buffer) {
      const startLoopBuffer = (activeCtx: AudioContext, buffer: AudioBuffer) => {
        if (this.muted || !this.loopingDesired[key] || entry.playEpoch !== epoch) return;
        try {
          const src = activeCtx.createBufferSource();
          const gain = activeCtx.createGain();
          src.buffer = buffer;
          src.loop = true;
          const now = activeCtx.currentTime;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(entry.volume, now + 1.1);
          src.connect(gain).connect(activeCtx.destination);
          entry.activeSource = src;
          entry.isPlaying = true;
          src.onended = () => {
            if (entry.activeSource === src) {
              entry.activeSource = null;
              entry.isPlaying = false;
            }
          };
          src.start(0);
        } catch {
          this.playHtmlAudioLoopFallback(key, epoch);
        }
      };

      if (ctx.state === 'running') {
        startLoopBuffer(ctx, entry.buffer);
        return;
      }

      ctx
        .resume()
        .then(() => {
          if (this.muted || !this.loopingDesired[key] || entry.playEpoch !== epoch) return;
          if (this.ctx && this.ctx.state === 'running' && entry.buffer) {
            this.primeCtxSilence(this.ctx);
            startLoopBuffer(this.ctx, entry.buffer);
          } else {
            this.playHtmlAudioLoopFallback(key, epoch);
          }
        })
        .catch(() => {
          this.playHtmlAudioLoopFallback(key, epoch);
        });
      return;
    }

    // Trigger background decode for sample-accurate looping on subsequent starts,
    // while starting immediate HTMLAudioElement loop now.
    void this.ensureDecodedBuffer(key);
    this.playHtmlAudioLoopFallback(key, epoch);
  }

  private playHtmlAudioLoopFallback(key: CustomSfxKey, epoch: number) {
    if (this.muted || !this.loopingDesired[key] || typeof window === 'undefined') return;
    const entry = this.customSfx[key];
    if (entry.playEpoch !== epoch) return;

    try {
      if (!entry.el) {
        entry.el = this.createCustomEntry(CUSTOM_SFX_SPECS[key]).el;
      }
      const el = entry.el;
      if (!el) return;

      el.muted = false;
      el.loop = true;
      el.volume = 0.01;
      entry.isPlaying = true;

      const fadeDurationMs = 1100;
      const fadeStartTs = performance.now();
      const stepFade = (nowTs: number) => {
        if (entry.playEpoch !== epoch || !this.loopingDesired[key] || this.muted) return;
        const t = Math.min(1, Math.max(0, (nowTs - fadeStartTs) / fadeDurationMs));
        try {
          el.volume = Math.min(1, Math.max(0, 0.01 + (entry.volume - 0.01) * t));
        } catch {
          // Ignore volume assignment on restricted mobile elements
        }
        if (t < 1) {
          requestAnimationFrame(stepFade);
        }
      };
      requestAnimationFrame(stepFade);

      el.onended = () => {
        if (entry.playEpoch !== epoch) return;
        if (this.loopingDesired[key] && !this.muted) {
          try {
            el.currentTime = 0;
            const retry = el.play();
            if (retry && typeof retry.catch === 'function') {
              retry.catch(() => {
                if (entry.playEpoch === epoch) entry.isPlaying = false;
              });
            }
          } catch {
            entry.isPlaying = false;
          }
        } else {
          entry.isPlaying = false;
        }
      };

      if (el.readyState >= 1) {
        try {
          el.currentTime = 0;
        } catch {
          // Ignore unseekable state
        }
      }
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          entry.unlocked = true;
        }).catch(() => {
          if (entry.playEpoch === epoch) {
            entry.isPlaying = false;
          }
        });
      }
    } catch {
      entry.isPlaying = false;
    }
  }

  private stopCustomSfx(key: CustomSfxKey) {
    const entry = this.customSfx[key];
    entry.playEpoch += 1;
    entry.isPlaying = false;
    if (entry.activeSource) {
      try {
        entry.activeSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      entry.activeSource = null;
    }
    if (entry.el) {
      try {
        entry.el.loop = false;
        entry.el.pause();
        if (entry.el.readyState >= 1) {
          entry.el.currentTime = 0;
        }
      } catch {
        // Ignore unbuffered seek errors on mobile
      }
    }
  }

  private ensureRawCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const ctx = this.ensureRawCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /**
   * Executes Web Audio synthesis immediately when AudioContext is running, or awaits
   * `.resume()` when suspended on mobile so short sounds are never swallowed.
   */
  private withCtx(fn: (ctx: AudioContext) => void) {
    const ctx = this.getCtx();
    if (!ctx || this.muted) return;
    if (ctx.state === 'running') {
      fn(ctx);
      return;
    }
    ctx
      .resume()
      .then(() => {
        if (!this.muted && this.ctx && this.ctx.state === 'running') {
          this.primeCtxSilence(this.ctx);
          fn(this.ctx);
        }
      })
      .catch(() => {});
  }

  private playCustomSfx(key: CustomSfxKey, fallbackSynth: () => void) {
    if (this.muted || typeof window === 'undefined') return;
    const entry = this.customSfx[key];
    this.stopCustomSfx(key);
    const epoch = entry.playEpoch;

    const ctx = this.getCtx();
    if (ctx && entry.buffer) {
      const startBuffer = (activeCtx: AudioContext, buffer: AudioBuffer) => {
        if (this.muted || entry.playEpoch !== epoch) return;
        try {
          const src = activeCtx.createBufferSource();
          const gain = activeCtx.createGain();
          src.buffer = buffer;
          gain.gain.value = entry.volume;
          src.connect(gain).connect(activeCtx.destination);
          entry.activeSource = src;
          src.onended = () => {
            if (entry.activeSource === src) {
              entry.activeSource = null;
            }
          };
          src.start(0);
        } catch {
          this.playHtmlAudioFallback(key, epoch, fallbackSynth);
        }
      };

      if (ctx.state === 'running') {
        startBuffer(ctx, entry.buffer);
        return;
      }

      ctx
        .resume()
        .then(() => {
          if (this.muted || entry.playEpoch !== epoch) return;
          if (this.ctx && this.ctx.state === 'running' && entry.buffer) {
            this.primeCtxSilence(this.ctx);
            startBuffer(this.ctx, entry.buffer);
          } else {
            this.playHtmlAudioFallback(key, epoch, fallbackSynth);
          }
        })
        .catch(() => {
          this.playHtmlAudioFallback(key, epoch, fallbackSynth);
        });
      return;
    }

    // Buffer not yet decoded (first trigger or unsupported container): trigger decode for next time
    // and immediately attempt mobile-safe HTMLAudioElement playback.
    void this.ensureDecodedBuffer(key);
    this.playHtmlAudioFallback(key, epoch, fallbackSynth);
  }

  private playHtmlAudioFallback(key: CustomSfxKey, epoch: number, fallbackSynth: () => void) {
    if (this.muted || typeof window === 'undefined') return;
    const entry = this.customSfx[key];
    if (entry.playEpoch !== epoch) return;

    try {
      if (!entry.el) {
        entry.el = this.createCustomEntry(CUSTOM_SFX_SPECS[key]).el;
      }
      const el = entry.el;
      if (!el) {
        fallbackSynth();
        return;
      }

      el.muted = false;
      el.volume = entry.volume;
      entry.isPlaying = true;
      el.onended = () => {
        if (entry.playEpoch === epoch) entry.isPlaying = false;
      };
      // Guard currentTime reset: iOS Safari & Chrome Mobile throw InvalidStateError when readyState === 0
      if (el.readyState >= 1) {
        try {
          el.currentTime = 0;
        } catch {
          // Ignore unseekable state
        }
      }
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          entry.unlocked = true;
        }).catch(() => {
          if (entry.playEpoch === epoch) {
            entry.isPlaying = false;
            fallbackSynth();
          }
        });
      }
    } catch {
      entry.isPlaying = false;
      fallbackSynth();
    }
  }

  public playMove() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.055);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  public playCapture() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;

      // Crisp wooden clack + low thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.09);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);

      this.playNoiseBurstOnCtx(ctx, 0.05, 900, 0.14);
    });
  }

  public playCastle() {
    this.playMove();
    setTimeout(() => this.playMove(), 95);
  }

  public playCheck() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(690, now + 0.06);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    });
  }

  public playPromote() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    });
  }

  public playGameEnd(won: boolean) {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const notes = won ? [392, 523.25, 659.25, 783.99] : [349.23, 311.13, 277.18, 220];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.11;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.35);
      });
    });
  }

  public playChatMessage(isIncoming = true) {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      if (isIncoming) {
        // Crisp, gentle two-note chime (E5 -> A5) for incoming chat messages
        const notes = [659.25, 880];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + idx * 0.068;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.15, t + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.18);
        });
      } else {
        // Subtle soft pop when sending your own message
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.05);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      }
    });
  }

  public playMatchJoined() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;

      // Warm low body chord hit (C4 + G4) for board-ready presence
      [261.63, 392.0].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      });

      // Crisp rising match-ready fanfare (C5 -> E5 -> G5 -> C6)
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.065;
        osc.type = idx === notes.length - 1 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        const peak = idx === notes.length - 1 ? 0.18 : 0.14;
        const dur = idx === notes.length - 1 ? 0.36 : 0.18;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(peak, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    });
  }

  private playZaWarudoSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const bass = ctx.createOscillator();
      const bg = ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(175, now);
      bass.frequency.exponentialRampToValueAtTime(28, now + 0.65);
      bg.gain.setValueAtTime(0.32, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      bass.connect(bg).connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.72);
    });
  }

  private playSaitamaNormalPunchSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(165, now);
      thump.frequency.exponentialRampToValueAtTime(34, now + 0.24);
      tg.gain.setValueAtTime(0.36, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      thump.connect(tg).connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.28);
      this.playNoiseBurstOnCtx(ctx, 0.16, 720, 0.24, 0);
    });
  }

  public playSaitamaNormalPunch() {
    this.stopCustomSfx('saitama_move');
    this.playCustomSfx('saitama_capture', () => this.playSaitamaNormalPunchSynthFallback());
  }

  private playSaitamaDashSynthFallback() {
    this.withCtx((ctx) => {
      this.playNoiseBurstOnCtx(ctx, 0.14, 1500, 0.14, 0);
    });
  }

  public playSaitamaDash() {
    this.stopCustomSfx('saitama_capture');
    this.playCustomSfx('saitama_move', () => this.playSaitamaDashSynthFallback());
  }

  private playGojoMoveSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Crystalline spatial compression shimmer
      [660, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.03;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.14);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
      this.playNoiseBurstOnCtx(ctx, 0.12, 2600, 0.08, 0);
    });
  }

  public playGojoMove() {
    this.stopCustomSfx('gojo_capture');
    this.playCustomSfx('gojo_move', () => this.playGojoMoveSynthFallback());
  }

  private playGojoCaptureSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Lapse: Blue gravitational snap + high Six Eyes harmonic chime
      const snap = ctx.createOscillator();
      const sg = ctx.createGain();
      snap.type = 'sine';
      snap.frequency.setValueAtTime(240, now);
      snap.frequency.exponentialRampToValueAtTime(44, now + 0.22);
      sg.gain.setValueAtTime(0.32, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      snap.connect(sg).connect(ctx.destination);
      snap.start(now);
      snap.stop(now + 0.26);

      const chime = ctx.createOscillator();
      const cg = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(1174.66, now);
      chime.frequency.exponentialRampToValueAtTime(587.33, now + 0.19);
      cg.gain.setValueAtTime(0.13, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      chime.connect(cg).connect(ctx.destination);
      chime.start(now);
      chime.stop(now + 0.23);
      this.playNoiseBurstOnCtx(ctx, 0.14, 1800, 0.15, 0);
    });
  }

  public playGojoCapture() {
    this.stopCustomSfx('gojo_move');
    this.playCustomSfx('gojo_capture', () => this.playGojoCaptureSynthFallback());
  }

  public playGojoBlock() {
    this.playCustomSfx('gojo_block', () => this.playCheck());
  }

  public playSaitamaBlock() {
    this.playCustomSfx('saitama_block', () => this.playCheck());
  }

  public playBlockedCapture(heroId?: string) {
    if (heroId === 'gojo') {
      this.playGojoBlock();
      return;
    }
    if (heroId === 'saitama') {
      this.playSaitamaBlock();
      return;
    }
    this.playCheck();
  }

  private playSukunaMoveSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Ominous low cursed shadow dash + faint razor hiss
      const low = ctx.createOscillator();
      const lg = ctx.createGain();
      low.type = 'sawtooth';
      low.frequency.setValueAtTime(135, now);
      low.frequency.exponentialRampToValueAtTime(58, now + 0.13);
      lg.gain.setValueAtTime(0.14, now);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      low.connect(lg).connect(ctx.destination);
      low.start(now);
      low.stop(now + 0.16);
      this.playNoiseBurstOnCtx(ctx, 0.11, 1900, 0.1, 0.01);
    });
  }

  public playSukunaMove() {
    this.playCustomSfx('sukuna_move', () => this.playSukunaMoveSynthFallback());
  }

  private playSukunaCaptureSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Twin Dismantle razor cross-slashes + heavy cursed execution thud
      this.playSlashOnCtx(ctx, 0);
      this.playSlashOnCtx(ctx, 0.065);
      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(150, now + 0.04);
      thud.frequency.exponentialRampToValueAtTime(38, now + 0.24);
      tg.gain.setValueAtTime(0.28, now + 0.04);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      thud.connect(tg).connect(ctx.destination);
      thud.start(now + 0.04);
      thud.stop(now + 0.28);
    });
  }

  public playSukunaCapture() {
    this.stopCustomSfx('sukuna_move');
    this.playCustomSfx('sukuna_capture', () => this.playSukunaCaptureSynthFallback());
  }

  private playDioTimeSkipSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const warp = ctx.createOscillator();
      const wg = ctx.createGain();
      warp.type = 'sawtooth';
      warp.frequency.setValueAtTime(290, now);
      warp.frequency.exponentialRampToValueAtTime(42, now + 0.26);
      wg.gain.setValueAtTime(0.28, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      warp.connect(wg).connect(ctx.destination);
      warp.start(now);
      warp.stop(now + 0.32);
      this.playNoiseBurstOnCtx(ctx, 0.14, 1100, 0.18, 0);
    });
  }

  public playDioTimeSkip() {
    this.playCustomSfx('dio_timeskip', () => this.playDioTimeSkipSynthFallback());
  }

  private playDioCaptureSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const punch = ctx.createOscillator();
      const pg = ctx.createGain();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(195, now);
      punch.frequency.exponentialRampToValueAtTime(36, now + 0.19);
      pg.gain.setValueAtTime(0.32, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      punch.connect(pg).connect(ctx.destination);
      punch.start(now);
      punch.stop(now + 0.24);
    });
  }

  public playDioCapture() {
    // Never play the moving Time Skip SFX when DIO captures a piece
    this.stopCustomSfx('dio_timeskip');
    this.playCustomSfx('dio_capture', () => this.playDioCaptureSynthFallback());
  }

  public playKingCrimsonMove() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Low sub-bass reality skip drop
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(165, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.24);
      sg.gain.setValueAtTime(0.01, now);
      sg.gain.linearRampToValueAtTime(0.22, now + 0.03);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      sub.connect(sg).connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.29);
      this.playNoiseBurstOnCtx(ctx, 0.11, 1400, 0.15, 0.02);
    });
  }

  public playKingCrimsonCapture() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Heavy crimson ambush chop impact
      const impact = ctx.createOscillator();
      const ig = ctx.createGain();
      impact.type = 'triangle';
      impact.frequency.setValueAtTime(240, now);
      impact.frequency.exponentialRampToValueAtTime(38, now + 0.21);
      ig.gain.setValueAtTime(0.32, now);
      ig.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      impact.connect(ig).connect(ctx.destination);
      impact.start(now);
      impact.stop(now + 0.26);

      // Sharp crimson slice transient
      const slice = ctx.createOscillator();
      const slg = ctx.createGain();
      slice.type = 'sawtooth';
      slice.frequency.setValueAtTime(1180, now + 0.01);
      slice.frequency.exponentialRampToValueAtTime(290, now + 0.13);
      slg.gain.setValueAtTime(0.14, now + 0.01);
      slg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      slice.connect(slg).connect(ctx.destination);
      slice.start(now + 0.01);
      slice.stop(now + 0.16);
      this.playNoiseBurstOnCtx(ctx, 0.13, 2100, 0.2, 0.01);
    });
  }

  private playHollowPurpleSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;

      // Phase 1 (0.0s - 1.2s): Blue + Red dual harmonic convergence
      const blueOsc = ctx.createOscillator();
      const blueGain = ctx.createGain();
      blueOsc.type = 'sine';
      blueOsc.frequency.setValueAtTime(330, now);
      blueOsc.frequency.exponentialRampToValueAtTime(780, now + 1.2);
      blueGain.gain.setValueAtTime(0.01, now);
      blueGain.gain.linearRampToValueAtTime(0.14, now + 0.45);
      blueGain.gain.exponentialRampToValueAtTime(0.001, now + 1.26);
      blueOsc.connect(blueGain).connect(ctx.destination);
      blueOsc.start(now);
      blueOsc.stop(now + 1.28);

      const redOsc = ctx.createOscillator();
      const redGain = ctx.createGain();
      redOsc.type = 'triangle';
      redOsc.frequency.setValueAtTime(195, now);
      redOsc.frequency.exponentialRampToValueAtTime(520, now + 1.2);
      redGain.gain.setValueAtTime(0.01, now);
      redGain.gain.linearRampToValueAtTime(0.14, now + 0.45);
      redGain.gain.exponentialRampToValueAtTime(0.001, now + 1.26);
      redOsc.connect(redGain).connect(ctx.destination);
      redOsc.start(now);
      redOsc.stop(now + 1.28);

      // Phase 2 (1.2s - 1.85s): Fusion chime & Imaginary Mass charge rumble
      const fuse = ctx.createOscillator();
      const fg = ctx.createGain();
      fuse.type = 'sine';
      fuse.frequency.setValueAtTime(1040, now + 1.2);
      fuse.frequency.exponentialRampToValueAtTime(420, now + 1.85);
      fg.gain.setValueAtTime(0.2, now + 1.2);
      fg.gain.exponentialRampToValueAtTime(0.001, now + 1.88);
      fuse.connect(fg).connect(ctx.destination);
      fuse.start(now + 1.2);
      fuse.stop(now + 1.9);

      const rumble = ctx.createOscillator();
      const rg = ctx.createGain();
      rumble.type = 'sawtooth';
      rumble.frequency.setValueAtTime(72, now + 1.2);
      rumble.frequency.linearRampToValueAtTime(135, now + 1.85);
      rg.gain.setValueAtTime(0.02, now + 1.2);
      rg.gain.linearRampToValueAtTime(0.22, now + 1.82);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 1.92);
      rumble.connect(rg).connect(ctx.destination);
      rumble.start(now + 1.2);
      rumble.stop(now + 1.94);

      // Phase 3 (1.85s - 2.95s): Hollow Purple launch blast
      const blast = ctx.createOscillator();
      const bg = ctx.createGain();
      blast.type = 'sawtooth';
      blast.frequency.setValueAtTime(180, now + 1.85);
      blast.frequency.exponentialRampToValueAtTime(34, now + 2.85);
      bg.gain.setValueAtTime(0.32, now + 1.85);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 2.92);
      blast.connect(bg).connect(ctx.destination);
      blast.start(now + 1.85);
      blast.stop(now + 2.95);
      this.playNoiseBurstOnCtx(ctx, 0.85, 680, 0.24, 1.85);
    });
  }

  private playSeriousPunchSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;

      // Stage 1 (0.0s - 2.66s): Serious Series aura swell & cocked tension hold throughout voice line
      const pull = ctx.createOscillator();
      const pg = ctx.createGain();
      pull.type = 'sine';
      pull.frequency.setValueAtTime(52, now);
      pull.frequency.exponentialRampToValueAtTime(148, now + 2.55);
      pg.gain.setValueAtTime(0.015, now);
      pg.gain.linearRampToValueAtTime(0.16, now + 2.4);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 2.66);
      pull.connect(pg).connect(ctx.destination);
      pull.start(now);
      pull.stop(now + 2.68);

      // Stage 2 (2.70s - 5.10s): Colossal punch impact & roaring wind-shear shockwave tail
      const boom = ctx.createOscillator();
      const bg = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(185, now + 2.7);
      boom.frequency.exponentialRampToValueAtTime(22, now + 4.35);
      bg.gain.setValueAtTime(0.46, now + 2.7);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 4.55);
      boom.connect(bg).connect(ctx.destination);
      boom.start(now + 2.7);
      boom.stop(now + 4.6);

      const crack = ctx.createOscillator();
      const cg = ctx.createGain();
      crack.type = 'sawtooth';
      crack.frequency.setValueAtTime(255, now + 2.7);
      crack.frequency.exponentialRampToValueAtTime(34, now + 3.25);
      cg.gain.setValueAtTime(0.28, now + 2.7);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 3.3);
      crack.connect(cg).connect(ctx.destination);
      crack.start(now + 2.7);
      crack.stop(now + 3.34);

      this.playNoiseBurstOnCtx(ctx, 0.42, 960, 0.36, 2.7);
      this.playNoiseBurstOnCtx(ctx, 1.9, 410, 0.24, 2.78);
    });
  }

  private playRoadRollerSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const drop = ctx.createOscillator();
      const dg = ctx.createGain();
      drop.type = 'sawtooth';
      drop.frequency.setValueAtTime(340, now + 2.42);
      drop.frequency.exponentialRampToValueAtTime(36, now + 2.82);
      dg.gain.setValueAtTime(0.32, now + 2.42);
      dg.gain.exponentialRampToValueAtTime(0.001, now + 3.25);
      drop.connect(dg).connect(ctx.destination);
      drop.start(now + 2.42);
      drop.stop(now + 3.3);
      this.playNoiseBurstOnCtx(ctx, 0.55, 360, 0.34, 2.74);
    });
  }

  private playUnlimitedVoidSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      const drop = ctx.createOscillator();
      const dg = ctx.createGain();
      drop.type = 'sine';
      drop.frequency.setValueAtTime(118, now + 5.75);
      drop.frequency.exponentialRampToValueAtTime(32, now + 6.75);
      dg.gain.setValueAtTime(0.32, now + 5.75);
      dg.gain.exponentialRampToValueAtTime(0.001, now + 7.1);
      drop.connect(dg).connect(ctx.destination);
      drop.start(now + 5.75);
      drop.stop(now + 7.15);

      [587.33, 880, 1174.66, 1318.51, 1760].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + 5.9 + i * 0.085;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.linearRampToValueAtTime(freq * 1.012, t + 1.45);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.075, t + 0.16);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.65);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 1.7);
      });
    });
  }

  private playCleaveSynthFallback() {
    this.withCtx((ctx) => {
      this.playSlashOnCtx(ctx, 0.88);
      this.playSlashOnCtx(ctx, 0.95);
    });
  }

  private playMalevolentShrineSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Ominous bronze Shrine temple gong + dissonant sub-rumble synced to 2.45s eruption
      const gong = ctx.createOscillator();
      const gg = ctx.createGain();
      gong.type = 'triangle';
      gong.frequency.setValueAtTime(92, now + 2.45);
      gong.frequency.exponentialRampToValueAtTime(40, now + 3.75);
      gg.gain.setValueAtTime(0.34, now + 2.45);
      gg.gain.exponentialRampToValueAtTime(0.001, now + 3.85);
      gong.connect(gg).connect(ctx.destination);
      gong.start(now + 2.45);
      gong.stop(now + 3.9);

      for (let i = 0; i < 12; i++) {
        this.playSlashOnCtx(ctx, 2.7 + i * 0.1);
      }
      this.playNoiseBurstOnCtx(ctx, 0.42, 1400, 0.2, 3.88);
    });
  }

  private playTableFlipSynthFallback() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;
      // Phase 1 (0.15s): Hand slam into chessboard crust
      this.playNoiseBurstOnCtx(ctx, 0.2, 540, 0.24, 0.14);

      // Phase 2 (0.80s - 2.45s): Spreading fracture seismic rumble
      const crackRumble = ctx.createOscillator();
      const crg = ctx.createGain();
      crackRumble.type = 'sawtooth';
      crackRumble.frequency.setValueAtTime(62, now + 0.8);
      crackRumble.frequency.linearRampToValueAtTime(38, now + 2.45);
      crg.gain.setValueAtTime(0.03, now + 0.8);
      crg.gain.linearRampToValueAtTime(0.24, now + 2.4);
      crg.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
      crackRumble.connect(crg).connect(ctx.destination);
      crackRumble.start(now + 0.8);
      crackRumble.stop(now + 2.52);
      this.playNoiseBurstOnCtx(ctx, 0.35, 680, 0.2, 1.9);

      // Phase 3 (2.50s): Cataclysmic earth upheaval & launch roar
      const heave = ctx.createOscillator();
      const hg = ctx.createGain();
      heave.type = 'sine';
      heave.frequency.setValueAtTime(124, now + 2.5);
      heave.frequency.exponentialRampToValueAtTime(26, now + 4.1);
      hg.gain.setValueAtTime(0.4, now + 2.5);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 4.2);
      heave.connect(hg).connect(ctx.destination);
      heave.start(now + 2.5);
      heave.stop(now + 4.25);
      this.playNoiseBurstOnCtx(ctx, 1.4, 340, 0.34, 2.5);

      // Tumbling debris thuds
      [3.6, 4.1, 4.65, 5.15].forEach((offset, idx) => {
        this.playNoiseBurstOnCtx(ctx, 0.18, 250 + idx * 45, 0.18 - idx * 0.025, offset);
      });
    });
  }

  public playSkill(skillId: SkillId) {
    if (this.muted || typeof window === 'undefined') return;

    if (skillId === 'za_warudo') {
      this.playCustomSfx('za_warudo', () => this.playZaWarudoSynthFallback());
      return;
    }

    if (skillId === 'hollow_purple') {
      this.playCustomSfx('hollow_purple', () => this.playHollowPurpleSynthFallback());
      return;
    }

    if (skillId === 'serious_punch') {
      this.playCustomSfx('serious_punch', () => this.playSeriousPunchSynthFallback());
      return;
    }

    if (skillId === 'road_roller') {
      this.playCustomSfx('road_roller', () => this.playRoadRollerSynthFallback());
      return;
    }

    if (skillId === 'unlimited_void') {
      this.playCustomSfx('unlimited_void', () => this.playUnlimitedVoidSynthFallback());
      return;
    }

    if (skillId === 'cleave') {
      this.playCustomSfx('cleave', () => this.playCleaveSynthFallback());
      return;
    }

    if (skillId === 'malevolent_shrine') {
      this.playCustomSfx('malevolent_shrine', () => this.playMalevolentShrineSynthFallback());
      return;
    }

    if (skillId === 'serious_table_flip') {
      this.playCustomSfx('serious_table_flip', () => this.playTableFlipSynthFallback());
      return;
    }

    this.withCtx((ctx) => {
      const now = ctx.currentTime;

      switch (skillId) {
        case 'star_finger': {
          // Star Platinum charge shimmer -> razor-sharp twin-finger lance snap -> piercing burst
          const charge = ctx.createOscillator();
          const cg = ctx.createGain();
          charge.type = 'sawtooth';
          charge.frequency.setValueAtTime(320, now);
          charge.frequency.exponentialRampToValueAtTime(1480, now + 0.18);
          cg.gain.setValueAtTime(0.01, now);
          cg.gain.linearRampToValueAtTime(0.18, now + 0.04);
          cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          charge.connect(cg).connect(ctx.destination);
          charge.start(now);
          charge.stop(now + 0.26);

          // Piercing lance snap & harmonic ring
          const lance = ctx.createOscillator();
          const lg = ctx.createGain();
          lance.type = 'triangle';
          lance.frequency.setValueAtTime(1680, now + 0.14);
          lance.frequency.exponentialRampToValueAtTime(220, now + 0.56);
          lg.gain.setValueAtTime(0.001, now + 0.14);
          lg.gain.linearRampToValueAtTime(0.24, now + 0.17);
          lg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
          lance.connect(lg).connect(ctx.destination);
          lance.start(now + 0.14);
          lance.stop(now + 0.62);

          // Punchy sub impact + crisp air crack
          const punch = ctx.createOscillator();
          const pg = ctx.createGain();
          punch.type = 'sine';
          punch.frequency.setValueAtTime(150, now + 0.15);
          punch.frequency.exponentialRampToValueAtTime(42, now + 0.48);
          pg.gain.setValueAtTime(0.26, now + 0.15);
          pg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
          punch.connect(pg).connect(ctx.destination);
          punch.start(now + 0.15);
          punch.stop(now + 0.54);

          this.playNoiseBurstOnCtx(ctx, 0.14, 2400, 0.2, 0.14);
          break;
        }
        case 'time_erase': {
          // Iconic bass-drop time tear + eerie crimson void chord + glitch pulses
          const bass = ctx.createOscillator();
          const bg = ctx.createGain();
          bass.type = 'sawtooth';
          bass.frequency.setValueAtTime(190, now);
          bass.frequency.exponentialRampToValueAtTime(28, now + 0.72);
          bg.gain.setValueAtTime(0.01, now);
          bg.gain.linearRampToValueAtTime(0.28, now + 0.05);
          bg.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
          bass.connect(bg).connect(ctx.destination);
          bass.start(now);
          bass.stop(now + 0.88);

          // Glitch stutter crackles
          this.playNoiseBurstOnCtx(ctx, 0.16, 1800, 0.22, 0.02);
          this.playNoiseBurstOnCtx(ctx, 0.12, 2600, 0.18, 0.22);

          // Eerie crimson void dissonant swell
          [110, 155.56, 207.65].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = idx === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, now + 0.18);
            osc.frequency.linearRampToValueAtTime(freq * 0.94, now + 1.45);
            g.gain.setValueAtTime(0.001, now + 0.18);
            g.gain.linearRampToValueAtTime(0.11, now + 0.45);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
            osc.connect(g).connect(ctx.destination);
            osc.start(now + 0.18);
            osc.stop(now + 1.58);
          });
          break;
        }

        case 'crimson_chop': {
          // Time-skip double pulse followed by razor-sharp crimson chop slash
          const skip = ctx.createOscillator();
          const skg = ctx.createGain();
          skip.type = 'sawtooth';
          skip.frequency.setValueAtTime(210, now);
          skip.frequency.exponentialRampToValueAtTime(42, now + 0.18);
          skg.gain.setValueAtTime(0.24, now);
          skg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          skip.connect(skg).connect(ctx.destination);
          skip.start(now);
          skip.stop(now + 0.22);

          // Razor chop sweep at +0.16s
          const chop = ctx.createOscillator();
          const cg = ctx.createGain();
          chop.type = 'sawtooth';
          chop.frequency.setValueAtTime(1550, now + 0.16);
          chop.frequency.exponentialRampToValueAtTime(120, now + 0.42);
          cg.gain.setValueAtTime(0.22, now + 0.16);
          cg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
          chop.connect(cg).connect(ctx.destination);
          chop.start(now + 0.16);
          chop.stop(now + 0.48);

          const thud = ctx.createOscillator();
          const tg = ctx.createGain();
          thud.type = 'sine';
          thud.frequency.setValueAtTime(160, now + 0.18);
          thud.frequency.exponentialRampToValueAtTime(34, now + 0.48);
          tg.gain.setValueAtTime(0.32, now + 0.18);
          tg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
          thud.connect(tg).connect(ctx.destination);
          thud.start(now + 0.18);
          thud.stop(now + 0.54);

          this.playNoiseBurstOnCtx(ctx, 0.18, 2400, 0.24, 0.16);
          break;
        }

        case 'laser_eye': {
          // Crisp twin high-energy crimson laser zap + scorch crackle
          const beamA = ctx.createOscillator();
          const ga = ctx.createGain();
          beamA.type = 'sawtooth';
          beamA.frequency.setValueAtTime(1920, now);
          beamA.frequency.exponentialRampToValueAtTime(240, now + 0.32);
          ga.gain.setValueAtTime(0.01, now);
          ga.gain.linearRampToValueAtTime(0.22, now + 0.015);
          ga.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
          beamA.connect(ga).connect(ctx.destination);
          beamA.start(now);
          beamA.stop(now + 0.38);

          const beamB = ctx.createOscillator();
          const gb = ctx.createGain();
          beamB.type = 'square';
          beamB.frequency.setValueAtTime(980, now);
          beamB.frequency.exponentialRampToValueAtTime(140, now + 0.34);
          gb.gain.setValueAtTime(0.01, now);
          gb.gain.linearRampToValueAtTime(0.14, now + 0.02);
          gb.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          beamB.connect(gb).connect(ctx.destination);
          beamB.start(now);
          beamB.stop(now + 0.4);

          this.playNoiseBurstOnCtx(ctx, 0.24, 2400, 0.2, 0.04);
          break;
        }

        case 'annihilation': {
          // Eerie sub-bass void drone + rapid static/glitch strobes + ominous drop
          const drone = ctx.createOscillator();
          const dg = ctx.createGain();
          drone.type = 'sawtooth';
          drone.frequency.setValueAtTime(78, now);
          drone.frequency.exponentialRampToValueAtTime(24, now + 2.35);
          dg.gain.setValueAtTime(0.01, now);
          dg.gain.linearRampToValueAtTime(0.28, now + 0.14);
          dg.gain.linearRampToValueAtTime(0.22, now + 1.85);
          dg.gain.exponentialRampToValueAtTime(0.001, now + 2.55);
          drone.connect(dg).connect(ctx.destination);
          drone.start(now);
          drone.stop(now + 2.6);

          // Unsettling tritone whine
          const eerie = ctx.createOscillator();
          const eg = ctx.createGain();
          eerie.type = 'sine';
          eerie.frequency.setValueAtTime(146.83, now + 0.05);
          eerie.frequency.linearRampToValueAtTime(103.83, now + 2.2);
          eg.gain.setValueAtTime(0.001, now + 0.05);
          eg.gain.linearRampToValueAtTime(0.14, now + 0.45);
          eg.gain.exponentialRampToValueAtTime(0.001, now + 2.45);
          eerie.connect(eg).connect(ctx.destination);
          eerie.start(now + 0.05);
          eerie.stop(now + 2.5);

          // Rapid CRT static/blackout crackle bursts synced to screen strobes
          [0.06, 0.28, 0.56, 0.88, 1.18, 1.48, 1.72, 2.08].forEach((offset, idx) => {
            this.playNoiseBurstOnCtx(ctx, 0.11, 1400 + (idx % 3) * 700, 0.22, offset);
          });
          break;
        }

        case 'return_to_zero': {
          // Reverse-feel golden harmonic sweep
          [261.63, 329.63, 392, 523.25, 659.25].reverse().forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            const t = now + idx * 0.07;
            osc.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0.01, t);
            g.gain.linearRampToValueAtTime(0.18, t + 0.06);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
            osc.connect(g).connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.24);
          });
          break;
        }

        case 'shield_bash':
        case 'warp_strike':
        default: {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);
          g.gain.setValueAtTime(0.2, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(g).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.2);
          break;
        }
      }
    });
  }

  public playLevyAwakening() {
    this.withCtx((ctx) => {
      const now = ctx.currentTime;

      // Stage 1 (0.0s - 0.52s): Ominous blackout bass drop & uncanny rising stare whine
      const drop = ctx.createOscillator();
      const dg = ctx.createGain();
      drop.type = 'sawtooth';
      drop.frequency.setValueAtTime(140, now);
      drop.frequency.exponentialRampToValueAtTime(32, now + 0.48);
      dg.gain.setValueAtTime(0.01, now);
      dg.gain.linearRampToValueAtTime(0.26, now + 0.04);
      dg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      drop.connect(dg).connect(ctx.destination);
      drop.start(now);
      drop.stop(now + 0.55);

      const charge = ctx.createOscillator();
      const cg = ctx.createGain();
      charge.type = 'triangle';
      charge.frequency.setValueAtTime(220, now + 0.08);
      charge.frequency.exponentialRampToValueAtTime(1320, now + 0.5);
      cg.gain.setValueAtTime(0.005, now + 0.08);
      cg.gain.linearRampToValueAtTime(0.18, now + 0.48);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      charge.connect(cg).connect(ctx.destination);
      charge.start(now + 0.08);
      charge.stop(now + 0.58);

      // Stage 2 (0.50s - 1.65s): Searing high-intensity twin red counter-laser & disintegration
      const laser = ctx.createOscillator();
      const lg = ctx.createGain();
      laser.type = 'sawtooth';
      laser.frequency.setValueAtTime(1650, now + 0.5);
      laser.frequency.exponentialRampToValueAtTime(185, now + 1.48);
      lg.gain.setValueAtTime(0.01, now + 0.5);
      lg.gain.linearRampToValueAtTime(0.28, now + 0.54);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 1.58);
      laser.connect(lg).connect(ctx.destination);
      laser.start(now + 0.5);
      laser.stop(now + 1.62);

      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(120, now + 0.52);
      sub.frequency.exponentialRampToValueAtTime(28, now + 1.4);
      sg.gain.setValueAtTime(0.32, now + 0.52);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 1.48);
      sub.connect(sg).connect(ctx.destination);
      sub.start(now + 0.52);
      sub.stop(now + 1.52);

      this.playNoiseBurstOnCtx(ctx, 0.58, 1950, 0.24, 0.52);
    });
  }

  private playSlashOnCtx(ctx: AudioContext, delaySec: number) {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.075);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  private playNoiseBurstOnCtx(
    ctx: AudioContext,
    duration: number,
    filterFreq: number,
    volume: number,
    delaySec = 0
  ) {
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const start = ctx.currentTime + delaySec;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(start);
  }
}

export const soundEngine = new SoundEngine();
