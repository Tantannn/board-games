import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { TOUR } from '../tutorial';

const GAME_DIR = join(__dirname, '..');

const tsxSources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxSources(path);
    return path.endsWith('.tsx') ? [readFileSync(path, 'utf8')] : [];
  });

const tourKeys = (messages: Record<string, string>): string[] =>
  Object.keys(messages).filter((k) => k.startsWith('tour.')).sort();

describe('caravan tour', () => {
  it('has 5-8 steps with real text', () => {
    expect(TOUR.length).toBeGreaterThanOrEqual(5);
    expect(TOUR.length).toBeLessThanOrEqual(8);
    for (const step of TOUR) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
      expect(step.title.startsWith('tour.')).toBe(false);
      expect(step.body.startsWith('tour.')).toBe(false);
    }
  });

  it('has the same tour keys in en and vi', () => {
    expect(tourKeys(vi)).toEqual(tourKeys(en));
  });

  it('anchors every target in a tsx file', () => {
    const sources = tsxSources(GAME_DIR);
    for (const step of TOUR) {
      if (step.target === null) continue;
      expect(sources.some((s) => s.includes(`data-tour="${step.target}"`))).toBe(true);
    }
  });
});
