import type { AttackStyle } from './types';

export type MusicMode = 'silent' | 'menu' | 'battle' | 'boss';

class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private muted = false;
  private volume = 0.8;
  private musicVolume = 0.5;
  private hapticsEnabled = true;
  private musicMode: MusicMode = 'menu';
  private musicTimer: number | null = null;
  private musicStep = 0;
  private lastGemTime = 0;
  private lastHitTime = 0;
  private lastHealTime = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : this.volume, this.ctx.currentTime);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(muted ? 0 : this.musicVolume * 0.22, this.ctx.currentTime);
    }
  }

  setVolume(volPercentOr01: number) {
    const v = volPercentOr01 > 1 ? volPercentOr01 / 100 : volPercentOr01;
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  setMusicVolume(volPercentOr01: number) {
    const v = volPercentOr01 > 1 ? volPercentOr01 / 100 : volPercentOr01;
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(
        this.muted ? 0 : this.musicVolume * 0.22,
        this.ctx.currentTime,
      );
    }
  }

  setHapticsEnabled(enabled: boolean) {
    this.hapticsEnabled = enabled;
  }

  triggerHaptic(
    pattern:
      | number
      | number[]
      | 'light'
      | 'dash'
      | 'crit'
      | 'kill'
      | 'chest'
      | 'heavy'
      | 'ultimate'
      | 'boss',
  ) {
    if (!this.hapticsEnabled) return;
    const presetMap: Record<string, number | number[]> = {
      light: 14,
      dash: 18,
      crit: [20, 18, 28],
      kill: 22,
      chest: [18, 25, 36],
      heavy: [35, 25, 45],
      ultimate: [30, 20, 50, 20, 40],
      boss: [45, 30, 70],
    };
    const resolved = typeof pattern === 'string' ? presetMap[pattern] ?? 20 : pattern;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(resolved);
      } catch {
        // ignore unsupported browsers
      }
    }
  }

  setMusicMode(mode: MusicMode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.musicStep = 0;
    this.restartMusicLoop();
  }

  private restartMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicMode === 'silent') return;
    const stepMs = this.musicMode === 'boss' ? 185 : this.musicMode === 'battle' ? 235 : 420;
    this.musicTimer = window.setInterval(() => {
      this.playMusicBeat();
    }, stepMs);
  }

  private playMusicBeat() {
    if (this.muted || this.musicVolume <= 0.01) return;
    if (!this.ctx || this.ctx.state !== 'running' || !this.musicGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const step = this.musicStep++;

    if (this.musicMode === 'menu') {
      // Warm royal medieval fantasy harp & pad (D minor pentatonic / Dorian)
      const arp = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 440.0];
      const bass = [146.83, 146.83, 130.81, 130.81, 116.54, 116.54, 130.81, 146.83];
      const f = arp[step % arp.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.4);

      if (step % 4 === 0) {
        const bOsc = ctx.createOscillator();
        const bG = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bass[Math.floor(step / 4) % bass.length], now);
        bG.gain.setValueAtTime(0.32, now);
        bG.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
        bOsc.connect(bG);
        bG.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + 1.55);
      }
    } else if (this.musicMode === 'battle') {
      // Driving heroic Hunt Royale combat groove
      const bassLine = [146.83, 146.83, 174.61, 146.83, 196.0, 174.61, 164.81, 130.81];
      const lead = [293.66, 0, 349.23, 440.0, 523.25, 0, 440.0, 392.0];
      const bf = bassLine[step % bassLine.length];
      const bOsc = ctx.createOscillator();
      const bG = ctx.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bf, now);
      bG.gain.setValueAtTime(step % 2 === 0 ? 0.22 : 0.14, now);
      bG.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      bOsc.connect(bG);
      bG.connect(this.musicGain);
      bOsc.start(now);
      bOsc.stop(now + 0.21);

      const lf = lead[step % lead.length];
      if (lf > 0) {
        const lOsc = ctx.createOscillator();
        const lG = ctx.createGain();
        lOsc.type = 'triangle';
        lOsc.frequency.setValueAtTime(lf, now);
        lG.gain.setValueAtTime(0.2, now);
        lG.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        lOsc.connect(lG);
        lG.connect(this.musicGain);
        lOsc.start(now);
        lOsc.stop(now + 0.2);
      }
    } else if (this.musicMode === 'boss') {
      // Intense dramatic boss battle pulse + brass stabs
      const bossBass = [110.0, 110.0, 116.54, 110.0, 130.81, 110.0, 98.0, 103.83];
      const bossLead = [440.0, 0, 466.16, 440.0, 523.25, 0, 392.0, 415.3];
      const bOsc = ctx.createOscillator();
      const bG = ctx.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bossBass[step % bossBass.length], now);
      bG.gain.setValueAtTime(0.32, now);
      bG.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      bOsc.connect(bG);
      bG.connect(this.musicGain);
      bOsc.start(now);
      bOsc.stop(now + 0.17);

      const lf = bossLead[step % bossLead.length];
      if (lf > 0) {
        const lOsc = ctx.createOscillator();
        const lG = ctx.createGain();
        lOsc.type = 'square';
        lOsc.frequency.setValueAtTime(lf, now);
        lG.gain.setValueAtTime(0.14, now);
        lG.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        lOsc.connect(lG);
        lG.connect(this.musicGain);
        lOsc.start(now);
        lOsc.stop(now + 0.16);
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted && this.musicVolume <= 0.001) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(
          this.muted ? 0 : this.musicVolume * 0.22,
          this.ctx.currentTime,
        );
        this.musicGain.connect(this.ctx.destination);
        if (this.musicTimer === null && this.musicMode !== 'silent') {
          this.restartMusicLoop();
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.muted || this.volume <= 0.001) return null;
    return this.ctx;
  }

  private getOutput(ctx: AudioContext): AudioNode {
    return this.masterGain ?? ctx.destination;
  }

  playAttack(style: AttackStyle) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));

    if (style === 'bow') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (style === 'axe') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (style === 'fireball') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.16);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (style === 'dagger') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (style === 'frostlance') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.1);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (style === 'greatsword') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.16);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (style === 'stormbolt') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.09);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (style === 'venomorb') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (style === 'holyhammer') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.15);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (style === 'sandcurse') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (style === 'roninblade') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.085);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (style === 'solarbeam') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now);
      osc.stop(now + 0.135);
    } else if (style === 'voidscythe') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.start(now);
      osc.stop(now + 0.195);
    } else if (style === 'magmacannon') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.21);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.225);
    } else if (style === 'starcomet') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1040, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.13);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.145);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  }

  playShatter(kind: 'rock' | 'tree' | 'pillar') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = kind === 'tree' ? [190, 140, 260] : [130, 92, 175];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = kind === 'tree' ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.028;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.42, t + 0.14);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  playHit(isCrit = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHitTime < 0.04) return;
    this.lastHitTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));

    osc.type = isCrit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isCrit ? 620 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(isCrit ? 940 : 75, now + 0.08);

    gain.gain.setValueAtTime(isCrit ? 0.14 : 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  playGem() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastGemTime < 0.05) return;
    this.lastGemTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));

    osc.type = 'sine';
    const base = 580 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.09);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  playHealTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHealTime < 0.45) return;
    this.lastHealTime = now;

    const notes = [523.25, 659.25];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'sine';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.08, t + 0.16);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playLightning() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playMeteor() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  playFrostNova() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [880, 1174.6, 1567.9];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'triangle';
      const t = now + idx * 0.03;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.18);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playSkill() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [330, 493.88, 659.25];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'triangle';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playDash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playUltimate() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [261.6, 329.6, 392.0, 523.2];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'sawtooth';
      const t = now + idx * 0.035;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.22);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  playLevelUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playKill() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  playVictory(won: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = won ? [392, 493.88, 587.33, 783.99] : [330, 293.66, 246.94];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playCritBurst() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [740, 1110, 1480];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const t = now + idx * 0.018;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.28, t + 0.09);
      gain.gain.setValueAtTime(idx === 0 ? 0.09 : 0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  playTerritoryCapture() {
    this.triggerHaptic([18, 30, 28]);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playChestOpen() {
    this.triggerHaptic([20, 25, 45]);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  playTelegraphWarn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Metallic crystalline clang + deep time-dilation bass drop on Perfect Chrono-Parry */
  playPerfectParry() {
    this.triggerHaptic([24, 14, 48]);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sharp steel-crystal deflect ping
    const pingFreqs = [1318.5, 1975.5, 2637.0];
    pingFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = idx === 0 ? 'triangle' : 'sine';
      const t = now + idx * 0.015;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.18, t + 0.22);
      gain.gain.setValueAtTime(idx === 0 ? 0.13 : 0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.start(t);
      osc.stop(t + 0.29);
    });

    // Sub-bass chrono time-warp drop
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.connect(bGain);
    bGain.connect(this.getOutput(ctx));
    bass.type = 'sine';
    bass.frequency.setValueAtTime(180, now);
    bass.frequency.exponentialRampToValueAtTime(42, now + 0.42);
    bGain.gain.setValueAtTime(0.19, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    bass.start(now);
    bass.stop(now + 0.48);
  }

  /** Harmonic ascending rift chord when activating Ruptură de Timp [C] */
  playTimeRiftStart() {
    this.triggerHaptic([28, 18, 55, 18, 65]);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chord = [220, 329.63, 440, 659.25, 880];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      const t = now + idx * 0.032;
      osc.frequency.setValueAtTime(f * 0.85, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.34);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  /** Explosive glass-prism shatter on Stance Break (Fractură de Gardă) */
  playStanceBreak() {
    this.triggerHaptic([35, 16, 60]);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const shards = [980, 1480, 620, 1960];
    shards.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'sawtooth';
      const t = now + idx * 0.018;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.32, t + 0.22);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  /** Subtle resonant chime when Resonance hits 100% */
  playResonanceReady() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getOutput(ctx));
      osc.type = 'sine';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }
}

export const soundSynth = new SoundSynth();
