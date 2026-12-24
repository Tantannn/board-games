import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { TOUR } from '../tutorial';

const GAME_DIR = join(__dirname, '..');

const tsxFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(path);
    return e.name.endsWith('.tsx') ? [path] : [];
  });

const tourKeys = (messages: Record<string, string>): string[] =>
  Object.keys(messages).filter((k) => k.startsWith('tour.')).sort();

describe('TOUR', () => {
  it('has 5-8 steps with real text', () => {
    expect(TOUR.length).toBeGreaterThanOrEqual(5);
    expect(TOUR.length).toBeLessThanOrEqual(8);
    for (const step of TOUR) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
      expect(step.title.startsWith('tour.')).toBe(false);
    }
  });

  it('has the same tour keys in en and vi', () => {
    expect(tourKeys(vi)).toEqual(tourKeys(en));
  });

  it('every target is anchored in a .tsx file', () => {
    const source = tsxFiles(GAME_DIR).map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const { target } of TOUR) {
      if (target !== null) expect(source).toContain(`data-tour="${target}"`);
    }
  });
});
