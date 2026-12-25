import { SYNDICATE_EXTRA } from '../constants';
import { CARD_LIST } from '../data/cards';
import { MEGASTRUCTURES } from '../data/boards';
import type { CardDef, MegaState, MegastructureDef, StageDef } from '../types';

export type PublicTable = Pick<MegaState, 'seats' | 'side' | 'board' | 'credits' | 'city' | 'stages' | 'freeUsed' | 'victory' | 'attrition'>;

export const CARDS: Readonly<Record<string, CardDef>> = Object.fromEntries(CARD_LIST.map((c) => [c.id, c]));

/** A deck card id is `<piece id>~<copy>`; the piece id keys the card data. */
export const cardOf = (instance: string): CardDef => {
  const card = CARDS[instance.split('~')[0] ?? ''];
  if (!card) throw new Error(`Unknown card ${instance}`);
  return card;
};

export const megastructureOf = (table: PublicTable, player: string): MegastructureDef => {
  const def = MEGASTRUCTURES.find((m) => m.number === table.board[player]);
  if (!def) throw new Error(`No megastructure for ${player}`);
  return def;
};

export const stageDefs = (table: PublicTable, player: string): readonly StageDef[] =>
  megastructureOf(table, player).sides[table.side];

export const builtStages = (table: PublicTable, player: string): readonly StageDef[] =>
  stageDefs(table, player).slice(0, table.stages[player] ?? 0);

export const nextStage = (table: PublicTable, player: string): StageDef | null =>
  stageDefs(table, player)[table.stages[player] ?? 0] ?? null;

/** Plays the 7th card of each Epoch instead of discarding it. */
export const hasSeventh = (table: PublicTable, player: string): boolean =>
  builtStages(table, player).some(({ effect }) => effect.seventh === true);

export const neighborsOf = (seats: readonly string[], player: string): { left: string; right: string } => {
  const i = Math.max(0, seats.indexOf(player));
  return {
    left: seats[(i + 1) % seats.length] ?? player,
    right: seats[(i - 1 + seats.length) % seats.length] ?? player,
  };
};

export const cityCards = (table: PublicTable, player: string): CardDef[] => (table.city[player] ?? []).map(cardOf);

export const hasModule = (table: PublicTable, player: string, name: string): boolean =>
  cityCards(table, player).some((c) => c.name === name);

/** Epoch deck for a player count: copies filtered by count; Epoch III adds (players + 2) random Syndicate cards. */
export const buildDeck = (epoch: 1 | 2 | 3, players: number, shuffle: <T>(xs: T[]) => T[]): string[] => {
  const base = CARD_LIST.filter((c) => c.epoch === epoch && c.color !== 'purple')
    .flatMap((c) => c.copies.flatMap((min, i) => (min <= players ? [`${c.id}~${i}`] : [])));
  const syndicate = epoch === 3
    ? shuffle(CARD_LIST.filter((c) => c.color === 'purple').map((c) => `${c.id}~0`)).slice(0, players + SYNDICATE_EXTRA)
    : [];
  return shuffle([...base, ...syndicate]);
};
