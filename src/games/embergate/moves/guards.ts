import type { FnContext } from 'boardgame.io';
import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import type { INVALID_MOVE } from 'boardgame.io/core';
import type { EmbergateState } from '../types';

export type MoveCtx = FnContext<EmbergateState> & { playerID: string; random: RandomAPI };
export type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

// Hands and the court deck are hidden from clients, so a client cannot simulate any move.
export const serverMove = (move: MoveFn) => ({ client: false as const, redact: true, move });

export const isIndex = (x: unknown, length: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < length;
