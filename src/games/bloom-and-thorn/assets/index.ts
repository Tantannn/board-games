// Client-only: Vite turns each image into a hashed URL. Never import from the server barrel.
const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

/** Art is optional: a missing file falls back to the CSS disc / glyph. */
export const discArt = (id: 'bloom' | 'thorn' | 'back'): string | null => FILES[`./discs/${id}.webp`] ?? null;
export const matArt = (won: boolean): string | null => FILES[`./mats/${won ? 'won' : 'empty'}.webp`] ?? null;
export const tableArt = (): string | null => FILES['./table.webp'] ?? null;
/** One portrait per seat; wraps if a table ever has more seats than portraits. */
export const gardenerArt = (seat: number): string | null => FILES[`./gardeners/${seat % 6}.webp`] ?? null;
export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
