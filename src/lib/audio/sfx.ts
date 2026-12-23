import { log } from '../log';

export type SfxName = 'tick' | 'draw' | 'coin' | 'bell' | 'bid' | 'win' | 'bad' | 'turn' | 'fanfare';

interface Tone {
  readonly freq: number;
  /** Glide to this frequency over the tone. */
  readonly to?: number;
  readonly at: number;
  readonly dur: number;
  readonly type?: OscillatorType;
  readonly gain?: number;
}

// Every sound is a few synthesised tones: no audio files to ship.
const SOUNDS = {
  tick: [{ freq: 620, at: 0, dur: 0.05, type: 'square', gain: 0.05 }],
  draw: [{ freq: 330, to: 560, at: 0, dur: 0.14, type: 'triangle', gain: 0.14 }],
  coin: [
    { freq: 1568, at: 0, dur: 0.12, type: 'sine', gain: 0.12 },
    { freq: 2093, at: 0.07, dur: 0.22, type: 'sine', gain: 0.12 },
  ],
  bell: [
    { freq: 1175, at: 0, dur: 0.9, type: 'sine', gain: 0.18 },
    { freq: 2349, at: 0, dur: 0.5, type: 'sine', gain: 0.07 },
  ],
  bid: [
    { freq: 520, at: 0, dur: 0.12, type: 'triangle', gain: 0.14 },
    { freq: 780, at: 0.1, dur: 0.2, type: 'triangle', gain: 0.14 },
  ],
  win: [523, 659, 784, 1047].map((freq, k): Tone => ({ freq, at: k * 0.09, dur: 0.3, type: 'sine', gain: 0.15 })),
  bad: [{ freq: 240, to: 90, at: 0, dur: 0.4, type: 'sawtooth', gain: 0.1 }],
  turn: [
    { freq: 740, at: 0, dur: 0.12, type: 'sine', gain: 0.1 },
    { freq: 988, at: 0.11, dur: 0.2, type: 'sine', gain: 0.1 },
  ],
  fanfare: [
    ...[392, 523, 659, 784].map((freq, k): Tone => ({ freq, at: k * 0.13, dur: 0.25, type: 'triangle', gain: 0.15 })),
    ...[523, 659, 784, 1047].map((freq): Tone => ({ freq, at: 0.6, dur: 0.9, type: 'triangle', gain: 0.1 })),
  ],
} as const satisfies Record<SfxName, readonly Tone[]>;

const STORE_KEY = 'sfx-muted';
let audio: AudioContext | null = null;
let muted = ((): boolean => {
  try {
    return localStorage.getItem(STORE_KEY) === '1';
  } catch {
    return false;
  }
})();
const listeners = new Set<() => void>();

export const isMuted = (): boolean => muted;

export const setMuted = (value: boolean): void => {
  muted = value;
  try {
    localStorage.setItem(STORE_KEY, value ? '1' : '0');
  } catch (e) {
    log.error('Could not save sound setting', e);
  }
  listeners.forEach((fn) => fn());
};

/** For useSyncExternalStore. */
export const subscribeMuted = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

export const playSfx = (name: SfxName, delayS = 0): void => {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    const ctx = audio;
    void ctx.resume();
    const start = ctx.currentTime + delayS;
    for (const tone of SOUNDS[name] as readonly Tone[]) {
      const at = start + tone.at;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type ?? 'sine';
      osc.frequency.setValueAtTime(tone.freq, at);
      if (tone.to !== undefined) osc.frequency.exponentialRampToValueAtTime(tone.to, at + tone.dur);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(tone.gain ?? 0.12, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + tone.dur + 0.05);
    }
  } catch (e) {
    log.error('Sound failed', e);
  }
};
