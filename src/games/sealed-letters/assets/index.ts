// Client-only: Vite turns each image into a hashed URL. Never import from the server barrel.
const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

/** Card art is optional: drop `assets/cards/<id>.webp` in and it shows; otherwise the card uses a glyph. */
export const cardArt = (id: string): string | null => FILES[`./cards/${id}.webp`] ?? null;
export const cardBack = (): string | null => FILES['./back.webp'] ?? null;
