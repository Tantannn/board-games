// Client-only: Vite turns each sprite into a hashed URL. Never import from the server barrel.
import type { CargoId } from '../constants';

const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

const sprite = (path: string): string => {
  const url = FILES[`./${path}.webp`];
  if (url === undefined) throw new Error(`Missing sprite: ${path}`);
  return url;
};

const CARGO_FILE: Record<CargoId, string> = { brass: 'brasswork', amber: 'amber-oil', silk: 'cloudsilk', aether: 'aetherium' };

export const cargoSprite = (id: CargoId): string => sprite(`cargo/${CARGO_FILE[id]}`);
export const airshipSprite = (id: CargoId): string => sprite(`airships/${CARGO_FILE[id]}`);
export const florinSprite = (): string => sprite('florin');
export const boardSprite = (): string => sprite('board');

/** Tutorial art is optional: drop `assets/tutorial/<name>.webp` in and the slide shows it. */
export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
