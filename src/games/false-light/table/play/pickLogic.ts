import type { NightAction, Power, PublicStage } from '../../types';

/** Cards marked on the table but not confirmed yet. */
export interface Picks { readonly players: readonly string[]; readonly slots: readonly number[] }
export const NO_PICKS: Picks = { players: [], slots: [] };

/** What the current stage lets this seat mark. */
export type PickMode = Power | 'vote';

const LIMITS = {
  copy: { players: 1, slots: 0 },
  lonePeek: { players: 0, slots: 1 },
  look: { players: 1, slots: 2 },
  steal: { players: 1, slots: 0 },
  fog: { players: 2, slots: 0 },
  drift: { players: 0, slots: 1 },
  vote: { players: 1, slots: 0 },
} as const satisfies Record<PickMode, { players: number; slots: number }>;

export const pickMode = (stage: PublicStage): PickMode | null => {
  if (stage.kind === 'night') return stage.power;
  return stage.kind === 'vote' ? 'vote' : null;
};

export const canPick = (mode: PickMode | null, what: 'players' | 'slots'): boolean => mode !== null && LIMITS[mode][what] > 0;

/** Marks or unmarks; past the limit the oldest mark drops off. */
const toggled = <T,>(marks: readonly T[], x: T, max: number): readonly T[] =>
  (marks.includes(x) ? marks.filter((m) => m !== x) : [...marks, x].slice(-max));

// Players and tide cards are alternatives, never both: marking one kind clears the other.
export const pickPlayer = (mode: PickMode, picks: Picks, id: string): Picks =>
  ({ players: toggled(picks.players, id, LIMITS[mode].players), slots: [] });

export const pickSlot = (mode: PickMode, picks: Picks, slot: number): Picks =>
  ({ players: [], slots: toggled(picks.slots, slot, LIMITS[mode].slots) });

/** The night action the marks add up to, or null while the choice is incomplete. */
export const toAction = (power: Power, { players: [a, b], slots }: Picks): NightAction | null => {
  const [slot] = slots;
  switch (power) {
    case 'copy': return a === undefined ? null : { kind: 'copy', player: a };
    case 'steal': return a === undefined ? null : { kind: 'steal', player: a };
    case 'fog': return a === undefined || b === undefined ? null : { kind: 'fog', a, b };
    case 'drift': return slot === undefined ? null : { kind: 'drift', slot };
    case 'lonePeek': return slot === undefined ? null : { kind: 'lookTide', slots: [slot] };
    case 'look':
      if (a !== undefined) return { kind: 'lookPlayer', player: a };
      return slots.length === LIMITS.look.slots ? { kind: 'lookTide', slots: [...slots] } : null;
  }
};
