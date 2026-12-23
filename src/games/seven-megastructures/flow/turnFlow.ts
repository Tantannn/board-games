import { HAND_SIZE, PASS_LEFT, SCRAP_CREDITS } from '../constants';
import { buildDeck, cardOf, hasModule, neighborsOf, nextStage, builtStages } from '../rules/cardLogic';
import { tallyCount } from '../rules/scoreLogic';
import type { MegaState } from '../types';
import { resolveConflicts } from './conflict';

type Shuffle = <T>(xs: T[]) => T[];

export const startEpoch = (G: MegaState, epoch: 1 | 2 | 3, shuffle: Shuffle): void => {
  const deck = buildDeck(epoch, G.seats.length, shuffle);
  G.epoch = epoch;
  G.turn = 1;
  G.seats.forEach((id) => {
    G.hands[id] = deck.splice(0, HAND_SIZE);
    G.choices[id] = null;
    G.freeUsed[id] = false;
  });
  G.log.push({ kind: 'epoch', epoch });
};

/** Players who still hold a card to play this turn. */
export const activePlayers = (G: MegaState): string[] => G.seats.filter((id) => (G.hands[id]?.length ?? 0) > 0);

const earn = (G: MegaState, player: string, amount: number): void => {
  if (amount <= 0) return;
  G.credits[player] = (G.credits[player] ?? 0) + amount;
  G.log.push({ kind: 'earn', player, amount });
};

/** Logs a built module and pays out its Credits (tallies are counted when built). */
const payout = (G: MegaState, player: string, card: string, free: boolean): void => {
  G.log.push({ kind: 'build', player, card, free });
  const { effect } = cardOf(card);
  if (effect.kind === 'credits') earn(G, player, effect.n);
  if (effect.kind === 'tally') earn(G, player, tallyCount(G, player, effect) * effect.credits);
};

export const placeModule = (G: MegaState, player: string, card: string, free: boolean): void => {
  (G.city[player] ??= []).push(card);
  payout(G, player, card, free);
};

/** A module is built from the discard pile only if its name is not already in the sector. */
export const revivable = (G: MegaState, player: string): string[] =>
  G.discard.filter((c) => !hasModule(G, player, cardOf(c).name));

const buildStage = (G: MegaState, player: string, card: string): void => {
  const stage = nextStage(G, player);
  if (!stage) return;
  G.stages[player] = (G.stages[player] ?? 0) + 1;
  (G.tucked[player] ??= []).push(card);
  G.log.push({ kind: 'stage', player, stage: G.stages[player] ?? 0 });
  earn(G, player, stage.effect.credits ?? 0);
  if (stage.effect.revive === true) G.reviving.push(player);
};

/** Reveals and applies every choice at once, then settles Credits from the sector tallies. */
const applyChoices = (G: MegaState): void => {
  const placed: { player: string; card: string; free: boolean }[] = [];
  const { seats } = G;
  seats.forEach((player) => {
    const choice = G.choices[player];
    if (!choice) return;
    const left = neighborsOf(seats, player).left;
    const right = neighborsOf(seats, player).right;
    G.hands[player] = (G.hands[player] ?? []).filter((c) => c !== choice.card);
    G.credits[player] = (G.credits[player] ?? 0) - choice.fee - choice.pay[0] - choice.pay[1];
    G.credits[left] = (G.credits[left] ?? 0) + choice.pay[0];
    G.credits[right] = (G.credits[right] ?? 0) + choice.pay[1];
    if (choice.pay[0] > 0) G.log.push({ kind: 'trade', player, to: left, amount: choice.pay[0] });
    if (choice.pay[1] > 0) G.log.push({ kind: 'trade', player, to: right, amount: choice.pay[1] });

    if (choice.action === 'scrap') {
      G.discard.push(choice.card);
      G.credits[player] = (G.credits[player] ?? 0) + SCRAP_CREDITS;
      G.log.push({ kind: 'scrap', player });
    } else if (choice.action === 'stage') {
      buildStage(G, player, choice.card);
    } else {
      if (choice.action === 'free') G.freeUsed[player] = true;
      placed.push({ player, card: choice.card, free: choice.action === 'free' });
    }
    G.choices[player] = null;
  });
  // Modules land together, so tallies see the whole table.
  placed.forEach(({ player, card }) => (G.city[player] ??= []).push(card));
  placed.forEach(({ player, card, free }) => payout(G, player, card, free));
};

const passHands = (G: MegaState): void => {
  const step = (PASS_LEFT[G.epoch - 1] ?? true) ? 1 : -1;
  const old = { ...G.hands };
  G.seats.forEach((id, i) => {
    const to = G.seats[(i + step + G.seats.length) % G.seats.length] ?? id;
    G.hands[to] = old[id] ?? [];
  });
};

const hasSeventh = (G: MegaState, player: string): boolean =>
  builtStages(G, player).some(({ effect }) => effect.seventh === true);

const endEpoch = (G: MegaState, shuffle: Shuffle): void => {
  G.seats.forEach((id) => {
    G.discard.push(...(G.hands[id] ?? []));
    G.hands[id] = [];
  });
  resolveConflicts(G);
  if (G.epoch === 3) { G.phase = 'over'; return; }
  startEpoch(G, (G.epoch + 1) as 2 | 3, shuffle);
};

/** After a turn is applied and nobody owes a revival: pass hands and start the next turn (or Epoch). */
export const advance = (G: MegaState, shuffle: Shuffle): void => {
  if (G.turn === 7) { endEpoch(G, shuffle); return; }
  passHands(G);
  if (G.turn < 6) { G.turn += 1; G.log.push({ kind: 'turn', turn: G.turn }); return; }
  // Turn 6 done: the last card is discarded unless a stage lets its owner play it.
  G.seats.forEach((id) => {
    if (hasSeventh(G, id)) { G.log.push({ kind: 'seventh', player: id }); return; }
    G.discard.push(...(G.hands[id] ?? []));
    G.hands[id] = [];
  });
  if (activePlayers(G).length === 0) { endEpoch(G, shuffle); return; }
  G.turn = 7;
  G.log.push({ kind: 'turn', turn: 7 });
};

/** Applies the table's choices; waits (reviving) if a Chrono-Vault stage was just built. */
export const resolveTurn = (G: MegaState, shuffle: Shuffle): void => {
  applyChoices(G);
  G.reviving = G.reviving.filter((id) => revivable(G, id).length > 0);
  if (G.reviving.length === 0) advance(G, shuffle);
};
