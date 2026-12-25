import type { Role } from '../constants';

// Client-only: Vite turns each image into a hashed URL. Never import from the server barrel.
const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

/** Art is optional: a missing file falls back to the CSS card with its glyph. Null = the card back. */
export const cardArt = (role: Role | null): string | null => FILES[`./roles/${role ?? 'back'}.webp`] ?? null;
export const tableArt = (): string | null => FILES['./table.webp'] ?? null;
export const previewArt = (): string | null => FILES['./tutorial/preview.webp'] ?? null;
