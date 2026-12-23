import { INVALID_MOVE } from 'boardgame.io/core';
import { MAX_START, MIN_SHARE_PRICE, SHIPS, START_SUM, CARGOS, type CargoId } from '../constants';
import { collectBid } from '../flow/payBid';
import { clockwise, emptySpots, nextStep } from '../flow/flow';
import { shareValue, spendable, walletOf } from '../rules/moneyLogic';
import type { Bid, CloudportState } from '../types';
import { acting, isCargo, serverMove, type MoveFn } from './guards';

const winAuction = (G: CloudportState, winner: string, price: number): void => {
  G.admiral = winner;
  G.log.push({ kind: 'admiral', player: winner, price });
  collectBid(G, winner, price);
};

/** Hands the bid to the next player still in, or closes the auction. */
const continueAuction = (
  G: CloudportState, seats: readonly string[], from: string, high: Bid | null, passed: string[],
): void => {
  const next = clockwise(seats, from).slice(1).find((id) => !passed.includes(id));
  if (high && (next === undefined || next === high.player)) return winAuction(G, high.player, high.amount);
  if (next === undefined) return winAuction(G, G.admiral, 0);
  G.stage = { kind: 'auction', actor: next, high, passed };
};

const bid: MoveFn = ({ G, ctx, playerID }, amount) => {
  const stage = acting(G, playerID, 'auction');
  if (!stage || typeof amount !== 'number' || !Number.isInteger(amount)) return INVALID_MOVE;
  if (amount <= (stage.high?.amount ?? 0) || amount > spendable(walletOf(G, playerID))) return INVALID_MOVE;
  G.log.push({ kind: 'bid', player: playerID, amount });
  continueAuction(G, ctx.playOrder, playerID, { player: playerID, amount }, stage.passed);
};

const pass: MoveFn = ({ G, ctx, playerID }) => {
  const stage = acting(G, playerID, 'auction');
  if (!stage) return INVALID_MOVE;
  G.log.push({ kind: 'pass', player: playerID });
  continueAuction(G, ctx.playOrder, playerID, stage.high, [...stage.passed, playerID]);
};

const buyShare: MoveFn = ({ G, playerID }, cargo) => {
  if (!acting(G, playerID, 'buy')) return INVALID_MOVE;
  if (cargo !== null) {
    if (!isCargo(cargo) || G.bank[cargo] === 0) return INVALID_MOVE;
    const price = Math.max(MIN_SHARE_PRICE, shareValue(G.track, cargo));
    if (price > (G.cash[playerID] ?? 0)) return INVALID_MOVE;
    G.cash[playerID] = (G.cash[playerID] ?? 0) - price;
    G.bank[cargo] -= 1;
    G.shares[playerID]?.push({ cargo, mortgaged: false });
    G.log.push({ kind: 'buy', player: playerID, cargo, price });
  }
  G.stage = { kind: 'load', actor: playerID };
};

const isStart = (x: unknown): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= MAX_START;

const load: MoveFn = ({ G, ctx, playerID }, cargos, starts) => {
  if (!acting(G, playerID, 'load')) return INVALID_MOVE;
  if (!Array.isArray(cargos) || !Array.isArray(starts)) return INVALID_MOVE;
  if (cargos.length !== SHIPS || starts.length !== SHIPS) return INVALID_MOVE;
  if (!cargos.every(isCargo) || new Set(cargos).size !== SHIPS || !starts.every(isStart)) return INVALID_MOVE;
  if (starts.reduce((a, b) => a + b, 0) !== START_SUM) return INVALID_MOVE;

  G.spots = emptySpots();
  G.ships = (cargos as CargoId[]).map((cargo, i) => ({
    cargo, space: starts[i] ?? 0, status: 'sailing', berth: null, plundered: false,
    crew: CARGOS[cargo].costs.map(() => null),
  }));
  G.log.push({ kind: 'load', player: playerID, cargos: cargos as CargoId[], starts: starts as number[] });
  G.step = -1;
  nextStep(G, ctx.playOrder);
};

export const admiralMoves = {
  bid: serverMove(bid),
  pass: serverMove(pass),
  buyShare: serverMove(buyShare),
  load: serverMove(load),
};
