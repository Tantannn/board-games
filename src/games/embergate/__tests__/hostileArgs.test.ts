import { describe, expect, it } from 'vitest';
import { ABILITIES, ACTIONS, ambitionsOf, GUILD_IDS, RES } from '../constants';
import { beginRound } from '../flow/chapter';
import { startTurn } from '../flow/turn';
import { actMoves } from '../moves/actMoves';
import { playMoves } from '../moves/playMoves';
import { addShips } from '../rules/mapLogic';
import { blankGame, callMove, PLANET, player, setTokens } from './helpers';

const BAD: readonly unknown[] = ['constructor', '__proto__', 'toString', '', null, undefined, NaN, -1, 1.5, 99, [], {}, ['constructor'], { sys: 'constructor' }];
const KEYS = ['sys', 'idx', 'target', 'defender', 'res', 'guild', 'give', 'gain', 'from', 'to', 'card', 'mine', 'theirs', 'n', 'dice', 'loot', 'choice', 'ransack', 'targets', 'moveFrom', 'inf'];

const ready = () => {
  const G = blankGame();
  beginRound(G, '0');
  if (G.round) G.round.leadSuit = 'warfare';
  // Without Sworn Guardians on the other side, so steals reach the target lookup.
  player(G, '0').guilds = [...GUILD_IDS];
  setTokens(G, player(G, '0'), { alloy: 1, arms: 1 });
  addShips(G, PLANET, '0', 2, false);
  addShips(G, PLANET, '1', 1, false);
  startTurn(G, '0', 'copy', 'warfare', 9);
  return G;
};
/** Everything malformed, then one bad id inside an otherwise valid request. */
const paramsFor = (bad: unknown): Record<string, unknown>[] => [
  Object.fromEntries(KEYS.map((k) => [k, bad])),
  { target: bad, res: 'alloy', mine: [], card: 0, sys: PLANET, idx: 0, defender: '1', dice: { skirmish: 1, assault: 0, raid: 0 }, ransack: 0, choice: bad },
];

/** A thrown error inside a move kills the server process, so every bad argument must be refused instead. */
describe('malformed move arguments never throw', () => {
  it.each(BAD.map((bad) => [bad === undefined ? 'undefined' : JSON.stringify(bad), bad]))('%s', (_, bad) => {
    for (const p of paramsFor(bad)) {
      for (const id of Object.keys(ABILITIES)) expect(() => callMove(actMoves.ability, ready(), '0', id, p), id).not.toThrow();
      for (const kind of ACTIONS) {
        expect(() => callMove(actMoves.act, ready(), '0', kind, p), kind).not.toThrow();
        for (const as of RES) expect(() => callMove(actMoves.act, ready(), '0', kind, p, { as, with: bad }), kind).not.toThrow();
      }
    }
    expect(() => callMove(actMoves.arm, ready(), '0', bad)).not.toThrow();
    expect(() => callMove(actMoves.spare, ready(), '0', bad)).not.toThrow();
    const G = blankGame();
    beginRound(G, '0');
    player(G, '0').guilds = ['BC17'];
    const [declare] = ambitionsOf(G.hands['0']?.[0]?.rank ?? 0);
    expect(declare).toBeDefined();
    expect(() => callMove(playMoves.playCard, G, '0', 0, 'lead', { declare, peek: bad, gain: bad, give: bad, influence: bad })).not.toThrow();
  });
});
