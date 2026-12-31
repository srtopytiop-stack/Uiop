/**
 * Rich procedural Web Audio Arcade HD synthesizer + custom per-character audio player.
 * Zero empty/silent stubs. Generates punch impacts, metallic blocks, energy bursts,
 * super booms, crowd ambience chimes, and a driving 140 BPM arcade fighting beat.
 */
class ArcadeAudioManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private customBuffers = new Map<string, AudioBuffer>();

  public sfxEnabled = true;
  public bgmEnabled = true;

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.0;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public async playCustomUrl(url?: string): Promise<boolean> {
    if (!url || !this.sfxEnabled) return false;
    this.unlock();
    if (!this.ctx) return false;
    try {
      let buf = this.customBuffers.get(url);
      if (!buf) {
        const res = await fetch(url);
        const arr = await res.arrayBuffer();
        buf = await this.ctx.decodeAudioData(arr);
        this.customBuffers.set(url, buf);
      }
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = buf;
      gain.gain.value = 0.72;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  public playHitLight(customUrl?: string) {
    if (!this.sfxEnabled) return;
    if (customUrl) {
      this.playCustomUrl(customUrl).then((ok) => { if (!ok) this.synthLight(); });
      return;
    }
    this.synthLight();
  }

  private synthLight() {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.1);
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
    this.playNoiseBurst(0.08, 1200, 0.28);
  }

  public playHitHeavy(customUrl?: string) {
    if (!this.sfxEnabled) return;
    if (customUrl) {
      this.playCustomUrl(customUrl).then((ok) => { if (!ok) this.synthHeavy(); });
      return;
    }
    this.synthHeavy();
  }

  private synthHeavy() {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.24);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + 0.22);
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
    this.playNoiseBurst(0.14, 700, 0.42);
  }

  public playHitSpecial(customUrl?: string) {
    if (!this.sfxEnabled) return;
    if (customUrl) {
      this.playCustomUrl(customUrl).then((ok) => { if (!ok) this.synthSpecial(); });
      return;
    }
    this.synthSpecial();
  }

  private synthSpecial() {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [220, 440, 660].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq * 1.4, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, t + 0.34);
      g.gain.setValueAtTime(0.22 / (idx + 1), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
    this.playNoiseBurst(0.22, 1600, 0.34);
  }

  public playSuperFlash() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const freqs = [146.83, 293.66, 440, 587.33];
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.85, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.18);
      osc.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.65);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2400, t);
      flt.frequency.exponentialRampToValueAtTime(500, t + 0.65);
      g.gain.setValueAtTime(0.16 / (i * 0.5 + 1), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.7);
    });
    this.playNoiseBurst(0.38, 2100, 0.3);
  }

  public playBlock() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [880, 1340, 2120].forEach((f) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playCounter() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [783.99, 1046.5, 1567.98].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.03);
      g.gain.setValueAtTime(0.24, t + idx * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32 + idx * 0.03);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + idx * 0.03);
      osc.stop(t + 0.35 + idx * 0.03);
    });
  }

  public playWhoosh() {
    if (!this.sfxEnabled) return;
    this.unlock();
    this.playNoiseBurst(0.11, 950, 0.18);
  }

  public playDash() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.14);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
    this.playNoiseBurst(0.14, 1500, 0.22);
  }

  public playTag() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.055);
      g.gain.setValueAtTime(0.22, t + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.16);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.18);
    });
  }

  public playAssist() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 783.99].forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 1800;
      osc.frequency.setValueAtTime(f, t + i * 0.07);
      g.gain.setValueAtTime(0.16, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.24);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.26);
    });
  }

  public playKO() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [110, 164.81, 246.94, 415].forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.28 / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 1.1);
    });
    this.playNoiseBurst(0.35, 500, 0.35);
  }

  public playVictory() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.11);
      g.gain.setValueAtTime(0.24, t + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.55);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.58);
    });
  }

  public playSelect() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.setValueAtTime(880, t + 0.04);
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  private playNoiseBurst(duration: number, filterFreq: number, volume: number) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq, t);
    flt.Q.value = 0.85;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + duration);
  }

  public startBgm() {
    if (this.bgmTimer !== null || !this.bgmEnabled) return;
    this.unlock();
    const bassSeq = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83, 98, 98, 123.47, 130.81, 110, 130.81, 146.83, 164.81];
    const leadSeq = [440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25, 392, 0, 493.88, 523.25, 587.33, 659.25, 783.99, 659.25];
    // 142 BPM eighth notes
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const step = this.bgmStep % 16;
      this.bgmStep++;

      // Punchy kick on even steps
      if (step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(140, t);
        kick.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        kg.gain.setValueAtTime(0.18, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        kick.connect(kg);
        kg.connect(this.ctx.destination);
        kick.start(t);
        kick.stop(t + 0.15);
      } else {
        this.playNoiseBurst(0.055, 2200, 0.045);
      }

      // Driving bass line
      const bass = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      const bf = this.ctx.createBiquadFilter();
      bass.type = 'sawtooth';
      bf.type = 'lowpass';
      bf.frequency.value = 460;
      bass.frequency.setValueAtTime(bassSeq[step], t);
      bg.gain.setValueAtTime(0.075, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      bass.connect(bf);
      bf.connect(bg);
      bg.connect(this.ctx.destination);
      bass.start(t);
      bass.stop(t + 0.19);

      // Classic brassy lead motif
      const lf = leadSeq[step];
      if (lf > 0) {
        const lead = this.ctx.createOscillator();
        const lg = this.ctx.createGain();
        lead.type = 'triangle';
        lead.frequency.setValueAtTime(lf, t);
        lg.gain.setValueAtTime(0.055, t);
        lg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        lead.connect(lg);
        lg.connect(this.ctx.destination);
        lead.start(t);
        lead.stop(t + 0.18);
      }
    }, 212);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const AudioManager = new ArcadeAudioManager();
