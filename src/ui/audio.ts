// Procedural WebAudio sounds. No assets.
export class AudioFX {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windSrc: AudioBufferSourceNode | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, filterFreq: number, delay = 0): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  /** Soft wind ambience loop (starts on first user gesture). */
  startWind(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.windSrc) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // Brown-ish noise for a soft wind bed.
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    this.windSrc = src;
    this.windGain = gain;
  }

  setWindLevel(level: number): void {
    if (!this.windGain || !this.ctx) return;
    const target = 0.03 + Math.min(0.12, Math.max(0, level) * 0.1);
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  flap(): void {
    this.noise(0.14, 0.16, 900);
    this.tone(300, 0.1, 'triangle', 0.07, 160);
  }

  /** Star pickup; pitch rises with combo. */
  star(combo = 1): void {
    const base = 660 * Math.pow(1.12, Math.min(combo - 1, 10));
    this.tone(base, 0.16, 'sine', 0.16, 220);
    this.tone(base * 1.5, 0.2, 'sine', 0.08, 180, 0.03);
  }

  over(): void {
    this.tone(330, 0.28, 'sawtooth', 0.09, -80);
    this.tone(247, 0.34, 'sawtooth', 0.08, -60, 0.16);
    this.tone(165, 0.5, 'triangle', 0.1, -50, 0.34);
  }

  pause(): void { this.tone(440, 0.08, 'sine', 0.06, -120); }
  resume(): void { this.tone(440, 0.08, 'sine', 0.06, 120); }
}
