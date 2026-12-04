import { SkillId } from '../engine/types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playMove() {
    const ctx = this.getCtx();
    if (!ctx) return;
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
  }

  public playCapture() {
    const ctx = this.getCtx();
    if (!ctx) return;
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

    this.playNoiseBurst(0.05, 900, 0.14);
  }

  public playCastle() {
    this.playMove();
    setTimeout(() => this.playMove(), 95);
  }

  public playCheck() {
    const ctx = this.getCtx();
    if (!ctx) return;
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
  }

  public playPromote() {
    const ctx = this.getCtx();
    if (!ctx) return;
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
  }

  public playGameEnd(won: boolean) {
    const ctx = this.getCtx();
    if (!ctx) return;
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
  }

  public playSkill(skillId: SkillId) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (skillId) {
      case 'hollow_purple': {
        // Convergence charge -> deep violet energy blast
        const charge = ctx.createOscillator();
        const cg = ctx.createGain();
        charge.type = 'sine';
        charge.frequency.setValueAtTime(220, now);
        charge.frequency.exponentialRampToValueAtTime(880, now + 0.18);
        cg.gain.setValueAtTime(0.18, now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        charge.connect(cg).connect(ctx.destination);
        charge.start(now);
        charge.stop(now + 0.21);

        const blast = ctx.createOscillator();
        const bg = ctx.createGain();
        blast.type = 'sawtooth';
        blast.frequency.setValueAtTime(140, now + 0.14);
        blast.frequency.exponentialRampToValueAtTime(38, now + 0.58);
        bg.gain.setValueAtTime(0.28, now + 0.14);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        blast.connect(bg).connect(ctx.destination);
        blast.start(now + 0.14);
        blast.stop(now + 0.62);
        this.playNoiseBurst(0.32, 620, 0.22, 0.14);
        break;
      }

      case 'unlimited_void': {
        // Cosmic Domain Expansion sub-hum + glassy shimmer
        const hum = ctx.createOscillator();
        const hg = ctx.createGain();
        hum.type = 'sine';
        hum.frequency.setValueAtTime(75, now);
        hum.frequency.linearRampToValueAtTime(52, now + 0.8);
        hg.gain.setValueAtTime(0.28, now);
        hg.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        hum.connect(hg).connect(ctx.destination);
        hum.start(now);
        hum.stop(now + 0.88);

        [1046.5, 1318.5, 1567.98].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now + i * 0.07);
          g.gain.setValueAtTime(0.09, now + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
          osc.connect(g).connect(ctx.destination);
          osc.start(now + i * 0.07);
          osc.stop(now + 0.75);
        });
        break;
      }

      case 'cleave': {
        this.playSlash(0);
        this.playSlash(0.07);
        break;
      }

      case 'malevolent_shrine': {
        // Deep shrine gong + flurry of rapid slashes
        const gong = ctx.createOscillator();
        const gg = ctx.createGain();
        gong.type = 'triangle';
        gong.frequency.setValueAtTime(98, now);
        gong.frequency.exponentialRampToValueAtTime(48, now + 0.75);
        gg.gain.setValueAtTime(0.3, now);
        gg.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        gong.connect(gg).connect(ctx.destination);
        gong.start(now);
        gong.stop(now + 0.82);

        for (let i = 0; i < 6; i++) {
          this.playSlash(0.08 + i * 0.065);
        }
        break;
      }

      case 'za_warudo': {
        // Iconic Time Stop sub-bass drop + ticking clock
        const bass = ctx.createOscillator();
        const bg = ctx.createGain();
        bass.type = 'sawtooth';
        bass.frequency.setValueAtTime(175, now);
        bass.frequency.exponentialRampToValueAtTime(28, now + 0.55);
        bg.gain.setValueAtTime(0.32, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        bass.connect(bg).connect(ctx.destination);
        bass.start(now);
        bass.stop(now + 0.62);

        // 3 sharp clock ticks
        [0.42, 0.58, 0.74].forEach((offset) => {
          const tick = ctx.createOscillator();
          const tg = ctx.createGain();
          tick.type = 'square';
          tick.frequency.setValueAtTime(1400, now + offset);
          tg.gain.setValueAtTime(0.09, now + offset);
          tg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.035);
          tick.connect(tg).connect(ctx.destination);
          tick.start(now + offset);
          tick.stop(now + offset + 0.04);
        });
        break;
      }

      case 'road_roller': {
        // Heavy descending whistle + metallic crush impact
        const drop = ctx.createOscillator();
        const dg = ctx.createGain();
        drop.type = 'sawtooth';
        drop.frequency.setValueAtTime(340, now);
        drop.frequency.exponentialRampToValueAtTime(42, now + 0.35);
        dg.gain.setValueAtTime(0.28, now);
        dg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        drop.connect(dg).connect(ctx.destination);
        drop.start(now);
        drop.stop(now + 0.48);
        this.playNoiseBurst(0.28, 350, 0.3, 0.16);
        break;
      }

      case 'serious_punch': {
        // Massive shockwave boom
        const boom = ctx.createOscillator();
        const bg = ctx.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(120, now);
        boom.frequency.exponentialRampToValueAtTime(24, now + 0.55);
        bg.gain.setValueAtTime(0.38, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        boom.connect(bg).connect(ctx.destination);
        boom.start(now);
        boom.stop(now + 0.6);
        this.playNoiseBurst(0.35, 480, 0.32, 0.02);
        break;
      }

      case 'serious_table_flip': {
        this.playNoiseBurst(0.38, 280, 0.28, 0);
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
  }

  private playSlash(delaySec: number) {
    const ctx = this.getCtx();
    if (!ctx) return;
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

  private playNoiseBurst(duration: number, filterFreq: number, volume: number, delaySec = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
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
