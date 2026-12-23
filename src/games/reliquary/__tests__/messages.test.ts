import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';

const vars = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();

describe('messages', () => {
  it('vi has the same placeholders as en for every key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(vars(vi[key]), key).toEqual(vars(en[key]));
    }
  });
});
