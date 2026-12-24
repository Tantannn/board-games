import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { CARD_IDS } from '../constants';

const placeholders = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe('sealed letters messages', () => {
  it('vi has the same placeholders as en for every key', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect(placeholders(vi[key]), key).toEqual(placeholders(en[key]));
  });

  it('every card has a name and a rule', () => {
    const missing = CARD_IDS.flatMap((c) => [`card.${c}`, `card.${c}.rule`]).filter((k) => !(k in en));
    expect(missing).toEqual([]);
  });
});
