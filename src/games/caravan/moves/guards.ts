import type { FnContext } from 'boardgame.io';
import type { INVALID_MOVE } from 'boardgame.io/core';
import type { CaravanState } from '../types';

export type MoveCtx = FnContext<CaravanState> & { playerID: string };
export type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

// The bag is hidden from clients, so a client cannot simulate any move.
export const serverMove = (move: MoveFn) => ({ client: false as const, redact: true, move });

export const isIndex = (x: unknown, length: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < length;

/** The caller, if it is their turn. */
export const myTurn = (G: CaravanState, playerID: string): boolean =>
  G.stage.kind === 'turn' && G.stage.actor === playerID;
