import { CHIP_ROLES, TWO_ROLE_MAX_PLAYERS, type RoleId } from '../constants';

export interface DraftPlan {
  readonly down: RoleId | null;
  readonly up: RoleId[];
  readonly pool: RoleId[];
}

export const rolesPerPlayer = (players: number): number => (players <= TWO_ROLE_MAX_PLAYERS ? 2 : 1);

/** Face-up discards leave deck-2-players in the pool. 8 roles: 4p 2, 5p 1, 6p+ 0 (and none when each picks two). */
export const faceUpCount = (players: number, deckSize: number): number =>
  rolesPerPlayer(players) === 2 ? 0 : Math.max(0, deckSize - 2 - players);

/** What happens at one point of the draft: a player picks a role, a player burns one face down, or one is culled at random. */
export interface DraftStep { readonly kind: 'pick' | 'burn' | 'cull'; readonly player: string }

/** Seats in turn order starting from the chip holder. */
export const seatRing = (seats: readonly string[], chip: string): string[] => {
  const start = Math.max(0, seats.indexOf(chip));
  return [...seats.slice(start), ...seats.slice(0, start)];
};

const pick = (player: string): DraftStep => ({ kind: 'pick', player });

/**
 * 4+ players: one pick each round the table.
 * 2 players: A picks, B picks then burns 1, A picks then burns 1, B picks then burns the last card.
 * 3 players: everyone picks, the third player's seat culls 1 at random, everyone picks again.
 */
export const draftSteps = (seats: readonly string[], chip: string): DraftStep[] => {
  const ring = seatRing(seats, chip);
  const [a, b, c] = ring;
  if (seats.length === 2 && a !== undefined && b !== undefined) {
    return [pick(a), pick(b), { kind: 'burn', player: b }, pick(a), { kind: 'burn', player: a }, pick(b), { kind: 'burn', player: b }];
  }
  if (seats.length === 3 && c !== undefined) return [...ring.map(pick), { kind: 'cull', player: c }, ...ring.map(pick)];
  return ring.map(pick);
};

/** `shuffled` is the game's role deck in random order. Chip roles are never discarded face up. */
export const planDraft = (shuffled: readonly RoleId[], players: number): DraftPlan => {
  const down = players >= shuffled.length ? null : (shuffled[0] ?? null);
  const rest = shuffled.filter((r) => r !== down);
  const up: RoleId[] = rest.filter((r) => !CHIP_ROLES.includes(r)).slice(0, faceUpCount(players, shuffled.length));
  return { down, up, pool: rest.filter((r) => !up.includes(r)) };
};

/** On the very last pick, if one role is left, the player also sees the face-down role. */
export const pickOptions = (
  pool: readonly RoleId[], down: RoleId | null, step: number, steps: readonly DraftStep[],
): RoleId[] => {
  const lastWithDown = step === steps.length - 1 && pool.length === 1 && down !== null;
  return lastWithDown ? [...pool, down] : [...pool];
};
