import type { CrownState, CrownView } from './types';

export const toView = (G: CrownState, playerID: string | null): CrownView => {
  const { deck, nobles, stage, ...rest } = G;
  return {
    ...rest,
    deckSize: deck.length,
    nobles: Object.fromEntries(Object.entries(nobles).map(([id, n]) => [id, {
      coins: n.coins,
      cards: n.cards.map((c) => ({ role: c.revealed || id === playerID ? c.role : null, revealed: c.revealed })),
    }])),
    stage: stage.kind === 'exchange' && stage.actor !== playerID ? { ...stage, drawn: [] } : stage,
  };
};
