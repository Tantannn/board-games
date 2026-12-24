import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { TOUR } from '../tutorial';

const ROOT = join(__dirname, '..');

const tsxSources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsxSources(path);
    return entry.name.endsWith('.tsx') ? [readFileSync(path, 'utf8')] : [];
  });

const tourKeys = (messages: Record<string, string>): string[] =>
  Object.keys(messages).filter((key) => key.startsWith('tour.')).sort();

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

  it('every target has a data-tour anchor in the UI', () => {
    const sources = tsxSources(ROOT).join('\n');
    for (const step of TOUR) {
      if (step.target === null) continue;
      expect(sources).toContain(`data-tour="${step.target}"`);
    }
  });
});
