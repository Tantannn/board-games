import { describe, expect, it } from 'vitest';
import { ROLE, type RoleId } from '../constants';
import { scoreStation } from '../scoring/scoringLogic';
import { destroyCost, isMarked, marksWithout } from '../sectors/sectorLogic';
import { toView } from '../view';
import { makeTable, pay } from './harness';

/** Player 0 holds `role` and is on turn. */
const onTurn = (role: RoleId, others: Readonly<Record<string, readonly RoleId[]>> = {}, before?: (t: ReturnType<typeof makeTable>) => void) => {
  const roles = [role, ...Object.values(others).flat()].sort((a, b) => (a % 10) - (b % 10));
  const table = makeTable(4, { roles });
  before?.(table);
  table.deal({ 0: [role], ...others });
  return table;
};

describe('gather step', () => {
  it('Star-Scout gathers normally, then scouts on top, and never builds', () => {
    const { act, player, hand } = onTurn(ROLE.starScout);
    const { credits } = player('0');
    expect(act('0', 'scout', 'credits')).toBe(false);
    expect(act('0', 'gather', 'credits')).toBe(true);
    expect(act('0', 'scout', 'credits')).toBe(true);
    expect(player('0').credits).toBe(credits + 6);
    expect(act('0', 'scout', 'cards')).toBe(false);
    hand('0', ['cantina']);
    expect(act('0', 'build', 0, pay)).toBe(false);
  });

  it('Star-Scout running out of time still gets both parts once', () => {
    const { G, act, player } = onTurn(ROLE.starScout, { 1: [ROLE.envoy] });
    const { credits } = player('0');
    G.timer = { ...G.timer, mode: 'advance' };
    G.phaseEndsAt = 1;
    act('1', 'timeUp');
    expect(player('0').credits).toBe(credits + 6);
  });

  it('Void Trader and Chief Engineer get their extra only after gathering', () => {
    const trader = onTurn(ROLE.voidTrader);
    const { credits } = trader.player('0');
    trader.act('0', 'gather', 'cards');
    expect(trader.player('0').credits).toBe(credits);
    trader.act('0', 'keepCard', 0);
    expect(trader.player('0').credits).toBe(credits + 1);

    const engineer = onTurn(ROLE.chiefEngineer);
    expect(engineer.G.hands['0']).toHaveLength(4);
    engineer.act('0', 'gather', 'credits');
    expect(engineer.G.hands['0']).toHaveLength(6);
  });
});

describe('calling roles', () => {
  it('the Commander takes the Command Chip when called', () => {
    const { G } = onTurn(ROLE.hacker, { 2: [ROLE.commander] });
    expect(G.chip).toBe('0');
    const direct = makeTable(4, { roles: [ROLE.commander] });
    direct.deal({ 2: [ROLE.commander] });
    expect(direct.G.chip).toBe('2');
  });

  it('an eliminated role stays anonymous whether or not someone holds it', () => {
    const logFor = (held: boolean) => {
      const { G, act } = onTurn(ROLE.eliminator, { 1: held ? [ROLE.commander] : [], 2: [ROLE.warmonger] }, (t) => {
        t.G.chip = '3';
      });
      G.roleDeck = [ROLE.eliminator, ROLE.commander, ROLE.warmonger];
      act('0', 'eliminate', ROLE.commander);
      act('0', 'gather', 'credits');
      act('0', 'endTurn');
      expect(G.reveals[ROLE.commander]).toBeUndefined();
      expect(toView(G, '3')).not.toHaveProperty('chipClaim');
      return { G, act, log: G.log.filter((e) => e.kind === 'skipped' || e.kind === 'called') };
    };
    const held = logFor(true);
    expect(held.log).toEqual(logFor(false).log);
    expect(held.log).toContainEqual({ kind: 'skipped', role: ROLE.commander });
    // The holder still takes the chip when the round ends.
    held.act('2', 'gather', 'credits');
    held.act('2', 'endTurn');
    expect(held.G.chip).toBe('1');
  });
});

describe('Tariff Droid', () => {
  const builderTurn = (credits: number) => {
    const table = onTurn(ROLE.tariffDroid, { 1: [ROLE.warmonger] });
    table.act('0', 'gather', 'credits');
    table.act('0', 'endTurn');
    table.act('1', 'gather', 'credits');
    table.player('1').credits = credits;
    table.hand('1', ['cantina']);
    return table;
  };

  it('is paid by the builder, not by the Bank', () => {
    const { act, player } = builderTurn(5);
    const droid = player('0').credits;
    act('1', 'build', 0, pay);
    expect(player('1').credits).toBe(3);
    expect(player('0').credits).toBe(droid + 1);
  });

  it('takes nothing from a builder with no Credits left', () => {
    const { act, player } = builderTurn(1);
    const droid = player('0').credits;
    expect(act('1', 'build', 0, pay)).toBe(true);
    expect(player('1').credits).toBe(0);
    expect(player('0').credits).toBe(droid);
  });

  it('pays the hijacker of the role', () => {
    const { act, player, hand, deal } = makeTable(4, { roles: [ROLE.neuralHijacker, ROLE.tariffDroid, ROLE.warmonger] });
    deal({ 0: [ROLE.neuralHijacker], 1: [ROLE.tariffDroid], 2: [ROLE.warmonger] });
    act('0', 'gather', 'credits');
    act('0', 'hijack', ROLE.tariffDroid);
    act('1', 'gather', 'credits');
    act('0', 'endTurn');
    act('2', 'gather', 'credits');
    hand('2', ['cantina']);
    const [thief, holder] = [player('0').credits, player('1').credits];
    act('2', 'build', 0, pay);
    expect(player('0').credits).toBe(thief + 1);
    expect(player('1').credits).toBe(holder);
  });
});

describe('Corporate Spy', () => {
  const spying = () => {
    const table = onTurn(ROLE.corporateSpy);
    table.hand('0', ['bioLab', 'starport']);
    table.hand('1', ['cantina']);
    table.hand('2', []);
    table.act('0', 'gather', 'credits');
    table.player('0').credits = 20;
    return table;
  };

  it('looks at one hand only, and not at an empty one', () => {
    const { act } = spying();
    expect(act('0', 'spyLook', '2')).toBe(false);
    expect(act('0', 'spyLook', '1')).toBe(true);
    expect(act('0', 'spyLook', '3')).toBe(false);
  });

  it('builds the taken card on top of its normal build, and duplicates that turn', () => {
    const { G, act, player } = spying();
    player('0').station = ['bioLab', 'cantina'];
    expect(act('0', 'build', 0, pay)).toBe(false); // a duplicate, before the spying
    act('0', 'spyLook', '1');
    act('0', 'spyTake', 0);
    expect(act('0', 'build', 0, pay)).toBe(true);
    expect(act('0', 'build', G.hands['0']?.indexOf('cantina'), pay)).toBe(true);
    expect(act('0', 'build', 0, pay)).toBe(false); // limit reached
    expect(player('0').station).toEqual(['bioLab', 'cantina', 'bioLab', 'cantina']);
  });

  it('hides the taken card from everyone else', () => {
    const { G, act } = spying();
    act('0', 'spyLook', '1');
    act('0', 'spyTake', 0);
    const spyCard = (id: string) => {
      const { stage } = toView(G, id);
      return stage.kind === 'turn' ? stage.turn.spyCard : null;
    };
    expect(spyCard('0')).toBe('cantina');
    expect(spyCard('1')).toBeNull();
  });
});

describe('Rank 8', () => {
  it('Warmonger acts after gathering, and cannot build afterwards', () => {
    const { act, player, hand } = onTurn(ROLE.warmonger);
    player('1').station = ['cantina'];
    hand('0', ['bioLab']);
    expect(act('0', 'destroy', '1', 0)).toBe(false);
    act('0', 'gather', 'credits');
    expect(act('0', 'destroy', '1', 0)).toBe(true);
    expect(act('0', 'build', 0, pay)).toBe(false);
  });

  it('Envoy acts after gathering; finishing a station by a swap counts, for either player', () => {
    const { G, act, player } = onTurn(ROLE.envoy);
    player('0').station = ['cantina', 'bioLab', 'dropZone', 'coreSpire', 'starport', 'relayNode'];
    player('1').station = ['megastructure'];
    player('0').credits = 20;
    expect(act('0', 'exchange', 0, '1', 0)).toBe(false);
    act('0', 'gather', 'credits');
    expect(act('0', 'exchange', 0, '1', 0)).toBe(true);
    expect(G.completed).toEqual(['0']);

    const giving = onTurn(ROLE.envoy);
    giving.player('0').station = ['megastructure'];
    giving.player('1').station = ['cantina', 'bioLab', 'dropZone', 'coreSpire', 'starport', 'relayNode'];
    giving.act('0', 'gather', 'credits');
    expect(giving.act('0', 'exchange', 0, '1', 0)).toBe(true);
    expect(giving.G.completed).toEqual(['1']);
  });

  it('the round Anomaly Zone was built in follows the card', () => {
    const { act, player } = onTurn(ROLE.envoy);
    player('0').station = ['cantina'];
    player('1').station = ['anomalyZone'];
    player('1').anomalyRound = 1;
    act('0', 'gather', 'credits');
    expect(act('0', 'exchange', 0, '1', 0)).toBe(true);
    expect(player('0').anomalyRound).toBe(1);
    expect(player('1').anomalyRound).toBeNull();
  });

  it('a destroyed sector goes to the bottom of the deck', () => {
    const { G, act, player } = onTurn(ROLE.warmonger);
    player('1').station = ['cantina'];
    act('0', 'gather', 'credits');
    const size = G.deck.length;
    act('0', 'destroy', '1', 0);
    expect(G.deck).toHaveLength(size + 1);
    expect(G.deck.at(-1)).toBe('cantina');
  });
});

describe('Holo-Designer tokens on same-name sectors', () => {
  const twins = ['cantina', 'bioLab', 'cantina'] as const;

  it('marks one copy at a time', () => {
    expect(twins.map((_, i) => isMarked(twins, i, ['cantina']))).toEqual([true, false, false]);
    expect(destroyCost(twins, 0, ['cantina'])).toBe(1);
    expect(destroyCost(twins, 2, ['cantina'])).toBe(0);
  });

  it('a lost copy takes only its own token', () => {
    expect(marksWithout(twins, 2, ['cantina'])).toEqual(['cantina']);
    expect(marksWithout(twins, 0, ['cantina'])).toEqual([]);
    expect(marksWithout(twins, 2, ['cantina', 'cantina'])).toEqual(['cantina']);
  });

  it('upgrades both copies and scores both', () => {
    const { act, player } = onTurn(ROLE.holoDesigner);
    player('0').station = [...twins];
    expect(act('0', 'holoUpgrade', [0, 2])).toBe(true);
    const { marks } = player('0');
    const score = scoreStation({ station: twins, marks, hand: [], credits: 0, tucked: 0, hasChip: false, finishRank: null, goal: 7, anomalyWild: true });
    expect(score.upgrades).toBe(2);
  });
});
