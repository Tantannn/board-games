/** One stage of a move: a `data-hint` id, or several ids that are equally good choices. */
export type HintStep = string | readonly string[];

/** What the viewer should do now. A null hint hides the line (spectators, game over). */
export type Hint =
  | { readonly kind: 'do'; readonly text: string; readonly steps: readonly HintStep[] }
  | { readonly kind: 'wait' };

export const WAIT: Hint = { kind: 'wait' };
export const doNow = (text: string, ...steps: readonly HintStep[]): Hint => ({ kind: 'do', text, steps });

/** Selector for a step's controls that can be used right now. */
export const liveSelector = (step: HintStep): string => {
  const ids = typeof step === 'string' ? [step] : step;
  return `:is(${ids.map((id) => `[data-hint="${id}"]`).join(', ')}):not(:disabled)`;
};

/** Selector that matches only the furthest step on screen: marking a card moves it on to Confirm. */
export const glowSelector = (steps: readonly HintStep[]): string =>
  steps.map((step, i) => {
    const later = steps.slice(i + 1).map(liveSelector).join(', ');
    return later === '' ? liveSelector(step) : `body:not(:has(${later})) ${liveSelector(step)}`;
  }).join(', ');
