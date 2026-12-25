import { describe, expect, it } from 'vitest';
import type { Role } from '../constants';
import { createGame, finish } from '../flow/flow';
import { resolveOutcome } from '../rules/outcomeLogic';
import { DEFAULT_SETUP } from '../setup/setupLogic';

/** `cards[i]` is player i's final card, `votes[i]` whom they vote for ('-' = no vote). */
const play = (cards: Role[], votes: string, echoRole: Role | null = null) => {
  const order = cards.map((_, i) => String(i));
  return resolveOutcome({
    order, echoRole,
    cards: Object.fromEntries(cards.map((c, i) => [String(i), c])),
    votes: Object.fromEntries([...votes].map((v, i) => [String(i), v] as const).filter(([, v]) => v !== '-')),
  });
};

describe('outcome', () => {
  it('a drowned Wrecker gives the village the win', () => {
    expect(play(['wrecker', 'islander', 'lamplighter'], '100')).toMatchObject({ drowned: ['0'], teams: ['village'], winners: ['1', '2'] });
  });

  it('one vote each drowns nobody, and the Wrecker gets away', () => {
    expect(play(['wrecker', 'islander', 'islander'], '120')).toMatchObject({ drowned: [], teams: ['wreckers'], winners: ['0'] });
  });

  it('nobody drowns and nobody is a Wrecker: the village wins', () => {
    expect(play(['drifter', 'islander', 'islander'], '120')).toMatchObject({ drowned: [], teams: ['village'], winners: ['0', '1', '2'] });
  });

  it('all tied players drown', () => {
    expect(play(['wrecker', 'islander', 'islander', 'islander'], '1010')).toMatchObject({ drowned: ['0', '1'], teams: ['village'] });
  });

  it('missing votes do not count: a single vote drowns nobody', () => {
    expect(play(['wrecker', 'islander', 'islander'], '-0-')).toMatchObject({ drowned: [], teams: ['wreckers'] });
  });

  it('the Smuggler wins with the Wreckers, even when drowned', () => {
    expect(play(['wrecker', 'smuggler', 'islander'], '121'.replace('2', '0'))).toMatchObject({ drowned: ['1'], teams: ['wreckers'], winners: ['0', '1'] });
  });

  it('without Wreckers: Smuggler wins if another drowns, village if the Smuggler drowns', () => {
    expect(play(['smuggler', 'islander', 'islander'], '101')).toMatchObject({ drowned: ['1'], teams: ['wreckers'], winners: ['0'] });
    expect(play(['smuggler', 'islander', 'islander'], '100')).toMatchObject({ drowned: ['0'], teams: ['village'], winners: ['1', '2'] });
  });

  it('without Wreckers or Smuggler, drowning someone means nobody wins', () => {
    expect(play(['lamplighter', 'islander', 'islander'], '100')).toMatchObject({ teams: [], winners: [] });
  });

  it('the Captain wins alone, or with the village when a Wrecker drowns too', () => {
    expect(play(['captain', 'wrecker', 'smuggler'], '100')).toMatchObject({ drowned: ['0'], teams: ['captain'], winners: ['0'] });
    expect(play(['captain', 'wrecker', 'islander', 'islander'], '1010')).toMatchObject({ drowned: ['0', '1'], teams: ['captain', 'village'], winners: ['0', '2', '3'] });
  });

  it('a surviving Captain loses even when the village wins', () => {
    expect(play(['wrecker', 'captain', 'islander'], '100').winners).toEqual(['2']);
  });

  it('the Harpooner drags their target down, and shots chain through an Echo', () => {
    expect(play(['harpooner', 'wrecker', 'islander'], '100')).toMatchObject({ voted: ['0'], drowned: ['0', '1'], teams: ['village'] });
    expect(play(['harpooner', 'echo', 'wrecker', 'islander'], '1200', 'harpooner')).toMatchObject({ drowned: ['0', '1', '2'], teams: ['village'] });
  });

  it('the Echo card counts as what it copied, or as an Islander when unused', () => {
    expect(play(['echo', 'islander', 'islander'], '100', 'wrecker')).toMatchObject({ teams: ['village'], winners: ['1', '2'] });
    expect(play(['echo', 'wrecker', 'islander'], '101').winners).toEqual(['0', '2']);
  });
});

describe('log', () => {
  it('names the Harpooner who fired, not another drowned player with the same target', () => {
    const cards: Role[] = ['islander', 'harpooner', 'wrecker', 'islander', 'islander', 'islander', 'islander', 'islander'];
    const G = createGame(cards.map((_, i) => String(i)), DEFAULT_SETUP, { Die: () => 1, Shuffle: (xs) => xs });
    G.cards = Object.fromEntries(cards.map((c, i) => [String(i), c]));
    finish(G, { 0: '2', 1: '2', 2: '0', 3: '0', 4: '0', 5: '1', 6: '1', 7: '1' });
    expect(G.log).toContainEqual({ kind: 'harpooned', player: '2', by: '1' });
  });
});
