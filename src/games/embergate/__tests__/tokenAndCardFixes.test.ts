import { describe, expect, it } from 'vitest';
import { createGame } from '../flow/setup';
import { finishTurn, startTurn } from '../flow/turn';
import { actMoves } from '../moves/actMoves';
import { runAbility } from '../rules/abilities';
import { HANDLERS } from '../rules/actions';
import { secureCard } from '../rules/courtLogic';
import { gainToken } from '../rules/helpers';
import { addShips, stackOf } from '../rules/mapLogic';
import type { EmbergateState } from '../types';
import { actAs, blankGame, callMove, fixedRandom, GATE, PLANET, player, setTokens } from './helpers';

const acting = (suit: 'steward' | 'forge'): EmbergateState => {
  const G = blankGame();
  startTurn(G, '0', 'lead', suit, 3);
  return G;
};

describe('tokens', () => {
  it('a gain on full slots discards what the player marked, else the new token', () => {
    const G = acting('steward');
    // No city built: 2 slots, plus Ancient Holdings'.
    player(G, '0').cities = 5;
    setTokens(G, player(G, '0'), { alloy: 2, ember: 1 });
    expect(gainToken(G, '0', 'relic')).toBe(false);
    expect(callMove(actMoves.spare, G, '1', ['alloy'])).toBe(false);
    expect(callMove(actMoves.spare, G, '0', ['nope'])).toBe(false);
    expect(callMove(actMoves.spare, G, '0', ['ember', 'alloy'])).toBe(true);
    const supply = G.supply.ember;
    expect(gainToken(G, '0', 'relic')).toBe(true);
    expect(player(G, '0').res).toMatchObject({ alloy: 2, ember: 0, relic: 1 });
    expect(G.supply.ember).toBe(supply + 1);
    finishTurn(G, fixedRandom(1));
    expect(player(G, '0').spare).toEqual([]);
  });

  it('Trade works with full slots', () => {
    const G = acting('steward');
    const p = player(G, '0');
    p.cities = 5;
    p.guilds = ['BC23'];
    setTokens(G, p, { alloy: 3 });
    setTokens(G, player(G, '1'), { mind: 1 });
    G.blds[PLANET] = [{ owner: '1', kind: 'city', dmg: false }];
    addShips(G, PLANET, '0', 1, false);
    expect(runAbility(actAs(G, '0'), 'trade', { sys: PLANET, idx: 0, give: 'alloy' })).toBe(true);
    expect(p.res).toMatchObject({ alloy: 2, mind: 1 });
    expect(player(G, '1').res).toMatchObject({ alloy: 1, mind: 0 });
  });

  it('2 players: the covered planets take their 6 tokens out of the supply', () => {
    const G = createGame(['0', '1'], fixedRandom(1));
    const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
    expect(sum(G.supply) + Object.values(G.p).reduce((n, p) => n + sum(p.res), 0)).toBe(25 - 6);
  });
});

describe('placing ships', () => {
  it('two starports in one system build two ships a turn', () => {
    const G = acting('forge');
    G.blds[PLANET] = [{ owner: '0', kind: 'port', dmg: false }, { owner: '0', kind: 'port', dmg: false }];
    const build = () => HANDLERS.build(actAs(G, '0'), { kind: 'ship', sys: PLANET });
    expect([build(), build(), build()]).toEqual([true, true, false]);
  });

  it('placed ships are fresh even beside a rival', () => {
    const G = acting('steward');
    addShips(G, PLANET, '0', 2, false);
    addShips(G, PLANET, '1', 1, false);
    addShips(G, GATE, '1', 1, false);
    Object.assign(player(G, '0'), { guilds: ['BC15', 'BC08'], ships: 15 });
    runAbility(actAs(G, '0'), 'BC15', { sys: PLANET });
    expect(stackOf(G, PLANET, '0')).toEqual({ fresh: 5, dmg: 0 });
    runAbility(actAs(G, '0'), 'BC08', {});
    expect(stackOf(G, GATE, '0')).toEqual({ fresh: 1, dmg: 0 });
    G.court.row[0] = { card: 'BC26', agents: ['0'] };
    secureCard(actAs(G, '0'), 0, 1);
    expect(stackOf(G, GATE, '0')).toEqual({ fresh: 2, dmg: 0 });
  });
});

describe('Vox cards', () => {
  it('Guild Struggle respects Sworn Guardians and buries it when stolen', () => {
    const G = blankGame();
    player(G, '1').guilds = ['BC22', 'BC01'];
    G.court.row[0] = { card: 'BC30', agents: ['0'] };
    expect(secureCard(actAs(G, '0'), 0, 'BC01')).toBe(false);
    expect(secureCard(actAs(G, '0'), 0, 'BC22')).toBe(true);
    expect(player(G, '0').guilds).toEqual([]);
    expect(G.court.deck.at(-1)).toBe('BC22');
  });

  it('Populist Demands uses the declare bonuses and is not wasted when declaring is impossible', () => {
    const claim = (leader: 'banquet' | 'tribune' | 'parvenu', choice: unknown, guilds: string[] = []) => {
      const G = blankGame();
      Object.assign(player(G, '0'), { leader, guilds });
      G.court.row[0] = { card: 'BC27', agents: ['0'] };
      return { G, ok: secureCard(actAs(G, '0'), 0, choice) };
    };
    expect(claim('banquet', 'seer').ok).toBe(false);
    expect(claim('banquet', 'none').ok).toBe(true);
    expect(claim('tribune', { declare: 'seer', influence: [1, 2] }).G.court.row.map((s) => s?.agents)).toEqual([[], ['0'], ['0'], []]);
    expect(claim('tribune', { declare: 'seer', peek: '1' }, ['BC17']).G.peek['0']?.target).toBe('1');
    // Ambitious needs the declaration to come before any action.
    expect(claim('parvenu', { declare: 'seer', gain: 'mind' }).G.p['0']?.res.mind).toBe(0);
  });
});
