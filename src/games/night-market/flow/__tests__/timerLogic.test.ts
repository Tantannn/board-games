import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMER, formatClock, parseTimer, phaseDeadline } from '../timerLogic';

describe('parseTimer', () => {
  it('falls back to default on junk', () => {
    expect(parseTimer(undefined)).toEqual(DEFAULT_TIMER);
    expect(parseTimer({ timer: { mode: 'turbo' } })).toEqual(DEFAULT_TIMER);
  });

  it('keeps valid settings and clamps seconds', () => {
    expect(parseTimer({ timer: { mode: 'advance', seconds: { claim: 1, draw: 1, trade: 5, place: 99999 } } }))
      .toEqual({ mode: 'advance', seconds: { claim: 15, draw: 15, trade: 15, place: 900 } });
  });

  it('fills missing seconds with defaults', () => {
    expect(parseTimer({ timer: { mode: 'overtime' } }).seconds).toEqual(DEFAULT_TIMER.seconds);
  });
});

describe('phaseDeadline', () => {
  it('is null when off, now + seconds otherwise', () => {
    expect(phaseDeadline(DEFAULT_TIMER, 'trade', 1000)).toBeNull();
    expect(phaseDeadline({ mode: 'advance', seconds: { claim: 20, draw: 20, trade: 60, place: 30 } }, 'place', 1000)).toBe(31_000);
  });
});

describe('formatClock', () => {
  it.each([
    [125_000, '2:05'],
    [59_001, '1:00'],
    [0, '0:00'],
    [-200, '-0:01'],
    [-75_000, '-1:15'],
  ])('%d ms → %s', (ms, out) => expect(formatClock(ms)).toBe(out));
});
