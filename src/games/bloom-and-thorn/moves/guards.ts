import type { FnContext } from 'boardgame.io';
import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import type { INVALID_MOVE } from 'boardgame.io/core';
import { DISCS, type Disc } from '../constants';
import type { BloomState } from '../types';

export type MoveCtx = FnContext<BloomState> & { playerID: string; random: RandomAPI };
export type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

// Face-down discs are hidden from clients, so a client cannot simulate any move.
export const serverMove = (move: MoveFn) => ({ client: false as const, redact: true, move });

export const asDisc = (x: unknown): Disc | null => DISCS.find((d) => d === x) ?? null;
