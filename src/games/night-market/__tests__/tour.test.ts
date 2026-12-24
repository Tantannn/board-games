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
    if (statSync(path).isDirectory()) return name === 'node_modules' ? [] : tsxFiles(path);
    return path.endsWith('.tsx') ? [path] : [];
  });

const tourKeys = (messages: Record<string, string>) => Object.keys(messages).filter((k) => k.startsWith('tour.')).sort();

describe('night-market tour', () => {
  it('has 5-8 steps with non-empty text', () => {
    expect(TOUR.length).toBeGreaterThanOrEqual(5);
    expect(TOUR.length).toBeLessThanOrEqual(8);
    for (const step of TOUR) {
      expect(step.title.trim()).not.toBe('');
      expect(step.body.trim()).not.toBe('');
    }
  });

  it('has the same tour keys in en and vi', () => {
    expect(tourKeys(vi)).toEqual(tourKeys(en));
  });

  it('every target exists as a data-tour anchor', () => {
    const source = tsxFiles(GAME_DIR).map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const step of TOUR) {
      if (step.target !== null) expect(source, step.target).toContain(`data-tour="${step.target}"`);
    }
  });
});
