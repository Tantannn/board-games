import { CARD_IDS, NEEDS_OPPONENT, VALUES, type CardId } from '../constants';
import { activeIds, discardCard, eliminate, finishTurn, seatOf } from '../flow/round';
import type { SealedState } from '../types';

export const asCard = (x: unknown): CardId | null => CARD_IDS.find((c) => c === x) ?? null;

/** Opponents a card may choose: still in the round and not behind a Handmaid. */
export const targetable = (
  G: { readonly order: readonly string[]; readonly seats: Readonly<Record<string, { readonly out: boolean; readonly protectedUntilTurn: boolean }>> },
  actor: string,
): string[] => G.order.filter((id) => {
  const seat = G.seats[id];
  return id !== actor && seat !== undefined && !seat.out && !seat.protectedUntilTurn;
});

/** The Countess must be played when held with the King or a Prince. */
export const countessForced = (hand: readonly CardId[]): boolean =>
  hand.includes('countess') && (hand.includes('king') || hand.includes('prince'));

type Choice = { readonly target: string | null; readonly guess: CardId | null };

/** Checks the target and guess a play needs; null means the play is illegal. */
export const validChoice = (G: SealedState, actor: string, card: CardId, target: unknown, guess: unknown): Choice | null => {
  const open = targetable(G, actor);
  const tgt = typeof target === 'string' ? target : null;
  if (card === 'prince') {
    const allowed = open.length === 0 ? [actor] : [...open, actor];
    return tgt !== null && allowed.includes(tgt) ? { target: tgt, guess: null } : null;
  }
  if (!(NEEDS_OPPONENT as readonly CardId[]).includes(card)) return { target: null, guess: null };
  if (open.length === 0) return { target: null, guess: null };
  if (tgt === null || !open.includes(tgt)) return null;
  if (card !== 'guard') return { target: tgt, guess: null };
  const g = asCard(guess);
  return g !== null && g !== 'guard' ? { target: tgt, guess: g } : null;
};

export const legalPlay = (G: SealedState, actor: string, index: number): boolean => {
  const hand = seatOf(G, actor).hand;
  const card = hand[index];
  if (card === undefined) return false;
  return !countessForced(hand) || card === 'countess';
};


const prince = (G: SealedState, target: string): void => {
  const seat = seatOf(G, target);
  const dropped = seat.hand.pop();
  if (dropped === undefined) return;
  discardCard(G, target, dropped);
  G.log.push({ kind: 'prince', target, discarded: dropped });
  if (dropped === 'princess') {
    seat.out = true;
    G.log.push({ kind: 'out', player: target, card: dropped });
    return;
  }
  let next: CardId | null = null;
  if (G.deck.length > 0) {
    next = G.deck.pop() as CardId;
  } else {
    next = G.setAside;
    G.setAside = null;
  }
  if (next !== null) seat.hand.push(next);
};

const loserOf = (mine: number, theirs: number, actor: string, target: string): string | null => {
  if (mine === theirs) return null;
  return mine < theirs ? actor : target;
};

const baron = (G: SealedState, actor: string, target: string): void => {
  const mine = seatOf(G, actor).hand[0] as CardId;
  const theirs = seatOf(G, target).hand[0] as CardId;
  const value = VALUES[G.edition];
  const loser = loserOf(value[mine], value[theirs], actor, target);
  G.log.push({ kind: 'baron', player: actor, target, loser });
  if (loser === null) {
    G.peeks = [{ viewer: actor, target, card: theirs }, { viewer: target, target: actor, card: mine }];
    return;
  }
  eliminate(G, loser);
};

/** Plays the card at `index`. The caller has already checked `legalPlay` and the choice. */
export const resolvePlay = (G: SealedState, actor: string, index: number, choice: Choice): void => {
  const seat = seatOf(G, actor);
  const [card] = seat.hand.splice(index, 1) as [CardId];
  G.peeks = [];
  discardCard(G, actor, card);
  G.log.push({ kind: 'play', player: actor, card, target: choice.target, guess: choice.guess });
  const { target, guess } = choice;
  const opponentCard = (NEEDS_OPPONENT as readonly CardId[]).includes(card);
  if (opponentCard && target === null) G.log.push({ kind: 'noEffect', card });
  switch (card) {
    case 'guard':
      if (target === null || guess === null) break;
      if (seatOf(G, target).hand[0] === guess) {
        G.log.push({ kind: 'guardHit', target, guess });
        eliminate(G, target);
      } else {
        G.log.push({ kind: 'guardMiss', target, guess });
      }
      break;
    case 'priest':
      if (target === null) break;
      G.peeks = [{ viewer: actor, target, card: seatOf(G, target).hand[0] as CardId }];
      G.log.push({ kind: 'peek', player: actor, target });
      break;
    case 'baron':
      if (target !== null) baron(G, actor, target);
      break;
    case 'handmaid':
      seat.protectedUntilTurn = true;
      G.log.push({ kind: 'protected', player: actor });
      break;
    case 'prince':
      if (target !== null) prince(G, target);
      break;
    case 'king':
      if (target === null) break;
      [seat.hand, seatOf(G, target).hand] = [seatOf(G, target).hand, seat.hand];
      G.log.push({ kind: 'swap', player: actor, target });
      break;
    case 'chancellor': {
      const take = Math.min(2, G.deck.length);
      if (take === 0) {
        G.log.push({ kind: 'noEffect', card });
        break;
      }
      for (let i = 0; i < take; i += 1) seat.hand.push(G.deck.pop() as CardId);
      G.log.push({ kind: 'chancellor', player: actor });
      G.stage = { kind: 'chancellor', actor };
      return;
    }
    case 'princess':
      eliminate(G, actor);
      break;
    case 'spy':
    case 'countess':
      break;
  }
  finishTurn(G, actor);
};

