import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { createGame } from '../flow/setup';
import type { MoveFn } from '../moves/guards';
import type { ActCtx } from '../rules/actions';
import type { EmbergateState, PlayerState } from '../types';

export const fixedRandom = (die: number): RandomAPI => ({
  Die: () => die, Number: () => 0.5, Shuffle: <T,>(a: T[]) => [...a],
}) as unknown as RandomAPI;

/** A live planet, its gate and a neighbour planet when clusters 0 and 3 are covered (2-3 players, die 1). */
export const PLANET = 'c1p1';
export const GATE = 'c1g';
export const NEAR = 'c1p0';

/** Replaces a player's tokens, moving the difference to or from the supply. */
export const setTokens = (G: EmbergateState, p: PlayerState, res: Partial<PlayerState['res']>): void => {
  for (const r of Object.keys(p.res) as (keyof PlayerState['res'])[]) {
    G.supply[r] += p.res[r] - (res[r] ?? 0);
    p.res[r] = res[r] ?? 0;
  }
  const list = Object.entries(p.res).flatMap(([r, k]) => Array.from({ length: k }, () => r as keyof PlayerState['res']));
  p.slots = p.slots.map((_, i) => list[i] ?? null);
};

/** An empty map with neutral leaders and lore, so each test only sees the rule it sets up. */
export const blankGame = (n = 3): EmbergateState => {
  const G = createGame(Array.from({ length: n }, (_, i) => String(i)), fixedRandom(1));
  G.fleet = {};
  G.blds = {};
  G.initiative = '0';
  for (const p of Object.values(G.p)) { p.leader = 'oracle'; p.lore = 'ancient'; p.unrest = []; setTokens(G, p, {}); }
  return G;
};

export const player = (G: EmbergateState, id: string): PlayerState => {
  const p = G.p[id];
  if (!p) throw new Error(`no player ${id}`);
  return p;
};

export const actAs = (G: EmbergateState, pid: string, die = 1): ActCtx => ({ G, pid, random: fixedRandom(die) });

/** Calls a move the way boardgame.io does: on a copy that is kept only when the move is valid. */
export const callMove = (m: { move: MoveFn }, G: EmbergateState, playerID: string, ...args: unknown[]): boolean => {
  const next = structuredClone(G);
  const ctx = { playOrder: Object.keys(G.p) };
  const out = m.move({ G: next, playerID, random: fixedRandom(1), ctx } as unknown as Parameters<MoveFn>[0], ...args);
  if (out === 'INVALID_MOVE') return false;
  Object.assign(G, next);
  return true;
};
