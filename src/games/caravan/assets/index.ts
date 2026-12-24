// Client-only: Vite turns each sprite into a hashed URL. Never import from the server barrel.
import { TILES, type TileId } from '../constants';

const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

const sprite = (path: string): string => {
  const url = FILES[`./${path}.webp`];
  if (url === undefined) throw new Error(`Missing sprite: ${path}`);
  return url;
};

const kebab = (id: string): string => id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const PLAIN: Partial<Record<TileId, string>> = { route: 'trade-route', gold: 'dinar' };
const FOLDER = { craft: 'goods/', landmark: 'landmarks/', setback: 'setbacks/' } as const;

export const tileSprite = (id: TileId): string => {
  const kind = TILES[id].kind;
  const folder = kind === 'craft' || kind === 'landmark' || kind === 'setback' ? FOLDER[kind] : '';
  return sprite(`${folder}${PLAIN[id] ?? kebab(id)}`);
};
export const sealSprite = (n: number): string => sprite(`seals/seal-${String(n).padStart(2, '0')}`);
export const bagBackSprite = (): string => sprite('bag-back');
export const boardSprite = (): string => sprite('board');

/** Tutorial art is optional: drop `assets/tutorial/<name>.webp` in and the slide shows it. */
export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
