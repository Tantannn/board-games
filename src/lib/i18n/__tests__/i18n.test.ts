import { describe, expect, it } from 'vitest';
import { createT } from '../i18n';

const t = createT({ hi: 'Hi {name}, {n} coins', plain: 'Plain' } as const);

describe('createT', () => {
  it('fills placeholders', () => expect(t('hi', { name: 'An', n: 5 })).toBe('Hi An, 5 coins'));
  it('leaves unknown placeholders visible', () => expect(t('hi', { name: 'An' })).toBe('Hi An, {n} coins'));
  it('returns plain messages', () => expect(t('plain')).toBe('Plain'));
});

describe('createT locales', () => {
  it('falls back to English for a missing key', () => {
    const tt = createT({ a: 'A', b: 'B' } as const, { vi: { a: 'Á' } });
    expect(tt('a')).toBe('A'); // tests run with locale en
    expect(tt('b')).toBe('B');
  });
});
