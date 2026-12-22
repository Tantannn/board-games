import { describe, expect, it, vi } from 'vitest';
import { isMuted, playSfx, setMuted, subscribeMuted } from '../sfx';

describe('sfx mute', () => {
  it('toggles, notifies subscribers and keeps working without storage', () => {
    const seen = vi.fn();
    const off = subscribeMuted(seen);
    setMuted(true);
    expect(isMuted()).toBe(true);
    expect(seen).toHaveBeenCalledTimes(1);
    off();
    setMuted(false);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(isMuted()).toBe(false);
  });

  it('is silent (and safe) while muted, even with no audio support', () => {
    setMuted(true);
    expect(() => playSfx('win')).not.toThrow();
    setMuted(false);
    expect(() => playSfx('win')).not.toThrow();
  });
});
