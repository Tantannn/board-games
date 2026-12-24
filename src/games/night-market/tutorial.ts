import type { TourStep, TutorialSlide } from '@/ui';
import { tutorialArt } from './assets';
import { t } from './messages';

const slide = (n: 1 | 2 | 3 | 4 | 5 | 6, image: string | null): TutorialSlide => ({
  title: t(`tut.${n}.title`),
  body: t(`tut.${n}.body`),
  image,
});

export const TUTORIAL: readonly TutorialSlide[] = [
  slide(1, tutorialArt('table')),
  slide(2, null),
  slide(3, tutorialArt('turn')),
  slide(4, null),
  slide(5, tutorialArt('detail')),
  slide(6, null),
];

export const previewArt = (): string | null => tutorialArt('preview');

const tourStep = (n: 1 | 2 | 3 | 4 | 5 | 6 | 7, target: string | null): TourStep => ({
  target,
  title: t(`tour.${n}.title`),
  body: t(`tour.${n}.body`),
});

export const TOUR: readonly TourStep[] = [
  tourStep(1, null),
  tourStep(2, null),
  tourStep(3, 'status'),
  tourStep(4, 'hand'),
  tourStep(5, 'board'),
  tourStep(6, 'side'),
  tourStep(7, 'log'),
];
