import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { HAND, MAX_CHAPTER, SUITS, WIN_POWER, type AmbId } from '../constants';
import { say } from '../rules/helpers';
import { scoreChapter } from '../rules/scoreLogic';
import type { ActionCard, EmbergateState } from '../types';

const TROPHY_POOL = { ship: 'ships', city: 'cities', port: 'ports', agent: 'agents' } as const;

const deckFor = (players: number): ActionCard[] => {
  const ranks = players === 4 ? [1, 2, 3, 4, 5, 6, 7] : [2, 3, 4, 5, 6];
  return SUITS.flatMap((suit) => ranks.map((rank) => ({ suit, rank })));
};

/** Starts a round: the holder of the Initiative leads, or the next player who still has cards. */
export const beginRound = (G: EmbergateState, from: string): boolean => {
  const order = Object.keys(G.p);
  const start = Math.max(0, order.indexOf(from));
  const leader = order.map((_, i) => order[(start + i) % order.length] ?? '').find((id) => (G.hands[id]?.length ?? 0) > 0);
  if (leader === undefined) return false;
  G.initiative = leader;
  G.actor = leader;
  G.phase = 'play';
  G.turn = null;
  G.round = { leader, leadSuit: null, leadRank: 0, queue: [], seized: null, best: null, played: [], extras: [], declared: false, unions: [] };
  return true;
};

export const startChapter = (G: EmbergateState, random: RandomAPI): void => {
  const ids = Object.keys(G.p);
  const deck = random.Shuffle(deckFor(ids.length));
  G.markers = [];
  G.hands = Object.fromEntries(ids.map((id) => [id, deck.splice(0, HAND)]));
  G.discard = deck;
  G.peek = {};
  G.passes = 0;
  G.mulligan = ids.length === 2;
  say(G, 'chapter', null, { n: G.chapter });
    beginRound(G, G.initiative);
};

const returnCaptives = (G: EmbergateState): void => {
  for (const p of Object.values(G.p)) {
    for (const owner of p.captives) { const o = G.p[owner]; if (o) o.agents += 1; }
    p.captives = [];
  }
};

const returnTrophies = (G: EmbergateState): void => {
  for (const p of Object.values(G.p)) {
    for (const t of p.trophies) {
      const o = G.p[t.from];
      if (o) o[TROPHY_POOL[t.kind]] += 1;
    }
    p.trophies = [];
  }
};

/** Trophies go home only if Warlord scored, Captives only if Tyrant scored. */
const returnPieces = (G: EmbergateState, scored: readonly AmbId[]): void => {
  if (scored.includes('jailer')) returnCaptives(G);
  if (scored.includes('conqueror')) returnTrophies(G);
};

export const endChapter = (G: EmbergateState, random: RandomAPI): void => {
  returnPieces(G, scoreChapter(G).map((x) => x.amb));
  const ids = Object.keys(G.p);
  const goal = WIN_POWER[ids.length as 2 | 3 | 4];
  G.round = null;
  G.turn = null;
  if (G.chapter >= MAX_CHAPTER || ids.some((id) => (G.p[id]?.power ?? 0) >= goal)) {
    G.phase = 'over';
    return;
  }
  G.chapter += 1;
  startChapter(G, random);
};
