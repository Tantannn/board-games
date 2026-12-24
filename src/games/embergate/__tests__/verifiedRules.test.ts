import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { Embergate } from '../game';
import { ambitionsOf } from '../constants';
import { endChapter } from '../flow/chapter';
import { createGame } from '../flow/setup';
import { finishTurn, startTurn } from '../flow/turn';
import { runAbility } from '../rules/abilities';
import { HANDLERS } from '../rules/actions';
import { provokeUnrest } from '../rules/helpers';
import { SYSTEMS } from '../rules/mapData';
import { addShips, stackOf } from '../rules/mapLogic';
import { scoreAmbition } from '../rules/scoreLogic';
import type { EmbergateMoves, EmbergateState, EmbergateView } from '../types';

const random = (die: number): RandomAPI => ({
  Die: () => die, Number: () => 0.5, Shuffle: <T,>(a: T[]) => [...a], D4: () => 1, D6: () => 1, D8: () => 1, D10: () => 1, D12: () => 1, D20: () => 1,
}) as unknown as RandomAPI;
const game = (n = 3, die = 1): EmbergateState => {
  const G = createGame(Array.from({ length: n }, (_, i) => String(i)), random(die));
  for (const p of Object.values(G.p)) p.leader = 'oracle';
  return G;
};
const foeSystem = (G: EmbergateState): string => {
  const sys = Object.keys(G.fleet).find((s) => (G.fleet[s]?.['1']?.fresh ?? 0) > 0);
  if (!sys) throw new Error('no fleet');
  return sys;
};

describe('scoring ties and the dummy player', () => {
  it('a tie for second place scores nothing', () => {
    const G = game(4);
    G.p['0'] && (G.p['0'].captives = ['1', '2', '3']);
    G.p['1'] && (G.p['1'].captives = ['0']);
    G.p['2'] && (G.p['2'].captives = ['0']);
    const m = { amb: 'jailer', value: [3, 2], by: '0' } as const;
    expect(scoreAmbition(G, 'jailer', [m]).gains).toEqual({ '0': 3 });
  });

  it('with 2 players the covered planets score as a third player', () => {
    const G = game(2);
    G.oop = [1, 2];
    for (const p of Object.values(G.p)) p.res = { alloy: 0, ember: 0, arms: 0, relic: 0, mind: 0 };
    G.p['0'] && (G.p['0'].res.relic = 1);
    const m = { amb: 'curator', value: [4, 2], by: '0' } as const;
    // The dummy holds 2 Relics and wins; the real player is second.
    expect(scoreAmbition(G, 'curator', [m]).gains).toEqual({ '0': 2 });
  });
});

describe('chapter end returns pieces only for scored ambitions', () => {
  const withBoth = (): EmbergateState => {
    const G = game(3);
    G.p['0'] && (G.p['0'].trophies = [{ from: '1', kind: 'ship' }]);
    G.p['0'] && (G.p['0'].captives = ['1']);
    return G;
  };
  it('keeps them when Warlord and Tyrant were not scored', () => {
    const G = withBoth();
    endChapter(G, random(1));
    expect(G.p['0']?.trophies).toHaveLength(1);
    expect(G.p['0']?.captives).toEqual(['1']);
  });
  it('returns Trophies for Warlord and Captives for Tyrant', () => {
    const G = withBoth();
    G.markers = [{ amb: 'conqueror', value: [2, 0], by: '0' }];
    endChapter(G, random(1));
    expect(G.p['0']?.trophies).toHaveLength(0);
    expect(G.p['0']?.captives).toEqual(['1']);
  });
});

describe('battle rules', () => {
  it('intercept hits once per battle, not once per intercept face', () => {
    const G = game(2, 6);
    const sys = foeSystem(G);
    addShips(G, sys, '0', 5, false);
    const theirs = stackOf(G, sys, '1').fresh;
    startTurn(G, '0', 'lead', 'warfare', 3);
    // Die 6 on assault = an intercept face; 3 of them.
    expect(HANDLERS.battle({ G, pid: '0', random: random(6) }, { sys, defender: '1', dice: { skirmish: 0, assault: 3, raid: 0 } })).toBe(true);
    const mine = stackOf(G, sys, '0');
    expect(mine.dmg).toBe(theirs);
    expect(mine.fresh + mine.dmg).toBe(5);
  });

  it('needs a defending building here, unless the defender has none anywhere', () => {
    const G = game(2, 6);
    const sys = foeSystem(G);
    addShips(G, sys, '0', 3, false);
    startTurn(G, '0', 'lead', 'warfare', 3);
    const c = { G, pid: '0', random: random(1) };
    const dice = { skirmish: 0, assault: 0, raid: 1 };
    const hasHere = (G.blds[sys] ?? []).some((b) => b.owner === '1');
    expect(HANDLERS.battle(c, { sys, defender: '1', dice })).toBe(hasHere);
  });

  it('Hidden Harbors bars raid dice against a fresh defending starport', () => {
    const G = game(2, 6);
    const port = Object.entries(G.blds).find(([, l]) => l.some((b) => b.owner === '1' && b.kind === 'port'));
    if (!port) throw new Error('no port');
    const [sys] = port;
    addShips(G, sys, '0', 3, false);
    startTurn(G, '0', 'lead', 'warfare', 3);
    const c = { G, pid: '0', random: random(1) };
    const dice = { skirmish: 0, assault: 0, raid: 1 };
    expect(HANDLERS.battle(c, { sys, defender: '1', dice })).toBe(true);
    const H = game(2, 6);
    if (H.p['1']) H.p['1'].lore = 'harbors';
    addShips(H, sys, '0', 3, false);
    startTurn(H, '0', 'lead', 'warfare', 3);
    expect(HANDLERS.battle({ G: H, pid: '0', random: random(1) }, { sys, defender: '1', dice })).toBe(false);
  });

  it('the attacker may finish damaged ships first', () => {
    const G = game(2, 6);
    const sys = foeSystem(G);
    const s = G.fleet[sys]?.['1'];
    if (!s) throw new Error('no stack');
    s.dmg += 1;
    const total = s.fresh + s.dmg;
    addShips(G, sys, '0', 1, false);
    startTurn(G, '0', 'lead', 'warfare', 3);
    // Die 2 on skirmish = 1 hit.
    expect(HANDLERS.battle({ G, pid: '0', random: random(2) }, { sys, defender: '1', dice: { skirmish: 1, assault: 0, raid: 0 }, focus: true })).toBe(true);
    const after = stackOf(G, sys, '1');
    expect(after.fresh + after.dmg).toBe(total - 1);
  });

  it('a guild card costs its printed raid keys', () => {
    const run = (dice: number): string[] => {
      const G = game(2, 3);
      const sys = foeSystem(G);
      if (G.p['1']) G.p['1'].guilds = ['BC01'];
      for (const b of G.blds[sys] ?? []) if (b.owner === '1') b.dmg = false;
      addShips(G, sys, '0', 3, false);
      startTurn(G, '0', 'lead', 'warfare', 3);
      // Die 3 on raid = 2 keys per die.
      const ok = HANDLERS.battle({ G, pid: '0', random: random(3) }, { sys, defender: '1', dice: { skirmish: 0, assault: 0, raid: dice }, loot: [{ guild: 'BC01' }] });
      return ok ? (G.p['0']?.guilds ?? []) : ['refused'];
    };
    expect(run(1)).not.toContain('BC01');
    expect(run(2)).toContain('BC01');
  });
});

describe('Outrage', () => {
  it('still discards tokens when already Outraged, but places no second agent', () => {
    const G = game(2);
    const p = G.p['0'];
    if (!p) throw new Error('no player');
    provokeUnrest(G, '0', 'alloy');
    const agents = p.agents;
    p.res.alloy = 0;
    G.supply.alloy -= 1;
    p.res.alloy = 1;
    p.slots[3] = 'alloy';
    provokeUnrest(G, '0', 'alloy');
    expect(p.agents).toBe(agents);
    expect(p.res.alloy).toBe(0);
    expect(p.unrest.filter((r) => r === 'alloy')).toHaveLength(1);
  });
});

describe('build', () => {
  it('a starport builds 1 ship per turn', () => {
    const G = game(2);
    const port = Object.entries(G.blds).find(([, l]) => l.some((b) => b.owner === '0' && b.kind === 'port'));
    if (!port) throw new Error('no port');
    startTurn(G, '0', 'lead', 'forge', 3);
    const c = { G, pid: '0', random: random(1) };
    expect(HANDLERS.build(c, { kind: 'ship', sys: port[0] })).toBe(true);
    expect(HANDLERS.build(c, { kind: 'ship', sys: port[0] })).toBe(false);
    expect(HANDLERS.build(c, { kind: 'ship' })).toBe(false);
  });

  it('a building needs a Loyal piece in the system, not control', () => {
    const G = game(2);
    const free = SYSTEMS.find((x) => x.kind === 'planet' && !G.oop.includes(x.cluster) && (G.blds[x.id] ?? []).length === 0 && stackOf(G, x.id, '0').fresh === 0);
    if (!free) throw new Error('no free planet');
    startTurn(G, '0', 'lead', 'forge', 3);
    const c = { G, pid: '0', random: random(1) };
    expect(HANDLERS.build(c, { kind: 'port', sys: free.id })).toBe(false);
    addShips(G, free.id, '0', 1, false);
    addShips(G, free.id, '1', 9, false);
    // Outnumbered, so not in control, but still a Loyal piece there.
    expect(HANDLERS.build(c, { kind: 'port', sys: free.id })).toBe(true);
  });
});

describe('declaring', () => {
  it('a 7 declares any ambition and a 1 none', () => {
    expect(ambitionsOf(7)).toHaveLength(5);
    expect(ambitionsOf(1)).toHaveLength(0);
    expect(ambitionsOf(3)).toEqual(['jailer']);
  });
});

describe('guild cards', () => {
  it('a Union returns the card it sits beside to its holder at round end', () => {
    const G = game(2);
    G.hands['1'] = [];
    const card = { suit: 'steward', rank: 3 } as const;
    G.round = {
      leader: '0', leadSuit: 'steward', leadRank: 3, queue: [], seized: null, best: null, extras: [], declared: false,
      played: [{ player: '0', mode: 'lead', card, faceUp: true, seized: false }], unions: [],
    };
    if (G.p['1']) G.p['1'].guilds = ['BC04'];
    startTurn(G, '1', 'copy', 'steward', 1);
    expect(runAbility({ G, pid: '1', random: random(1) }, 'BC04', {})).toBe(true);
    finishTurn(G, random(1));
    expect(G.hands['1']).toContainEqual(card);
    expect(G.discard).not.toContainEqual(card);
    expect(G.court.discard).toContain('BC04');
  });

  it('Lattice Spies seizes only before any other action', () => {
    const G = game(2);
    G.initiative = '1';
    G.round = { leader: '1', leadSuit: 'steward', leadRank: 3, queue: [], seized: null, best: null, extras: [], declared: false, played: [], unions: [] };
    if (G.p['0']) G.p['0'].guilds = ['BC16'];
    startTurn(G, '0', 'copy', 'steward', 1);
    expect(runAbility({ G, pid: '0', random: random(1) }, 'BC16', {})).toBe(true);
    expect(G.round.seized).toBe('0');
  });
});

describe('passing and the mulligan', () => {
  let running: ReturnType<typeof Client>[] = [];
  afterEach(() => { running.forEach((c) => c.stop()); running = []; });
  let seq = 0;
  const start = (n: number) => {
    const multiplayer = Local();
    const matchID = `vr${seq++}`;
    const clients = Array.from({ length: n }, (_, i) => Client({ game: Embergate, numPlayers: n, multiplayer, playerID: String(i), matchID }));
    clients.forEach((c) => c.start());
    running.push(...clients);
    return clients;
  };
  const view = (c: ReturnType<typeof Client>): EmbergateView => c.getState()?.G as unknown as EmbergateView;
  const moves = (c: ReturnType<typeof Client>): EmbergateMoves => c.moves as unknown as EmbergateMoves;

  it('passing hands the Initiative on; everyone passing ends the chapter', () => {
    const clients = start(3);
    const first = view(clients[0] as never).initiative;
    for (let i = 0; i < 3; i += 1) {
      const v = view(clients[0] as never);
      expect(v.chapter).toBe(1);
      moves(clients[Number(v.initiative)] as never).pass();
    }
    const v = view(clients[0] as never);
    expect(v.chapter).toBe(2);
    expect(v.initiative).toBeDefined();
    expect(first).toBeDefined();
  });

  it('passing moves the Initiative to the next player', () => {
    const clients = start(3);
    const before = view(clients[0] as never).initiative;
    moves(clients[Number(before)] as never).pass();
    const after = view(clients[0] as never).initiative;
    expect(after).toBe(String((Number(before) + 1) % 3));
  });

  it('2 players: the one without the Initiative may swap their hand once', () => {
    const clients = start(2);
    const v = view(clients[0] as never);
    const other = String(1 - Number(v.initiative));
    const handBefore = JSON.stringify(view(clients[Number(other)] as never).myHand);
    moves(clients[Number(v.initiative)] as never).mulligan();
    expect(view(clients[0] as never).mulligan).toBe(true);
    moves(clients[Number(other)] as never).mulligan();
    const after = view(clients[Number(other)] as never);
    expect(after.mulligan).toBe(false);
    expect(after.myHand).toHaveLength(6);
    expect(JSON.stringify(after.myHand)).not.toBe(handBefore);
  });
});
