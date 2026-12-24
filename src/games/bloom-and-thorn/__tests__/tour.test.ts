import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { TOUR } from '../tutorial';

const GAME_DIR = join(__dirname, '..');

const tsxSources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return tsxSources(p);
    return p.endsWith('.tsx') ? [readFileSync(p, 'utf8')] : [];
  });

const tourKeys = (m: object): string[] => Object.keys(m).filter((k) => k.startsWith('tour.')).sort();

describe('bloom and thorn tour', () => {
  it('has 5-8 steps with real text', () => {
    expect(TOUR.length).toBeGreaterThanOrEqual(5);
    expect(TOUR.length).toBeLessThanOrEqual(8);
    for (const s of TOUR) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.body.length).toBeGreaterThan(0);
      expect(s.title.startsWith('tour.')).toBe(false);
      expect(s.body.startsWith('tour.')).toBe(false);
    }
  });

  it('has the same tour keys in en and vi', () => {
    expect(tourKeys(vi)).toEqual(tourKeys(en));
  });

  it('every target exists as a data-tour anchor', () => {
    const sources = tsxSources(GAME_DIR);
    for (const s of TOUR) {
      if (s.target === null) continue;
      expect(sources.some((src) => src.includes(`data-tour="${s.target}"`))).toBe(true);
    }
  });
});
