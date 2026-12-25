import { describe, expect, it } from 'vitest';
import { glowSelector, liveSelector } from '../hintLogic';

const HAND = ':is([data-hint="hand"]):not(:disabled)';
const CONFIRM = ':is([data-hint="confirm"]):not(:disabled)';

describe('hint glow', () => {
  it('skips disabled controls and accepts equal choices', () => {
    expect(liveSelector('hand')).toBe(HAND);
    expect(liveSelector(['bid', 'pass'])).toBe(':is([data-hint="bid"], [data-hint="pass"]):not(:disabled)');
  });

  it('an earlier step glows only while no later step is usable', () => {
    expect(glowSelector(['hand', 'confirm'])).toBe(`body:not(:has(${CONFIRM})) ${HAND}, ${CONFIRM}`);
  });

  it('a single step has no condition', () => {
    expect(glowSelector(['hand'])).toBe(HAND);
  });
});
