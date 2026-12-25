import { describe, expect, it } from 'vitest';
import { ROLE } from '../constants';
import { hintFor } from '../table/hintLogic';
import { toView } from '../view';
import { makeTable } from './harness';

const hintOf = (table: ReturnType<typeof makeTable>, id: string) => hintFor(toView(table.G, id), id);

describe('starhold next step', () => {
  it('drafting: only the picker acts', () => {
    const table = makeTable(4);
    if (table.G.stage.kind !== 'draft') throw new Error('expected a draft');
    const picker = table.G.stage.steps[table.G.stage.step]?.player ?? '';
    expect(hintOf(table, picker)).toMatchObject({ kind: 'do', steps: ['role', 'roleOk'] });
    expect(hintOf(table, picker === '0' ? '1' : '0')).toEqual({ kind: 'wait' });
  });

  it('a turn goes: gather, then build or ability, then end', () => {
    const table = makeTable(4);
    table.deal({ 0: [ROLE.eliminator], 1: [ROLE.hacker], 2: [ROLE.dataBroker], 3: [ROLE.warmonger] });
    expect(hintOf(table, '0')).toMatchObject({ steps: ['gather'] });

    const { turn } = table.turn();
    turn.gathered = true;
    table.hand('0', ['cantina']);
    table.player('0').credits = 9;
    expect(hintOf(table, '0')).toMatchObject({ steps: [['hand', 'ability', 'endTurn'], 'build'] });

    turn.used.push('ability');
    table.player('0').credits = 0;
    expect(hintOf(table, '0')).toMatchObject({ steps: [['endTurn'], 'build'], text: expect.stringContaining('You are done') });
  });

  it('tribute comes before everything else', () => {
    const table = makeTable(4);
    table.G.tribute = { payer: '2', to: '0' };
    expect(hintOf(table, '2')).toMatchObject({ steps: ['tribute'] });
  });
});
