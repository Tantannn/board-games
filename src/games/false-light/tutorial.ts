import type { TourStep, TutorialSlide } from '@/ui';
import { previewArt } from './assets';
import { t } from './messages';

const SLIDES = [1, 2, 3, 4, 5, 6] as const;

export const TUTORIAL: readonly TutorialSlide[] = SLIDES.map((n) => (
  { title: t(`tut.${n}.title`), body: t(`tut.${n}.body`), image: n === 1 ? previewArt() : null }
));

export const TOUR: readonly TourStep[] = [
  { target: 'actions', title: t('tour.1.title'), body: t('tour.1.body') },
  { target: 'players', title: t('tour.2.title'), body: t('tour.2.body') },
  { target: 'tide', title: t('tour.3.title'), body: t('tour.3.body') },
  { target: 'me', title: t('tour.4.title'), body: t('tour.4.body') },
  { target: 'deck', title: t('tour.5.title'), body: t('tour.5.body') },
  { target: null, title: t('tour.6.title'), body: t('tour.6.body') },
];
