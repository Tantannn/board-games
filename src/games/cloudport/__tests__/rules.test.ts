import { describe, expect, it } from 'vitest';
import { emptySpots } from '../flow/flow';
import { settle } from '../flow/settle';
import { fortune } from '../rules/moneyLogic';
import { isLegalShift } from '../rules/navigateLogic';
import { mustPlace, shipPrice, spotPrice } from '../rules/placeLogic';
import { pickWinners } from '../rules/winnerLogic';
import type { CloudportState, Ship } from '../types';

const ship = (cargo: Ship['cargo'], over: Partial<Ship> = {}): Ship =>
  ({ cargo, space: 0, status: 'sailing', berth: null, plundered: false, crew: [null, null, null], ...over });

const state = (ships: Ship[]): CloudportState => ({
  run: 1, step: 0, admiral: '0',
  cash: { '0': 0, '1': 0 },
  shares: { '0': [{ cargo: 'brass', mortgaged: false }], '1': [] },
  bank: { brass: 4, amber: 5, silk: 5, aether: 5 },
  track: { brass: 0, amber: 0, silk: 0, aether: 0 },
  ships, spots: emptySpots(), agents: {}, stage: { kind: 'over' }, log: [],
});

describe('placement prices', () => {
  const ships = [ship('brass', { crew: ['1', null, null] }), ship('silk'), ship('amber', { status: 'dock' })];

  it('charges the cheapest open slot and refuses docked or unaffordable airships', () => {
    expect(shipPrice(ships, 0, 30)).toBe(2);
    expect(shipPrice(ships, 2, 30)).toBeNull();
    expect(shipPrice(ships, 1, 2)).toBeNull();
  });

  it('never forces a player with no cash into the Underwriter', () => {
    expect(spotPrice(emptySpots(), 'underwriter', 0)).toBe(0);
    expect(mustPlace(ships, emptySpots(), 0)).toBe(false);
    expect(mustPlace(ships, emptySpots(), 2)).toBe(true);
  });

  it('lets a broke player board free, but only on the cheapest open slot (Stowaway)', () => {
    expect(shipPrice(ships, 0, 0)).toBeNull();
    expect(shipPrice(ships, 0, 0, true)).toBe(0);
    expect(shipPrice(ships, 1, 0, true)).toBeNull();
    expect(shipPrice(ships, 2, 0, true)).toBeNull();
  });

  it('needs a Captain before a Mate', () => {
    expect(spotPrice(emptySpots(), 'mate', 30)).toBeNull();
  });
});

describe('navigators', () => {
  const ships = [ship('brass'), ship('silk', { space: 4 }), ship('amber', { space: 6 })];

  it('limits each role', () => {
    expect(isLegalShift('navJunior', ships, [{ ship: 1, delta: 1 }])).toBe(true);
    expect(isLegalShift('navJunior', ships, [{ ship: 1, delta: 2 }])).toBe(false);
    expect(isLegalShift('navChief', ships, [{ ship: 1, delta: -1 }, { ship: 2, delta: 1 }])).toBe(true);
    expect(isLegalShift('navChief', ships, [{ ship: 1, delta: 2 }, { ship: 2, delta: 1 }])).toBe(false);
    expect(isLegalShift('navChief', ships, [{ ship: 0, delta: -1 }])).toBe(false);
  });
});

describe('settling a Sky-Run', () => {
  it('splits cargo per Agent, pays berths, and charges the Underwriter with a forced mortgage', () => {
    const G = state([
      ship('brass', { space: 15, status: 'dock', berth: 0, crew: ['1', '1', '0'] }),
      ship('silk', { space: 9 }),
      ship('amber', { space: 13 }),
    ]);
    G.spots.underwriter = '0';
    G.spots.dockB = '1';
    G.spots.hangarA = '1';
    settle(G);
    // Underwriter: 6 owed, mortgages the share (+12), pays 6, keeps 6, then 6 from crew.
    expect(G.cash['0']).toBe(12);
    // Crew 6 + 6, dock B 8, hangar A 6.
    expect(G.cash['1']).toBe(26);
    expect(G.shares['0']?.[0]?.mortgaged).toBe(true);
    expect(G.track).toMatchObject({ brass: 1, amber: 1, silk: 0 });
  });

  it('pays Hangar bets in full when the Underwriter cannot cover the claim', () => {
    const G = state([ship('brass', { space: 2 }), ship('silk', { space: 2 }), ship('amber', { space: 2 })]);
    G.spots.underwriter = '0';
    G.spots.hangarC = '1';
    settle(G);
    expect(G.cash).toEqual({ '0': 0, '1': 15 });
  });

  it('gives plundered cargo to the corsairs only', () => {
    const G = state([ship('aether', { status: 'hangar', berth: 0, space: 13, plundered: true, crew: [null, null, null, null] })]);
    G.spots.captain = '0';
    G.spots.mate = '1';
    settle(G);
    expect([G.cash['0'], G.cash['1']]).toEqual([18, 18]);
    expect(G.track.aether).toBe(0);
  });
});

describe('scoring', () => {
  it('subtracts 15 per unredeemed mortgage', () => {
    const track = { brass: 1, amber: 0, silk: 0, aether: 0 };
    expect(fortune(20, [{ cargo: 'brass', mortgaged: true }], track)).toBe(10);
  });

  it('breaks ties by share count, then cash', () => {
    const base = { score: 40, shares: 2, cash: 10 };
    expect(pickWinners([{ id: 'a', ...base }, { id: 'b', ...base, shares: 3 }])).toEqual(['b']);
    expect(pickWinners([{ id: 'a', ...base }, { id: 'b', ...base }])).toEqual(['a', 'b']);
  });
});
