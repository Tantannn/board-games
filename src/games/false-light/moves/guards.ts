import type { FnContext } from 'boardgame.io';
import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import type { INVALID_MOVE } from 'boardgame.io/core';
import type { LightState, NightAction } from '../types';

export type MoveCtx = FnContext<LightState> & { playerID: string; random: RandomAPI };
export type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

/**
 * Runs on the server only (clients lack the hidden cards). Arguments are redacted from other players' logs,
 * and players act at the same moment, so a move sent against a slightly older state still counts.
 */
export const secretMove = (move: MoveFn) => ({ client: false as const, redact: true, ignoreStaleStateID: true, move });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Shape check only; whether the action is allowed now is up to the rules. */
export const asAction = (x: unknown): NightAction | null => {
  if (!isRecord(x)) return null;
  const { kind, player, slots, a, b, slot } = x;
  switch (kind) {
    case 'copy':
    case 'lookPlayer':
    case 'steal': return typeof player === 'string' ? { kind, player } : null;
    case 'lookTide': return Array.isArray(slots) && slots.every(Number.isInteger) ? { kind, slots: slots as number[] } : null;
    case 'fog': return typeof a === 'string' && typeof b === 'string' ? { kind, a, b } : null;
    case 'drift': return typeof slot === 'number' ? { kind, slot } : null;
    default: return null;
  }
};
