import type { FnContext } from 'boardgame.io';
import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { INVALID_MOVE } from 'boardgame.io/core';
import { CARGO_IDS, type CargoId } from '../constants';
import type { CloudportState, Stage } from '../types';

export type MoveCtx = FnContext<CloudportState> & { playerID: string; random: RandomAPI };
export type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

// Cash and shares are hidden from clients, so a client cannot simulate any move.
export const serverMove = (move: MoveFn) => ({ client: false as const, redact: true, move });

export const isIndex = (x: unknown, length: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < length;

export const isCargo = (x: unknown): x is CargoId => CARGO_IDS.some((c) => c === x);

/** The current stage, narrowed, if it is this kind and the caller's turn. */
export const acting = <K extends Exclude<Stage['kind'], 'over'>>(
  G: CloudportState, playerID: string, kind: K,
): Extract<Stage, { kind: K }> | null =>
  G.stage.kind === kind && 'actor' in G.stage && G.stage.actor === playerID
    ? (G.stage as Extract<Stage, { kind: K }>)
    : null;
