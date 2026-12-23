import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { Cloudport } from '../game';
import { CARGO_IDS, GATE, SPOT_IDS } from '../constants';
import { spendable, unmortgaged } from '../rules/moneyLogic';
import { openSlot, shipPrice, spotPrice } from '../rules/placeLogic';
import type { CloudportMoves, CloudportResult, CloudportView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

let seq = 0;
const start = (players: number) => {
  const multiplayer = Local();
  const matchID = `cp${seq++}`;
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game: Cloudport, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};
const viewOf = (c: TestClient): CloudportView => {
  const s = c.getState();
  if (!s) throw new Error('no state');
  return s.G as unknown as CloudportView;
};
const movesOf = (c: TestClient) => c.moves as unknown as CloudportMoves;

const place = (v: CloudportView, me: string, m: CloudportMoves) => {
  const cash = v.cash[me] ?? 0;
  // Corsairs and navigators first, so their stages get exercised.
  const spot = SPOT_IDS.slice().reverse().find((s) => spotPrice(v.spots, s, cash) !== null);
  const ship = v.ships.findIndex((_, i) => shipPrice(v.ships, i, cash) !== null);
  if (spot && (v.agents[me] ?? 0) % 2 === 1) m.placeSpot(spot);
  else if (ship >= 0) m.placeShip(ship);
  else if (spot) m.placeSpot(spot);
  else m.skipPlace();
};

// Bot: bids 1 once, ships the first three cargos, places on whatever it can.
const step = (clients: readonly TestClient[]): boolean => {
  const stage = viewOf(clients[0] as TestClient).stage;
  if (stage.kind === 'over') return false;
  const c = clients[Number(stage.actor)] as TestClient;
  const v = viewOf(c);
  const me = stage.actor;
  const m = movesOf(c);
  switch (stage.kind) {
    case 'auction':
      // A bid the player cannot cover would be rejected forever.
      if (stage.high === null && spendable({ cash: v.cash[me] ?? 0, unmortgaged: unmortgaged(v.myShares) }) > 0) m.bid(1);
      else m.pass();
      break;
    case 'pay': m.mortgage(v.myShares.findIndex((s) => !s.mortgaged)); break;
    case 'buy': m.buyShare(null); break;
    case 'load': m.load(CARGO_IDS.slice(0, 3), [3, 3, 3]); break;
    case 'place': place(v, me, m); break;
    case 'roll': m.roll(); break;
    case 'board': {
      const i = v.ships.findIndex((s) => s.space === GATE && openSlot(s) !== null);
      m.boardShip(i >= 0 ? i : null);
      break;
    }
    case 'navigate': m.navigate([]); break;
    case 'plunder': m.plunder(v.ships.findIndex((s) => s.status === 'sailing' && s.space === GATE), 'dock'); break;
  }
  return true;
};

describe('Cloudport flow', () => {
  it.each([3, 5])('deals cash, shares and agents for %i players', (n) => {
    const v = viewOf(start(n)[0] as TestClient);
    expect(v.cash['0']).toBe(30);
    expect(v.cash['1']).toBeNull();
    expect(v.myShares).toHaveLength(2);
    expect(v.agents['0']).toBe(n === 3 ? 4 : 3);
    expect(Object.values(v.bank).reduce((a, b) => a + b, 0)).toBe(20 - 2 * n);
  });

  it('rejects start spaces that do not add up to 9', () => {
    const clients = start(3);
    for (let i = 0; i < 20 && viewOf(clients[0] as TestClient).stage.kind !== 'load'; i += 1) step(clients);
    const stage = viewOf(clients[0] as TestClient).stage;
    if (stage.kind !== 'load') throw new Error('not loading');
    movesOf(clients[Number(stage.actor)] as TestClient).load(['brass', 'amber', 'silk'], [5, 5, 0]);
    expect(viewOf(clients[0] as TestClient).ships).toHaveLength(0);
  });

  it.each([3, 4, 5])('a bot-played %i-player game reaches a winner', (n) => {
    const clients = start(n);
    let taken = 0;
    while (taken < 3000 && step(clients)) {
      const after = viewOf(clients[0] as TestClient);
      taken += 1;
      expect(after.ships.length).toBeLessThanOrEqual(3);
    }
    const over = clients[0]?.getState()?.ctx.gameover as CloudportResult | undefined;
    expect(over?.winners.length).toBeGreaterThan(0);
    expect(Math.max(...Object.values(viewOf(clients[0] as TestClient).track))).toBe(4);
  });
});
