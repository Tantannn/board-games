import { LEADERS } from '../constants';
import type { EmbergateState } from '../types';

/** Leader traits, the lore card and held guild cards all act as named perks. */
type HasPlayers = Pick<EmbergateState, 'p'>;

export const perksOf = (G: HasPlayers, pid: string): readonly string[] => {
  const p = G.p[pid];
  return p ? [...LEADERS[p.leader], p.lore, ...p.guilds] : [];
};

export const hasPerk = (G: HasPlayers, pid: string, perk: string): boolean => perksOf(G, pid).includes(perk);
