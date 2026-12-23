import { ATTRITION_VALUE, CREDITS_PER_PRESTIGE, SET_BONUS, SYMBOLS } from '../constants';
import type { CardDef, MegaState, ResearchSymbol, ScoreSheet, Tallied } from '../types';
import { builtStages, cityCards, neighborsOf, type PublicTable } from './cardLogic';

type Tally = Extract<CardDef['effect'], { kind: 'tally' }>;

const countOne = (table: PublicTable, player: string, what: Tallied): number => {
  if (what === 'stage') return table.stages[player] ?? 0;
  if (what === 'attrition') return table.attrition[player] ?? 0;
  return cityCards(table, player).filter((c) => c.color === what).length;
};

const WHO = {
  self: ({ player }) => [player],
  neighbors: ({ left, right }) => [left, right],
  around: ({ left, player, right }) => [left, player, right],
} as const satisfies Record<Tally['scope'], (ids: { left: string; player: string; right: string }) => string[]>;

/** Cards matching a tally effect in its scope, e.g. Brown cards in both neighbors' sectors. */
export const tallyCount = (table: PublicTable, player: string, effect: Tally): number => {
  const { left, right } = neighborsOf(table.seats, player);
  const who = WHO[effect.scope]({ left, player, right });
  return who.reduce((n, id) => n + effect.count.reduce((m, what) => m + countOne(table, id, what), 0), 0);
};

const researchScore = (symbols: Record<ResearchSymbol, number>, wilds: number): number => {
  let best = 0;
  const walk = (left: number, counts: number[]): void => {
    if (left === 0) {
      const sets = Math.min(...counts);
      best = Math.max(best, counts.reduce((s, n) => s + n * n, 0) + sets * SET_BONUS);
      return;
    }
    counts.forEach((_, i) => walk(left - 1, counts.map((n, j) => (i === j ? n + 1 : n))));
  };
  walk(wilds, SYMBOLS.map((s) => symbols[s]));
  return best;
};

interface PartScores { syndicate: number; research: number }

/** Syndicate + research points, with an optional extra Syndicate card (the copy from a Citadel stage). */
const syndicateAndResearch = (table: PublicTable, player: string, extra: CardDef | null): PartScores => {
  const cards = [...cityCards(table, player), ...(extra ? [extra] : [])];
  const symbols: Record<ResearchSymbol, number> = { astrophysics: 0, cybernetics: 0, xenobiology: 0 };
  let wilds = builtStages(table, player).filter(({ effect }) => effect.wild === 'research').length;
  let syndicate = 0;
  cards.forEach(({ effect, color }) => {
    if (effect.kind === 'research') {
      if (effect.symbol === 'wild') wilds += 1;
      else symbols[effect.symbol] += 1;
    }
    if (effect.kind === 'tally' && color === 'purple') syndicate += tallyCount(table, player, effect) * effect.prestige;
  });
  return { syndicate, research: researchScore(symbols, wilds) };
};

export const scoreOf = (table: PublicTable, credits: number, player: string): ScoreSheet => {
  const cards = cityCards(table, player);
  const conflict = (table.victory[player] ?? []).reduce((a, b) => a + b, 0) - (table.attrition[player] ?? 0) * ATTRITION_VALUE;
  const stages = builtStages(table, player).reduce((n, { effect }) => n + (effect.prestige ?? 0), 0);
  const civic = cards.reduce((n, c) => n + (c.color === 'blue' && c.effect.kind === 'prestige' ? c.effect.n : 0), 0);
  const logistics = cards.reduce((n, c) =>
    n + (c.color === 'yellow' && c.effect.kind === 'tally' ? tallyCount(table, player, c.effect) * c.effect.prestige : 0), 0);

  const { left, right } = neighborsOf(table.seats, player);
  const copies: (CardDef | null)[] = builtStages(table, player).some(({ effect }) => effect.copyPurple === true)
    ? [null, ...[left, right].flatMap((id) => cityCards(table, id).filter((c) => c.color === 'purple'))]
    : [null];
  const options = copies.map((extra) => syndicateAndResearch(table, player, extra));
  const best = options.reduce((a, b) => (b.syndicate + b.research > a.syndicate + a.research ? b : a));

  const treasury = Math.floor(credits / CREDITS_PER_PRESTIGE);
  const total = conflict + treasury + stages + civic + logistics + best.syndicate + best.research;
  return { conflict, treasury, stages, civic, logistics, syndicate: best.syndicate, research: best.research, total, credits };
};

export const scoreAll = (G: PublicTable): Record<string, ScoreSheet> =>
  Object.fromEntries(G.seats.map((id) => [id, scoreOf(G, G.credits[id] ?? 0, id)]));

/** Highest Prestige wins; ties go to the most Credits; still tied = shared. */
export const pickWinners = (scores: Record<string, ScoreSheet>): string[] => {
  const entries = Object.entries(scores);
  const top = Math.max(...entries.map(([, s]) => s.total));
  const tied = entries.filter(([, s]) => s.total === top);
  const richest = Math.max(...tied.map(([, s]) => s.credits));
  return tied.filter(([, s]) => s.credits === richest).map(([id]) => id);
};
