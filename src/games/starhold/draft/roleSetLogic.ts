import { byCallOrder, CONSUL_MIN_PLAYERS, NINE_ROLE_PLAYERS, ROLE, slotOf, type RoleId } from '../constants';

export const ROLE_MODES = ['standard', 'expansion', 'mix', 'custom'] as const;
export type RoleMode = (typeof ROLE_MODES)[number];
export type SlotChoice = 'core' | 'expansion';
export const NINE_CHOICES = ['none', 'holoDesigner', 'consul'] as const;
export type NineChoice = (typeof NINE_CHOICES)[number];

export const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export interface RoleSetup {
  readonly mode: RoleMode;
  readonly custom: { readonly slots: readonly SlotChoice[]; readonly nine: NineChoice };
}

export const DEFAULT_ROLE_SETUP: RoleSetup = {
  mode: 'standard',
  custom: { slots: SLOTS.map((): SlotChoice => 'core'), nine: 'holoDesigner' },
};

const EXPANSION_OFFSET = 10;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isMode = (v: unknown): v is RoleMode => (ROLE_MODES as readonly unknown[]).includes(v);
const isNine = (v: unknown): v is NineChoice => (NINE_CHOICES as readonly unknown[]).includes(v);

// setupData comes from whoever created the room: parse, never trust.
export const parseRoleSetup = (setupData: unknown): RoleSetup => {
  const raw = isRecord(setupData) ? setupData.roles : undefined;
  if (!isRecord(raw) || !isMode(raw.mode)) return DEFAULT_ROLE_SETUP;
  const custom = isRecord(raw.custom) ? raw.custom : {};
  const slots = Array.isArray(custom.slots) ? custom.slots : [];
  return {
    mode: raw.mode,
    custom: {
      slots: SLOTS.map((_, i): SlotChoice => (slots[i] === 'expansion' ? 'expansion' : 'core')),
      nine: isNine(custom.nine) ? custom.nine : DEFAULT_ROLE_SETUP.custom.nine,
    },
  };
};

const roleOf = (slot: number, choice: SlotChoice): RoleId =>
  (choice === 'core' ? slot : slot + EXPANSION_OFFSET) as RoleId;

/** One role per slot, in call order. `pickOne` is the game's seeded random choice. */
export const resolveDeck = (setup: RoleSetup, pickOne: <T>(xs: readonly T[]) => T, players: number): RoleId[] => {
  const nineChoices: RoleId[] = players >= CONSUL_MIN_PLAYERS ? [ROLE.holoDesigner, ROLE.consul] : [ROLE.holoDesigner];
  const nineRandom = pickOne(nineChoices);
  const deck: RoleId[] = [];
  for (const slot of SLOTS) {
    if (setup.mode === 'standard') deck.push(roleOf(slot, 'core'));
    else if (setup.mode === 'expansion') deck.push(roleOf(slot, 'expansion'));
    else if (setup.mode === 'mix') deck.push(roleOf(slot, pickOne<SlotChoice>(['core', 'expansion'])));
    else deck.push(roleOf(slot, setup.custom.slots[slot - 1] ?? 'core'));
  }
  if (setup.mode === 'expansion' || setup.mode === 'mix') deck.push(nineRandom);
  if (setup.mode === 'custom' && setup.custom.nine !== 'none') {
    deck.push(setup.custom.nine === 'holoDesigner' ? ROLE.holoDesigner : ROLE.consul);
  }
  return fitToPlayers(deck, players, nineRandom).sort(byCallOrder);
};

// Table rules: 2 players use 8 roles and no Galactic CEO; 3 and 8 players need the 9th role;
// the Consul needs 5+ players.
const fitToPlayers = (deck: RoleId[], players: number, nineRandom: RoleId): RoleId[] => {
  const withoutNine = deck.filter((r) => slotOf(r) !== 9);
  const nine = deck.find((r) => slotOf(r) === 9);
  if (players === 2) return withoutNine.map((r) => (r === ROLE.galacticCeo ? ROLE.commander : r));
  const needsNine = NINE_ROLE_PLAYERS.includes(players);
  const kept = nine === ROLE.consul && players < CONSUL_MIN_PLAYERS ? ROLE.holoDesigner : nine;
  const final = kept ?? (needsNine ? nineRandom : undefined);
  return final === undefined ? withoutNine : [...withoutNine, final];
};
