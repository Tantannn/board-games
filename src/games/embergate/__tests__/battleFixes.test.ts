import { describe, expect, it } from 'vitest';
import { startTurn } from '../flow/turn';
import { runAbility } from '../rules/abilities';
import { HANDLERS } from '../rules/actions';
import { addShips, stackOf } from '../rules/mapLogic';
import type { EmbergateState } from '../types';
import { actAs, blankGame, GATE, NEAR, PLANET, player } from './helpers';

const fight = (G: EmbergateState, die: number, dice: Partial<Record<'skirmish' | 'assault' | 'raid', number>>, more: object = {}, sys = PLANET) =>
  HANDLERS.battle(actAs(G, '0', die), { sys, defender: '1', dice: { skirmish: 0, assault: 0, raid: 0, ...dice }, ...more });
const start = (): EmbergateState => {
  const G = blankGame();
  startTurn(G, '0', 'lead', 'warfare', 3);
  return G;
};

describe('attacking', () => {
  it('needs a fresh ship even with bonus dice', () => {
    const G = start();
    player(G, '0').leader = 'insurgent';
    addShips(G, PLANET, '1', 2, false);
    expect(fight(G, 6, { skirmish: 2 })).toBe(false);
    addShips(G, PLANET, '0', 1, true);
    expect(fight(G, 6, { skirmish: 2 })).toBe(false);
    addShips(G, PLANET, '0', 1, false);
    expect(fight(G, 6, { skirmish: 3 })).toBe(true);
    const H = start();
    player(H, '0').guilds = ['BC08'];
    addShips(H, GATE, '1', 1, false);
    expect(fight(H, 6, { skirmish: 2 }, {}, GATE)).toBe(false);
  });

  it('Railgun Arrays hits before dice are collected, so one die is lost', () => {
    const G = start();
    player(G, '1').lore = 'railgun';
    addShips(G, PLANET, '0', 2, false);
    addShips(G, PLANET, '1', 1, false);
    expect(fight(G, 1, { skirmish: 2 })).toBe(false);
    expect(fight(G, 1, { skirmish: 1 })).toBe(true);
    expect(stackOf(G, PLANET, '0')).toEqual({ fresh: 1, dmg: 1 });
  });

  it('Railgun Arrays does not answer Galactic Rifles', () => {
    const G = start();
    player(G, '0').lore = 'rifles';
    player(G, '1').lore = 'railgun';
    addShips(G, GATE, '0', 1, false);
    addShips(G, PLANET, '0', 1, false);
    addShips(G, PLANET, '1', 2, false);
    expect(runAbility(actAs(G, '0'), 'rifles', { from: GATE, to: PLANET, defender: '1' })).toBe(true);
    expect(stackOf(G, PLANET, '0')).toEqual({ fresh: 1, dmg: 0 });
  });
});

describe('building hits', () => {
  it('a second hit destroys a building damaged in the same battle', () => {
    const G = start();
    addShips(G, PLANET, '0', 2, false);
    G.blds[PLANET] = [{ owner: '1', kind: 'city', dmg: false }];
    // Raid face 4 = 1 building hit.
    expect(fight(G, 4, { raid: 2 })).toBe(true);
    expect(G.blds[PLANET]).toEqual([]);
    expect(player(G, '0').trophies).toEqual([{ from: '1', kind: 'city' }]);
  });

  it('the attacker may finish the damaged building or damage the fresh one', () => {
    const run = (focus: boolean) => {
      const G = start();
      addShips(G, PLANET, '0', 1, false);
      G.blds[PLANET] = [{ owner: '1', kind: 'port', dmg: false }, { owner: '1', kind: 'port', dmg: true }];
      fight(G, 4, { raid: 1 }, { focus });
      return G.blds[PLANET];
    };
    expect(run(true)).toEqual([{ owner: '1', kind: 'port', dmg: false }]);
    expect(run(false).map((b) => b.dmg)).toEqual([true, true]);
  });

  it('taxed marks follow the buildings when one in front of them falls', () => {
    const G = start();
    addShips(G, PLANET, '0', 2, false);
    G.blds[PLANET] = [{ owner: '1', kind: 'port', dmg: true }, { owner: '1', kind: 'city', dmg: false }];
    const c = actAs(G, '0', 4);
    expect(HANDLERS.tax(c, { sys: PLANET, idx: 1 })).toBe(true);
    expect(fight(G, 4, { raid: 1 }, { focus: true })).toBe(true);
    expect(G.blds[PLANET]).toHaveLength(1);
    expect(HANDLERS.tax(c, { sys: PLANET, idx: 0 })).toBe(false);
  });
});

describe('ransacking a Vox card', () => {
  const ransack = (card: string, more: object = {}) => {
    const G = start();
    addShips(G, PLANET, '0', 1, false);
    G.blds[PLANET] = [{ owner: '1', kind: 'city', dmg: true }];
    G.court.row[0] = { card, agents: ['1'] };
    expect(fight(G, 4, { raid: 1 }, { ransack: 0, ...more })).toBe(true);
    return G;
  };

  it('resolves its text', () => {
    expect(ransack('BC31').hands['0']).toHaveLength(7);
    expect(ransack('BC26', { choice: 2 }).fleet.c2g?.['0']?.fresh).toBe(1);
    expect(ransack('BC27', { choice: { declare: 'seer' } }).markers.map((m) => m.amb)).toEqual(['seer']);
    const song = ransack('BC29');
    expect(song.court.deck).toContain('BC29');
    expect(song.court.discard).not.toContain('BC29');
  });

  it('falls back to a safe default when the choice is missing or malformed', () => {
    for (const card of ['BC26', 'BC27', 'BC28', 'BC29', 'BC30']) {
      for (const choice of [undefined, 'constructor', { sys: 3 }, []]) {
        const G = ransack(card, { choice });
        expect(G.court.row[0]?.card, card).not.toBe(card);
        expect(G.markers).toEqual([]);
      }
    }
    expect(ransack('BC26').fleet[GATE]?.['0']?.fresh).toBe(1);
  });
});

describe('moving into a gate', () => {
  it('pays the Gate Ports toll by who controlled the gate before the ships arrived', () => {
    const G = blankGame();
    player(G, '1').lore = 'gatePorts';
    G.blds[GATE] = [{ owner: '1', kind: 'port', dmg: false }];
    addShips(G, GATE, '1', 2, false);
    addShips(G, NEAR, '0', 3, false);
    startTurn(G, '0', 'lead', 'voyage', 3);
    expect(HANDLERS.move(actAs(G, '0'), { from: NEAR, to: GATE, fresh: 3, dmg: 0 })).toBe(true);
    expect(player(G, '1').captives).toEqual(['0']);
  });
});
