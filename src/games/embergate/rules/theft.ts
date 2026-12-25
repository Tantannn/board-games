import type { Res } from '../constants';
import type { EmbergateState } from '../types';
import { moveToken } from './helpers';
import { hasPerk } from './perks';

/** Sworn Guardians shields everything else its holder owns. */
const shielded = (G: EmbergateState, victim: string, guild?: string): boolean => hasPerk(G, victim, 'BC22') && guild !== 'BC22';

export const canStealGuild = (G: EmbergateState, thief: string, victim: string, id: string): boolean =>
  thief !== victim && (G.p[victim]?.guilds.includes(id) ?? false) && !shielded(G, victim, id);

export const stealGuild = (G: EmbergateState, thief: string, victim: string, id: string): boolean => {
  const v = G.p[victim];
  const t = G.p[thief];
  if (!v || !t || !canStealGuild(G, thief, victim, id)) return false;
  v.guilds = v.guilds.filter((g) => g !== id);
  if (id === 'BC22') G.court.deck.push(id);
  else t.guilds.push(id);
  return true;
};

export const stealRes = (G: EmbergateState, thief: string, victim: string, res: Res, slot?: number): boolean =>
  thief !== victim && !shielded(G, victim) && moveToken(G, victim, thief, res, slot);
