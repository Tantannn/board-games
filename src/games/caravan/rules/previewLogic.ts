import { canTakeWithBroker, isSetback, SEASONS, type TileId } from '../constants';
import { projectedLines, sumLines } from '../scoring/scoringLogic';
import { discardTiles, planSetback } from '../setbacks/setbackLogic';
import type { CaravanView } from '../types';

type Basis = Pick<CaravanView, 'tableau' | 'score' | 'season' | 'market' | 'center'>;

export interface ChoicePreview {
  /** "If the Season ended now" total before and after the choice. */
  readonly before: number;
  readonly after: number;
  readonly tilesGained: number;
  /** Change of the end-game Seal total (a won bid swaps your Seal for the Center one). */
  readonly sealDelta: number;
  /** A Setback that needs a discard choice comes with the lot; its loss is not counted. */
  readonly setbackPending: boolean;
}

const projectedTotal = (basis: Basis, me: string, mine: readonly TileId[]): number => {
  const tableaus = { ...basis.tableau, [me]: mine };
  const lines = projectedLines(tableaus, basis.season >= SEASONS)[me] ?? [];
  return Math.max(0, (basis.score[me] ?? 0) + sumLines(lines));
};

const outcome = (
  basis: Basis, me: string, next: readonly TileId[], extra: Partial<ChoicePreview> = {},
): ChoicePreview => ({
  before: projectedTotal(basis, me, basis.tableau[me] ?? []),
  after: projectedTotal(basis, me, next),
  tilesGained: 0, sealDelta: 0, setbackPending: false,
  ...extra,
});

/** Winning the auction with `seal`: the whole Market Row joins the tableau, Setbacks hit it. */
export const previewBid = (basis: Basis, me: string, seal: number): ChoicePreview => {
  const next = [...(basis.tableau[me] ?? []), ...basis.market.filter((t) => !isSetback(t))];
  let pending = false;
  for (const sb of basis.market.filter(isSetback)) {
    const plan = planSetback(sb, next);
    if (plan.kind === 'choose') { pending = true; continue; }
    discardTiles(next, plan.discard);
  }
  return outcome(basis, me, next, {
    tilesGained: basis.market.filter((t) => !isSetback(t)).length,
    sealDelta: basis.center - seal,
    setbackPending: pending,
  });
};

/** Spending Brokers on the market tiles at `indexes`. */
export const previewBroker = (basis: Basis, me: string, indexes: readonly number[]): ChoicePreview | null => {
  const taken = indexes.map((i) => basis.market[i]).filter((t): t is TileId => t !== undefined);
  const mine = [...(basis.tableau[me] ?? [])];
  const brokers = mine.filter((t) => t === 'broker').length;
  if (taken.length === 0 || taken.length > brokers || !taken.every(canTakeWithBroker)) return null;
  discardTiles(mine, taken.map(() => 'broker' as const));
  return outcome(basis, me, [...mine, ...taken], { tilesGained: taken.length });
};

/** Discarding the chosen tiles to a Setback. */
export const previewDiscard = (basis: Basis, me: string, picked: readonly TileId[]): ChoicePreview => {
  const mine = [...(basis.tableau[me] ?? [])];
  discardTiles(mine, picked);
  return outcome(basis, me, mine);
};
