import { canTakeWithBroker, MARKET_MAX, SEASONS, type SetbackId, type TileId } from '../constants';
import { scoreFinal, scoreSeason, sumLines } from '../scoring/scoringLogic';
import { discardTiles, planSetback } from '../setbacks/setbackLogic';
import type { CaravanState, ScoreLine, Seals } from '../types';

export const sealsOf = (G: CaravanState, id: string): Seals => {
  const s = G.seals[id];
  if (!s) throw new Error(`no seals for ${id}`);
  return s;
};
export const tableauOf = (G: CaravanState, id: string): TileId[] => {
  const t = G.tableau[id];
  if (!t) throw new Error(`no tableau for ${id}`);
  return t;
};

export const hasFaceup = (G: CaravanState, id: string): boolean => sealsOf(G, id).up.length > 0;

const allSeals = (G: CaravanState, id: string): number[] => [...sealsOf(G, id).up, ...sealsOf(G, id).down];

/** Draw, Broker or Ring the Bell. Ringing needs only a faceup Seal, so this holds for any eligible player. */
export const hasLegalAction = (G: CaravanState, id: string): boolean =>
  (G.bag.length > 0 && G.market.length < MARKET_MAX)
  || (tableauOf(G, id).includes('broker') && G.market.some(canTakeWithBroker))
  || hasFaceup(G, id);

/** Players with a faceup Seal, clockwise starting after `from`. */
export const eligibleAfter = (G: CaravanState, order: readonly string[], from: string): string[] => {
  const start = order.indexOf(from);
  const rotated = [...order.slice(start + 1), ...order.slice(0, start + 1)];
  return rotated.filter((id) => hasFaceup(G, id));
};

export const beginSeason = (G: CaravanState, order: readonly string[]): void => {
  const first = order.reduce((best, id) => (Math.max(...allSeals(G, id)) > Math.max(...allSeals(G, best)) ? id : best));
  G.stage = { kind: 'turn', actor: first };
  G.log.push({ kind: 'seasonStart', season: G.season, first });
};

/** Passes the turn clockwise after `from`, or ends the Season when no Seal is faceup. */
export const endAction = (G: CaravanState, order: readonly string[], from: string): void => {
  const next = eligibleAfter(G, order, from)[0];
  if (next === undefined) return endSeason(G, order);
  // Safety guard (rule: no legal action ends the Season).
  if (!hasLegalAction(G, next)) {
    G.log.push({ kind: 'stuck' });
    return endSeason(G, order);
  }
  G.stage = { kind: 'turn', actor: next };
};

const applyLines = (G: CaravanState, lines: Record<string, ScoreLine[]>): void => {
  for (const [id, l] of Object.entries(lines)) {
    const before = G.score[id] ?? 0;
    const after = Math.max(0, before + sumLines(l));
    if (after !== before + sumLines(l)) l.push({ key: 'floor', points: after - (before + sumLines(l)) });
    G.score[id] = after;
  }
};

export const endSeason = (G: CaravanState, order: readonly string[]): void => {
  const { lines, kept } = scoreSeason(G.tableau);
  const last = G.season >= SEASONS;
  if (last) {
    const totals = Object.fromEntries(order.map((id) => [id, allSeals(G, id).reduce((s, v) => s + v, 0)]));
    const extra = scoreFinal(G.tableau, totals);
    for (const id of order) lines[id] = [...(lines[id] ?? []), ...(extra[id] ?? [])];
  }
  applyLines(G, lines);
  G.tableau = kept;
  G.reports.push({ season: G.season, lines, scores: { ...G.score } });
  G.log.push({ kind: 'seasonEnd', season: G.season });
  G.market = [];
  if (last) {
    G.stage = { kind: 'over' };
    return;
  }
  // Bells and leftover Market Row tiles leave the game; the bag is never refilled.
  G.bells = 0;
  for (const id of order) {
    const s = sealsOf(G, id);
    s.up = [...s.up, ...s.down].sort((a, b) => a - b);
    s.down = [];
  }
  G.season += 1;
  beginSeason(G, order);
};

/**
 * Resolves queued Setbacks for `actor`. Stops at one that needs a choice;
 * otherwise finishes the action by passing the turn on from `from`.
 */
export const resolveSetbacks = (
  G: CaravanState, order: readonly string[], actor: string, queue: readonly SetbackId[], from: string,
): void => {
  const rest = [...queue];
  const tableau = tableauOf(G, actor);
  for (;;) {
    const next = rest[0];
    if (next === undefined) break;
    const plan = planSetback(next, tableau);
    if (plan.kind === 'choose') {
      G.stage = { kind: 'setback', actor, queue: rest, from };
      return;
    }
    discardTiles(tableau, plan.discard);
    G.log.push({ kind: 'setback', player: actor, tile: next, lost: plan.discard.length });
    rest.shift();
  }
  endAction(G, order, from);
};
