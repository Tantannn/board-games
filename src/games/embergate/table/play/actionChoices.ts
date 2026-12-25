import { PRELUDE, SUIT_ACTIONS, type ActionKind, type Res, RES } from '../../constants';
import { canSpend, loyalTo } from '../../rules/helpers';
import { hasPerk } from '../../rules/perks';
import { bldsAt, controller, rivalsAt } from '../../rules/mapLogic';
import { SYSTEMS } from '../../rules/mapData';
import type { EmbergateView } from '../../types';

export interface Option { readonly value: string; readonly sys: string; readonly idx: number; readonly what: string }

const buildings = (G: EmbergateView): { sys: string; idx: number; b: ReturnType<typeof bldsAt>[number] }[] =>
  Object.keys(G.blds).flatMap((sys) => bldsAt(G, sys).map((b, idx) => ({ sys, idx, b })));

export const taxable = (G: EmbergateView, me: string): Option[] =>
  buildings(G)
    .filter(({ sys, idx, b }) => b.kind === 'city' && !G.turn?.taxed.includes(`${sys}:${idx}`) && (b.owner === me ? !(hasPerk(G, me, 'callow') && controller(G, sys) !== me) : controller(G, sys) === me))
    .map(({ sys, idx, b }) => ({ value: `${sys}:${idx}`, sys, idx, what: b.owner }));

export const ownBuildings = (G: EmbergateView, me: string, onlyDamaged: boolean): Option[] =>
  buildings(G).filter(({ b }) => b.owner === me && (!onlyDamaged || b.dmg))
    .map(({ sys, idx, b }) => ({ value: `${sys}:${idx}`, sys, idx, what: b.kind }));

export const controlledCities = (G: EmbergateView, me: string): Option[] =>
  buildings(G).filter(({ sys, b }) => b.kind === 'city' && controller(G, sys) === me)
    .map(({ sys, idx, b }) => ({ value: `${sys}:${idx}`, sys, idx, what: b.owner }));

export const damagedShips = (G: EmbergateView, me: string): string[] =>
  Object.keys(G.fleet).filter((sys) => (G.fleet[sys]?.[me]?.dmg ?? 0) > 0);

export const rivalBuildings = (G: EmbergateView, me: string): Option[] =>
  buildings(G).filter(({ b }) => b.owner !== me).map(({ sys, idx, b }) => ({ value: `${sys}:${idx}`, sys, idx, what: b.owner }));

export const defendersAt = (G: EmbergateView, sys: string | undefined, me: string): string[] =>
  sys === undefined ? [] : rivalsAt(G, sys, me);

export const liveClusters = (G: EmbergateView): number[] => [0, 1, 2, 3, 4, 5].filter((k) => SYSTEMS.some((s) => s.cluster === k && s.kind === 'planet' && !G.oop.includes(k)));

/** Tokens that can be spent as a Weapon now; none when Battle is already payable by pips. */
export const armOptions = (G: EmbergateView, me: string): Res[] => {
  const turn = G.turn;
  const p = G.p[me];
  if (!turn || !p || turn.pipped || turn.weapon || !canSpend(G, me, 'arms') || (SUIT_ACTIONS[turn.suit] as readonly ActionKind[]).includes('battle')) return [];
  return RES.filter((r) => p.res[r] > 0 && (r === 'arms' || loyalTo(G, me, 'arms')));
};

export interface PayOption { readonly value: string; readonly as: Res | null; readonly with: Res | null }

/** Ways to pay for one action: a pip, or a token (any token when a loyal guild covers the resource). */
export const payOptions = (G: EmbergateView, me: string, kind: ActionKind): PayOption[] => {
  const turn = G.turn;
  const p = G.p[me];
  if (!turn || !p) return [];
  const lead = G.round?.leadSuit ?? null;
  const out: PayOption[] = [];
  if (turn.pips > 0 && ((SUIT_ACTIONS[turn.suit] as readonly ActionKind[]).includes(kind) || (kind === 'battle' && turn.weapon))) out.push({ value: 'pip', as: null, with: null });
  for (const as of RES) {
    const buys = PRELUDE[as] as readonly ActionKind[] | 'copy';
    const ok = buys === 'copy' ? lead !== null && (SUIT_ACTIONS[lead] as readonly ActionKind[]).includes(kind) : buys.includes(kind);
    if (!ok || turn.pipped || !canSpend(G, me, as)) continue;
    for (const from of RES) {
      if (p.res[from] > 0 && (from === as || loyalTo(G, me, as))) out.push({ value: `${as}:${from}`, as, with: from });
    }
  }
  return out;
};
