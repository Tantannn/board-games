import { SCRAP_CREDITS } from '../constants';
import type { Action } from '../types';
import { cardOf, nextStage, type PublicTable } from './cardLogic';
import { quoteFor } from './quoteLogic';
import { scoreOf, tallyCount } from './scoreLogic';

export interface Preview {
  /** Change in your total Prestige now (Sector Dominance is only settled when an Epoch ends). */
  readonly prestige: number;
  /** Change in your Credits: costs and neighbor payments out, Scrap and card payouts in. */
  readonly credits: number;
}

/** What one choice would do to you, or null if it is not allowed. Neighbors' scores are ignored. */
export const previewChoice = (table: PublicTable, me: string, card: string, action: Action, plan: number): Preview | null => {
  const quote = quoteFor(table, me, card, action);
  if (!quote.ok) return null;
  const [payLeft, payRight] = quote.plans[Math.min(plan, quote.plans.length - 1)] ?? [0, 0];
  const before = table.credits[me] ?? 0;
  let credits = before - quote.fee - payLeft - payRight;
  const city = { ...table.city };
  const stages = { ...table.stages };

  if (action === 'scrap') {
    credits += SCRAP_CREDITS;
  } else if (action === 'stage') {
    credits += nextStage(table, me)?.effect.credits ?? 0;
    stages[me] = (stages[me] ?? 0) + 1;
  } else {
    city[me] = [...(city[me] ?? []), card];
    const { effect } = cardOf(card);
    if (effect.kind === 'credits') credits += effect.n;
    if (effect.kind === 'tally') credits += tallyCount({ ...table, city, stages }, me, effect) * effect.credits;
  }

  const after = scoreOf({ ...table, city, stages }, credits, me).total;
  return { prestige: after - scoreOf(table, before, me).total, credits: credits - before };
};
