import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { BloomAndThorn } from '../game';
import { canFlip, totalOnMats } from '../rules/ruleLogic';
import type { BloomMoves, BloomView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => { running.forEach((c) => c.stop()); running = []; });

const view = (c: TestClient) => c.getState()?.G as unknown as BloomView;

// Bot: random-ish legal answer so every branch of the round gets exercised.
const act = (c: TestClient, i: number): void => {
  const G = view(c);
  const me = c.playerID ?? '';
  const m = c.moves as unknown as BloomMoves;
  const s = G.stage;
  const mine = G.gardeners[me];
  const dice = (i * 5 + G.log.length) % 4;
  if (!mine) return;
  if (s.kind === 'place' && s.pending.includes(me)) {
    m.place(mine.hand[dice % mine.hand.length] ?? 'bloom');
  } else if (s.kind === 'turn' && s.actor === me) {
    if (mine.hand.length > 0 && dice < 2) m.place(mine.hand[0] ?? 'bloom');
    else m.bid(1 + (G.log.length % totalOnMats(G)));
  } else if (s.kind === 'bidding' && s.actor === me) {
    const total = totalOnMats(G);
    if (dice === 0 && s.bid < total) m.bid(s.bid + 1); else m.pass();
  } else if (s.kind === 'flip' && s.challenger === me) {
    const owner = G.order.find((id) => canFlip(G, me, id));
    if (owner !== undefined) m.flip(owner);
  } else if (s.kind === 'discard' && s.who === me) {
    m.discard(mine.hand[0] ?? 'bloom');
  } else if (s.kind === 'chooseFirst' && s.who === me) {
    m.chooseFirst(G.order.find((id) => G.gardeners[id]?.out === false) ?? me);
  }
};

describe('bloom and thorn flow', () => {
  it.each([3, 4, 6])('%i bots finish a game and never see hidden discs', (players) => {
    const multiplayer = Local();
    const clients = Array.from({ length: players }, (_, i) =>
      Client({ game: BloomAndThorn, numPlayers: players, multiplayer, playerID: String(i), matchID: `m${players}` }));
    clients.forEach((c) => c.start());
    running.push(...clients);
    let spied = false;
    for (let guard = 0; guard < 6000 && clients[0]?.getState()?.ctx.gameover === undefined; guard += 1) {
      clients.forEach((c, i) => act(c, i));
      const G = view(clients[0] as TestClient);
      for (const [id, g] of Object.entries(G.gardeners)) {
        if (id === '0') continue;
        expect(g.hand).toEqual([]);
        if (g.stack.some((d) => !d.up && d.kind !== null)) spied = true;
      }
    }
    const over = clients[0]?.getState()?.ctx.gameover as { winners: string[] } | undefined;
    expect(over?.winners).toHaveLength(1);
    expect(spied).toBe(false);
  });
});
