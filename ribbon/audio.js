// Ribbon Rescue — warm storybook Web Audio marimba & chime synth. No external audio files.
// Includes an ascending pentatonic counting scale so kids hear the melody climb as they measure!

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

class RibbonAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lang = 'zh-HK';
    this._voice = null;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (e) { /* audio is optional */ }
  }

  _tone(freq, dur = 0.14, { type = 'sine', gain = 0.06, when = 0, slide = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  pop() {
    this._tone(587, 0.08, { type: 'triangle', gain: 0.065, slide: 200 });
    this._tone(880, 0.07, { type: 'sine', gain: 0.03, when: 0.03 });
  }

  tick() { this._tone(880, 0.05, { type: 'triangle', gain: 0.04 }); }

  /** Ascending marimba note for each placed unit (1, 2, 3...) */
  place(step = 1) {
    const idx = Math.max(0, Math.min(PENTATONIC.length - 1, (step - 1) % PENTATONIC.length));
    const f = PENTATONIC[idx];
    this._tone(f, 0.12, { type: 'triangle', gain: 0.07 });
    this._tone(f * 2, 0.08, { type: 'sine', gain: 0.025, when: 0.015 });
  }

  /** Soft sparkle chime when a candidate track hits exact length */
  exact() {
    [659.25, 783.99, 1046.5].forEach((f, i) =>
      this._tone(f, 0.14, { type: 'sine', gain: 0.05, when: i * 0.05 }));
  }

  undo() { this._tone(420, 0.09, { type: 'triangle', gain: 0.045, slide: -130 }); }

  climb() {
    this._tone(460, 0.07, { type: 'triangle', gain: 0.05, slide: 180 });
    this._tone(690, 0.06, { type: 'sine', gain: 0.03, when: 0.04 });
  }

  /** Gentle soft boop (never harsh for primary kids) */
  fail() {
    this._tone(280, 0.14, { type: 'triangle', gain: 0.05, slide: -70 });
    this._tone(220, 0.16, { type: 'sine', gain: 0.04, when: 0.08, slide: -35 });
  }

  success() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this._tone(f, 0.18, { type: 'triangle', gain: 0.06, when: i * 0.065 }));
  }

  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) =>
      this._tone(f, 0.28, { type: 'triangle', gain: 0.055, when: i * 0.08 }));
    this._tone(261.63, 0.65, { type: 'sine', gain: 0.045, when: 0.16 });
    this._tone(392.0, 0.55, { type: 'sine', gain: 0.035, when: 0.28 });
  }

  star(i = 0) {
    const base = [880, 1046.5, 1318.5][i % 3];
    this._tone(base, 0.22, { type: 'sine', gain: 0.07 });
    this._tone(base * 1.5, 0.16, { type: 'triangle', gain: 0.035, when: 0.04 });
  }

  splash() {
    this._tone(220, 0.2, { type: 'triangle', gain: 0.04, slide: -90 });
  }

  say(text, lang) {
    if (this.muted || !text || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || this.lang;
      u.rate = 0.92;
      u.pitch = 1.1;
      this._voice = u;
      speechSynthesis.speak(u);
    } catch (e) { /* read-aloud is optional */ }
  }

  stop() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {} }
}

export const audio = new RibbonAudio();
