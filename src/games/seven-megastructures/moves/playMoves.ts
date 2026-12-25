import type { FnContext } from 'boardgame.io';
import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { INVALID_MOVE } from 'boardgame.io/core';
import { ACTIONS } from '../constants';
import { activePlayers, placeModule, resolveTurn, advance, revivable } from '../flow/turnFlow';
import { quoteFor } from '../rules/quoteLogic';
import type { Action, MegaState } from '../types';

type MoveCtx = FnContext<MegaState> & { playerID: string; random: RandomAPI };
type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

// Hands are hidden from clients, so a client cannot simulate any move.
const serverMove = (move: MoveFn) => ({ client: false as const, redact: true, move });

const isAction = (x: unknown): x is Action => ACTIONS.some((a) => a === x);
const shuffler = (random: RandomAPI) => <T,>(xs: T[]): T[] => random.Shuffle(xs);

const choose: MoveFn = ({ G, playerID, random }, card, action, plan) => {
  if (G.phase !== 'play' || G.reviving.length > 0 || !activePlayers(G).includes(playerID)) return INVALID_MOVE;
  if (typeof card !== 'string' || !isAction(action) || !Number.isInteger(plan)) return INVALID_MOVE;
  if (!(G.hands[playerID] ?? []).includes(card)) return INVALID_MOVE;

  const quote = quoteFor(G, playerID, card, action);
  const pay = quote.ok ? quote.plans[plan as number] : undefined;
  if (!quote.ok || !pay) return INVALID_MOVE;

  G.choices[playerID] = { card, action, pay, fee: quote.fee };
  if (activePlayers(G).every((id) => G.choices[id] !== null)) resolveTurn(G, shuffler(random));
};

const retract: MoveFn = ({ G, playerID }) => {
  if (G.phase !== 'play' || G.choices[playerID] == null) return INVALID_MOVE;
  G.choices[playerID] = null;
};

/** Chrono-Vault: build one discarded module free (null = decline). */
const revive: MoveFn = ({ G, playerID, random }, card) => {
  if (!G.reviving.includes(playerID)) return INVALID_MOVE;
  if (card !== null) {
    if (typeof card !== 'string' || !revivable(G, playerID).includes(card)) return INVALID_MOVE;
    G.discard.splice(G.discard.indexOf(card), 1);
    placeModule(G, playerID, card, true);
    G.log.push({ kind: 'revive', player: playerID, card });
  }
  G.reviving = G.reviving.filter((id) => id !== playerID);
  if (G.reviving.length === 0) advance(G, shuffler(random));
};

export const playMoves = {
  choose: serverMove(choose),
  retract: serverMove(retract),
  revive: serverMove(revive),
};
