import { describe, expect, it } from 'vitest';
import { ROLE, type RoleId } from '../constants';
import { toView } from '../view';
import { makeTable, pay } from './harness';

const DECK: readonly RoleId[] = [
  ROLE.neuralHijacker, ROLE.hacker, ROLE.dataBroker, ROLE.commander, ROLE.aegisTech, ROLE.voidTrader, ROLE.chiefEngineer, ROLE.warmonger,
];
const TIMED = { timer: { mode: 'advance' } };

// 0 hijacks; 1 holds the target; 2 comes last.
const hijackOf = (role: RoleId, setupData?: unknown) => {
  const table = makeTable(4, { roles: DECK, setupData });
  table.deal({ 0: [ROLE.neuralHijacker], 1: [role], 2: [ROLE.warmonger] });
  table.act('0', 'gather', 'credits');
  expect(table.act('0', 'hijack', role)).toBe(true);
  return table;
};
const timeUp = (table: ReturnType<typeof makeTable>) => {
  table.G.timer = { ...table.G.timer, mode: 'advance' };
  table.G.phaseEndsAt = 1;
  expect(table.act('3', 'timeUp')).toBe(true);
};

describe('Neural Hijacker', () => {
  it('must gather first and may not have built', () => {
    const { act, deal, turn } = makeTable(4, { roles: DECK });
    deal({ 0: [ROLE.neuralHijacker], 1: [ROLE.voidTrader] });
    expect(act('0', 'hijack', ROLE.voidTrader)).toBe(false);
    act('0', 'gather', 'credits');
    turn().turn.built = 1;
    expect(act('0', 'hijack', ROLE.voidTrader)).toBe(false);
  });

  it('pauses its turn; the holder only gathers, then the hijacker plays the role', () => {
    const { act, player, hand, turn } = hijackOf(ROLE.voidTrader);
    expect(turn()).toMatchObject({ call: ROLE.voidTrader, actor: '1', turn: { gatherOnly: true } });
    hand('1', ['cantina']);
    for (const [move, ...args] of [['collectIncome'], ['build', 0, pay], ['endTurn']] as const) {
      expect(act('1', move, ...args)).toBe(false);
    }
    const [holder, thief] = [player('1').credits, player('0').credits];
    expect(act('1', 'gather', 'credits')).toBe(true);
    expect(player('1').credits).toBe(holder + 2); // no Void Trader bonus
    expect(turn()).toMatchObject({ call: ROLE.voidTrader, actor: '0', turn: { gathered: true, gatherOnly: false } });
    expect(player('0').credits).toBe(thief + 1);
    expect(act('0', 'gather', 'credits')).toBe(false); // one gather per round
    hand('0', ['cantina']);
    expect(act('0', 'build', 0, pay)).toBe(true);
    expect(act('0', 'endTurn')).toBe(true);
    expect(turn().actor).toBe('2');
  });

  it('waits for the holder to keep a scanned card', () => {
    const { act, turn } = hijackOf(ROLE.voidTrader);
    act('1', 'gather', 'cards');
    expect(turn().actor).toBe('1');
    act('1', 'keepCard', 0);
    expect(turn().actor).toBe('0');
  });

  it('gets the build limit and extra cards of the Chief Engineer', () => {
    const { G, act, turn } = hijackOf(ROLE.chiefEngineer);
    const before = G.hands['0']?.length ?? 0;
    act('1', 'gather', 'credits');
    expect(turn().turn.buildLimit).toBe(3);
    expect(G.hands['0']).toHaveLength(before + 2);
  });

  it('leaves the Command Chip to the holder', () => {
    expect(hijackOf(ROLE.commander).G.chip).toBe('1');
  });

  it('carries over sector effects already used this round', () => {
    const { act, player, hand, deal, turn } = makeTable(4, { roles: DECK });
    player('0').station = ['matterConverter'];
    deal({ 0: [ROLE.neuralHijacker], 1: [ROLE.voidTrader] });
    hand('0', ['cantina', 'cantina']);
    act('0', 'gather', 'credits');
    act('0', 'matterConvert', 0);
    act('0', 'hijack', ROLE.voidTrader);
    act('1', 'gather', 'credits');
    expect(turn().actor).toBe('0');
    expect(act('0', 'matterConvert', 0)).toBe(false);
  });

  it('is shielded by a hijacked Aegis Tech, and the holder is not', () => {
    const { act, player } = hijackOf(ROLE.aegisTech);
    player('0').station = ['cantina'];
    player('1').station = ['cantina'];
    act('1', 'gather', 'credits');
    act('0', 'endTurn');
    act('2', 'gather', 'credits');
    expect(act('2', 'destroy', '0', 0)).toBe(false);
    expect(act('2', 'destroy', '1', 0)).toBe(true);
  });

  it('plays a normal turn when it holds the target itself', () => {
    const { act, deal, turn } = makeTable(2, { roles: DECK });
    deal({ 0: [ROLE.neuralHijacker, ROLE.voidTrader], 1: [ROLE.warmonger] });
    act('0', 'gather', 'credits');
    act('0', 'hijack', ROLE.voidTrader);
    expect(turn()).toMatchObject({ actor: '0', turn: { gathered: false, gatherOnly: false } });
  });

  it('never resumes when nobody holds the target', () => {
    const { act, deal, turn } = makeTable(4, { roles: DECK });
    deal({ 0: [ROLE.neuralHijacker], 2: [ROLE.warmonger] });
    act('0', 'gather', 'credits');
    act('0', 'hijack', ROLE.voidTrader);
    expect(turn()).toMatchObject({ call: ROLE.warmonger, actor: '2' });
  });

  it('time up: the holder gathers and the hijacker still gets the turn', () => {
    const table = hijackOf(ROLE.voidTrader, TIMED);
    const { credits } = table.player('1');
    timeUp(table);
    expect(table.player('1').credits).toBe(credits + 2);
    expect(table.turn().actor).toBe('0');
    timeUp(table);
    expect(table.turn().actor).toBe('2');
  });

  it('the hijacker quits: before the call the holder plays normally, during the gather the game moves on', () => {
    const early = makeTable(4, { roles: DECK });
    early.deal({ 0: [ROLE.neuralHijacker], 1: [ROLE.voidTrader], 3: [ROLE.dataBroker], 2: [ROLE.warmonger] });
    early.act('0', 'gather', 'credits');
    early.act('0', 'hijack', ROLE.voidTrader);
    early.act('0', 'quit');
    early.act('3', 'gather', 'credits');
    early.act('3', 'endTurn');
    expect(early.turn()).toMatchObject({ actor: '1', turn: { gatherOnly: false } });

    const late = hijackOf(ROLE.voidTrader);
    late.act('0', 'quit');
    late.act('1', 'gather', 'credits');
    expect(late.turn().actor).toBe('2');
  });

  it('the holder quits while gathering: the hijacker takes over', () => {
    const { act, turn } = hijackOf(ROLE.voidTrader);
    act('1', 'quit');
    expect(turn()).toMatchObject({ call: ROLE.voidTrader, actor: '0' });
  });

  it('keeps the target secret from the others until it is called', () => {
    const { G, act, deal } = makeTable(4, { roles: DECK });
    deal({ 0: [ROLE.neuralHijacker], 1: [ROLE.voidTrader], 3: [ROLE.dataBroker] });
    act('0', 'gather', 'credits');
    act('0', 'hijack', ROLE.voidTrader);
    expect(toView(G, '0').myHijack).toBe(ROLE.voidTrader);
    expect(toView(G, '1').myHijack).toBeNull();
    expect(toView(G, '1')).not.toHaveProperty('hijack');
  });
});
