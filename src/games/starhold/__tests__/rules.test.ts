import { describe, expect, it } from 'vitest';
import { SECTORS, SECTOR_BY_ID, stationGoal } from '../constants';
import { draftSteps, faceUpCount, pickOptions, planDraft, rolesPerPlayer } from '../draft/draftLogic';
import { pickWinners, scoreStation, type ScoreInput } from '../scoring/scoringLogic';
import { exchangeCost } from '../moves/expansionMoves';
import {
  buildCost, checkBuildable, destroyCost, incomeCount, isComplete, stationSize,
} from '../sectors/sectorLogic';

const input = (over: Partial<ScoreInput>): ScoreInput => ({
  station: [], hand: [], credits: 0, tucked: 0, hasChip: false, finishRank: null, marks: [], goal: 8, anomalyWild: true, ...over,
});

describe('deck data', () => {
  it('has 54 basic cards and 30 experimental sectors', () => {
    const basic = SECTORS.filter((s) => s.type !== 'experimental').reduce((n, s) => n + s.copies, 0);
    expect(basic).toBe(54);
    expect(SECTORS.filter((s) => s.type === 'experimental')).toHaveLength(30);
    expect(SECTOR_BY_ID.starport.cost).toBe(4);
  });
});

describe('sector rules', () => {
  it('Auto-Foundry discounts other experimental sectors only', () => {
    expect(buildCost('stargate', ['autoFoundry'])).toBe(5);
    expect(buildCost('coreSpire', ['autoFoundry'])).toBe(5);
    expect(buildCost('shuttleBay', ['autoFoundry'])).toBe(1);
  });

  it('blocks duplicates unless Megaprinter, locks Encrypted Cache, caps Megastructure', () => {
    expect(checkBuildable('cantina', ['cantina'])).toBe('duplicate');
    expect(checkBuildable('cantina', ['cantina', 'megaprinter'])).toBe('ok');
    expect(checkBuildable('encryptedCache', [])).toBe('locked');
    expect(checkBuildable('megastructure', ['cantina', 'bioLab', 'dropZone', 'coreSpire', 'starport'])).toBe('megastructure');
  });

  it('Megastructure counts twice toward a finished station', () => {
    const seven = ['cantina', 'bioLab', 'dropZone', 'coreSpire', 'starport', 'relayNode', 'megastructure'] as const;
    expect(stationSize(seven)).toBe(8);
    expect(isComplete(seven, 8)).toBe(true);
  });

  it('income counts Omni-Relay as every type', () => {
    expect(incomeCount(['cantina', 'omniRelay'], 'industrial')).toBe(2);
    expect(incomeCount(['cantina', 'omniRelay'], 'tactical')).toBe(1);
  });

  it('Warmonger pays cost-1, +1 behind a Deflector Grid (not for the grid itself)', () => {
    expect(destroyCost(['coreSpire'], 0)).toBe(4);
    expect(destroyCost(['coreSpire', 'deflectorGrid'], 0)).toBe(5);
    expect(destroyCost(['coreSpire', 'deflectorGrid'], 1)).toBe(5);
    expect(destroyCost(['sensorArray'], 0)).toBe(0);
  });
});

describe('draft plan', () => {
  it('follows the face-up table', () => {
    expect([4, 5, 6, 7, 8].map((n) => faceUpCount(n, 8))).toEqual([2, 1, 0, 0, 0]);
    expect(rolesPerPlayer(3)).toBe(2);
    expect(rolesPerPlayer(4)).toBe(1);
  });

  it('never discards the Commander face up', () => {
    const plan = planDraft([4, 1, 2, 3, 5, 6, 7, 8], 4);
    expect(plan.down).toBe(4);
    const plan2 = planDraft([1, 4, 2, 3, 5, 6, 7, 8], 4);
    expect(plan2.up).not.toContain(4);
    expect(plan2.pool.length + plan2.up.length + 1).toBe(8);
  });

  it('starts at the chip holder and repeats for 2-3 players', () => {
    const who = (seats: string[], chip: string) => draftSteps(seats, chip).map((st) => `${st.kind}:${st.player}`);
    expect(who(['0', '1', '2', '3'], '2')).toEqual(['pick:2', 'pick:3', 'pick:0', 'pick:1']);
    // 3 players: everyone picks, the third seat culls one at random, everyone picks again.
    expect(who(['0', '1', '2'], '1')).toEqual(['pick:1', 'pick:2', 'pick:0', 'cull:0', 'pick:1', 'pick:2', 'pick:0']);
    // 2 players: A picks, B picks+burns, A picks+burns, B picks+burns.
    expect(who(['0', '1'], '0')).toEqual(['pick:0', 'pick:1', 'burn:1', 'pick:0', 'burn:0', 'pick:1', 'burn:1']);
  });

  it('seventh player may take the face-down role', () => {
    const seven = draftSteps(['0', '1', '2', '3', '4', '5', '6'], '0');
    expect(pickOptions([5], 3, 6, seven)).toEqual([5, 3]);
    expect(pickOptions([5], 3, 5, seven)).toEqual([5]);
  });
});

describe('scoring', () => {
  it('sums costs and gives full-spectrum with Anomaly Zone as the missing type', () => {
    const s = scoreStation(input({ station: ['coreSpire', 'bioLab', 'cantina', 'sensorArray', 'anomalyZone'] }));
    expect(s.sectors).toBe(5 + 2 + 1 + 1 + 2);
    expect(s.spectrum).toBe(3);
  });

  it('no spectrum when two types are missing', () => {
    expect(scoreStation(input({ station: ['coreSpire', 'bioLab', 'anomalyZone'] })).spectrum).toBe(0);
  });

  it('online bonus only for finished stations', () => {
    const eight = ['cantina', 'bioLab', 'dropZone', 'coreSpire', 'starport', 'relayNode', 'exchangeHub', 'cargoBay'] as const;
    expect(scoreStation(input({ station: eight, finishRank: 0 })).online).toBe(4);
    expect(scoreStation(input({ station: eight, finishRank: 1 })).online).toBe(2);
    expect(scoreStation(input({ station: ['cantina'], finishRank: 0 })).online).toBe(0);
  });

  it('experimental bonuses', () => {
    const e = (station: ScoreInput['station'], over: Partial<ScoreInput> = {}) =>
      scoreStation(input({ station, ...over })).experimental;
    expect(e(['stargate'])).toBe(2);
    expect(e(['creditVault'], { credits: 7 })).toBe(7);
    expect(e(['starChartChamber'], { hand: ['cantina', 'bioLab'] })).toBe(2);
    expect(e(['titaniumMonolith'])).toBe(5);
    expect(e(['titaniumMonolith', 'stargate'])).toBe(2);
    expect(e(['holoMonument'], { hasChip: true })).toBe(5);
    expect(e(['singularityCore', 'stargate'])).toBe(2 + 2);
    expect(e(['harmonicSpire', 'cantina', 'bioLab', 'dropZone'])).toBe(2);
    expect(e(['assemblyNexus', 'cantina', 'starport', 'exchangeHub'])).toBe(3);
    // Anomaly Zone is wild for the all-types bonus only.
    expect(e(['assemblyNexus', 'cantina', 'starport', 'anomalyZone'])).toBe(0);
    expect(e(['assemblyNexus', 'bunkerVault', 'anomalyZone'], { anomalyWild: false })).toBe(3);
    expect(e([], { hand: ['encryptedCache'] })).toBe(3);
    expect(e(['xenoVault'], { tucked: 3 })).toBe(3);
  });

  it('breaks ties by the highest role rank revealed in the last round', () => {
    expect(pickWinners([{ id: 'a', total: 20, topRank: 3 }, { id: 'b', total: 20, topRank: 8 }])).toEqual(['b']);
    expect(pickWinners([{ id: 'a', total: 21, topRank: 1 }, { id: 'b', total: 20, topRank: 8 }])).toEqual(['a']);
  });

  it('finishes at 7 sectors, or 8 with 2-3 players', () => {
    const seven = ['cantina', 'bioLab', 'dropZone', 'coreSpire', 'starport', 'relayNode', 'exchangeHub'] as const;
    expect(scoreStation(input({ station: seven, finishRank: 0, goal: 7 })).online).toBe(4);
    expect(scoreStation(input({ station: seven, finishRank: 0, goal: 8 })).online).toBe(0);
    expect(stationGoal(4)).toBe(7);
    expect(stationGoal(3)).toBe(8);
    expect(stationGoal(2)).toBe(8);
  });
});

describe('CSV rule audit', () => {
  it('Anomaly Zone is not wild when built in the final round', () => {
    // Missing Tactical: only a wild Anomaly Zone can fill it.
    const station = ['coreSpire', 'bioLab', 'cantina', 'stargate', 'anomalyZone'] as const;
    expect(scoreStation(input({ station: [...station] })).spectrum).toBe(3);
    expect(scoreStation(input({ station: [...station], anomalyWild: false })).spectrum).toBe(0);
    // It is still a printed Experimental sector.
    const purple = ['coreSpire', 'bioLab', 'cantina', 'sensorArray', 'anomalyZone'] as const;
    expect(scoreStation(input({ station: [...purple], anomalyWild: false })).spectrum).toBe(3);
  });

  it('Holo-Designer gold raises the Rank 8 prices', () => {
    expect(destroyCost(['coreSpire'], 0, ['coreSpire'])).toBe(5);
    expect(exchangeCost('cantina', 'bioLab', ['bioLab'], false, true)).toBe(2);
    expect(exchangeCost('cantina', 'coreSpire', ['coreSpire'], true)).toBe(3);
  });
});
