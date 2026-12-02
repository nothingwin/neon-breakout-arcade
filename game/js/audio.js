'use strict';
/**
 * NEON BREAKOUT — procedural audio. No assets: every sound is synthesized
 * with the Web Audio API. Two layers:
 *   - SFX: short oscillator blips for paddle / wall / brick / power-up /
 *     lose / level-clear / callout sting.
 *   - Music: a 16-step sequencer (A-minor bass pulse + sparse arp) scheduled
 *     with a lookahead timer, started on the first user gesture.
 * M toggles mute; the state is drawn in the HUD by ui.js.
 */

export class Synth {
  constructor() {
    this.ac = null;          // AudioContext, created lazily on first gesture
    this.muted = false;
    this.musicOn = false;
    this.step = 0;           // sequencer position
    this.nextNoteTime = 0;
    this.timer = null;
  }

  /** Create/resume the context. Must be called from a user gesture. */
  unlock() {
    try {
      if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ac.state === 'suspended') this.ac.resume();
      if (!this.musicOn) this.startMusic();
    } catch (e) { /* audio is decoration — never break the game */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One enveloped oscillator blip. */
  tone(freq, dur, type = 'square', vol = 0.05, slideTo = null, delay = 0) {
    if (!this.ac || this.muted) return;
    try {
      const t0 = this.ac.currentTime + delay;
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  // ---- SFX vocabulary -------------------------------------------------
  paddle() { this.tone(330, 0.05, 'square', 0.045); }
  wall() { this.tone(220, 0.04, 'square', 0.035); }
  brickHit() { this.tone(300, 0.045, 'square', 0.05); }
  brickBreak(combo = 0) {
    // Pitch climbs with the combo — audible progress.
    this.tone(480 + Math.min(combo, 24) * 18, 0.06, 'square', 0.055);
  }
  bomb() {
    this.tone(160, 0.28, 'sawtooth', 0.09, 40);
    this.tone(90, 0.32, 'triangle', 0.08, 30, 0.02);
  }
  powerUp() {
    this.tone(660, 0.09, 'sine', 0.07);
    this.tone(880, 0.12, 'sine', 0.07, null, 0.07);
  }
  launch() { this.tone(440, 0.06, 'square', 0.05, 660); }
  lose() { this.tone(150, 0.3, 'sawtooth', 0.08, 60); }
  levelClear() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, 'sine', 0.07, null, i * 0.08));
  }
  callout() { this.tone(784, 0.08, 'square', 0.05); this.tone(1175, 0.14, 'square', 0.05, null, 0.06); }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.08, null, i * 0.16));
  }
  win() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.07, null, i * 0.11));
  }

  // ---- Music sequencer --------------------------------------------------
  startMusic() {
    if (!this.ac || this.musicOn) return;
    this.musicOn = true;
    this.step = 0;
    this.nextNoteTime = this.ac.currentTime + 0.06;
    // Lookahead scheduler: check every 40 ms, schedule 0.12 s ahead.
    this.timer = setInterval(() => this.schedule(), 40);
  }

  schedule() {
    if (!this.ac) return;
    const STEP_DUR = 0.135; // ~111 BPM sixteenth notes
    while (this.nextNoteTime < this.ac.currentTime + 0.12) {
      if (!this.muted) this.playStep(this.step, this.nextNoteTime);
      this.nextNoteTime += STEP_DUR;
      this.step = (this.step + 1) % 64;
    }
  }

  playStep(step, t) {
    // A minor: bass on the beat, arp picking Am–F–C–G across 4 bars.
    const roots = [55, 43.65, 65.41, 49]; // A1 F1 C2 G1
    const bar = Math.floor(step / 16);
    const root = roots[bar];
    if (step % 4 === 0) this.noteAt(root * 2, t, 0.16, 'triangle', 0.055);
    if (step % 8 === 4) this.noteAt(root * 2, t, 0.12, 'triangle', 0.04);
    const scale = [1, 1.189, 1.335, 1.498, 1.782, 2]; // minor-ish steps
    if (step % 2 === 0) {
      const idx = [0, 2, 4, 3, 5, 4, 2, 1][(step / 2) % 8 | 0];
      this.noteAt(root * 4 * scale[idx], t, 0.09, 'square', 0.016);
    }
    if (step % 16 === 14) this.noteAt(root * 8, t, 0.07, 'square', 0.012);
  }

  noteAt(freq, t, dur, type, vol) {
    try {
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.ac.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
}
