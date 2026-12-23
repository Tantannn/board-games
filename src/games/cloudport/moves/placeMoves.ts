import { INVALID_MOVE } from 'boardgame.io/core';
import { SHIPS, SPOT_IDS, UNDERWRITER_BONUS } from '../constants';
import { nextStep } from '../flow/flow';
import { isBroke, walletOf } from '../rules/moneyLogic';
import { mustPlace, openSlot, shipPrice, spotPrice } from '../rules/placeLogic';
import type { CloudportState } from '../types';
import { acting, isIndex, serverMove, type MoveFn } from './guards';

const nextPlacer = (G: CloudportState, seats: readonly string[]): void => {
  if (G.stage.kind !== 'place') return;
  const queue = G.stage.queue.slice(1);
  const [actor] = queue;
  if (actor === undefined) return nextStep(G, seats);
  G.stage = { kind: 'place', actor, queue };
};

const spend = (G: CloudportState, id: string, cost: number): void => {
  G.cash[id] = (G.cash[id] ?? 0) - cost;
  G.agents[id] = (G.agents[id] ?? 0) - 1;
};

const placeShip: MoveFn = ({ G, ctx, playerID }, index) => {
  if (!acting(G, playerID, 'place') || !isIndex(index, SHIPS)) return INVALID_MOVE;
  const ship = G.ships[index];
  const cost = shipPrice(G.ships, index, G.cash[playerID] ?? 0, isBroke(walletOf(G, playerID)));
  const slot = ship ? openSlot(ship) : null;
  if (!ship || cost === null || slot === null) return INVALID_MOVE;
  spend(G, playerID, cost);
  ship.crew[slot] = playerID;
  G.log.push({ kind: 'placeShip', player: playerID, cargo: ship.cargo, cost });
  nextPlacer(G, ctx.playOrder);
};

const placeSpot: MoveFn = ({ G, ctx, playerID }, raw) => {
  const spot = SPOT_IDS.find((s) => s === raw);
  if (!acting(G, playerID, 'place') || spot === undefined) return INVALID_MOVE;
  const cost = spotPrice(G.spots, spot, G.cash[playerID] ?? 0);
  if (cost === null) return INVALID_MOVE;
  const stowaway = spot === 'underwriter' && isBroke(walletOf(G, playerID));
  spend(G, playerID, cost);
  G.spots[spot] = playerID;
  G.log.push({ kind: 'placeSpot', player: playerID, spot, cost });
  if (stowaway) G.cash[playerID] = (G.cash[playerID] ?? 0) + UNDERWRITER_BONUS;
  nextPlacer(G, ctx.playOrder);
};

/** Only when nothing but the Underwriter is affordable with cash in hand. */
const skipPlace: MoveFn = ({ G, ctx, playerID }) => {
  if (!acting(G, playerID, 'place')) return INVALID_MOVE;
  if (mustPlace(G.ships, G.spots, G.cash[playerID] ?? 0)) return INVALID_MOVE;
  G.log.push({ kind: 'skip', player: playerID });
  nextPlacer(G, ctx.playOrder);
};

export const placeMoves = {
  placeShip: serverMove(placeShip),
  placeSpot: serverMove(placeSpot),
  skipPlace: serverMove(skipPlace),
};
