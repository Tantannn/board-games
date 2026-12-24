import type { TourStep, TutorialSlide } from '@/ui';
import { tutorialArt } from './assets';
import { t } from './messages';

export const TUTORIAL: readonly TutorialSlide[] = [
  { title: t('tut.2.title'), body: t('tut.2.body'), image: null },
  { title: t('tut.3.title'), body: t('tut.3.body'), image: tutorialArt('turn') },
  { title: t('tut.4.title'), body: t('tut.4.body'), image: null },
  { title: t('tut.5.title'), body: t('tut.5.body'), image: tutorialArt('detail') },
  { title: t('tut.6.title'), body: t('tut.6.body'), image: null },
  { title: t('tut.1.title'), body: t('tut.1.body'), image: tutorialArt('table') },
];

export const previewArt = (): string | null => tutorialArt('preview');

export const TOUR: readonly TourStep[] = [
  { target: 'status', title: t('tour.3.title'), body: t('tour.3.body') },
  { target: 'hand', title: t('tour.4.title'), body: t('tour.4.body') },
  { target: 'actions', title: t('tour.5.title'), body: t('tour.5.body') },
  { target: 'board', title: t('tour.6.title'), body: t('tour.6.body') },
  { target: 'players', title: t('tour.7.title'), body: t('tour.7.body') },
  { target: 'log', title: t('tour.8.title'), body: t('tour.8.body') },
  { target: null, title: t('tour.1.title'), body: t('tour.1.body') },
  { target: null, title: t('tour.2.title'), body: t('tour.2.body') },
];
