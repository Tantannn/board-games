// Client-only: Vite turns each card image into a hashed URL. Never import from the server barrel.
import type { RoleId, SectorId } from '../constants';

const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

const find = (path: string): string | null => FILES[`./${path}.webp`] ?? null;

export const sectorSprite = (id: SectorId): string => {
  const url = find(`sectors/${id}`);
  if (url === null) throw new Error(`Missing sector card art: ${id}`);
  return url;
};

/** Role art exists for most roles; the rest fall back to text. */
export const roleSprite = (id: RoleId): string | null => find(`roles/${String(id).padStart(2, '0')}`);

const need = (path: string): string => {
  const url = find(path);
  if (url === null) throw new Error(`Missing art: ${path}`);
  return url;
};

export const chipSprite = (): string => need('command-chip');
export const creditsSprite = (): string => need('credits-coin');
export const roleBackSprite = (): string => need('role-back');
export const sectorBackSprite = (): string => need('sector-back');

export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
