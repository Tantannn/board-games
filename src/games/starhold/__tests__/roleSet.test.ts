import { describe, expect, it } from 'vitest';
import { ROLE, slotOf } from '../constants';
import { DEFAULT_ROLE_SETUP, parseRoleSetup, resolveDeck, type RoleSetup } from '../draft/roleSetLogic';
import { isNextTo } from '../flow/seats';
import { exchangeCost } from '../moves/expansionMoves';
import { scoreStation } from '../scoring/scoringLogic';

const first = <T,>(xs: readonly T[]): T => xs[0] as T;
const last = <T,>(xs: readonly T[]): T => xs[xs.length - 1] as T;
const slots = (deck: readonly number[]) => deck.map((r) => slotOf(r as never));

describe('role deck', () => {
  it('standard = core 1-8', () => {
    expect(resolveDeck(DEFAULT_ROLE_SETUP, first, 4)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('expansion = expansion 1-8 plus one slot-9 role', () => {
    const deck = resolveDeck({ ...DEFAULT_ROLE_SETUP, mode: 'expansion' }, first, 4);
    expect(deck).toEqual([11, 12, 13, 14, 15, 16, 17, 18, ROLE.holoDesigner]);
    expect(resolveDeck({ ...DEFAULT_ROLE_SETUP, mode: 'expansion' }, last, 6).at(-1)).toBe(ROLE.consul);
  });

  it('mix picks one role per slot, 9 slots', () => {
    const deck = resolveDeck({ ...DEFAULT_ROLE_SETUP, mode: 'mix' }, last, 4);
    expect(slots(deck)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('custom follows the room choices, slot 9 optional', () => {
    const custom: RoleSetup = {
      mode: 'custom',
      custom: { slots: ['expansion', 'core', 'core', 'expansion', 'core', 'core', 'core', 'core'], nine: 'none' },
    };
    expect(resolveDeck(custom, first, 4)).toEqual([11, 2, 3, 14, 5, 6, 7, 8]);
    expect(resolveDeck({ ...custom, custom: { ...custom.custom, nine: 'consul' } }, first, 6).at(-1)).toBe(ROLE.consul);
  });

  it('parses room options and rejects junk', () => {
    expect(parseRoleSetup(undefined)).toEqual(DEFAULT_ROLE_SETUP);
    expect(parseRoleSetup({ roles: { mode: 'nope' } })).toEqual(DEFAULT_ROLE_SETUP);
    expect(parseRoleSetup({ roles: { mode: 'custom', custom: { slots: ['expansion', 7], nine: 'x' } } }).custom.slots.slice(0, 3))
      .toEqual(['expansion', 'core', 'core']);
  });
});

describe('role count by player count', () => {
  const std = DEFAULT_ROLE_SETUP;
  it('2 players: 8 roles, no Galactic CEO, no slot 9', () => {
    const deck = resolveDeck({ ...std, mode: 'expansion' }, first, 2);
    expect(deck).toHaveLength(8);
    expect(deck).not.toContain(ROLE.galacticCeo);
    expect(deck).toContain(ROLE.commander);
  });

  it('3 and 8 players always get the 9th role', () => {
    expect(resolveDeck(std, first, 3)).toHaveLength(9);
    expect(resolveDeck(std, first, 8)).toHaveLength(9);
    expect(resolveDeck(std, first, 5)).toHaveLength(8);
  });

  it('the Consul needs 5+ players', () => {
    const consul: RoleSetup = { ...std, mode: 'custom', custom: { ...std.custom, nine: 'consul' } };
    expect(resolveDeck(consul, first, 4).at(-1)).toBe(ROLE.holoDesigner);
    expect(resolveDeck(consul, first, 6).at(-1)).toBe(ROLE.consul);
    expect(resolveDeck({ ...std, mode: 'expansion' }, last, 3).at(-1)).toBe(ROLE.holoDesigner);
  });
});

describe('expansion rules', () => {
  it('Consul sits next to the chip holder, around the table', () => {
    const seats = ['0', '1', '2', '3'];
    expect(isNextTo(seats, '0', '1')).toBe(true);
    expect(isNextTo(seats, '0', '3')).toBe(true);
    expect(isNextTo(seats, '0', '2')).toBe(false);
    expect(isNextTo(seats, '0', '0')).toBe(false);
  });

  it('Envoy pays the cost gap only when taking the dearer sector, +1 behind a grid', () => {
    expect(exchangeCost('cantina', 'coreSpire', ['coreSpire'])).toBe(4);
    expect(exchangeCost('coreSpire', 'cantina', ['cantina'])).toBe(0);
    expect(exchangeCost('cantina', 'bioLab', ['bioLab', 'deflectorGrid'])).toBe(2);
  });

  it('Holo-Designer marks score +1 each only while the sector stays', () => {
    const base = { hand: [], credits: 0, tucked: 0, hasChip: false, finishRank: null, goal: 7, anomalyWild: true } as const;
    expect(scoreStation({ ...base, station: ['cantina', 'bioLab'], marks: ['cantina', 'bioLab'] }).upgrades).toBe(2);
    expect(scoreStation({ ...base, station: ['cantina'], marks: ['cantina', 'bioLab'] }).upgrades).toBe(1);
  });
});
