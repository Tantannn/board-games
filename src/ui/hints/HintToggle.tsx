import { useContext, useSyncExternalStore } from 'react';
import { IconButton } from '../controls/IconButton';
import { TutorialContext } from '../tutorial/tutorialContext';
import { areHintsShown, setHintsShown, subscribeHints } from './hintPref';

/** Shows or hides the "Next step" line. One setting for every game, saved in localStorage. */
export const HintToggle = () => {
  const info = useContext(TutorialContext);
  const shown = useSyncExternalStore(subscribeHints, areHintsShown, () => true);

  if (!info) return null;

  return (
    <IconButton label={shown ? info.labels.hintsOff : info.labels.hintsOn} aria-pressed={shown} className={shown ? '' : 'ui-hint-off'}
      onClick={() => setHintsShown(!shown)}>
      💡
    </IconButton>
  );
};
