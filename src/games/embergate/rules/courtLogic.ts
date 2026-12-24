import { AMBS, COURT_SIZE, MAX_MARKERS, VOX_IDS, isGuild, type Res } from '../constants';
import type { ActCtx } from './actions';
import { declareAmbition } from './declareLogic';
import { isRecord, isRes, provokeUnrest, say } from './helpers';
import { SYSTEMS, SYS_BY_ID } from './mapData';
import { addShips, bldsAt, controller, isLive, rivalsAt } from './mapLogic';
import { hasPerk } from './perks';
import type { Bld, EmbergateState } from '../types';

export const courtSize = (n: number): number => COURT_SIZE[n as 2 | 3 | 4];

export const refillCourt = (G: EmbergateState, idx: number): void => {
  const next = G.court.deck.shift();
  G.court.row[idx] = next === undefined ? null : { card: next, agents: [] };
};

const rivalHolders = (G: EmbergateState, pid: string, guild: string): string | null =>
  Object.keys(G.p).find((o) => o !== pid && G.p[o]?.guilds.includes(guild)) ?? null;

const uprising = (G: EmbergateState, pid: string, cluster: number): void => {
  const p = G.p[pid];
  for (const s of SYSTEMS.filter((x) => x.cluster === cluster && isLive(G, x.id))) {
    if (!p || p.ships <= 0) return;
    p.ships -= 1;
    addShips(G, s.id, pid, 1, rivalsAt(G, s.id, pid).length > 0);
  }
};

/** Outrage Spreads: every player, the reader included, provokes Outrage of the chosen type. */
const spreadUnrest = (G: EmbergateState, res: Res): void => {
  for (const o of Object.keys(G.p)) provokeUnrest(G, o, res);
};

/** Song of Freedom: a city in a system you control goes back to its owner's supply; no trophy, no unrest. */
const freeCity = (G: EmbergateState, sys: string, b: Bld): void => {
  G.blds[sys] = bldsAt(G, sys).filter((x) => x !== b);
  const owner = G.p[b.owner];
  if (owner) owner.cities += 1;
};

/** Checks a Vox choice; null when it is not valid. Side effects only in `apply`. */
const NONE = 'none';

const voxApply = (G: EmbergateState, pid: string, card: string, choice: unknown, apply: boolean): boolean => {
  const p = G.p[pid];
  if (!p) return false;
  switch (card) {
    case 'BC26': {
      if (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice > 5) return false;
      if (apply) uprising(G, pid, choice);
      return true;
    }
    case 'BC27': {
      if (choice === NONE) return true;
      if (typeof choice !== 'string' || !AMBS.some((a) => a === choice)) return false;
      if (apply && G.markers.length < MAX_MARKERS) declareAmbition(G, pid, choice);
      return true;
    }
    case 'BC28':
      if (choice === NONE) return true;
      if (!isRes(choice)) return false;
      if (apply) spreadUnrest(G, choice);
      return true;
    case 'BC29': {
      if (choice === NONE) return true;
      if (!isRecord(choice) || typeof choice.sys !== 'string' || typeof choice.idx !== 'number') return false;
      const b = bldsAt(G, choice.sys)[choice.idx];
      if (!b || b.kind !== 'city' || controller(G, choice.sys) !== pid) return false;
      if (apply) {
        freeCity(G, choice.sys, b);
        const r = G.round;
        if (choice.seize === true && r && r.seized === null && G.initiative !== pid) r.seized = pid;
      }
      return true;
    }
    case 'BC30': {
      if (choice === NONE) return true;
      if (typeof choice !== 'string') return false;
      const from = rivalHolders(G, pid, choice);
      if (from === null) return false;
      if (apply) {
        const victim = G.p[from];
        if (victim) victim.guilds = victim.guilds.filter((g) => g !== choice);
        p.guilds.push(choice);
      }
      return true;
    }
    case 'BC31': {
      // Draw from the bottom of the action discard pile.
      const [drawn] = apply ? G.discard.splice(0, 1) : [];
      if (drawn) G.hands[pid]?.push(drawn);
      return true;
    }
    default:
      return false;
  }
};

export const secureCard = (c: ActCtx, idx: number, choice: unknown): boolean => {
  const { G, pid } = c;
  const slot = G.court.row[idx];
  const p = G.p[pid];
  if (!slot || !p) return false;
  const count = (id: string): number => slot.agents.filter((a) => a === id).length;
  const mine = count(pid);
  const rivalBest = Math.max(0, ...Object.keys(G.p).filter((o) => o !== pid).map(count));
  if (mine === 0 || mine <= rivalBest) return false;
  const vox = VOX_IDS.includes(slot.card);
  if (isGuild(slot.card) && mine < 2 && hasPerk(G, pid, 'paranoid')) return false;
  if (vox && !voxApply(G, pid, slot.card, choice, false)) return false;
  for (const a of slot.agents) {
    if (a === pid) p.agents += 1;
    else p.captives.push(a);
  }
  const taken = slot.card;
  if (taken === 'BC30') {
    const back = G.court.discard.filter(isGuild);
    G.court.discard = G.court.discard.filter((id) => !isGuild(id));
    G.court.deck = c.random.Shuffle([...G.court.deck, ...back]);
  }
  refillCourt(G, idx);
  say(G, 'secure', pid, { card: taken });
  if (vox) {
    voxApply(G, pid, taken, choice, true);
    if (taken === 'BC29') G.court.deck = c.random.Shuffle([...G.court.deck, taken]);
    else G.court.discard.push(taken);
    return true;
  }
  if (isGuild(taken)) {
    p.guilds.push(taken);
  }
  return true;
};
