// Synthesized Microsoft Teams-inspired Web Audio sound engine
class TeamsAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, duration, type = "sine", volume = 0.08, delay = 0, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Soft Microsoft Teams-like notification ping
  notify() {
    this._tone(880, 0.09, "sine", 0.055, 0);
    this._tone(1174.66, 0.14, "sine", 0.055, 0.075);
  }

  // Subtle tick during countdown
  tick(urgent = false) {
    this._tone(urgent ? 980 : 660, 0.06, "triangle", urgent ? 0.07 : 0.04, 0);
  }

  // Swipe whoosh sound
  swipe(dir) {
    if (dir === "right") {
      this._tone(320, 0.09, "sine", 0.04, 0, 620);
    } else {
      this._tone(420, 0.09, "sine", 0.04, 0, 220);
    }
  }

  // Correct answer chime
  correct() {
    this._tone(587.33, 0.08, "sine", 0.07, 0);
    this._tone(880, 0.16, "sine", 0.08, 0.06);
  }

  // Incorrect or expired buzz
  wrong() {
    this._tone(190, 0.14, "sawtooth", 0.055, 0, 145);
    this._tone(155, 0.18, "sawtooth", 0.055, 0.09, 120);
  }

  // Speed phase up alert
  phaseUp() {
    this._tone(523.25, 0.08, "triangle", 0.065, 0);
    this._tone(659.25, 0.08, "triangle", 0.065, 0.07);
    this._tone(783.99, 0.16, "triangle", 0.07, 0.14);
  }

  // Final results chord
  finish() {
    this._tone(523.25, 0.28, "sine", 0.06, 0);
    this._tone(659.25, 0.28, "sine", 0.06, 0.08);
    this._tone(783.99, 0.34, "sine", 0.06, 0.16);
    this._tone(1046.5, 0.48, "sine", 0.065, 0.24);
  }
}

window.teamsAudio = new TeamsAudio();
