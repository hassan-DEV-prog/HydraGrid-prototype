// -----------------------------------------------------------------------------
// Storm audio engine
// -----------------------------------------------------------------------------
// A small Web Audio graph, independent of React, that drives two layers:
//   1. A continuously-looping rain bed whose GAIN (not on/off state) tracks
//      rainfall intensity and whether the storm is currently running.
//   2. One-shot thunder strikes fired on a randomized schedule whose
//      frequency and loudness also scale with intensity.
//
// Nothing here touches the simulation engine — it only reads the same
// `rainfall` / `running` values the rest of the UI already has.
//
// Browser autoplay policies require a user gesture before audio can play;
// this engine stays fully inert (no context created, no network fetch of
// buffers into a running graph) until `unlock()` is called from a click.
// -----------------------------------------------------------------------------

import type { RainfallLevel } from '../lib/types';

const RAIN_URL = '/audio/rain.mp3';
const THUNDER_URL = '/audio/thunder.mp3';

// Target rain bed gain per intensity while the storm is actively running.
const RAIN_TARGET_GAIN: Record<RainfallLevel, number> = {
  normal: 0.16,
  heavy: 0.36,
  extreme: 0.58,
};

// Randomized thunder strike interval range (ms) per intensity. `normal`
// storms get rare, distant rumbles; `extreme` gets frequent, close cracks.
const THUNDER_INTERVAL_MS: Record<RainfallLevel, [number, number]> = {
  normal: [22000, 34000],
  heavy: [10000, 19000],
  extreme: [4500, 9500],
};

// Loudness envelope per intensity for each thunder strike (min, max).
const THUNDER_GAIN_RANGE: Record<RainfallLevel, [number, number]> = {
  normal: [0.12, 0.28],
  heavy: [0.25, 0.55],
  extreme: [0.45, 0.95],
};

const RAMP_SEC = 0.9; // smooth crossfade duration for intensity/run changes
const MASTER_RAMP_SEC = 0.15; // quick, click-free mute/volume ramp

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

class StormAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainBuffer: AudioBuffer | null = null;
  private thunderBuffer: AudioBuffer | null = null;

  private unlocked = false;
  private loadingPromise: Promise<void> | null = null;

  private rainfall: RainfallLevel = 'extreme';
  private running = false;
  private muted = false;
  private volume = 0.8;

  private thunderTimer: number | null = null;

  isUnlocked() {
    return this.unlocked;
  }

  /** Must be called from within a user-gesture event handler (click/tap). */
  async unlock() {
    if (this.unlocked) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!this.ctx) this.ctx = new AC();
    await this.ctx.resume();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    this.rainGain.connect(this.masterGain);

    await this.ensureBuffersLoaded();
    this.startRainLoop();
    this.unlocked = true;

    // Apply whatever state (rainfall/running) had already been set before
    // unlock, and kick off the thunder scheduler.
    this.applyRainTarget(true);
    this.scheduleNextThunder();
  }

  private async ensureBuffersLoaded() {
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = (async () => {
      const ctx = this.ctx!;
      const [rainRes, thunderRes] = await Promise.all([fetch(RAIN_URL), fetch(THUNDER_URL)]);
      const [rainArr, thunderArr] = await Promise.all([rainRes.arrayBuffer(), thunderRes.arrayBuffer()]);
      const [rainBuf, thunderBuf] = await Promise.all([
        ctx.decodeAudioData(rainArr),
        ctx.decodeAudioData(thunderArr),
      ]);
      this.rainBuffer = rainBuf;
      this.thunderBuffer = thunderBuf;
    })();
    return this.loadingPromise;
  }

  private startRainLoop() {
    if (!this.ctx || !this.rainGain || !this.rainBuffer || this.rainSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.rainBuffer;
    src.loop = true;
    src.connect(this.rainGain);
    src.start();
    this.rainSource = src;
  }

  private applyRainTarget(instant = false) {
    if (!this.ctx || !this.rainGain) return;
    const target = this.running ? RAIN_TARGET_GAIN[this.rainfall] : 0;
    const now = this.ctx.currentTime;
    this.rainGain.gain.cancelScheduledValues(now);
    if (instant) {
      this.rainGain.gain.setValueAtTime(target, now);
    } else {
      this.rainGain.gain.setValueAtTime(this.rainGain.gain.value, now);
      this.rainGain.gain.linearRampToValueAtTime(target, now + RAMP_SEC);
    }
  }

  private scheduleNextThunder() {
    if (this.thunderTimer) window.clearTimeout(this.thunderTimer);
    const [minMs, maxMs] = THUNDER_INTERVAL_MS[this.rainfall];
    const delay = randomBetween(minMs, maxMs);
    this.thunderTimer = window.setTimeout(() => {
      if (this.running && this.unlocked) this.playThunderStrike();
      this.scheduleNextThunder();
    }, delay);
  }

  private playThunderStrike() {
    if (!this.ctx || !this.masterGain || !this.thunderBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.thunderBuffer;
    src.playbackRate.value = randomBetween(0.9, 1.12);

    const strikeGain = this.ctx.createGain();
    const [gMin, gMax] = THUNDER_GAIN_RANGE[this.rainfall];
    strikeGain.gain.value = randomBetween(gMin, gMax);

    let node: AudioNode = strikeGain;
    // StereoPannerNode isn't in every older Safari; guard just in case.
    if ('createStereoPanner' in this.ctx) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = randomBetween(-0.7, 0.7);
      strikeGain.connect(panner);
      node = panner;
    }

    src.connect(strikeGain);
    node.connect(this.masterGain);
    src.start();

    // Briefly duck the rain bed so the thunder crack reads clearly, then
    // recover — a small touch that sells "one continuous soundscape".
    if (this.rainGain && this.running) {
      const now = this.ctx.currentTime;
      const base = RAIN_TARGET_GAIN[this.rainfall];
      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setValueAtTime(this.rainGain.gain.value, now);
      this.rainGain.gain.linearRampToValueAtTime(base * 0.55, now + 0.12);
      this.rainGain.gain.linearRampToValueAtTime(base, now + 1.4);
    }
  }

  /** Called whenever the app's rainfall level or storm-running state changes. */
  setStormState(rainfall: RainfallLevel, running: boolean) {
    const rainfallChanged = rainfall !== this.rainfall;
    this.rainfall = rainfall;
    this.running = running;
    if (!this.unlocked) return;
    this.applyRainTarget();
    if (rainfallChanged) this.scheduleNextThunder();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.applyMasterGain();
  }

  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    this.applyMasterGain();
  }

  private applyMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(target, now + MASTER_RAMP_SEC);
  }
}

// Single shared instance for the whole app — one audio graph, one rain loop.
export const stormAudio = new StormAudioEngine();
