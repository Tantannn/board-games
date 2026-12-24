import {
  CARD_IDS, CLASSIC_COUNTS, CLASSIC_MAX_PLAYERS, EDITIONS, FULL_COUNTS, TOKENS_TO_WIN, type CardId, type Edition,
} from '../constants';

export const parseEdition = (setupData: unknown, players: number): Edition => {
  const raw = typeof setupData === 'object' && setupData !== null && 'edition' in setupData ? setupData.edition : null;
  const edition = EDITIONS.find((e) => e === raw) ?? 'full';
  return edition === 'classic' && players > CLASSIC_MAX_PLAYERS ? 'full' : edition;
};

export const buildDeck = (edition: Edition): CardId[] => {
  const counts = edition === 'classic' ? CLASSIC_COUNTS : FULL_COUNTS;
  return CARD_IDS.flatMap((id) => Array.from({ length: counts[id] }, () => id));
};

export const tokensToWin = (edition: Edition, players: number): number => {
  const table: Readonly<Record<number, number>> = TOKENS_TO_WIN[edition];
  const n = table[players];
  if (n === undefined) throw new Error(`no goal for ${players} players in ${edition}`);
  return n;
};
