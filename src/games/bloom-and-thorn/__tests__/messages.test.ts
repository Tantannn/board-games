import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { DISCS } from '../constants';

const placeholders = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe('bloom and thorn messages', () => {
  it('vi has the same placeholders as en for every key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect(placeholders(vi[key]), key).toEqual(placeholders(en[key]));
  });

  it('every disc has its name', () => {
    expect(DISCS.map((d) => `disc.${d}`).filter((k) => !(k in en))).toEqual([]);
  });
});
