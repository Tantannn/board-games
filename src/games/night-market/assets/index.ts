// Client-only: Vite turns each sprite into a hashed URL. Never import from the server barrel.
import type { VendorType } from '../constants';


const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

const sprite = (path: string): string => {
  const url = FILES[`./${path}.webp`];
  if (url === undefined) throw new Error(`Missing sprite: ${path}`);
  return url;
};

export const coinSprite = (): string => sprite('coins/coin-10');

const STALL_FILE: Partial<Record<VendorType, string>> = { boba: 'bubble-tea', noodles: 'beef-noodles' };
const kebab = (id: string): string => id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export const boardSprite = (): string => sprite('board');
export const stallSprite = (v: VendorType): string => sprite(`stalls/${STALL_FILE[v] ?? kebab(v)}`);

/** Tutorial art is optional: drop `assets/tutorial/<name>.webp` in and it shows. */
export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
