import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../messages/en';
import { vi } from '../messages/vi';
import { TOUR } from '../tutorial';

const root = join(__dirname, '..');

const tsxSources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsxSources(path);
    return entry.name.endsWith('.tsx') ? [readFileSync(path, 'utf8')] : [];
  });

const tourKeys = (messages: Record<string, unknown>) => Object.keys(messages).filter((k) => k.startsWith('tour.')).sort();

describe('embergate tour', () => {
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

  it('has matching en and vi keys', () => {
    expect(tourKeys(vi)).toEqual(tourKeys(en));
  });

  it('anchors every target in a tsx file', () => {
    const sources = tsxSources(root);
    for (const step of TOUR) {
      if (step.target === null) continue;
      expect(sources.some((src) => src.includes(`data-tour="${step.target}"`))).toBe(true);
    }
  });
});
