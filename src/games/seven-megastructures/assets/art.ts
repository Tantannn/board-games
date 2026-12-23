// Client-only: Vite turns each image into a hashed URL. Never import from the server barrel.
const CARDS = import.meta.glob<string>('./cards/*.webp', { eager: true, query: '?url', import: 'default' });
const BOARDS = import.meta.glob<string>('./boards/*.webp', { eager: true, query: '?url', import: 'default' });

/** Art for a card piece id (`E1-01`, `E3-G04`); null if the id has no image. */
export const cardSprite = (pieceId: string): string | null => CARDS[`./cards/${pieceId}.webp`] ?? null;

/** Banner for Megastructure number 1-7; the same art for both sides. */
export const megaSprite = (number: number): string | null => BOARDS[`./boards/${number}.webp`] ?? null;
