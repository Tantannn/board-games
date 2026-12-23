import { describe, expect, it } from 'vitest';
import { en } from '../messages.en';
import { vi } from '../messages.vi';

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('app messages', () => {
  it('vi has the same keys as en', () => {
    expect(Object.keys(vi).sort()).toEqual(Object.keys(en).sort());
  });

  it('vi placeholders match en per key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(vars(vi[key]), key).toEqual(vars(en[key]));
    }
  });
});
