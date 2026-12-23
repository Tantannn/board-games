import { CARGO_IDS, MORTGAGE_REDEEM, SHARE_COPIES, type CargoId } from '../constants';
import type { CloudportView } from '../types';
import { fortune, shareValue } from './moneyLogic';

export interface Standing {
  readonly id: string;
  /** Share value at current prices (estimated for hidden shares) minus 15 per mortgaged share. */
  readonly assets: number;
  readonly mortgages: number;
  /** Cash is secret for other players until the game ends. */
  readonly cash: number | null;
  /** Cash + assets, "if the game ended now"; null while the cash is secret. */
  readonly netWorth: number | null;
  /** True when hidden shares were valued by average. */
  readonly estimated: boolean;
}

/** Average price of the shares nobody has shown yet (not in the bank, not mine, not mortgaged). */
export const unseenAverage = (G: CloudportView, me: string): number => {
  const seen: Record<CargoId, number> = { brass: 0, amber: 0, silk: 0, aether: 0 };
  for (const s of G.myShares) seen[s.cargo] += 1;
  for (const [id, list] of Object.entries(G.mortgaged)) if (id !== me) for (const c of list) seen[c] += 1;
  let count = 0;
  let worth = 0;
  for (const c of CARGO_IDS) {
    const left = Math.max(0, SHARE_COPIES - G.bank[c] - seen[c]);
    count += left;
    worth += left * shareValue(G.track, c);
  }
  return count === 0 ? 0 : worth / count;
};

/** Ranked from public view data only. */
export const standingsOf = (G: CloudportView, me: string): Standing[] => {
  const average = unseenAverage(G, me);
  const list = Object.keys(G.cash).map((id): Standing => {
    const exact = G.allShares?.[id];
    const cash = G.cash[id] ?? null;
    if (exact && cash !== null) {
      const total = fortune(cash, exact, G.track);
      return { id, assets: total - cash, mortgages: exact.filter((s) => s.mortgaged).length, cash, netWorth: total, estimated: false };
    }
    const mine = id === me ? G.myShares : null;
    const mortgagedShares = mine ? mine.filter((s) => s.mortgaged).map((s) => s.cargo) : (G.mortgaged[id] ?? []);
    const open = mine ? mine.filter((s) => !s.mortgaged).map((s) => s.cargo) : null;
    const openValue = open
      ? open.reduce((sum, c) => sum + shareValue(G.track, c), 0)
      : Math.round((G.hiddenShares[id] ?? 0) * average);
    const debtless = mortgagedShares.reduce((sum, c) => sum + shareValue(G.track, c), 0);
    const assets = openValue + debtless - mortgagedShares.length * MORTGAGE_REDEEM;
    return {
      id, assets, mortgages: mortgagedShares.length, cash,
      netWorth: cash === null ? null : cash + assets, estimated: open === null,
    };
  });
  // Net worth only when every player's is known; otherwise rank all on assets so rows stay comparable.
  const allKnown = list.every((s) => s.netWorth !== null);
  const score = (s: Standing): number => (allKnown ? (s.netWorth ?? s.assets) : s.assets);
  return list.sort((a, b) => score(b) - score(a) || b.assets - a.assets);
};
