window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Lightweight Web Audio API sound effects synthesizer.
   * Zero external audio files required; unlocks automatically on first user gesture.
   */
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    _ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _tone(freq, endFreq, duration, type = "sine", volume = 0.08) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    click() {
      this._tone(520, 620, 0.05, "triangle", 0.05);
    }

    bounce(intensity = 0.5) {
      const vol = Math.min(0.07, 0.015 + intensity * 0.045);
      this._tone(190, 110, 0.08, "sine", vol);
    }

    match() {
      this._tone(523.25, 659.25, 0.14, "triangle", 0.09);
      setTimeout(() => this._tone(659.25, 783.99, 0.18, "triangle", 0.09), 70);
    }

    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        setTimeout(() => this._tone(f, f, 0.24, "triangle", 0.1), idx * 95);
      });
    }

    lose() {
      this._tone(320, 140, 0.38, "sawtooth", 0.07);
    }
  }

  ns.sound = new SoundFX();
})(window.PhysicsPlayground);
