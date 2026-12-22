import { describe, expect, it } from 'vitest';
import { groupLog } from '../table/status/logGroups';
import type { LogEvent } from '../types';

const log: LogEvent[] = [
  { kind: 'seasonStart', season: 1, first: '0' },
  { kind: 'draw', player: '0', tile: 'gold' },
  { kind: 'ring', player: '1' },
  { kind: 'bid', player: '0', seal: 5 },
  { kind: 'pass', player: '1' },
  { kind: 'won', player: '0', seal: 5, tiles: 1 },
  { kind: 'setback', player: '0', tile: 'tremor', lost: 0 },
  { kind: 'draw', player: '1', tile: 'silk' },
  { kind: 'seasonEnd', season: 1 },
  { kind: 'seasonStart', season: 2, first: '1' },
];

describe('groupLog', () => {
  const seasons = groupLog(log);

  it('splits by Season', () => {
    expect(seasons.map((s) => s.season)).toEqual([1, 2]);
    expect(seasons[1]?.blocks).toHaveLength(0);
  });

  it('keeps one auction together with its bids, winner and setbacks', () => {
    const blocks = seasons[0]?.blocks ?? [];
    expect(blocks.map((b) => b.kind)).toEqual(['single', 'auction', 'single', 'single']);
    const auction = blocks[1];
    expect(auction?.kind === 'auction' && auction.entries.map((e) => e.event.kind)).toEqual(['ring', 'bid', 'pass', 'won', 'setback']);
  });
});
