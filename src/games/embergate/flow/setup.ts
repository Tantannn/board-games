import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import {
  GUILD_IDS, LEADER_IDS, LORE_IDS, LEADERS, RES, RES_SUPPLY, START_SHIPS, SUPPLY, VOX_IDS,
} from '../constants';
import { refillCourt, courtSize } from '../rules/courtLogic';
import { gainToken } from '../rules/helpers';
import { SYSTEMS, SYS_BY_ID } from '../rules/mapData';
import { addShips, coveredRes } from '../rules/mapLogic';
import type { EmbergateState, PlayerState } from '../types';
import { startChapter } from './chapter';

const emptyPlayer = (leader: PlayerState['leader'], lore: PlayerState['lore']): PlayerState => ({
  power: 0, ships: SUPPLY.ships, cities: SUPPLY.cities, ports: SUPPLY.ports, agents: SUPPLY.agents,
  res: { alloy: 0, ember: 0, arms: 0, relic: 0, mind: 0 }, slots: Array.from({ length: 7 }, () => null), spare: [], unrest: [], captives: [], trophies: [], guilds: [], leader, lore,
});

export const createGame = (seats: readonly string[], random: RandomAPI): EmbergateState => {
  const k = random.Die(6) - 1;
  const oop = seats.length === 4 ? [k] : [k, (k + 3) % 6];
  const leaders = random.Shuffle([...LEADER_IDS]);
  const lores = random.Shuffle([...LORE_IDS]);
  const G: EmbergateState = {
    chapter: 1, phase: 'play', actor: seats[0] ?? '0', oop, initiative: seats[random.Die(seats.length) - 1] ?? '0',
    p: {}, fleet: {}, blds: {}, hands: {}, discard: [],
    court: { deck: random.Shuffle([...GUILD_IDS, ...VOX_IDS]), row: [], discard: [] },
    markers: [], supply: Object.fromEntries(RES.map((r) => [r, RES_SUPPLY])) as EmbergateState['supply'],
    round: null, turn: null, peek: {}, passes: 0, mulligan: false, log: [],
  };
  // 2 players: the covered planets' tokens lie on the ambition boxes, not in the supply.
  if (seats.length === 2) for (const res of coveredRes(oop)) G.supply[res] -= 1;
  const planets = random.Shuffle(SYSTEMS.filter((s) => s.kind === 'planet' && !oop.includes(s.cluster)).map((s) => s.id));
  seats.forEach((id, i) => {
    const p = emptyPlayer(leaders[i] ?? 'patriarch', lores[i] ?? 'summon');
    G.p[id] = p;
    const [a, b, ...cs] = planets.splice(0, 2 + (seats.length === 2 ? 2 : 1));
    if (a === undefined || b === undefined || cs.length === 0) return;
    G.blds[a] = [{ owner: id, kind: 'city', dmg: false }];
    G.blds[b] = [{ owner: id, kind: 'port', dmg: false }];
    p.cities -= 1;
    p.ports -= 1;
    const start: [string, number][] = [[a, START_SHIPS.a], [b, START_SHIPS.b], ...cs.map((c): [string, number] => [c, START_SHIPS.c])];
    for (const [sys, n] of start) { addShips(G, sys, id, n, false); p.ships -= n; }
    for (const sys of [a, b]) { const res = SYS_BY_ID[sys]?.res; if (res) gainToken(G, id, res); }
    // Mystic's Cryptic: agents start on the Material and Fuel Outrage slots.
    if ((LEADERS[p.leader] as readonly string[]).includes('cryptic')) { p.unrest.push('alloy', 'ember'); p.agents -= 2; }
  });
  G.court.row = Array.from({ length: courtSize(seats.length) }, () => null);
  G.court.row.forEach((_, i) => refillCourt(G, i));
  startChapter(G, random);
  return G;
};
