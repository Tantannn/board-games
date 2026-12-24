import { ACTIONS, FORCED_USURP_AT, type ActionId, type Role } from '../constants';

/** The part of the table both the server state and a player's view share. */
export interface Table {
  readonly order: readonly string[];
  readonly nobles: Readonly<Record<string, { readonly coins: number; readonly cards: readonly { readonly revealed: boolean }[] }>>;
}
interface Counted { readonly cards: readonly { readonly revealed: boolean }[] }


export const nobleOf = <N>(G: { readonly nobles: Readonly<Record<string, N>> }, id: string): N => {
  const n = G.nobles[id];
  if (!n) throw new Error(`no noble ${id}`);
  return n;
};

export const aliveCount = (n: Counted): number => n.cards.filter((c) => !c.revealed).length;
export const isAlive = (G: Table, id: string): boolean => aliveCount(nobleOf(G, id)) > 0;
export const aliveIds = (G: Table): string[] => G.order.filter((id) => isAlive(G, id));

/** Living players clockwise after `from`, excluding `from`. */
export const othersAlive = (G: Table, from: string): string[] => aliveIds(G).filter((id) => id !== from);

export const nextAlive = (G: Table, from: string): string => {
  const i = G.order.indexOf(from);
  for (let step = 1; step <= G.order.length; step += 1) {
    const id = G.order[(i + step) % G.order.length] as string;
    if (isAlive(G, id)) return id;
  }
  return from;
};

export const legalDeclare = (G: Table, actor: string, action: ActionId, target: string | null): boolean => {
  const def = ACTIONS[action];
  const me = nobleOf(G, actor);
  if (me.coins >= FORCED_USURP_AT && action !== 'usurp') return false;
  if (me.coins < def.cost) return false;
  if (!def.needsTarget) return target === null;
  return target !== null && target !== actor && G.nobles[target] !== undefined && isAlive(G, target);
};

/** Who may answer the block window for this action. */
export const blockers = (G: Table, actor: string, action: ActionId, target: string | null): string[] => {
  const def = ACTIONS[action];
  if (def.blockedBy.length === 0) return [];
  if (def.blockScope === 'anyone') return othersAlive(G, actor);
  return target !== null && isAlive(G, target) ? [target] : [];
};

export const canBlockWith = (action: ActionId, role: Role): boolean =>
  (ACTIONS[action].blockedBy as readonly Role[]).includes(role);

/** Which of `actions` the player could declare right now (drives UI hints). */
export const declarable = (G: Table, actor: string): ActionId[] =>
  (Object.keys(ACTIONS) as ActionId[]).filter((a) => {
    const def = ACTIONS[a];
    return def.needsTarget
      ? othersAlive(G, actor).some((t) => legalDeclare(G, actor, a, t))
      : legalDeclare(G, actor, a, null);
  });
