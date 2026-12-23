import { describe, expect, it } from 'vitest';
import { emptySpots } from '../flow/flow';
import { previewBuy, previewMortgage, previewRedeem, previewShip, previewSpot } from '../rules/previewLogic';
import { progressOf } from '../rules/progressLogic';
import { standingsOf, unseenAverage } from '../rules/standingsLogic';
import type { CloudportView, Ship } from '../types';

const view = (over: Partial<CloudportView> = {}): CloudportView => ({
  run: 1, step: 0, admiral: '0',
  cash: { '0': 20, '1': null },
  bank: { brass: 3, amber: 5, silk: 5, aether: 5 },
  track: { brass: 2, amber: 0, silk: 0, aether: 0 },
  ships: [], spots: emptySpots(), agents: {}, stage: { kind: 'over' }, log: [],
  hiddenShares: { '0': 1, '1': 2 },
  mortgaged: { '0': ['brass'], '1': [] },
  myShares: [{ cargo: 'brass', mortgaged: false }, { cargo: 'brass', mortgaged: true }],
  allShares: null,
  ...over,
});

describe('progressOf', () => {
  it('counts runs until the leader tops the track', () => {
    expect(progressOf({ brass: 0, amber: 0, silk: 0, aether: 0 }).runsAtLeast).toBe(4);
    const p = progressOf({ brass: 1, amber: 3, silk: 0, aether: 0 });
    expect(p).toMatchObject({ runsAtLeast: 1, leader: 'amber', fraction: 0.75 });
  });
});

describe('standingsOf', () => {
  it('values my shares exactly and hides others cash', () => {
    const s = standingsOf(view(), '0');
    const me = s.find((x) => x.id === '0');
    // brass 10 open + 10 mortgaged - 15 = 5; cash 20
    expect(me).toMatchObject({ assets: 5, cash: 20, netWorth: 25, estimated: false });
    expect(s.find((x) => x.id === '1')).toMatchObject({ cash: null, netWorth: null, estimated: true });
  });

  it('averages the unseen pool', () => {
    // pool: brass 5-3-2(mine)=0, amber 5-5=0 ... only 2 hidden brass are accounted, others from bank
    expect(unseenAverage(view(), '0')).toBe(0);
  });

  it('uses exact data when the game is over', () => {
    const G = view({ cash: { '0': 5, '1': 7 }, allShares: { '0': [{ cargo: 'brass', mortgaged: false }], '1': [] } });
    expect(standingsOf(G, '0').map((x) => [x.id, x.netWorth])).toEqual([['0', 15], ['1', 7]]);
  });
});

describe('previews', () => {
  const ship: Ship = { cargo: 'brass', space: 0, status: 'sailing', berth: null, plundered: false, crew: [null, null, null] };

  it('ship and spot cost', () => {
    expect(previewShip([ship], 0, 5, false)).toEqual({ cash: -1, netWorth: -1 });
    expect(previewShip([ship], 0, 0, false)).toBeNull();
    expect(previewSpot(emptySpots(), 'dockA', 10)).toEqual({ cash: -4, netWorth: -4 });
    expect(previewSpot(emptySpots(), 'dockA', 1)).toBeNull();
  });

  it('share buy, mortgage and redeem', () => {
    expect(previewBuy({ brass: 3, amber: 0, silk: 0, aether: 0 }, 'brass')).toEqual({ cash: -20, netWorth: 0 });
    expect(previewBuy({ brass: 0, amber: 0, silk: 0, aether: 0 }, 'brass')).toEqual({ cash: -5, netWorth: -5 });
    expect(previewMortgage()).toEqual({ cash: 12, netWorth: -3 });
    expect(previewRedeem()).toEqual({ cash: -15, netWorth: 0 });
  });
});
