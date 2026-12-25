import type { en } from '../../messages.en';

export type GenreKey = Extract<keyof typeof en, `genre.${string}`>;

export interface GameTheme {
  /** Icon and selection colour of the game's card (data colours, one per game world). */
  readonly accent: string;
  readonly tint: string;
  readonly genre: GenreKey;
}

const DEFAULT_THEME: GameTheme = { accent: '#f6b042', tint: 'rgba(246, 176, 66, 0.16)', genre: 'genre.bluffing' };

const THEMES: Readonly<Record<string, GameTheme>> = {
  'night-market': { accent: '#fb923c', tint: 'rgba(251, 146, 60, 0.16)', genre: 'genre.trading' },
  starhold: { accent: '#38d5e8', tint: 'rgba(56, 213, 232, 0.16)', genre: 'genre.drafting' },
  caravan: { accent: '#e0b46a', tint: 'rgba(224, 180, 106, 0.16)', genre: 'genre.auction' },
  cloudport: { accent: '#e2b659', tint: 'rgba(226, 182, 89, 0.16)', genre: 'genre.bidding' },
  reliquary: { accent: '#5fd1b0', tint: 'rgba(95, 209, 176, 0.16)', genre: 'genre.auction' },
  'seven-megastructures': { accent: '#c084fc', tint: 'rgba(192, 132, 252, 0.16)', genre: 'genre.drafting' },
  embergate: { accent: '#f87171', tint: 'rgba(248, 113, 113, 0.16)', genre: 'genre.trickTaking' },
  'crown-and-dagger': { accent: '#f6b042', tint: 'rgba(246, 176, 66, 0.18)', genre: 'genre.bluffing' },
  'sealed-letters': { accent: '#f472b6', tint: 'rgba(244, 114, 182, 0.16)', genre: 'genre.deduction' },
  'bloom-and-thorn': { accent: '#4ade80', tint: 'rgba(74, 222, 128, 0.15)', genre: 'genre.bluffing' },
  'false-light': { accent: '#ffc861', tint: 'rgba(255, 200, 97, 0.16)', genre: 'genre.deduction' },
};

export const themeOf = (gameId: string): GameTheme => THEMES[gameId] ?? DEFAULT_THEME;
