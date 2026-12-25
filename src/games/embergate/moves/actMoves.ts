import { INVALID_MOVE } from 'boardgame.io/core';
import { ACTIONS, PRELUDE, SUIT_ACTIONS, type ActionKind } from '../constants';
import { runAbility } from '../rules/abilities';
import { HANDLERS } from '../rules/actions';
import { canSpend, endPrelude, isRecord, isRes, loyalTo, say, spendInPrelude } from '../rules/helpers';
import { serverMove, type MoveFn } from './guards';

const act: MoveFn = ({ G, random, playerID }, rawKind, params, rawPay) => {
  const turn = G.turn;
  const kind = ACTIONS.find((k) => k === rawKind);
  if (G.phase !== 'act' || G.actor !== playerID || !turn || !G.round || !kind) return INVALID_MOVE;
  const c = { G, pid: playerID, random };
  const body = isRecord(params) ? params : {};
  const run = (): boolean => HANDLERS[kind](c, body);

  if (rawPay === undefined) {
    const allowed = SUIT_ACTIONS[turn.suit] as readonly ActionKind[];
    if (turn.pips <= 0 || !(allowed.includes(kind) || (kind === 'battle' && turn.weapon))) return INVALID_MOVE;
    turn.pips -= 1;
    endPrelude(G);
    if (!run()) return INVALID_MOVE;
    turn.acts += 1;
    return undefined;
  }

  if (!isRecord(rawPay) || !isRes(rawPay.as)) return INVALID_MOVE;
  const as = rawPay.as;
  const from = rawPay.with === undefined ? as : rawPay.with;
  const buys = PRELUDE[as] as readonly ActionKind[] | 'copy';
  const lead = G.round.leadSuit;
  const ok = buys === 'copy' ? lead !== null && (SUIT_ACTIONS[lead] as readonly ActionKind[]).includes(kind) : buys.includes(kind);
  if (turn.pipped || !ok || !isRes(from) || !canSpend(G, playerID, as) || (from !== as && !loyalTo(G, playerID, as))) return INVALID_MOVE;
  if (!spendInPrelude(G, playerID, from)) return INVALID_MOVE;
  if (!run()) return INVALID_MOVE;
  turn.acts += 1;
  return undefined;
};

/** Prelude: a Weapon lets this turn's pips pay for Battle. It takes no action itself and the Prelude goes on. */
const arm: MoveFn = ({ G, playerID }, rawFrom) => {
  const turn = G.turn;
  const from = rawFrom === undefined ? 'arms' : rawFrom;
  if (G.phase !== 'act' || G.actor !== playerID || !turn || turn.pipped || turn.weapon || !isRes(from)) return INVALID_MOVE;
  if (!canSpend(G, playerID, 'arms') || (from !== 'arms' && !loyalTo(G, playerID, 'arms'))) return INVALID_MOVE;
  if (!spendInPrelude(G, playerID, from)) return INVALID_MOVE;
  turn.weapon = true;
  turn.acts += 1;
  say(G, 'arm', playerID, { res: from });
};

/** Names the tokens to discard when a gain finds every slot full. Lasts until the end of the player's turn. */
const spare: MoveFn = ({ G, playerID }, raw) => {
  const p = G.p[playerID];
  if (G.phase === 'over' || G.actor !== playerID || !p || !Array.isArray(raw) || !raw.every(isRes)) return INVALID_MOVE;
  p.spare = [...new Set(raw)];
};

const ability: MoveFn = ({ G, random, playerID }, id, params) => {
  if (G.phase !== 'act' || G.actor !== playerID || typeof id !== 'string') return INVALID_MOVE;
  return runAbility({ G, pid: playerID, random }, id, params) ? undefined : INVALID_MOVE;
};

export const actMoves = { act: serverMove(act), ability: serverMove(ability), arm: serverMove(arm), spare: serverMove(spare) };
