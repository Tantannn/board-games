import { describe, expect, it } from 'vitest';
import { beginRound } from '../flow/chapter';
import { finishTurn, startTurn } from '../flow/turn';
import { actMoves } from '../moves/actMoves';
import { playMoves } from '../moves/playMoves';
import { scoreAmbition, scoreChapter } from '../rules/scoreLogic';
import { addShips } from '../rules/mapLogic';
import { armOptions } from '../table/play/actionChoices';
import { canSeizeNow } from '../table/play/playChoices';
import type { EmbergateState } from '../types';
import { toView } from '../view';
import { blankGame, callMove, fixedRandom, NEAR, PLANET, player, setTokens } from './helpers';

const { playCard, endTurn, pass, mulligan } = playMoves;
const { act, ability, arm } = actMoves;
/** Seat 0 acts on a led card of this suit. */
const acting = (suit: 'steward' | 'warfare' | 'forge' | 'voyage'): EmbergateState => {
  const G = blankGame();
  beginRound(G, '0');
  if (G.round) G.round.leadSuit = suit;
  startTurn(G, '0', 'lead', suit, 3);
  return G;
};

describe('initiative and the hand swap', () => {
  it('whoever wins the last round of a chapter leads the next one', () => {
    const G = blankGame();
    beginRound(G, '0');
    for (const id of Object.keys(G.p)) G.hands[id] = [];
    if (G.round) G.round.seized = '2';
    startTurn(G, '2', 'copy', 'steward', 1);
    finishTurn(G, fixedRandom(1));
    expect(G.chapter).toBe(2);
    expect(G.initiative).toBe('2');
    expect(G.actor).toBe('2');
  });

  it('the swap is gone once a card was played or the Initiative passed', () => {
    const G = blankGame(2);
    beginRound(G, '0');
    expect(callMove(playCard, G, '0', 0, 'lead')).toBe(true);
    callMove(endTurn, G, '0');
    callMove(playCard, G, '1', 0, 'copy');
    callMove(endTurn, G, '1');
    expect(G.round?.played).toEqual([]);
    expect(callMove(mulligan, G, G.initiative === '0' ? '1' : '0')).toBe(false);
    const H = blankGame(2);
    beginRound(H, '0');
    callMove(pass, H, '0');
    expect(callMove(mulligan, H, '0')).toBe(false);
  });

  it('the holder of the Initiative is not offered Seize', () => {
    const G = blankGame();
    beginRound(G, '0');
    expect(canSeizeNow(toView(G, '0'), '0')).toBe(false);
    callMove(playCard, G, '0', 0, 'lead');
    callMove(endTurn, G, '0');
    expect(canSeizeNow(toView(G, '1'), '1')).toBe(true);
  });

  it('hides the card spent to seize', () => {
    const G = blankGame();
    beginRound(G, '0');
    callMove(playCard, G, '0', 0, 'lead');
    callMove(endTurn, G, '0');
    expect(callMove(playCard, G, '1', 0, 'copy', { seize: 1 })).toBe(true);
    expect(G.round?.extras).toHaveLength(1);
    const { round } = toView(G, '2');
    expect(round).not.toHaveProperty('extras');
    expect(round?.extraCount).toBe(1);
  });
});

describe('the Prelude', () => {
  it('a Weapon keeps the Prelude open and lets any later pip pay for Battle', () => {
    const G = acting('voyage');
    addShips(G, PLANET, '0', 2, false);
    addShips(G, NEAR, '1', 1, false);
    setTokens(G, player(G, '0'), { arms: 1, ember: 1 });
    const battle = { sys: NEAR, defender: '1', dice: { skirmish: 1, assault: 0, raid: 0 } };
    expect(armOptions(toView(G, '0'), '0')).toEqual(['arms']);
    expect(callMove(act, G, '0', 'battle', battle, { as: 'arms' })).toBe(false);
    expect(callMove(arm, G, '0')).toBe(true);
    expect(G.turn).toMatchObject({ pips: 3, pipped: false, weapon: true });
    expect(callMove(act, G, '0', 'move', { from: PLANET, to: 'c1p2', fresh: 1, dmg: 0 }, { as: 'ember' })).toBe(true);
    expect(callMove(act, G, '0', 'move', { from: PLANET, to: NEAR, fresh: 1, dmg: 0 })).toBe(true);
    expect(callMove(act, G, '0', 'battle', battle)).toBe(true);
    expect(G.turn?.pips).toBe(1);
  });

  it('refuses a Weapon after a pip, under Unrest, without one, or from a bad argument', () => {
    const G = acting('voyage');
    expect(callMove(arm, G, '0')).toBe(false);
    setTokens(G, player(G, '0'), { arms: 1, mind: 1 });
    expect(callMove(arm, G, '0', 'mind')).toBe(false);
    expect(callMove(arm, G, '0', 'constructor')).toBe(false);
    player(G, '0').unrest = ['arms'];
    expect(callMove(arm, G, '0')).toBe(false);
    player(G, '0').guilds = ['BC15'];
    expect(callMove(arm, structuredClone(G), '0', 'mind')).toBe(true);
    if (G.turn) G.turn.pipped = true;
    expect(callMove(arm, G, '0')).toBe(false);
  });

  it('spent tokens reach the supply only when the Prelude ends', () => {
    const G = acting('forge');
    G.blds[PLANET] = [{ owner: '0', kind: 'port', dmg: false }];
    setTokens(G, player(G, '0'), { alloy: 1 });
    const before = G.supply.alloy;
    expect(callMove(act, G, '0', 'build', { kind: 'ship', sys: PLANET }, { as: 'alloy' })).toBe(true);
    expect(G.supply.alloy).toBe(before);
    addShips(G, PLANET, '0', 1, true);
    expect(callMove(act, G, '0', 'repair', { targets: [{ kind: 'ship', sys: PLANET }] })).toBe(true);
    expect(G.supply.alloy).toBe(before + 1);
    callMove(endTurn, G, '0');
    expect(G.supply.alloy).toBe(before + 1);
  });

  it('a card claimed this turn has no Prelude abilities yet', () => {
    const G = acting('voyage');
    G.court.row[0] = { card: 'BC23', agents: ['0'] };
    if (G.round) G.round.leadSuit = 'warfare';
    setTokens(G, player(G, '0'), { relic: 1 });
    expect(callMove(act, G, '0', 'secure', { card: 0 }, { as: 'relic' })).toBe(true);
    expect(callMove(ability, G, '0', 'BC23', {})).toBe(false);
    startTurn(G, '0', 'lead', 'voyage', 3);
    expect(callMove(ability, G, '0', 'BC23', {})).toBe(true);
  });
});

describe('scoring', () => {
  it('Just and Violent winners get second-place Power without the city bonus', () => {
    const G = blankGame();
    Object.assign(player(G, '0'), { leader: 'patriarch', captives: ['1', '1'], cities: 0 });
    expect(scoreAmbition(G, 'jailer', [{ amb: 'jailer', value: [5, 3], by: '0' }]).gains).toEqual({ '0': 3 });
    player(G, '0').leader = 'champion';
    player(G, '0').res.mind = 2;
    expect(scoreAmbition(G, 'seer', [{ amb: 'seer', value: [5, 3], by: '0' }]).gains).toEqual({ '0': 3 });
  });

  it('cartels make Rivals discard after scoring even if Magnate was not scored', () => {
    const G = blankGame();
    player(G, '0').guilds = ['BC03'];
    setTokens(G, player(G, '1'), { alloy: 1 });
    G.markers = [{ amb: 'jailer', value: [5, 3], by: '0' }];
    scoreChapter(G);
    expect(player(G, '1').res.alloy).toBe(0);
  });
});
