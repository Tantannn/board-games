// Client-only: Vite turns each image into a hashed URL. Never import from the server barrel.
const FILES = import.meta.glob<string>('./tutorial/*.webp', { eager: true, query: '?url', import: 'default' });

/** Tutorial art is optional: drop `assets/tutorial/<name>.webp` in and it shows. */
export const tutorialArt = (name: 'table' | 'turn' | 'detail' | 'preview'): string | null => FILES[`./tutorial/${name}.webp`] ?? null;
