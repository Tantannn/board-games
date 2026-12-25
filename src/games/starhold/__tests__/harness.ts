import { INVALID_MOVE } from 'boardgame.io/core';
import type { RoleId, SectorId } from '../constants';
import { beginCalls } from '../flow/flow';
import { Starhold } from '../game';
import type { StarholdState } from '../types';

type Raw = (context: unknown, ...args: unknown[]) => unknown;

const random = { Shuffle: <T,>(xs: T[]): T[] => [...xs] };

interface TableOptions {
  readonly setupData?: unknown;
  /** Replaces the game's role deck. */
  readonly roles?: readonly RoleId[];
}

/** A real game state driven move by move, with roles and stations chosen by the test. */
export const makeTable = (players: number, { setupData, roles }: TableOptions = {}) => {
  const ctx = { numPlayers: players, playOrder: Array.from({ length: players }, (_, i) => String(i)) };
  const setup = Starhold.setup as unknown as (context: unknown, data?: unknown) => StarholdState;
  const G = setup({ ctx, random }, setupData);
  if (roles) G.roleDeck = [...roles];
  G.chip = '0';

  /** Runs a move as `playerID`; false = rejected. */
  const act = (playerID: string, move: string, ...args: unknown[]): boolean => {
    const def = (Starhold.moves as unknown as Record<string, { move: Raw }>)[move];
    if (!def) throw new Error(`no move ${move}`);
    return def.move({ G, ctx, playerID, random }, ...args) !== INVALID_MOVE;
  };
  /** Gives out roles and starts the calls. */
  const deal = (picks: Readonly<Record<string, readonly RoleId[]>>): void => {
    G.picks = Object.fromEntries(ctx.playOrder.map((id) => [id, [...(picks[id] ?? [])]]));
    beginCalls(G, random, ctx.playOrder);
  };
  const player = (id: string) => {
    const p = G.players[id];
    if (!p) throw new Error(`no player ${id}`);
    return p;
  };
  const hand = (id: string, cards: readonly SectorId[]): void => { G.hands[id] = [...cards]; };
  const turn = () => {
    if (G.stage.kind !== 'turn') throw new Error(`expected a turn, got ${G.stage.kind}`);
    return G.stage;
  };
  return { G, act, deal, player, hand, turn };
};

export const pay = { kind: 'pay', cards: [] } as const;
