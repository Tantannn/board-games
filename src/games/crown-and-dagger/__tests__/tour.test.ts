import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { TOUR } from '../tutorial';

const GAME_DIR = join(__dirname, '..');

const tsxFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return path.endsWith('.tsx') ? [path] : [];
  });

const tourKeys = (messages: Record<string, string>): string[] =>
  Object.keys(messages).filter((k) => k.startsWith('tour.')).sort();

describe('crown and dagger tour', () => {
  it('has 5-8 steps with real text', () => {
    expect(TOUR.length).toBeGreaterThanOrEqual(5);
    expect(TOUR.length).toBeLessThanOrEqual(8);
    for (const step of TOUR) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
    }
  });

  it('en and vi have the same tour keys', () => {
    expect(tourKeys(vi)).toEqual(tourKeys(en));
  });

  it('every target has a data-tour anchor in the game UI', () => {
    const source = tsxFiles(GAME_DIR).map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const step of TOUR) {
      if (step.target !== null) expect(source, step.target).toContain(`data-tour="${step.target}"`);
    }
  });
});
