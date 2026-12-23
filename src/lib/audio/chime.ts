import { log } from '../log';
import { isMuted } from './sfx';

let audio: AudioContext | null = null;

const DEFAULT_NOTES = [880, 1320] as const;
const NOTE_GAP_S = 0.12;

// Short chime via Web Audio (one note per frequency in Hz): no sound files to ship.
export const playChime = (notes: readonly number[] = DEFAULT_NOTES): void => {
  if (isMuted()) return;
  try {
    audio ??= new AudioContext();
    const ctx = audio;
    void ctx.resume();
    const start = ctx.currentTime;
    notes.forEach((freq, k) => {
      const at = start + k * NOTE_GAP_S;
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
