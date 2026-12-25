import type { FnContext } from 'boardgame.io';
import type { INVALID_MOVE } from 'boardgame.io/core';
import type { ReliquaryState } from '../types';

export type MoveCtx = FnContext<ReliquaryState> & { playerID: string };
export type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

// Hands and cash are hidden from clients, so a client cannot simulate any move.
export const serverMove = (move: MoveFn) => ({ client: false as const, redact: true, move });

export const isIndex = (x: unknown, length: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < length;

export const isAmount = (x: unknown, max: number): x is number => isIndex(x, max + 1);
