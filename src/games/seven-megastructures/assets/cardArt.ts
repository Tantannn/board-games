// Client-only: Vite turns each card image into a hashed URL. Never import from the server barrel.
const FILES = import.meta.glob<string>('./cards/*.webp', { eager: true, query: '?url', import: 'default' });

/** Art for a card piece id (`E1-01`, `E3-G04`); null if the id has no image. */
export const cardSprite = (pieceId: string): string | null => FILES[`./cards/${pieceId}.webp`] ?? null;
