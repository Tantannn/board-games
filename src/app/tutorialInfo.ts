import type { CatalogEntry } from '@/games';
import type { TutorialInfo } from '@/ui';
import { t } from './messages';

/** The entry's "How to play" slides with the app's button labels; null when the game has none. */
export const tutorialOf = (entry: CatalogEntry): TutorialInfo | null => {
  if (!entry.tutorial || entry.tutorial.length === 0) return null;
  return {
    title: `${entry.title}: ${t('howToPlay')}`,
    slides: entry.tutorial,
    tour: entry.tour ?? [],
    labels: {
      open: t('howToPlay'), tour: t('tourButton'), prev: t('tutorialPrev'), next: t('tutorialNext'), done: t('tutorialDone'), close: t('tutorialClose'),
      step: (n, total) => t('tutorialStep', { n, total }),
      hintTitle: t('hintTitle'), hintWait: t('hintWait'), hintShow: t('hintShow'), hintsOn: t('hintsOn'), hintsOff: t('hintsOff'),
    },
  };
};
