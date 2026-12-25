import { INVALID_MOVE } from 'boardgame.io/core';
import { pickOptions } from '../draft/draftLogic';
import { beginCalls, burnRole, takeRole } from '../flow/flow';
import { activeSeats } from '../flow/seats';
import { isRole, serverMove } from './guards';

export const draftMoves = {
  pickRole: serverMove(({ G, ctx, playerID, random }, role) => {
    if (G.stage.kind !== 'draft' || !isRole(role)) return INVALID_MOVE;
    const { steps, step, pool, down } = G.stage;
    const current = steps[step];
    if (current?.kind !== 'pick' || current.player !== playerID) return INVALID_MOVE;
    if (!pickOptions(pool, down, step, steps).includes(role)) return INVALID_MOVE;
    takeRole(G, random, ctx.playOrder, playerID, role);
  }),

  // 2 players: after picking, discard 1 of the remaining roles face down.
  burnRole: serverMove(({ G, ctx, playerID, random }, role) => {
    if (G.stage.kind !== 'draft' || !isRole(role)) return INVALID_MOVE;
    const current = G.stage.steps[G.stage.step];
    if (current?.kind !== 'burn' || current.player !== playerID || !G.stage.pool.includes(role)) return INVALID_MOVE;
    burnRole(G, random, ctx.playOrder, role);
  }),

  // target null = pass. The target's role is chosen blind, by slot.
  theaterSwap: serverMove(({ G, ctx, playerID, random }, target, mine, slot) => {
    if (G.stage.kind !== 'theater' || G.stage.queue[0] !== playerID) return INVALID_MOVE;
    const stage = G.stage;
    if (target !== null) {
      if (typeof target !== 'string') return INVALID_MOVE;
      const mineRoles = G.picks[playerID] ?? [];
      const myRole = mine === null && mineRoles.length === 1 ? mineRoles[0] : mine;
      const theirs = G.picks[target];
      if (!isRole(myRole) || !mineRoles.includes(myRole) || !theirs || target === playerID) return INVALID_MOVE;
      if (!activeSeats(G, ctx.playOrder).includes(target) || typeof slot !== 'number') return INVALID_MOVE;
      const theirRole = theirs[slot];
      if (theirRole === undefined) return INVALID_MOVE;
      theirs[slot] = myRole;
      mineRoles[mineRoles.indexOf(myRole)] = theirRole;
      G.log.push({ kind: 'theater', player: playerID, target });
    }
    stage.queue.shift();
    if (stage.queue.length === 0) beginCalls(G, random, ctx.playOrder);
  }),
};
