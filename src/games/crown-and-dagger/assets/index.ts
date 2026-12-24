// Client-only: Vite turns each image into a hashed URL. Never import from the server barrel.
const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

/** Role art is optional: drop `assets/roles/<role>.webp` in and it shows; otherwise the card uses a glyph. */
export const roleArt = (role: string): string | null => FILES[`./roles/${role}.webp`] ?? null;
export const cardBack = (): string | null => FILES['./back.webp'] ?? null;

export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
