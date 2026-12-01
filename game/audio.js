// audio.js — every sound is synthesised with WebAudio. No audio files, no network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Lazily created on the first user gesture so the browser allows audio.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.35;
  }

  // A short oscillator blip with a pitch slide and a fast decay envelope.
  blip(freqFrom, freqTo, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  // Filtered noise burst, for explosions and impacts.
  noise(duration, volume, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  shoot() { this.blip(920, 240, 0.09, 'square', 0.10); }
  droneHit() { this.blip(300, 90, 0.08, 'sawtooth', 0.12); }
  explosion() { this.noise(0.45, 0.5, 900); this.blip(160, 40, 0.4, 'sawtooth', 0.25); }
  pickup(combo) {
    // Pitch climbs with the combo, so chaining sounds rewarding.
    const base = 520 + Math.min(combo, 8) * 70;
    this.blip(base, base * 1.6, 0.12, 'sine', 0.18);
  }
  nearMiss() { this.blip(1400, 2200, 0.16, 'sine', 0.14); }
  powerup() {
    this.blip(440, 880, 0.12, 'triangle', 0.2);
    setTimeout(() => this.blip(660, 1320, 0.14, 'triangle', 0.2), 90);
  }
  hurt() { this.noise(0.3, 0.4, 600); this.blip(220, 55, 0.35, 'sawtooth', 0.3); }
  waveHorn() {
    this.blip(196, 196, 0.28, 'triangle', 0.22);
    setTimeout(() => this.blip(294, 294, 0.34, 'triangle', 0.22), 180);
  }
  gameOver() {
    const notes = [392, 311, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this.blip(f, f * 0.94, 0.4, 'triangle', 0.22), i * 220));
  }

  // A quiet two-bar bass pulse loop, started on game start, stopped on game over.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [55, 0, 55, 0, 65.4, 0, 49, 0, 55, 0, 55, 0, 82.4, 73.4, 65.4, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = bass[this.musicStep % bass.length];
      this.musicStep++;
      if (note) this.blip(note, note, 0.22, 'triangle', 0.10);
      if (this.musicStep % 4 === 0) this.blip(1100, 1100, 0.03, 'sine', 0.02);
    }, 150);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
