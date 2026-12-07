// Ribbon Rescue — tiny Web Audio synth. No files, no network.
// Gentle marimba/pop/chime sounds plus optional Cantonese/English read-aloud.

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

  _tone(freq, dur = 0.12, { type = 'sine', gain = 0.06, when = 0, slide = 0 } = {}) {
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
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  pop() { this._tone(620, 0.09, { type: 'triangle', gain: 0.07, slide: 220 }); }
  tick() { this._tone(880, 0.045, { type: 'square', gain: 0.025 }); }
  place() {
    this._tone(520, 0.07, { type: 'triangle', gain: 0.05 });
    this._tone(780, 0.08, { type: 'sine', gain: 0.035, when: 0.04 });
  }
  undo() { this._tone(420, 0.08, { type: 'triangle', gain: 0.04, slide: -120 }); }
  climb() { this._tone(440, 0.07, { type: 'triangle', gain: 0.05, slide: 160 }); }
  fail() { this._tone(180, 0.18, { type: 'sawtooth', gain: 0.035, slide: -60 }); }
  success() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.16, { type: 'triangle', gain: 0.06, when: i * 0.07 }));
  }
  fanfare() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, 0.24, { type: 'triangle', gain: 0.055, when: i * 0.09 }));
    this._tone(261, 0.5, { type: 'sine', gain: 0.04, when: 0.2 });
  }
  star(i = 0) { this._tone(880 + i * 160, 0.18, { type: 'sine', gain: 0.07, when: i * 0.12 }); }
  splash() {
    this._tone(140, 0.25, { type: 'sawtooth', gain: 0.04, slide: -80 });
    this._tone(90, 0.3, { type: 'sine', gain: 0.05, slide: -40, when: 0.02 });
  }

  say(text, lang) {
    if (this.muted || !text || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || this.lang;
      u.rate = 0.92;
      u.pitch = 1.08;
      this._voice = u;
      speechSynthesis.speak(u);
    } catch (e) { /* read-aloud is optional */ }
  }

  stop() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {} }
}

export const audio = new RibbonAudio();
