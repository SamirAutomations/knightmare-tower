export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;
  public bgmMuted = false;

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'idle' | 'combat' | 'boss' = 'idle';
  private bgmTempoScale = 1.0;

  // Heroic medieval chiptune melody (MIDI notes)
  private readonly melodyNormal = [
    64, 67, 71, 72, 71, 67, 64, 62,
    64, 67, 71, 74, 72, 71, 69, 67,
    69, 72, 76, 74, 72, 71, 69, 67,
    66, 69, 71, 74, 76, 71, 67, 64,
  ];
  private readonly bassNormal = [
    40, 40, 47, 40, 43, 43, 47, 43,
    45, 45, 52, 45, 47, 47, 54, 47,
  ];
  private readonly melodyBoss = [
    64, 65, 67, 70, 71, 70, 67, 65,
    64, 67, 71, 72, 76, 75, 71, 67,
  ];

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 1.2);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    }
  }

  public setBgmMode(mode: 'idle' | 'combat' | 'boss', speedRatio = 0): void {
    this.bgmMode = mode;
    this.bgmTempoScale = mode === 'boss' ? 1.22 : 1.0 + Math.min(0.2, speedRatio * 0.18);
    if (mode === 'idle' || this.muted || this.bgmMuted) {
      this.stopBgm();
      return;
    }
    if (this.bgmTimer === null) {
      this.scheduleNextBgmTick();
    }
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private scheduleNextBgmTick(): void {
    if (this.muted || this.bgmMuted || this.bgmMode === 'idle') {
      this.bgmTimer = null;
      return;
    }
    const baseMs = this.bgmMode === 'boss' ? 135 : 158;
    const stepMs = Math.max(92, Math.round(baseMs / this.bgmTempoScale));

    if (this.ctx && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      const melArr = this.bgmMode === 'boss' ? this.melodyBoss : this.melodyNormal;
      const melNote = melArr[this.bgmStep % melArr.length];
      const bassNote = this.bassNormal[Math.floor(this.bgmStep / 2) % this.bassNormal.length] - (this.bgmMode === 'boss' ? 3 : 0);

      // Lead square wave (soft filtered)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.bgmMode === 'boss' ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(this.midiToFreq(melNote), now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.9);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + stepMs / 1000 * 0.95);

      // Bass triangle wave on even steps
      if (this.bgmStep % 2 === 0) {
        const bass = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(this.midiToFreq(bassNote), now);
        bGain.gain.setValueAtTime(0.055, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + (stepMs / 1000) * 1.7);
        bass.connect(bGain);
        bGain.connect(this.ctx.destination);
        bass.start(now);
        bass.stop(now + (stepMs / 1000) * 1.8);
      }

      // Crisp hi-hat tick
      if (this.bgmStep % 2 === 1 && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6500;
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.015, now);
        nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.04);
        src.connect(hp);
        hp.connect(nGain);
        nGain.connect(this.ctx.destination);
        src.start(now);
        src.stop(now + 0.045);
      }
      this.bgmStep++;
    }

    this.bgmTimer = window.setTimeout(() => this.scheduleNextBgmTick(), stepMs);
  }

  public playClick(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.055);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playRocketLaunch(perfect: boolean): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Rumble noise
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(220, now);
      lp.frequency.exponentialRampToValueAtTime(1400, now + 0.45);
      lp.frequency.exponentialRampToValueAtTime(320, now + 0.95);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 1.0);
      src.connect(lp);
      lp.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 1.02);
    }
    // Rising whoosh tone
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(perfect ? 520 : 340, now + 0.55);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  public playDash(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSlashHit(combo: number, killed: boolean): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Metallic swish (filtered noise)
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.frequency.exponentialRampToValueAtTime(900, now + 0.08);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.002, now + 0.09);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.1);
    }
    // Crunchy impact punch
    const punch = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(killed ? 210 : 155, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.09);
    pg.gain.setValueAtTime(0.18, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    punch.connect(pg);
    pg.connect(this.ctx.destination);
    punch.start(now);
    punch.stop(now + 0.11);

    // Rising pentatonic combo chime on kills
    if (killed) {
      const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
      const semi = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, combo - 1))];
      const freq = this.midiToFreq(64 + semi);
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(freq, now + 0.015);
      cg.gain.setValueAtTime(0.08, now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      chime.connect(cg);
      cg.connect(this.ctx.destination);
      chime.start(now + 0.015);
      chime.stop(now + 0.19);
    }
  }

  public playCoin(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046, now);
    osc.frequency.setValueAtTime(1568, now + 0.045);
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPotion(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [67, 71, 74, 79, 83];
    notes.forEach((n, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(this.midiToFreq(n), t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playBomb(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, now);
      lp.frequency.exponentialRampToValueAtTime(90, now + 0.55);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.002, now + 0.58);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.6);
    }
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    sg.gain.setValueAtTime(0.28, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(sg);
    sg.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.5);
  }

  public playWarHorn(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [130.8, 196.0].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.94, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.14);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.08, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.98);
    });
  }

  public playPrincessFanfare(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [64, 68, 71, 76, 71, 76];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    notes.forEach((n, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      const t = now + times[idx];
      osc.frequency.setValueAtTime(this.midiToFreq(n), t);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playHurt(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(70, now + 0.22);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playQuestComplete(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [72, 76, 79, 84].forEach((n, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(this.midiToFreq(n), t);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }
}
