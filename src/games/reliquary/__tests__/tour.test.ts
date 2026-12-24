import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { TOUR } from '../tutorial';

const GAME_DIR = join(__dirname, '..');

const tsxSources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return tsxSources(full);
    return e.name.endsWith('.tsx') ? [readFileSync(full, 'utf8')] : [];
  });

const tourKeys = (m: Readonly<Record<string, string>>) => Object.keys(m).filter((k) => k.startsWith('tour.')).sort();

describe('tour', () => {
  it('has 5-8 steps with real text', () => {
    expect(TOUR.length).toBeGreaterThanOrEqual(5);
    expect(TOUR.length).toBeLessThanOrEqual(8);
    for (const step of TOUR) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
    }
  });

  it('has the same tour keys in en and vi', () => {
    expect(tourKeys(vi)).toEqual(tourKeys(en));
  });

  it('every target exists as a data-tour anchor', () => {
    const sources = tsxSources(GAME_DIR);
    for (const step of TOUR) {
      if (step.target === null) continue;
      expect(sources.some((s) => s.includes(`data-tour="${step.target}"`))).toBe(true);
    }
  });
});
