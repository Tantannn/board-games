import { describe, expect, it } from 'vitest';
import { gameProgress } from '../flow/progressLogic';
import { liveScores, previewBuild, type PublicScoreTable } from '../scoring/liveScoreLogic';

const table = (over: Partial<PublicScoreTable> = {}): PublicScoreTable => ({
  round: 2, goal: 7, chip: 'x', completed: [],
  players: {
    '0': { credits: 5, station: ['stargate'], tucked: 0, marks: [], anomalyRound: null },
    '1': { credits: 2, station: [], tucked: 0, marks: [], anomalyRound: null },
  },
  handSizes: { '0': 1, '1': 3 }, hand: ['stargate'], ...over,
});

describe('liveScores', () => {
  it('scores from public data', () => {
    const s = liveScores(table(), '0');
    expect(s['0']?.sectors).toBeGreaterThan(0);
    expect(s['1']?.total).toBe(0);
  });
});

describe('previewBuild', () => {
  it('shows points gained and credits spent', () => {
    const p = previewBuild(table(), '0', 'stargate', 3);
    expect(p?.credits).toBe(-3);
    expect(p?.sectorsToGoal).toBe(5);
  });
  it('is null for an unknown player', () => {
    expect(previewBuild(table(), '9', 'stargate', 1)).toBeNull();
  });
});

describe('gameProgress', () => {
  it('tracks the leader and the final round', () => {
    const p = gameProgress({ a: { station: ['stargate'] }, b: { station: [] } }, 7, []);
    expect(p).toEqual({ leaderSectors: 1, goal: 7, finalRound: false });
    expect(gameProgress({}, 7, ['a']).finalRound).toBe(true);
  });
});
