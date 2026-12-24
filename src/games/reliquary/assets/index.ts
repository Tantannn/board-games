// Client-only: Vite turns each sprite into a hashed URL. Never import from the server barrel.
import type { WorkshopId } from '../constants';

const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

const sprite = (path: string): string => {
  const url = FILES[`./${path}.webp`];
  if (url === undefined) throw new Error(`Missing sprite: ${path}`);
  return url;
};

const EMBLEM_FILE: Record<WorkshopId, string> = {
  obsidian: 'obsidian-forge', sunburst: 'sunburst-kiln', frost: 'frostglass-guild', verdant: 'verdant-coven', crimson: 'crimson-scriptorium',
};

export const emblemSprite = (id: WorkshopId): string => sprite(`emblems/${EMBLEM_FILE[id]}`);
export const prestigeSprite = (value: number): string | null =>
  value === 10 || value === 20 || value === 30 ? sprite(`prestige-${value}`) : null;
export const artifactSprite = (card: number): string => sprite(`artifacts/${String(card).padStart(2, '0')}`);
export const sovereignSprite = (): string => sprite('sovereign-coin');
export const boardSprite = (): string => sprite('board');
export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
