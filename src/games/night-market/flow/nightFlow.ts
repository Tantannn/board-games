import { NIGHTS, scheduleFor } from '../constants';
import { MARKET } from '../market/marketLayout';
import { nightlyIncome } from '../scoring/scoringLogic';
import { phaseDeadline } from '../timer/timerLogic';
import type { NightMarketState } from '../types';

export interface Rng { Shuffle: <T>(deck: T[]) => T[] }

// Seated players who have not quit.
export const activeIds = (G: NightMarketState, ids: readonly string[]): string[] => ids.filter((id) => !G.left.includes(id));

/** Active players clockwise, starting with the Lead Merchant. */
export const fromLead = (G: NightMarketState, ids: readonly string[]): string[] => {
  const all = [...ids];
  const start = Math.max(0, all.indexOf(G.lead));
  return activeIds(G, [...all.slice(start), ...all.slice(0, start)]);
};

/** Deeds a player keeps tonight: the schedule's number, or fewer if the deck ran short. */
export const keepFor = (G: NightMarketState, numPlayers: number, id: string): number =>
  Math.min(scheduleFor(numPlayers, G.night).keep, G.dealt[id]?.length ?? 0);

export const allClaimed = (G: NightMarketState, ids: readonly string[]): boolean =>
  activeIds(G, ids).every((id) => G.claimed.includes(id));

export const allDone = (G: NightMarketState, ids: readonly string[]): boolean =>
  activeIds(G, ids).every((id) => G.ready.includes(id));

/** Phase 1: the Lead Merchant deals deeds clockwise. Everyone then picks which to keep, in secret. */
export const startNight = (G: NightMarketState, ids: readonly string[], nowMs: number): void => {
  const { deal } = scheduleFor(ids.length, G.night);
  G.stage = 'claim';
  G.dealt = {};
  G.picks = {};
  G.claimed = [];
  G.facedown = {};
  G.ready = [];
  G.offers = [];
  G.deals = [];
  G.lastDraw = {};
  for (const id of fromLead(G, ids)) G.dealt[id] = G.plotDeck.splice(0, deal);
  const { tiles } = scheduleFor(ids.length, G.night);
  G.log.push({ kind: 'dealt', night: G.night, stalls: deal, vendors: tiles, lead: G.lead });
  G.phaseEndsAt = phaseDeadline(G.timer, 'claim', nowMs);
};

/** Deeds not chosen go back into the deck, which is reshuffled. */
const returnDeeds = (G: NightMarketState, random: Rng, deeds: readonly number[]): void => {
  G.plotDeck = random.Shuffle([...G.plotDeck, ...deeds]);
};

/** A player who quits mid-claim hands their dealt deeds back. */
export const dropFromClaim = (G: NightMarketState, random: Rng, id: string): void => {
  returnDeeds(G, random, G.dealt[id] ?? []);
  delete G.dealt[id];
  delete G.picks[id];
};

/** Players who did not choose in time keep the first deeds they were dealt. */
export const autoPick = (G: NightMarketState, ids: readonly string[]): void => {
  for (const id of activeIds(G, ids)) {
    if (G.claimed.includes(id)) continue;
    G.picks[id] = (G.dealt[id] ?? []).slice(0, keepFor(G, ids.length, id));
    G.claimed.push(id);
  }
};

/** Phases 1-2: everyone reveals their deeds at once, then draws tiles. */
export const resolveClaims = (G: NightMarketState, random: Rng, ids: readonly string[], nowMs: number): void => {
  const order = fromLead(G, ids);
  const returned: number[] = [];
  for (const id of order) {
    const kept = [...(G.picks[id] ?? [])].sort((a, b) => a - b);
    for (const i of kept) {
      const s = G.stalls[i];
      if (s) s.owner = id;
    }
    returned.push(...(G.dealt[id] ?? []).filter((d) => !kept.includes(d)));
    G.lastDraw[id] = { stalls: kept, vendors: [] };
  }
  returnDeeds(G, random, returned);
  G.dealt = {};
  G.picks = {};
  G.claimed = [];
  G.log.push({ kind: 'claimed', night: G.night });
  startDrawing(G, ids, nowMs);
};

/** Phase 2: tiles are drawn one player at a time, facedown, then all flipped together. */
export const startDrawing = (G: NightMarketState, ids: readonly string[], nowMs: number): void => {
  G.stage = 'draw';
  G.facedown = {};
  G.drawOrder = fromLead(G, ids);
  G.drawing = 0;
  G.phaseEndsAt = phaseDeadline(G.timer, 'draw', nowMs);
  if (G.drawOrder.length === 0) revealDraw(G, nowMs);
};

/** Everyone has drawn: flip all tiles faceup at once and open trading. */
const revealDraw = (G: NightMarketState, nowMs: number): void => {
  for (const [id, tiles] of Object.entries(G.facedown)) {
    G.players[id]?.vendors.push(...tiles);
    const draw = G.lastDraw[id];
    if (draw) draw.vendors = tiles;
  }
  G.facedown = {};
  G.drawOrder = [];
  G.drawing = 0;
  G.stage = 'trade';
  G.phaseEndsAt = phaseDeadline(G.timer, 'trade', nowMs);
};

/** The current drawer takes their tiles facedown; the last drawer triggers the reveal. */
export const drawFor = (G: NightMarketState, numPlayers: number, nowMs: number): void => {
  const id = G.drawOrder[G.drawing];
  if (id !== undefined) G.facedown[id] = G.vendorBag.splice(0, scheduleFor(numPlayers, G.night).tiles);
  skipDrawer(G, nowMs);
};

/** Move to the next drawer who is still in the game, or reveal after the last. */
export const skipDrawer = (G: NightMarketState, nowMs: number): void => {
  G.drawing += 1;
  while (G.drawing < G.drawOrder.length && G.left.includes(G.drawOrder[G.drawing] ?? '')) G.drawing += 1;
  if (G.drawing < G.drawOrder.length) {
    G.phaseEndsAt = phaseDeadline(G.timer, 'draw', nowMs);
    return;
  }
  revealDraw(G, nowMs);
};

/** Time ran out: everyone still waiting draws in order, then the tiles flip. */
export const drawAll = (G: NightMarketState, numPlayers: number, nowMs: number): void => {
  while (G.stage === 'draw') drawFor(G, numPlayers, nowMs);
};

/** Phase 4 starts: the Lead Merchant builds first, then clockwise. */
export const startPlacing = (G: NightMarketState, ids: readonly string[], nowMs: number): void => {
  G.ready = [];
  G.offers = [];
  G.deals = [];
  G.stage = 'place';
  G.placeOrder = fromLead(G, ids);
  G.placing = 0;
  G.phaseEndsAt = phaseDeadline(G.timer, 'place', nowMs);
};

const passLead = (G: NightMarketState, ids: readonly string[]): void => {
  const order = fromLead(G, ids);
  G.lead = order[1] ?? order[0] ?? G.lead;
};

/** Phases 5-6: pay the chains, then move to the next night (or end the game after Night 6). */
export const payEarnings = (G: NightMarketState, ids: readonly string[], nowMs: number): void => {
  const income = nightlyIncome(G.stalls, MARKET.neighbours);
  for (const id of ids) {
    const p = G.players[id];
    if (p) p.coins += income[id] ?? 0;
  }
  G.log.push({ kind: 'income', night: G.night, amounts: Object.fromEntries(ids.map((id) => [id, income[id] ?? 0])) });
  G.night++;
  G.placeOrder = [];
  G.placing = 0;
  if (G.night > NIGHTS) {
    G.phaseEndsAt = null;
    return;
  }
  passLead(G, ids);
  startNight(G, ids, nowMs);
};

/** The current builder is done (or skipped): next builder, or earnings after the last one. */
export const nextPlacer = (G: NightMarketState, ids: readonly string[], nowMs: number): void => {
  G.placing += 1;
  while (G.placing < G.placeOrder.length && G.left.includes(G.placeOrder[G.placing] ?? '')) G.placing += 1;
  if (G.placing < G.placeOrder.length) {
    G.phaseEndsAt = phaseDeadline(G.timer, 'place', nowMs);
    return;
  }
  payEarnings(G, ids, nowMs);
};
