export interface Contender {
  readonly id: string;
  readonly score: number;
  readonly shares: number;
  readonly cash: number;
}

const compare = (a: Contender, b: Contender): number => b.score - a.score || b.shares - a.shares || b.cash - a.cash;

export const pickWinners = (contenders: readonly Contender[]): string[] => {
  const [best] = [...contenders].sort(compare);
  return best ? contenders.filter((c) => compare(c, best) === 0).map((c) => c.id) : [];
};
