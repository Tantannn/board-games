import type { SectorId } from '../constants';
import type { StarholdState } from '../types';

export interface RandomApi { Shuffle: <T>(deck: T[]) => T[] }

/** Takes up to `count` cards off the top. Used cards go straight to the bottom, so there is no discard pile. */
export const draw = (G: StarholdState, count: number): SectorId[] => G.deck.splice(0, count);

export const giveCards = (G: StarholdState, id: string, count: number): void => {
  G.hands[id]?.push(...draw(G, count));
};
