import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';

const holes = (s: string): string[] => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();

describe('caravan messages', () => {
  it('vi has the same keys and placeholders as en', () => {
    expect(Object.keys(vi).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(holes(vi[key]), key).toEqual(holes(en[key]));
    }
  });
});
