import { TRIBUTE_AMOUNT } from '../constants';
import type { StarholdState } from '../types';

/** Pays a pending Galactic CEO tribute for a player who ran out of time (Credit first, else a card). */
export const autoPayTribute = (G: StarholdState): void => {
  const tribute = G.tribute;
  if (!tribute) return;
  const payer = G.players[tribute.payer];
  const hand = G.hands[tribute.payer];
  if (payer && payer.credits >= TRIBUTE_AMOUNT) settleTribute(G, 'credit', 0);
  else if (hand && hand.length > 0) settleTribute(G, 'card', 0);
  else G.tribute = null;
};

export const settleTribute = (G: StarholdState, what: 'credit' | 'card', card: number): void => {
  const tribute = G.tribute;
  if (!tribute) return;
  const payer = G.players[tribute.payer];
  const owner = G.players[tribute.to];
  if (what === 'credit' && payer && owner) {
    payer.credits -= TRIBUTE_AMOUNT;
    owner.credits += TRIBUTE_AMOUNT;
  }
  if (what === 'card') {
    const given = G.hands[tribute.payer]?.splice(card, 1)[0];
    if (given) G.hands[tribute.to]?.push(given);
  }
  G.log.push({ kind: 'tributePaid', from: tribute.payer, to: tribute.to, what });
  G.tribute = null;
};
