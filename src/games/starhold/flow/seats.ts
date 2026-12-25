import type { RoleId } from '../constants';
import type { StarholdState } from '../types';

export const activeSeats = (G: StarholdState, seats: readonly string[]): string[] =>
  seats.filter((id) => !G.left.includes(id));

export const holderOf = (G: StarholdState, role: RoleId): string | null =>
  Object.entries(G.picks).find(([id, roles]) => roles.includes(role) && !G.left.includes(id))?.[0] ?? null;

/** The player who takes `role` over with the Neural Hijacker, or null. A holder who quit before the call leaves nothing to hijack. */
export const hijackerOf = (G: StarholdState, role: RoleId): string | null => {
  const hijack = G.hijack;
  if (hijack === null || hijack.role !== role || G.left.includes(hijack.by)) return null;
  const holder = G.reveals[role] ?? holderOf(G, role);
  return holder === null || holder === hijack.by ? null : hijack.by;
};

/** Who gets a role's ability this round: the hijacker if there is one, else its holder. */
export const controllerOf = (G: StarholdState, role: RoleId): string | null => hijackerOf(G, role) ?? holderOf(G, role);

/** Seated neighbours (left or right) among players still in the game. */
export const isNextTo = (seats: readonly string[], a: string, b: string): boolean => {
  const i = seats.indexOf(a);
  const j = seats.indexOf(b);
  if (i < 0 || j < 0 || i === j) return false;
  const gap = Math.abs(i - j);
  return gap === 1 || gap === seats.length - 1;
};
