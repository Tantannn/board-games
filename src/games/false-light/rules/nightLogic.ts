import { WAKE_ORDER, type Role, type WakeRole } from '../constants';
import type { LightState, NightAction, Note, Power } from '../types';

const POWERS: Partial<Record<Role, Power>> = {
  lamplighter: 'look', beachcomber: 'steal', fogcaller: 'fog', drifter: 'drift',
};

export const nightSteps = (deck: readonly Role[]): WakeRole[] => WAKE_ORDER.filter((r) => deck.includes(r));

/** The role a player acts as at night: the dealt card, or what the Echo copied. */
export const nightRole = (G: LightState, id: string): Role | undefined =>
  (G.dealt[id] === 'echo' ? G.echoRole ?? 'echo' : G.dealt[id]);

const withRole = (G: LightState, role: Role): string[] => G.order.filter((id) => nightRole(G, id) === role);

/** The choice `id` may make right now, or null when they have none (or already made it). */
export const powerOf = (G: LightState, id: string): Power | null => {
  const s = G.stage;
  if (s.kind !== 'night' || s.done.includes(id)) return null;
  const step = s.steps[s.step];
  if (step === 'echo') {
    if (G.dealt[id] !== 'echo') return null;
    // A copied night power is used at once, before anyone else wakes.
    return G.echoRole === null ? 'copy' : POWERS[G.echoRole] ?? null;
  }
  if (step === 'wrecker') {
    const pack = withRole(G, 'wrecker');
    return pack.length === 1 && pack[0] === id ? 'lonePeek' : null;
  }
  return step !== undefined && G.dealt[id] === step ? POWERS[step] ?? null : null;
};

const note = (G: LightState, id: string, n: Note): void => { (G.notes[id] ??= []).push(n); };

/** Things a role learns just by waking up. */
export const wakeUp = (G: LightState, step: WakeRole): void => {
  const others = (ids: readonly string[], id: string): string[] => ids.filter((x) => x !== id);
  const awake = withRole(G, step);
  for (const id of awake) {
    if (step === 'wrecker') note(G, id, { kind: 'pack', players: others(awake, id) });
    if (step === 'smuggler') note(G, id, { kind: 'wreckers', players: withRole(G, 'wrecker') });
    if (step === 'bellringer') note(G, id, { kind: 'ringers', players: others(awake, id) });
    if (step === 'watchkeeper') note(G, id, { kind: 'ownCard', role: G.cards[id] as Role });
  }
};

const swapCards = (G: LightState, a: string, b: string): void => {
  const card = G.cards[a] as Role;
  G.cards[a] = G.cards[b] as Role;
  G.cards[b] = card;
};

const isOther = (G: LightState, me: string, id: string): boolean => id !== me && G.order.includes(id);

/** Does `action` for `me`. Returns false, changing nothing, when the action is not allowed now. */
export const applyAction = (G: LightState, me: string, action: NightAction): boolean => {
  const s = G.stage;
  const power = powerOf(G, me);
  if (s.kind !== 'night' || power === null) return false;

  switch (action.kind) {
    case 'copy': {
      if (power !== 'copy' || !isOther(G, me, action.player)) return false;
      const role = G.cards[action.player] as Role;
      G.echoRole = role;
      note(G, me, { kind: 'copied', player: action.player, role });
      return true; // not done yet: a copied power may follow
    }
    case 'lookPlayer':
      if (power !== 'look' || !isOther(G, me, action.player)) return false;
      note(G, me, { kind: 'sawPlayer', player: action.player, role: G.cards[action.player] as Role });
      break;
    case 'lookTide': {
      const wanted = power === 'look' ? 2 : 1;
      if ((power !== 'look' && power !== 'lonePeek') || action.slots.length !== wanted) return false;
      if (new Set(action.slots).size !== wanted || action.slots.some((i) => G.tide[i] === undefined)) return false;
      for (const slot of action.slots) note(G, me, { kind: 'sawTide', slot, role: G.tide[slot] as Role });
      break;
    }
    case 'steal':
      if (power !== 'steal' || !isOther(G, me, action.player)) return false;
      swapCards(G, me, action.player);
      note(G, me, { kind: 'stole', player: action.player, role: G.cards[me] as Role });
      break;
    case 'fog':
      if (power !== 'fog' || action.a === action.b || !isOther(G, me, action.a) || !isOther(G, me, action.b)) return false;
      swapCards(G, action.a, action.b);
      note(G, me, { kind: 'swapped', a: action.a, b: action.b });
      break;
    case 'drift': {
      const taken = G.tide[action.slot];
      if (power !== 'drift' || taken === undefined) return false;
      G.tide[action.slot] = G.cards[me] as Role;
      G.cards[me] = taken;
      note(G, me, { kind: 'drifted', slot: action.slot });
      break;
    }
  }
  s.done.push(me);
  return true;
};
