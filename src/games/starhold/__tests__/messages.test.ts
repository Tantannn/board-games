import { describe, expect, it } from 'vitest';
import { cardMessages } from '../messages/cards';
import { cardVi } from '../messages/cards.vi';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { en as rulesEn } from '../messages/rules/en';
import { vi as rulesVi } from '../messages/rules/vi';

const placeholders = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();

const check = (name: string, base: Record<string, string>, tr: Record<string, string>) =>
  describe(name, () => {
    it('has the same keys', () => {
      expect(Object.keys(tr).sort()).toEqual(Object.keys(base).sort());
    });
    it.each(Object.keys(base))('keeps placeholders of %s', (key) => {
      expect(placeholders(tr[key] ?? '')).toEqual(placeholders(base[key] ?? ''));
    });
  });

check('messages', en, vi);
check('rulesMessages', rulesEn, rulesVi);

describe('cardMessages.vi', () => {
  it.each(Object.keys(cardVi))('has English key and same placeholders for %s', (key) => {
    const base = (cardMessages as Record<string, string>)[key];
    expect(base).toBeDefined();
    expect(placeholders((cardVi as Record<string, string>)[key] ?? '')).toEqual(placeholders(base ?? ''));
  });
});
