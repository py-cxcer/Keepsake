/**
 * Keepsake Web Audio Sound Synthesis Helper
 * Generates tactile auditory feedback (tear, stamp, clack) without external audio assets.
 */

class SoundEffects {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Synthesizes a crisp paper-tear sound using noise bursts and quick filter sweeps.
   * @param {number} [duration=0.3] - Duration in seconds
   * @param {number} [intensity=1.0] - Sound intensity factor
   */
  playTear(duration = 0.32, intensity = 1.0) {
    try {
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Generate crackling noise simulating tearing paper fibers
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brown/pink noise blend with micro-spikes for fiber rip texture
        const brown = (lastOut + (0.04 * white)) / 1.04;
        lastOut = brown;
        const microRip = Math.random() > 0.94 ? (Math.random() * 2 - 1) * 1.5 : 0;
        data[i] = (brown * 0.7 + white * 0.3 + microRip) * intensity;
      }

      const noiseNode = this.ctx.createBufferSource();
      noiseNode.buffer = buffer;

      // Bandpass filter to shape crisp paper friction
      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1400, now);
      bandpass.frequency.exponentialRampToValueAtTime(450, now + duration);
      bandpass.Q.setValueAtTime(1.8, now);

      // Highpass to eliminate muddy sub frequencies
      const highpass = this.ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(320, now);

      // Volume envelope with fast attack and textured decay
      const gainNode = this.ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, now);
      gainNode.gain.exponentialRampToValueAtTime(0.35 * intensity, now + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(0.18 * intensity, now + (duration * 0.5));
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noiseNode.connect(bandpass);
      bandpass.connect(highpass);
      highpass.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      noiseNode.start(now);
      noiseNode.stop(now + duration);
    } catch (e) {
      console.warn('Audio playTear error:', e);
    }
  }

  /**
   * Synthesizes an ink-stamp thud.
   */
  playStamp() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      // Deep thud
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.12);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch (e) {
      console.warn('Audio playStamp error:', e);
    }
  }

  /**
   * Synthesizes a teletype typewriter clack.
   */
  playClack() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.04);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch (e) {
      console.warn('Audio playClack error:', e);
    }
  }

  /**
   * Synthesizes a soft vinyl-sliding / paper sleeve friction slip sound.
   * @param {number} [duration=0.28] - Duration in seconds
   * @param {number} [intensity=0.8] - Sound intensity factor
   */
  playSlide(duration = 0.28, intensity = 0.8) {
    try {
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Soft friction noise: brown/pink blend for cardboard sleeve feel
      let b0 = 0, b1 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + white * 0.05;
        b1 = 0.95 * b1 + white * 0.1;
        data[i] = (b0 + b1) * intensity * 0.6;
      }

      const noiseNode = this.ctx.createBufferSource();
      noiseNode.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(850, now);
      filter.frequency.linearRampToValueAtTime(320, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.25 * intensity, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noiseNode.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noiseNode.start(now);
      noiseNode.stop(now + duration);
    } catch (e) {
      console.warn('Audio playSlide error:', e);
    }
  }
}

export const sound = new SoundEffects();

if (typeof window !== 'undefined') {
  window.soundEffects = sound;
}
