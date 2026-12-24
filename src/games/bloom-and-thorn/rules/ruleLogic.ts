import type { BloomState, BloomView, Gardener, PublicGardener } from '../types';

type Order = Pick<BloomState, 'order'>;
type Mats = Record<string, Pick<Gardener, 'out' | 'passed'> & { stack: readonly unknown[] }>;

export const gardenerOf = (G: BloomState, id: string): Gardener => {
  const g = G.gardeners[id];
  if (!g) throw new Error(`unknown gardener ${id}`);
  return g;
};

export const activeIds = (G: Order & { gardeners: Record<string, { out: boolean }> }): string[] =>
  G.order.filter((id) => G.gardeners[id]?.out === false);

/** Discs a gardener still owns (hand + mat). */
export const lives = (g: Gardener): number => g.hand.length + g.stack.length;

export const totalOnMats = (G: { order: readonly string[]; gardeners: Record<string, { stack: readonly unknown[] }> }): number =>
  G.order.reduce((sum, id) => sum + (G.gardeners[id]?.stack.length ?? 0), 0);

/** Next active gardener clockwise after `from`, skipping `skip` (e.g. those who passed). */
export const nextActive = (
  G: Order & { gardeners: Mats },
  from: string,
  skipPassed: boolean,
): string => {
  const n = G.order.length;
  const start = G.order.indexOf(from);
  for (let step = 1; step <= n; step += 1) {
    const id = G.order[(start + step) % n] as string;
    const g = G.gardeners[id];
    if (g && !g.out && !(skipPassed && g.passed)) return id;
  }
  return from;
};

/** Index of the topmost face-down disc, or -1 when the stack is fully flipped. */
export const topDownIndex = (g: Pick<PublicGardener, 'stack'>): number => {
  for (let i = g.stack.length - 1; i >= 0; i -= 1) if (g.stack[i]?.up === false) return i;
  return -1;
};

type Mat = readonly { readonly kind: string | null; readonly up: boolean }[];

export const bloomsUp = (G: { gardeners: Record<string, { stack: Mat }> }): number =>
  Object.values(G.gardeners).reduce((n, g) => n + g.stack.filter((d) => d.up && d.kind === 'bloom').length, 0);

/** Challenger must clear their own stack first; afterwards any opponent's top disc. */
export const canFlip = (G: BloomView | BloomState, challenger: string, owner: string): boolean => {
  const mine = G.gardeners[challenger];
  const target = G.gardeners[owner];
  if (!mine || !target || target.out) return false;
  if (topDownIndex(mine) >= 0) return owner === challenger;
  return topDownIndex(target) >= 0;
};
