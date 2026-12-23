import { INVALID_MOVE } from 'boardgame.io/core';
import { GATE, SHIPS } from '../constants';
import { advance, arrive } from '../flow/arrive';
import { navigateStage, nextStep, plunderStage } from '../flow/flow';
import { isLegalShift } from '../rules/navigateLogic';
import { openSlot } from '../rules/placeLogic';
import type { NavShift } from '../types';
import { acting, isIndex, serverMove, type MoveFn } from './guards';

const roll: MoveFn = ({ G, ctx, playerID, random }) => {
  if (!acting(G, playerID, 'roll')) return INVALID_MOVE;
  const sailing = G.ships.filter((s) => s.status === 'sailing');
  const rolls = sailing.map((s) => ({ cargo: s.cargo, die: random.D6() }));
  G.log.push({ kind: 'roll', rolls });
  sailing.forEach((ship, i) => advance(G, ship, rolls[i]?.die ?? 0));
  nextStep(G, ctx.playOrder);
};

const boardShip: MoveFn = ({ G, ctx, playerID }, index) => {
  const stage = acting(G, playerID, 'board');
  if (!stage) return INVALID_MOVE;
  const rest = stage.queue.slice(1);
  if (index !== null) {
    if (!isIndex(index, SHIPS)) return INVALID_MOVE;
    const ship = G.ships[index];
    const slot = ship && ship.space === GATE ? openSlot(ship) : null;
    if (!ship || slot === null) return INVALID_MOVE;
    ship.crew[slot] = playerID;
    G.spots[G.spots.captain === playerID ? 'captain' : 'mate'] = null;
    // A Mate left on the Skiff takes over as Captain, opening the Mate seat.
    if (G.spots.captain === null) {
      G.spots.captain = G.spots.mate;
      G.spots.mate = null;
    }
    G.log.push({ kind: 'boarded', player: playerID, cargo: ship.cargo });
  }
  const [next] = rest;
  const room = G.ships.some((s) => s.space === GATE && openSlot(s) !== null);
  if (next !== undefined && room) {
    G.stage = { kind: 'board', actor: next, queue: rest };
    return;
  }
  nextStep(G, ctx.playOrder);
};

const isShift = (x: unknown): x is NavShift =>
  typeof x === 'object' && x !== null && 'ship' in x && isIndex(x.ship, SHIPS)
  && 'delta' in x && typeof x.delta === 'number';

const navigate: MoveFn = ({ G, ctx, playerID }, shifts) => {
  const stage = acting(G, playerID, 'navigate');
  const [role, ...rest] = stage?.queue ?? [];
  if (!stage || role === undefined) return INVALID_MOVE;
  if (!Array.isArray(shifts) || !shifts.every(isShift) || !isLegalShift(role, G.ships, shifts)) return INVALID_MOVE;
  for (const { ship: index, delta } of shifts) {
    const ship = G.ships[index];
    if (!ship) continue;
    G.log.push({ kind: 'navigate', player: playerID, cargo: ship.cargo, delta });
    advance(G, ship, delta);
  }
  const next = navigateStage(G, rest);
  if (next) {
    G.stage = next;
    return;
  }
  nextStep(G, ctx.playOrder);
};

const plunder: MoveFn = ({ G, ctx, playerID }, index, to) => {
  if (!acting(G, playerID, 'plunder') || !isIndex(index, SHIPS)) return INVALID_MOVE;
  const ship = G.ships[index];
  if (!ship || ship.status !== 'sailing' || ship.space !== GATE) return INVALID_MOVE;
  if (to !== 'dock' && to !== 'hangar') return INVALID_MOVE;
  ship.plundered = true;
  ship.crew = ship.crew.map(() => null);
  G.log.push({ kind: 'plunder', player: playerID, cargo: ship.cargo });
  arrive(G, ship, to);
  if (!plunderStage(G)) nextStep(G, ctx.playOrder);
};

export const flightMoves = {
  roll: serverMove(roll),
  boardShip: serverMove(boardShip),
  navigate: serverMove(navigate),
  plunder: serverMove(plunder),
};
