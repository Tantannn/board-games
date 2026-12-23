import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { CARDS } from '../rules/cards';
import type { AuctionType, WorkshopId } from '../constants';
import { Reliquary } from '../game';
import { emptyRow } from '../rules/valuationLogic';
import type { ReliquaryMoves, ReliquaryState, ReliquaryView } from '../types';

const card = (workshop: WorkshopId, auction: AuctionType): number =>
  CARDS.findIndex((c) => c.workshop === workshop && c.auction === auction);

const PAIRED = card('obsidian', 'paired');
const SEALED = card('obsidian', 'sealed');
const OPEN = card('frost', 'open');
const FIXED = card('frost', 'fixed');
const SPARE = card('crimson', 'open');

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

let seq = 0;
/** Three players with a rigged state; player 0 is to play. */
const rigged = (over: Partial<ReliquaryState>) => {
  const G: ReliquaryState = {
    conclave: 1, deck: [], hands: { '0': [], '1': [SPARE], '2': [SPARE] }, cash: { '0': 100, '1': 100, '2': 100 },
    won: { '0': [], '1': [], '2': [] }, played: emptyRow(), board: [], sealedBids: {},
    stage: { kind: 'play', actor: '0' }, log: [], ...over,
  };
  const multiplayer = Local();
  const game = { ...Reliquary, setup: () => structuredClone(G) };
  const matchID = `edge${seq++}`;
  const clients = ['0', '1', '2'].map((playerID) =>
    Client({ game, numPlayers: 3, multiplayer, playerID, matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  const moves = (id: number) => clients[id]?.moves as unknown as ReliquaryMoves;
  const view = () => clients[0]?.getState()?.G as unknown as ReliquaryView;
  return { moves, view };
};

describe('Reliquary edge cases', () => {
  it('gives an unwanted Open lot to the Auctioneer once both opponents pass', () => {
    const { moves, view } = rigged({ hands: { '0': [OPEN], '1': [SPARE], '2': [] } });
    moves(0).play(0);
    moves(1).bid(0);
    moves(1).pass();
    moves(2).pass();
    expect(view().won['0']).toEqual([OPEN]);
    expect(view().cash['0']).toBe(100);
  });

  it('lets a broke Auctioneer ask 0 and the player to the left take it', () => {
    const { moves, view } = rigged({ hands: { '0': [FIXED], '1': [], '2': [SPARE] }, cash: { '0': 0, '1': 0, '2': 0 } });
    moves(0).play(0);
    moves(0).setPrice(0);
    moves(1).buy();
    expect(view().won['1']).toEqual([FIXED]);
  });

  it('hands a completed Paired Lot, and its sealed ties, to the completing player', () => {
    const { moves, view } = rigged({ hands: { '0': [PAIRED], '1': [SEALED, SPARE], '2': [SPARE] } });
    moves(0).play(0);
    moves(0).pair(null);
    moves(1).pair(0);
    moves(0).bid(5);
    moves(2).bid(5);
    moves(1).bid(5);
    expect(view().won['1']).toEqual([PAIRED, SEALED]);
    expect(view().stage).toEqual({ kind: 'play', actor: '2' });
  });

  it('ends at once on a Paired Lot played as the 5th card', () => {
    const { moves, view } = rigged({ hands: { '0': [PAIRED], '1': [SEALED], '2': [SPARE] }, played: { ...emptyRow(), obsidian: 4 } });
    moves(0).play(0);
    expect(view().board).toHaveLength(1);
    expect(view().won['0']).toEqual([]);
    expect(view().stage).toEqual({ kind: 'play', actor: '1' });
  });

  it('starts the next Conclave left of whoever completed the 5th card', () => {
    const { moves, view } = rigged({ hands: { '0': [PAIRED], '1': [SEALED, SPARE], '2': [SPARE] }, played: { ...emptyRow(), obsidian: 3 } });
    moves(0).play(0);
    moves(0).pair(null);
    moves(1).pair(0);
    expect(view().conclave).toBe(2);
    expect(view().stage).toEqual({ kind: 'play', actor: '2' });
  });
});
