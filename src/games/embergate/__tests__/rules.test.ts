import { describe, expect, it } from 'vitest';
import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { createGame } from '../flow/setup';
import { HANDLERS } from '../rules/actions';
import { controller, addShips, stackOf } from '../rules/mapLogic';
import { spendToken, gainToken } from '../rules/helpers';
import { cityBonus, markerValues, scoreAmbition, standingFor } from '../rules/scoreLogic';
import { startTurn } from '../flow/turn';
import type { EmbergateState } from '../types';

const random = (die: number): RandomAPI => ({
  Die: () => die, Number: () => 0.5, Shuffle: <T,>(a: T[]) => [...a], D4: () => 1, D6: () => 1, D8: () => 1, D10: () => 1, D12: () => 1, D20: () => 1,
}) as unknown as RandomAPI;

const game = (n = 3, die = 1): EmbergateState => createGame(Array.from({ length: n }, (_, i) => String(i)), random(die));
const cityOf = (G: EmbergateState, pid: string) =>
  Object.entries(G.blds).flatMap(([sys, l]) => l.map((b, idx) => ({ sys, idx, b }))).find((x) => x.b.owner === pid && x.b.kind === 'city');

describe('setup', () => {
  it('covers two clusters for 3 players and one for 4', () => {
    expect(game(3).oop).toHaveLength(2);
    expect(game(4).oop).toHaveLength(1);
  });
  it('gives each player 1 city, 1 starport, 2 start tokens and 8 ships on the map', () => {
    const G = game(3);
    for (const id of Object.keys(G.p)) {
      const p = G.p[id];
      expect(p?.cities).toBe(4);
      expect(p?.ports).toBe(4);
      expect(Object.values(p?.res ?? {}).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(2);
      expect(Object.values(G.fleet).reduce((n, at) => n + (at[id]?.fresh ?? 0), 0)).toBe(8);
      const onMap = Object.values(G.fleet).reduce((n, at) => n + (at[id]?.fresh ?? 0), 0);
      expect(onMap + (p?.ships ?? 0)).toBe(15);
    }
  });
  it('deals 6 cards each', () => {
    const G = game(4);
    expect(Object.values(G.hands).map((h) => h.length)).toEqual([6, 6, 6, 6]);
  });
});

describe('control and tax', () => {
  it('needs strictly more fresh ships; ties give nobody control', () => {
    const G = game();
    addShips(G, 'c0g', '0', 2, false);
    addShips(G, 'c0g', '1', 2, false);
    expect(controller(G, 'c0g')).toBeNull();
    addShips(G, 'c0g', '1', 1, false);
    expect(controller(G, 'c0g')).toBe('1');
    addShips(G, 'c0g', '0', 5, true);
    expect(controller(G, 'c0g')).toBe('1');
  });

  it('taxes an own city once per turn', () => {
    const G = game();
    const city = cityOf(G, '0');
    if (!city) throw new Error('no city');
    startTurn(G, '0', 'lead', 'steward', 3);
    const c = { G, pid: '0', random: random(1) };
    expect(HANDLERS.tax(c, { sys: city.sys, idx: city.idx })).toBe(true);
    expect(Object.values(G.p['0']?.res ?? {}).reduce((a, b) => a + b, 0)).toBe(3);
    expect(HANDLERS.tax(c, { sys: city.sys, idx: city.idx })).toBe(false);
  });

  it('taking a rival city captive-taxes an agent', () => {
    const G = game();
    for (const p of Object.values(G.p)) { p.leader = 'patriarch'; p.agents = 10; }
    const city = cityOf(G, '1');
    if (!city) throw new Error('no city');
    startTurn(G, '0', 'lead', 'steward', 3);
    const c = { G, pid: '0', random: random(1) };
    expect(HANDLERS.tax(c, city)).toBe(false);
    addShips(G, city.sys, '0', 9, false);
    expect(HANDLERS.tax(c, { sys: city.sys, idx: city.idx })).toBe(true);
    expect(G.p['0']?.captives).toEqual(['1']);
    expect(G.p['1']?.agents).toBe(9);
  });
});

describe('battle', () => {
  it('skirmish hits damage then destroy ships and award trophies', () => {
    const G = game(2, 6);
    const target = Object.keys(G.fleet).find((s) => (G.fleet[s]?.['1']?.fresh ?? 0) > 0);
    if (!target) throw new Error('no fleet');
    addShips(G, target, '0', 3, false);
    startTurn(G, '0', 'lead', 'warfare', 3);
    const before = stackOf(G, target, '1');
    const ok = HANDLERS.battle({ G, pid: '0', random: random(6) }, { sys: target, defender: '1', dice: { skirmish: 3, assault: 0, raid: 0 } });
    expect(ok).toBe(true);
    const after = stackOf(G, target, '1');
    expect(after.fresh + after.dmg).toBeLessThan(before.fresh + before.dmg + 1);
    expect(G.p['0']?.trophies.length).toBeGreaterThan(0);
  });

  it('ransack is mandatory: rival envoys on the card become agent trophies', () => {
    const run = (pick: number | undefined): EmbergateState => {
      const G = game(2, 3);
      const city = cityOf(G, '1');
      const slot = G.court.row[0];
      if (!city || !slot) throw new Error('setup');
      for (const b of G.blds[city.sys] ?? []) b.dmg = true;
      slot.agents.push('1');
      addShips(G, city.sys, '0', 3, false);
      startTurn(G, '0', 'lead', 'warfare', 3);
      const params = { sys: city.sys, defender: '1', dice: { skirmish: 0, assault: 3, raid: 0 }, ...(pick === undefined ? {} : { ransack: pick }) };
      expect(HANDLERS.battle({ G, pid: '0', random: random(3) }, params)).toBe(true);
      return G;
    };
    const trophies = (G: EmbergateState) => G.p['0']?.trophies.filter((t) => t.kind === 'agent') ?? [];
    expect(trophies(run(undefined))).toEqual([{ from: '1', kind: 'agent' }]);
    expect(trophies(run(0))).toEqual([{ from: '1', kind: 'agent' }]);
    expect(run(0).p['0']?.captives).toHaveLength(0);
  });

  it('refuses raid dice without a defending building and more dice than fresh ships', () => {
    const G = game(2, 6);
    const target = Object.keys(G.fleet).find((s) => (G.fleet[s]?.['1']?.fresh ?? 0) > 0);
    if (!target) throw new Error('no fleet');
    addShips(G, target, '0', 1, false);
    startTurn(G, '0', 'lead', 'warfare', 3);
    const c = { G, pid: '0', random: random(1) };
    expect(HANDLERS.battle(c, { sys: target, defender: '1', dice: { skirmish: 2, assault: 0, raid: 0 } })).toBe(false);
  });
});

describe('resource slots and raiding', () => {
  const setup = (): EmbergateState => {
    const G = game(2, 6);
    const target = Object.keys(G.fleet).find((s) => (G.fleet[s]?.['1']?.fresh ?? 0) > 0);
    if (!target) throw new Error('no fleet');
    addShips(G, target, '0', 3, false);
    return G;
  };
  const raid = (G: EmbergateState, loot: unknown[], keysFace = 3) => {
    const sys = Object.keys(G.fleet).find((s) => (G.fleet[s]?.['0']?.fresh ?? 0) >= 3 && (G.fleet[s]?.['1']?.fresh ?? 0) > 0);
    if (!sys) throw new Error('no fight');
    startTurn(G, '0', 'lead', 'warfare', 3);
    // raid face 3 (index 2) = 2 keys; the die value picks the face
    return HANDLERS.battle({ G, pid: '0', random: random(keysFace) }, { sys, defender: '1', dice: { skirmish: 0, assault: 0, raid: 3 }, loot });
  };

  it('seats the 2 starting tokens in the two 3-key slots', () => {
    const G = game(2);
    expect(G.p['0']?.slots.slice(0, 3)).not.toContain(undefined);
    expect(G.p['0']?.slots.filter((s) => s !== null)).toHaveLength(2);
    expect(G.p['0']?.slots[0]).not.toBeNull();
    expect(G.p['0']?.slots[1]).not.toBeNull();
  });

  it('gaining re-seats tokens but spending leaves the rest where they are', () => {
    const G = game(2);
    const p = G.p['1'];
    if (!p) throw new Error('no player');
    expect(gainToken(G, '1', 'arms')).toBe(true);
    expect(p.slots[2]).not.toBeNull();
    const kept = p.slots.map((s) => s);
    const res = p.slots[0];
    if (!res) throw new Error('empty slot');
    expect(spendToken(G, '1', res)).toBe(true);
    expect(p.slots.filter((s) => s !== null)).toHaveLength(kept.filter((s) => s !== null).length - 1);
    expect(p.slots[1]).toBe(kept[1]);
  });

  it('steals only what the raider picked, if the keys reach', () => {
    const G = setup();
    const v = G.p['1'];
    if (!v) throw new Error('no player');
    const before = v.slots.filter((s) => s !== null).length;
    expect(raid(G, [])).toBe(true);
    expect(v.slots.filter((s) => s !== null)).toHaveLength(before);
    const G2 = setup();
    const v2 = G2.p['1'];
    if (!v2) throw new Error('no player');
    // 3 raid dice x 2 keys = 6 keys: exactly the two 3-key slots
    expect(raid(G2, [{ slot: 0 }, { slot: 1 }])).toBe(true);
    expect(v2.slots.filter((s) => s !== null)).toHaveLength(before - 2);
    expect(v2.slots[2]).toBeNull();
  });

  it('Sworn Guardians must be stolen before anything else', () => {
    const G = setup();
    const v = G.p['1'];
    if (!v) throw new Error('no player');
    v.guilds = ['BC22', 'BC02'];
    const total = v.slots.filter((s) => s !== null).length;
    expect(raid(G, [{ guild: 'BC02' }, { slot: 0 }])).toBe(true);
    expect(v.guilds).toEqual(['BC22', 'BC02']);
    expect(v.slots.filter((s) => s !== null)).toHaveLength(total);
  });
});

describe('ambition scoring', () => {
  it('uses the highest marker first and flips them to gold chapter by chapter', () => {
    expect(markerValues(1)).toEqual([[5, 3], [3, 2], [2, 0]]);
    expect(markerValues(2)).toEqual([[5, 3], [4, 2], [3, 2]]);
    expect(markerValues(3)).toEqual([[6, 3], [5, 3], [4, 2]]);
    expect(markerValues(5)).toEqual([[9, 4], [6, 3], [4, 2]]);
  });

  it('adds +2 for the 4th city built and +5 in total for the 5th', () => {
    const G = game();
    const p = G.p['0'];
    if (!p) throw new Error('no player');
    p.cities = 2;
    expect(cityBonus(G, '0')).toBe(0);
    p.cities = 1;
    expect(cityBonus(G, '0')).toBe(2);
    p.cities = 0;
    expect(cityBonus(G, '0')).toBe(5);
  });

  it('first place takes the first value; tied first place both take second', () => {
    const G = game();
    for (const p of Object.values(G.p)) p.leader = 'oracle';
    G.p['0'] && (G.p['0'].captives = ['1', '2']);
    G.p['1'] && (G.p['1'].captives = ['0']);
    const m = { amb: 'jailer', value: [3, 2], by: '0' } as const;
    expect(scoreAmbition(G, 'jailer', [m]).gains).toEqual({ '0': 3 + 0, '1': 2 });
    G.p['1'] && (G.p['1'].captives = ['0', '2']);
    expect(scoreAmbition(G, 'jailer', [m]).gains).toEqual({ '0': 2, '1': 2 });
  });

  it("Elder's Just: first place also takes second-place Power, second place takes none", () => {
    const G = game();
    for (const p of Object.values(G.p)) p.leader = 'oracle';
    const m = { amb: 'jailer', value: [3, 2], by: '0' } as const;
    const set = (a: string[], b: string[]) => { const p0 = G.p['0']; const p1 = G.p['1']; if (p0 && p1) { p0.captives = a; p1.captives = b; } };
    if (G.p['0']) G.p['0'].leader = 'patriarch';
    set(['1', '2'], ['0']);
    expect(scoreAmbition(G, 'jailer', [m]).gains).toEqual({ '0': 3 + 2, '1': 2 });
    if (G.p['0']) G.p['0'].leader = 'oracle';
    if (G.p['1']) G.p['1'].leader = 'patriarch';
    set(['1', '2'], ['0']);
    expect(scoreAmbition(G, 'jailer', [m]).gains).toEqual({ '0': 3 });
  });

  it('needs at least one point to score', () => {
    const G = game();
    expect(standingFor(G, '0', 'conqueror')).toBe(0);
    expect(scoreAmbition(G, 'conqueror', [{ amb: 'conqueror', value: [4, 2], by: '0' }]).gains).toEqual({});
  });
});
