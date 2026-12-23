import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { emptySpots } from '../flow/flow';
import { Cloudport } from '../game';
import type { CloudportMoves, CloudportState, CloudportView, Ship } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

let seq = 0;
const rigged = (over: Partial<CloudportState>) => {
  const G: CloudportState = {
    run: 1, step: 0, admiral: '0', cash: { '0': 30, '1': 30, '2': 30 },
    shares: { '0': [{ cargo: 'brass', mortgaged: false }, { cargo: 'silk', mortgaged: false }], '1': [], '2': [] },
    bank: { brass: 4, amber: 5, silk: 4, aether: 5 }, track: { brass: 0, amber: 0, silk: 0, aether: 0 },
    ships: [], spots: emptySpots(), agents: { '0': 3, '1': 3, '2': 3 },
    stage: { kind: 'over' }, log: [], ...over,
  };
  const multiplayer = Local();
  const game = { ...Cloudport, setup: () => structuredClone(G) };
  const matchID = `cpe${seq++}`;
  const clients = ['0', '1', '2'].map((playerID) => Client({ game, numPlayers: 3, multiplayer, playerID, matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  const moves = (id: number) => clients[id]?.moves as unknown as CloudportMoves;
  const view = () => clients[0]?.getState()?.G as unknown as CloudportView;
  return { moves, view };
};

const ship = (cargo: Ship['cargo'], space: number): Ship =>
  ({ cargo, space, status: 'sailing', berth: null, plundered: false, crew: [null, null, null] });

describe('Cloudport edge cases', () => {
  it('lets the winner choose which share to mortgage', () => {
    const { moves, view } = rigged({
      cash: { '0': 0, '1': 30, '2': 30 }, stage: { kind: 'auction', actor: '0', high: null, passed: [] },
    });
    moves(0).bid(10);
    moves(1).pass();
    moves(2).pass();
    expect(view().stage).toEqual({ kind: 'pay', actor: '0', price: 10 });
    moves(0).mortgage(1);
    expect(view().stage).toEqual({ kind: 'buy', actor: '0' });
    expect(view().mortgaged['0']).toEqual(['silk']);
    expect(view().cash['0']).toBe(2);
  });

  it('promotes the Mate when the Captain boards, keeping the plunder decision', () => {
    const spots = { ...emptySpots(), captain: '0', mate: '1' };
    const { moves, view } = rigged({
      spots, step: 3, ships: [ship('brass', 13), ship('silk', 4), ship('amber', 4)],
      stage: { kind: 'board', actor: '0', queue: ['0', '1'] },
    });
    moves(0).boardShip(0);
    expect(view().spots.captain).toBe('1');
    expect(view().spots.mate).toBeNull();
    expect(view().stage).toMatchObject({ kind: 'board', actor: '1' });
  });
});
