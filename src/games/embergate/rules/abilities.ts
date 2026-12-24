import { ABILITIES, SUIT_ACTIONS, UNION_SUIT, type AbilityId, type ActionKind, type Res } from '../constants';
import { HANDLERS, int, str, type ActCtx } from './actions';
import { resolveBattle, weaponIcons } from './battleLogic';
import { discardGuild, gainToken, isRecord, isRes, moveToken, openSlots, say, spendToken } from './helpers';
import { SYS_BY_ID } from './mapData';
import { addShips, adjacent, bldsAt, controller, isLive, liveSystems, rivalsAt, stackOf, tokensOf } from './mapLogic';
import { hasPerk } from './perks';
import { stealGuild, stealRes } from './theft';

type Ability = (c: ActCtx, params: Record<string, unknown>) => boolean;

const rival = (c: ActCtx, raw: unknown): string | null => {
  const id = str(raw);
  return id !== null && id !== c.pid && c.G.p[id] ? id : null;
};

/** Mining Interest / Shipping Interest: discard to gain the resource up to your empty slots, stealing once the supply is empty. */
const harvest = (card: string, res: Res): Ability => (c, { target }) => {
  const { G, pid } = c;
  const p = G.p[pid];
  if (!p) return false;
  discardGuild(G, pid, card);
  const victim = rival(c, target);
  for (let room = openSlots(G, pid).length - tokensOf(p); room > 0; room -= 1) {
    if (G.supply[res] > 0) { if (!gainToken(G, pid, res)) break; } else if (victim === null || !stealRes(G, pid, victim, res)) break;
  }
  return true;
};

/** Cartels: discard to steal 1 of their resource. */
const skim = (card: string, res: Res): Ability => (c, { target }) => {
  const victim = rival(c, target);
  if (victim === null || !stealRes(c.G, c.pid, victim, res)) return false;
  discardGuild(c.G, c.pid, card);
  return true;
};

/** Unions: set beside a face-up played card of their suit; its holder draws that card back at round end. */
const union = (card: keyof typeof UNION_SUIT): Ability => ({ G, pid }, { idx }) => {
  const r = G.round;
  if (!r) return false;
  const free = (i: number): boolean => {
    const x = r.played[i];
    return !!x && x.faceUp && x.card.suit === UNION_SUIT[card] && !r.unions.some((u) => u.played === i);
  };
  const at = int(idx) ?? r.played.findIndex((_, i) => free(i));
  if (at < 0 || !free(at) || !discardGuild(G, pid, card)) return false;
  r.unions.push({ holder: pid, played: at, card });
  return true;
};

const gatekeepers: Ability = ({ G, pid }) => {
  const p = G.p[pid];
  if (!p || p.ships <= 0 || !discardGuild(G, pid, 'BC08')) return false;
  for (const s of liveSystems(G).filter((x) => x.kind === 'gate')) {
    if (p.ships <= 0) break;
    p.ships -= 1;
    addShips(G, s.id, pid, 1, rivalsAt(G, s.id, pid).length > 0);
  }
  return true;
};

/** Prison Wardens, Skirmishers, Court Enforcers, Loyal Marines: discard to place 3 ships in a system you control. */
const drop3 = (card: string): Ability => ({ G, pid }, { sys }) => {
  const p = G.p[pid];
  if (!p || typeof sys !== 'string' || !isLive(G, sys) || controller(G, sys) !== pid || p.ships <= 0 || !discardGuild(G, pid, card)) return false;
  const n = Math.min(3, p.ships);
  p.ships -= n;
  addShips(G, sys, pid, n, rivalsAt(G, sys, pid).length > 0);
  return true;
};

/** Lattice Spies: before any other action, discard to seize the Initiative. */
const spies: Ability = ({ G, pid }) => {
  const r = G.round;
  if (!r || r.seized !== null || G.initiative === pid || (G.turn?.acts ?? 1) > 0 || !discardGuild(G, pid, 'BC16')) return false;
  r.seized = pid;
  return true;
};

/** Farseers: discard it and any cards from your hand, then draw that many (and one for Farseers) from the bottom of the action discard. */
const farseers: Ability = ({ G, pid }, { mine }) => {
  const hand = G.hands[pid];
  const picks = Array.isArray(mine) ? [...new Set(mine as unknown[])] : [];
  if (!hand || !picks.every((i): i is number => typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < hand.length)) return false;
  if (!discardGuild(G, pid, 'BC17')) return false;
  for (const i of [...picks].sort((a, b) => b - a)) {
    const [card] = hand.splice(i, 1);
    if (card) G.discard.push(card);
  }
  hand.push(...G.discard.splice(0, picks.length + 1));
  return true;
};

/** Farseers' declare bonus: swap 1 card with the Rival hand you were shown. */
const farswap: Ability = ({ G, pid }, { mine, theirs }) => {
  const look = G.peek[pid];
  const own = G.hands[pid];
  const other = look ? G.hands[look.target] : undefined;
  const a = int(mine);
  const b = int(theirs);
  if (!look || !own || !other || a === null || b === null || !own[a] || !other[b]) return false;
  [own[a], other[b]] = [other[b] as never, own[a] as never];
  G.peek[pid] = undefined;
  return true;
};

const tongues: Ability = (c, { target, guild, res }) => {
  const victim = rival(c, target);
  if (victim === null) return false;
  const ok = typeof guild === 'string' ? stealGuild(c.G, c.pid, victim, guild) : isRes(res) && stealRes(c.G, c.pid, victim, res);
  return ok && discardGuild(c.G, c.pid, 'BC20');
};

/** Elder Broker's Prelude. */
const brokerGift: Ability = ({ G, pid }) => {
  if (!discardGuild(G, pid, 'BC23')) return false;
  for (const r of ['alloy', 'ember', 'arms'] as const) gainToken(G, pid, r);
  return true;
};

const fence: Ability = ({ G, pid }, { from }) => isRes(from) && spendToken(G, pid, from) && gainToken(G, pid, 'relic');

const manufacture = (res: Res): Ability => ({ G, pid }) => gainToken(G, pid, res);

/** Pressgang: return Captives to their owners, gaining a chosen resource for each. */
const pressgang: Ability = ({ G, pid }, { gain }) => {
  const p = G.p[pid];
  if (!p || !Array.isArray(gain) || gain.length < 1 || gain.length > p.captives.length || !gain.every(isRes)) return false;
  for (const res of gain as Res[]) {
    const owner = p.captives.shift();
    const o = owner === undefined ? undefined : G.p[owner];
    if (o) o.agents += 1;
    gainToken(G, pid, res);
  }
  return true;
};

const execute: Ability = ({ G, pid }, { n }) => {
  const p = G.p[pid];
  const k = int(n, 1);
  if (!p || k === null || k > p.captives.length) return false;
  for (const from of p.captives.splice(0, k)) p.trophies.push({ from, kind: 'agent' });
  return true;
};

const abduct: Ability = ({ G, pid }, { card }) => {
  const i = int(card);
  const slot = i === null ? undefined : G.court.row[i];
  const p = G.p[pid];
  if (!slot || !p) return false;
  const foes = slot.agents.filter((a) => a !== pid);
  if (foes.length === 0 || foes.length >= weaponIcons(G, pid)) return false;
  slot.agents = slot.agents.filter((a) => a === pid);
  p.captives.push(...foes);
  return true;
};

/** Trade: swap 1 resource with a Rival whose city you control. */
const trade: Ability = ({ G, pid }, { sys, idx, give }) => {
  const s = str(sys);
  const i = int(idx);
  const b = s === null || i === null ? undefined : bldsAt(G, s)[i];
  const take = s === null ? null : SYS_BY_ID[s]?.res ?? null;
  const turn = G.turn;
  const them = b ? G.p[b.owner] : undefined;
  if (!s || !turn || !b || b.kind !== 'city' || b.owner === pid || !them || take === null || !isRes(give)) return false;
  const key = `${s}:${i}`;
  if (turn.taxed.includes(key) || controller(G, s) !== pid || them.res[give] > 0) return false;
  if (!moveToken(G, b.owner, pid, take) || !moveToken(G, pid, b.owner, give)) return false;
  turn.taxed.push(key);
  return true;
};

const summon: Ability = ({ G, pid }, { sys }) => {
  const p = G.p[pid];
  if (!p || typeof sys !== 'string' || p.ships <= 0 || !isLive(G, sys) || controller(G, sys) !== pid || !bldsAt(G, sys).some((b) => b.kind === 'city')) return false;
  p.ships -= 1;
  addShips(G, sys, pid, 1, rivalsAt(G, sys, pid).length > 0 && !hasPerk(G, pid, 'harbors'));
  return true;
};

const rifles: Ability = ({ G, pid, random }, { from, to, defender }) => {
  if (typeof from !== 'string' || typeof to !== 'string' || typeof defender !== 'string' || !adjacent(G, from, to)) return false;
  const fresh = stackOf(G, from, pid).fresh;
  if (fresh < 1 || !rivalsAt(G, to, pid).includes(defender)) return false;
  resolveBattle(G, random, pid, { sys: to, defender, counts: { skirmish: Math.min(6, fresh), assault: 0, raid: 0 }, ransack: null });
  return true;
};

/** Living Structures, Nurture: tax a Loyal city. */
const nurture: Ability = (c, params) => {
  const s = str(params.sys);
  const i = int(params.idx);
  const b = s === null || i === null ? undefined : bldsAt(c.G, s)[i];
  return !!b && b.owner === c.pid && HANDLERS.tax(c, params);
};

/** Living Structures, Prune: swap a Loyal starport for a Loyal city or back. */
const prune: Ability = ({ G, pid }, { sys, idx }) => {
  const b = typeof sys === 'string' && typeof idx === 'number' ? bldsAt(G, sys)[idx] : undefined;
  const p = G.p[pid];
  if (!b || !p || b.owner !== pid) return false;
  const to = b.kind === 'city' ? 'port' : 'city';
  const key = to === 'city' ? 'cities' : 'ports';
  const back = b.kind === 'city' ? 'cities' : 'ports';
  if (p[key] <= 0) return false;
  p[key] -= 1;
  p[back] += 1;
  b.kind = to;
  return true;
};

const TABLE: Readonly<Record<AbilityId, Ability>> = {
  BC02: harvest('BC02', 'alloy'), BC09: harvest('BC09', 'ember'), BC03: skim('BC03', 'alloy'), BC06: skim('BC06', 'ember'),
  BC04: union('BC04'), BC05: union('BC05'), BC10: union('BC10'), BC11: union('BC11'),
  BC08: gatekeepers, BC12: drop3('BC12'), BC13: drop3('BC13'), BC14: drop3('BC14'), BC15: drop3('BC15'),
  BC16: spies, BC17: farseers, BC20: tongues, BC23: brokerGift, BC24: fence, farswap,
  manufacture: manufacture('alloy'), synthesize: manufacture('ember'), pressgang, execute, abduct, trade,
  summon, rifles, nurture, prune,
};

export const isAbility = (id: string): id is AbilityId => id in ABILITIES;

const mayPayPip = (c: ActCtx, kind: ActionKind): boolean => {
  const turn = c.G.turn;
  if (!turn || turn.pips <= 0) return false;
  return (SUIT_ACTIONS[turn.suit] as readonly ActionKind[]).includes(kind) || (kind === 'battle' && turn.weapon);
};

export const runAbility = (c: ActCtx, id: string, raw: unknown): boolean => {
  const turn = c.G.turn;
  if (!turn || !isAbility(id)) return false;
  const def: { perk: string; kind?: ActionKind; once?: boolean } = ABILITIES[id];
  if (!hasPerk(c.G, c.pid, def.perk) || (def.once && turn.used.includes(id))) return false;
  const free = id === 'farswap';
  if (def.kind === undefined && !free && turn.pipped) return false;
  if (def.kind !== undefined && !mayPayPip(c, def.kind)) return false;
  if (!TABLE[id](c, isRecord(raw) ? raw : {})) return false;
  if (def.once) turn.used.push(id);
  if (free) return true;
  if (def.kind !== undefined) { turn.pips -= 1; turn.pipped = true; }
  turn.acts += 1;
  say(c.G, 'ability', c.pid, { id });
  return true;
};
