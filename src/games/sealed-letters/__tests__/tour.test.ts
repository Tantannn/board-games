import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi as viMessages } from '../messages/vi';
import { TOUR } from '../tutorial';

const GAME_DIR = join(__dirname, '..');

const tsxSources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : tsxSources(full);
    return e.name.endsWith('.tsx') ? [readFileSync(full, 'utf8')] : [];
  });

const tourKeys = (m: Record<string, string>): string[] => Object.keys(m).filter((k) => k.startsWith('tour.')).sort();

describe('sealed letters tour', () => {
  it('has 5-8 steps with real text', () => {
    expect(TOUR.length).toBeGreaterThanOrEqual(5);
    expect(TOUR.length).toBeLessThanOrEqual(8);
    for (const step of TOUR) {
      for (const text of [step.title, step.body]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text.startsWith('tour.')).toBe(false);
      }
    }
  });

  it('has matching en and vi tour keys', () => {
    expect(tourKeys(viMessages)).toEqual(tourKeys(en));
  });

  it('has a data-tour anchor for every target', () => {
    const sources = tsxSources(GAME_DIR);
    for (const step of TOUR) {
      if (step.target === null) continue;
      expect(sources.some((s) => s.includes(`data-tour="${step.target}"`))).toBe(true);
    }
  });
});
