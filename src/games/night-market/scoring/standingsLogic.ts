import type { NightMarketView } from '../types';
import { nightlyIncome } from './scoringLogic';

type Neighbours = readonly (readonly number[])[];

export interface Standing {
  readonly id: string;
  /** null = secret stash (other players, until the game ends). */
  readonly coins: number | null;
  readonly income: number;
  readonly built: number;
  readonly plots: number;
  /** Coins plus tonight's income; null while the coins are secret. */
  readonly projected: number | null;
}

/** Ranked cards from public data only: highest income first, or highest projected coins once all are revealed. */
export const standingsOf = (G: Pick<NightMarketView, 'players' | 'stalls'>, neighbours: Neighbours, over: boolean): Standing[] => {
  const income = nightlyIncome(G.stalls, neighbours);
  const rows = Object.entries(G.players).map(([id, p]): Standing => {
    const mine = G.stalls.filter((s) => s.owner === id);
    const gain = over ? 0 : (income[id] ?? 0);
    return {
      id,
      coins: p.coins,
      income: income[id] ?? 0,
      built: mine.filter((s) => s.vendor !== null).length,
      plots: mine.length,
      projected: p.coins === null ? null : p.coins + gain,
    };
  });
  const allKnown = rows.every((r) => r.projected !== null);
  const key = (r: Standing): number => (allKnown ? (r.projected ?? 0) : r.income);
  return rows.sort((a, b) => key(b) - key(a) || b.built - a.built || b.plots - a.plots);
};
