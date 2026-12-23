import { describe, expect, it } from 'vitest';
import { CARDS } from '../rules/cards';
import { DEAL, WORKSHOP_IDS } from '../constants';
import { sealedWinner } from '../rules/seatLogic';
import { artifactValue, emptyRow, prestigeRow } from '../rules/valuationLogic';

describe('deck', () => {
  it('has the printed card mix and deal schedule fits', () => {
    expect(WORKSHOP_IDS.map((w) => CARDS.filter((c) => c.workshop === w).length)).toEqual([12, 13, 14, 15, 16]);
    const types = ['open', 'single', 'sealed', 'fixed', 'paired'] as const;
    expect(types.map((a) => CARDS.filter((c) => c.auction === a).length)).toEqual([17, 16, 14, 13, 10]);
    Object.entries(DEAL).forEach(([players, deals]) =>
      expect(Number(players) * deals.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(CARDS.length));
  });
});

describe('valuation', () => {
  it('ranks the top 3 and breaks ties to the left', () => {
    const played = { obsidian: 2, sunburst: 3, frost: 2, verdant: 0, crimson: 2 };
    expect(prestigeRow(played)).toEqual({ ...emptyRow(), sunburst: 30, obsidian: 20, frost: 10 });
  });

  it('pays the column total only to Workshops in the latest top 3', () => {
    const board = [{ ...emptyRow(), obsidian: 30, frost: 20 }, { ...emptyRow(), obsidian: 20 }];
    expect(artifactValue(board, 'obsidian')).toBe(50);
    expect(artifactValue(board, 'frost')).toBe(0);
  });
});

describe('sealed bids', () => {
  const seats = ['0', '1', '2'];

  it('gives ties to the Auctioneer, then clockwise from them', () => {
    expect(sealedWinner({ '0': 5, '1': 5, '2': 5 }, seats, '1')).toEqual({ player: '1', amount: 5 });
    expect(sealedWinner({ '0': 5, '1': 0, '2': 5 }, seats, '1')).toEqual({ player: '2', amount: 5 });
    expect(sealedWinner({ '0': 0, '1': 0, '2': 0 }, seats, '2')).toEqual({ player: '2', amount: 0 });
  });
});
