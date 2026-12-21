import { log } from './log';

let audio: AudioContext | null = null;

// Short two-note chime via Web Audio: no sound files to ship.
export const playChime = (): void => {
  try {
    audio ??= new AudioContext();
    const ctx = audio;
    void ctx.resume();
    const start = ctx.currentTime;
    [880, 1320].forEach((freq, k) => {
      const at = start + k * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.35);
    });
  } catch (e) {
    log.error('Chime failed', e);
  }
};
