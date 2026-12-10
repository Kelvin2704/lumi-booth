/**
 * LUMI BOOTH — Web Audio API Sound Effects
 * Synthesizes subtle countdown ticks and crisp DSLR shutter clicks with zero external assets.
 */

class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
  }

  playTick(isFinal = false) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFinal ? 1046.5 : 680, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isFinal ? 0.16 : 0.1, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isFinal ? 0.18 : 0.1));

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  playShutter() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Short filtered noise burst mimicking mechanical shutter click
    const bufferSize = Math.floor(ctx.sampleRate * 0.085);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 2.6);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Subtle secondary snap
    const osc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now + 0.015);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.06);
    snapGain.gain.setValueAtTime(0.14, now + 0.015);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(snapGain);
    snapGain.connect(ctx.destination);
    osc.start(now + 0.015);
    osc.stop(now + 0.07);
  }
}

export const soundFX = new SoundFX();
