import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';

const holders = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();

describe('night-market messages', () => {
  it('vi has the same placeholders as en for every key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(holders(vi[key]), key).toEqual(holders(en[key]));
    }
  });
});
