// Client-only: Vite turns each image into a hashed URL. Never import from the server barrel.
const FILES = import.meta.glob<string>('./**/*.webp', { eager: true, query: '?url', import: 'default' });

const sprite = (path: string): string => {
  const url = FILES[`./${path}.webp`];
  if (url === undefined) throw new Error(`Missing image: ${path}`);
  return url;
};

export const mapArt = (): string => sprite('map');
export const leaderArt = (id: string): string => sprite(`leaders/${id}`);
export const suitIcon = (id: string): string => sprite(`suits/${id}`);
export const resIcon = (id: string): string => sprite(`res/${id}`);
export const loreIcon = (id: string): string => sprite(`lore/${id}`);
export const courtArt = (id: string): string => sprite(`court/${id}`);
export const pieceIcon = (id: string): string => sprite(`pieces/${id}`);
export const cardBack = (): string => sprite('frames/back');

export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
