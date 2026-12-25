import { useContext, useSyncExternalStore } from 'react';
import { Button } from '../controls/Button';
import { TutorialContext } from '../tutorial/tutorialContext';
import { glowSelector, type Hint, type HintStep } from './hintLogic';
import { areHintsShown, subscribeHints } from './hintPref';

const scrollToGlow = (steps: readonly HintStep[]) =>
  document.querySelector(glowSelector(steps))?.scrollIntoView({ block: 'center', behavior: 'smooth' });

/** One line saying what to do now; the matching `data-hint` controls glow. Waiting keeps the line, so the table never jumps. */
export const NextStep = ({ hint }: { readonly hint: Hint | null }) => {
  const info = useContext(TutorialContext);
  const shown = useSyncExternalStore(subscribeHints, areHintsShown, () => true);

  if (!info || !shown || hint === null) return null;

  const { labels } = info;
  if (hint.kind === 'wait') return <p className="ui-hint ui-hint-wait" aria-live="polite">{labels.hintWait}</p>;

  return (
    <div className="ui-hint">
      <style>{`${glowSelector(hint.steps)} { outline: 3px solid var(--c-hint); outline-offset: 2px; animation: var(--ui-hint-pulse); }`}</style>
      <p aria-live="polite"><strong>👉 {labels.hintTitle}:</strong> {hint.text}</p>
      <Button size="sm" onClick={() => scrollToGlow(hint.steps)}>{labels.hintShow}</Button>
    </div>
  );
};
